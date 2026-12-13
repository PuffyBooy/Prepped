import "server-only";
/**
 * Bezahlen für Plus – Server-Funktionen, die die Oberfläche aufruft (Typen: lib/zahlung-vertrag.ts).
 * VERTRAG: Signaturen nicht ändern ohne Absprache. Stripe selbst: lib/zahlung-stripe.ts (+ lib/zahlung-stripe-rein.ts),
 * Webhook: app/api/zahlung/stripe/route.ts, Anleitung: docs/bezahlen.md.
 *
 * Vor jeder Kasse: Schalter „bezahlen“ für die Person (bzw. das Kind) an, Stripe eingerichtet, beide Häkchen
 * (sofort beginnen, Widerrufsrecht erlischt) gesetzt – die Zeitpunkte stehen in zahlung_abo. Schüler:innen zahlen
 * selbst nur mit „ich bin volljährig“, sonst über die Eltern (Mail mit Link, Token nur als sha256-Hash gespeichert,
 * Kasse erst per Knopf auf /eltern/plus, nicht beim Öffnen – Mail-Scanner öffnen Links von selbst).
 */
import { and, desc, eq, gt, inArray, isNotNull, lt, ne } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { user, zahlungAbo, zahlungElternAnfrage, zahlungEreignis } from "@/lib/db/schema";
import { elternEmailPruefen } from "@/lib/eltern";
import { mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailElternPlusAnfrage } from "@/lib/mail-vorlagen";
import { FUNKTIONEN, FUNKTIONS_LISTE } from "@/lib/plaene-katalog";
import { planNach } from "@/lib/plaene";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn, schalterStufe } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";
import { heuteInWien } from "@/lib/zeit";
import { kasseAnlegen, kundenportalAnlegen, neuesToken, preisAnzeige, tokenHash } from "@/lib/zahlung-stripe";
import { PREIS_ERSATZ, stripeKonfig } from "@/lib/zahlung-stripe-rein";
import type {
  AboAnzeige,
  AboStatus,
  AdminBezahlUebersicht,
  BezahlPlan,
  BezahlStand,
  ElternAnfrageAnzeige,
  ElternAnfrageEingabe,
  KasseEingabe,
  TextErgebnis,
  UrlErgebnis,
} from "@/lib/zahlung-vertrag";

type Ich = Pick<AktuellerNutzer, "id" | "rolle" | "benutzername" | "vorname" | "email">;

/** So lange gilt der Link in der Mail an die Eltern */
export const ELTERN_PLUS_TAGE = 14;
/** Höchstens alle so viele Minuten eine Mail an die Eltern … */
const ELTERN_MAIL_ABSTAND_MINUTEN = 10;
/** … und höchstens so viele pro Tag */
const ELTERN_MAIL_PRO_TAG = 5;
/** Zeilen „Kasse begonnen, nie bezahlt“ werden nach so vielen Tagen weggeräumt (Stripe-Kassen laufen nach 24 h ab) */
const KASSE_AUFRAEUMEN_TAGE = 2;

const LAUFEND: AboStatus[] = ["aktiv", "gekuendigt", "zahlung_offen"];
const NICHT_EINGERICHTET = "Bezahlen ist gerade nicht möglich. Plus gibt es weiter über einen Einlösecode.";
const FEHLER_KASSE = "Die Kasse konnte gerade nicht geöffnet werden. Bitte versuch es später nochmal.";

/* ------------------------------ Hilfen ------------------------------ */

function istPlan(p: unknown): p is BezahlPlan {
  return p === "plus";
}

/** Laufendes Abo (aktiv, gekündigt aber noch gültig, Zahlung offen) dieser Person, neuestes zuerst */
async function laufendesAbo(userId: string) {
  const [z] = await db
    .select()
    .from(zahlungAbo)
    .where(and(eq(zahlungAbo.userId, userId), inArray(zahlungAbo.status, LAUFEND), gt(zahlungAbo.bis, new Date())))
    .orderBy(desc(zahlungAbo.erstelltAm))
    .limit(1);
  return z ?? null;
}

function aboAnzeige(z: typeof zahlungAbo.$inferSelect): AboAnzeige {
  return {
    plan: "plus",
    status: (LAUFEND as string[]).includes(z.status) || z.status === "beendet" ? (z.status as AboStatus) : "beendet",
    bis: z.bis ? heuteInWien(z.bis) : null,
    zahler: z.zahler === "eltern" ? "eltern" : "selbst",
    endetAmLaufzeitende: z.endetAmLaufzeitende,
  };
}

function hatHaekchen(e: { sofortBeginnen?: unknown; widerrufVerzicht?: unknown }) {
  return e.sofortBeginnen === true && e.widerrufVerzicht === true;
}

const HAEKCHEN_FEHLT = "Bitte setz beide Häkchen: sofort beginnen und Kenntnis, dass das Widerrufsrecht damit erlischt.";
const HAEKCHEN_FEHLT_SIE = "Bitte setzen Sie beide Häkchen: sofort beginnen und Kenntnis, dass das Widerrufsrecht damit erlischt.";

/** alte, nie bezahlte Kassen-Zeilen wegräumen */
async function alteKassenWeg(userId: string) {
  await db
    .delete(zahlungAbo)
    .where(and(eq(zahlungAbo.userId, userId), eq(zahlungAbo.status, "kasse"), lt(zahlungAbo.erstelltAm, new Date(Date.now() - KASSE_AUFRAEUMEN_TAGE * 86_400_000))));
}

async function ipBremse(art: string, max: number, minuten: number) {
  let ip = "unbekannt";
  try {
    ip = ipAusHeadern(await headers());
  } catch {}
  return versuchErlaubt(`${art}:${ip}`, max, minuten);
}

/** Plus-Funktionen (Name), die Gratis nicht hat – für die Mail an die Eltern */
async function plusFunktionen(): Promise<string[]> {
  const [plus, gratis] = await Promise.all([planNach("plus"), planNach("gratis")]);
  const pf = (plus?.flags ?? {}) as Record<string, boolean>;
  const gf = (gratis?.flags ?? {}) as Record<string, boolean>;
  return FUNKTIONS_LISTE.filter((f) => pf[f] === true && gf[f] !== true && !f.startsWith("stapel_")).map((f) => FUNKTIONEN[f].name);
}

/** Kasse anlegen: Zeile mit den Zustimmungen, dann Stripe (bei Fehler Zeile wieder weg) */
async function kasseMitZeile(d: {
  userId: string;
  zahler: "selbst" | "eltern";
  email: string | null;
  anfrageId?: number | null;
  erfolgPfad: string;
  abbruchPfad: string;
}): Promise<UrlErgebnis> {
  await alteKassenWeg(d.userId);
  // Bekannten Stripe-Kunden wiederverwenden (selbst: derselbe Zahler; Eltern: dieselbe Adresse)
  const [kunde] = await db
    .select({ id: zahlungAbo.stripeKunde })
    .from(zahlungAbo)
    .where(
      and(
        eq(zahlungAbo.userId, d.userId),
        eq(zahlungAbo.zahler, d.zahler),
        isNotNull(zahlungAbo.stripeKunde),
        ...(d.zahler === "eltern" && d.email ? [eq(zahlungAbo.zahlerEmail, d.email)] : []),
      ),
    )
    .orderBy(desc(zahlungAbo.erstelltAm))
    .limit(1);
  const jetzt = new Date();
  const [zeile] = await db
    .insert(zahlungAbo)
    .values({
      userId: d.userId,
      plan: "plus",
      status: "kasse",
      zahler: d.zahler,
      zahlerEmail: d.email,
      anfrageId: d.anfrageId ?? null,
      testmodus: stripeKonfig().testmodus,
      sofortZustimmungAm: jetzt,
      widerrufVerzichtAm: jetzt,
    })
    .returning();
  try {
    const s = await kasseAnlegen({
      userId: d.userId,
      plan: "plus",
      zahler: d.zahler,
      aboZeile: zeile.id,
      anfrageId: d.anfrageId ?? null,
      kundeId: kunde?.id ?? null,
      email: d.email,
      erfolgUrl: await seitenUrl(d.erfolgPfad),
      abbruchUrl: await seitenUrl(d.abbruchPfad),
    });
    await db.update(zahlungAbo).set({ stripeKasse: s.id }).where(eq(zahlungAbo.id, zeile.id));
    return { ok: true, url: s.url };
  } catch (e) {
    console.error("[zahlung] Kasse:", e);
    await db.delete(zahlungAbo).where(eq(zahlungAbo.id, zeile.id));
    await protokollieren("fehler", "plaene", `Stripe-Kasse nicht geöffnet: ${e instanceof Error ? e.message : String(e)}`, null, { zielId: d.userId });
    return { ok: false, fehler: FEHLER_KASSE };
  }
}

/* ------------------------------ Für die Oberfläche ------------------------------ */

/** Stand für Konto → Mitgliedschaft (Knopf zeigen? Preis? eigenes Abo?) */
export async function bezahlStand(ich: Ich): Promise<BezahlStand> {
  const k = stripeKonfig();
  const [an, abo, [u], [anfrage]] = await Promise.all([
    k.bereit ? schalterAn("bezahlen", ich) : Promise.resolve(false),
    laufendesAbo(ich.id),
    db.select({ elternEmail: user.elternEmail }).from(user).where(eq(user.id, ich.id)),
    db
      .select({ id: zahlungElternAnfrage.id })
      .from(zahlungElternAnfrage)
      .where(and(eq(zahlungElternAnfrage.userId, ich.id), eq(zahlungElternAnfrage.stand, "offen"), gt(zahlungElternAnfrage.tokenBis, new Date())))
      .limit(1),
  ]);
  return {
    an,
    testmodus: k.testmodus,
    preis: an || abo ? await preisAnzeige() : null,
    abo: abo ? aboAnzeige(abo) : null,
    elternWahl: ich.rolle === "mitglied",
    elternEmail: u?.elternEmail ?? null,
    elternAnfrageOffen: Boolean(anfrage),
  };
}

/** Kasse für mich selbst starten (Lehrkraft oder volljährige:r Schüler:in). Liefert die Stripe-Kassen-Adresse. */
export async function kasseFuerMich(ich: Ich, e: KasseEingabe): Promise<UrlErgebnis> {
  if (!istPlan(e?.plan)) return { ok: false, fehler: "Diesen Plan gibt es nicht." };
  if (!stripeKonfig().bereit || !(await schalterAn("bezahlen", ich))) return { ok: false, fehler: NICHT_EINGERICHTET };
  if (!versuchErlaubt(`kasse:${ich.id}`, 10, 15)) return { ok: false, fehler: "Zu viele Versuche. Bitte in ein paar Minuten nochmal." };
  if (!hatHaekchen(e)) return { ok: false, fehler: HAEKCHEN_FEHLT };
  if (ich.rolle === "mitglied" && e.volljaehrig !== true) {
    return { ok: false, fehler: "Selbst zahlen geht erst ab 18. Bitte bestätige, dass du volljährig bist – oder lass deine Eltern zahlen." };
  }
  const [u] = await db.select({ demo: user.demoWelt }).from(user).where(eq(user.id, ich.id));
  if (!u || u.demo !== null) return { ok: false, fehler: "In der Demo kann man nichts kaufen." };
  const abo = await laufendesAbo(ich.id);
  if (abo) return { ok: false, fehler: abo.zahler === "eltern" ? "Deine Eltern zahlen schon Plus für dich." : "Du hast Plus schon. Verwalten kannst du das Abo über „Abo verwalten“." };
  return kasseMitZeile({ userId: ich.id, zahler: "selbst", email: ich.email, erfolgPfad: "/konto/plan?bezahlt=1", abbruchPfad: "/konto/plan?abbruch=1" });
}

/** Schüler:in bittet die Eltern ums Bezahlen: Mail mit Link /eltern/plus?t=… (Versuchsbremse, Protokoll) */
export async function elternZahlungAnfragen(ich: Ich, e: ElternAnfrageEingabe): Promise<TextErgebnis> {
  if (!istPlan(e?.plan)) return { ok: false, text: "Diesen Plan gibt es nicht." };
  if (ich.rolle !== "mitglied") return { ok: false, text: "Das geht nur für Schüler:innen." };
  if (!stripeKonfig().bereit || !(await schalterAn("bezahlen", ich))) return { ok: false, text: NICHT_EINGERICHTET };
  const p = elternEmailPruefen(e.email, ich.email);
  if ("fehler" in p) return { ok: false, text: p.fehler };
  const [u] = await db.select({ demo: user.demoWelt }).from(user).where(eq(user.id, ich.id));
  if (!u || u.demo !== null) return { ok: false, text: "In der Demo geht das nicht." };
  if (await laufendesAbo(ich.id)) return { ok: false, text: "Du hast Plus schon." };

  const [letzte] = await db
    .select({ am: zahlungElternAnfrage.erstelltAm })
    .from(zahlungElternAnfrage)
    .where(eq(zahlungElternAnfrage.userId, ich.id))
    .orderBy(desc(zahlungElternAnfrage.erstelltAm))
    .limit(1);
  if (letzte && Date.now() - letzte.am.getTime() < ELTERN_MAIL_ABSTAND_MINUTEN * 60_000) {
    const min = Math.max(1, Math.ceil((letzte.am.getTime() + ELTERN_MAIL_ABSTAND_MINUTEN * 60_000 - Date.now()) / 60_000));
    return { ok: false, text: `Die Mail ist gerade erst verschickt worden. Eine neue geht in ${min} ${min === 1 ? "Minute" : "Minuten"}.` };
  }
  if (!(await mailBereit())) return { ok: false, text: "Der Mail-Versand ist gerade nicht eingerichtet. Bitte versuch es später nochmal." };
  if (!versuchErlaubt(`elternPlusMail:${ich.id}`, ELTERN_MAIL_PRO_TAG, 24 * 60)) return { ok: false, text: "Heute sind schon genug Mails an deine Eltern gegangen. Morgen geht es wieder." };

  const token = neuesToken();
  const jetzt = new Date();
  const [preis, funktionen, url] = await Promise.all([preisAnzeige(), plusFunktionen(), seitenUrl(`/eltern/plus?t=${token}`)]);
  const kind = ich.vorname?.trim() || ich.benutzername;
  const ok = await mailEinreihen(
    p.email,
    mailElternPlusAnfrage({ kind, preis: preis.betrag, intervall: preis.intervall, funktionen, url, tage: ELTERN_PLUS_TAGE, testmodus: stripeKonfig().testmodus }),
    "eltern",
  );
  if (!ok) return { ok: false, text: "Die Mail konnte nicht verschickt werden. Bitte versuch es später nochmal." };
  // frühere, noch offene Links gelten nicht mehr
  await db
    .update(zahlungElternAnfrage)
    .set({ tokenBis: jetzt })
    .where(and(eq(zahlungElternAnfrage.userId, ich.id), eq(zahlungElternAnfrage.stand, "offen"), gt(zahlungElternAnfrage.tokenBis, jetzt)));
  await db.insert(zahlungElternAnfrage).values({ userId: ich.id, email: p.email, plan: e.plan, tokenHash: tokenHash(token), tokenBis: new Date(jetzt.getTime() + ELTERN_PLUS_TAGE * 86_400_000) });
  await protokollieren("info", "plaene", `${ich.benutzername}: Eltern gebeten, Plus zu bezahlen (Mail verschickt)`, { id: ich.id, name: ich.benutzername });
  return { ok: true, text: `Die Mail an ${p.email} ist unterwegs. Sobald deine Eltern bezahlt haben, hast du Plus.` };
}

const tokenOk = (t: unknown): t is string => typeof t === "string" && t.length >= 20 && t.length <= 100;

async function anfrageZumToken(token: string) {
  if (!tokenOk(token)) return null;
  const [a] = await db
    .select({ a: zahlungElternAnfrage, vorname: user.vorname, benutzername: user.displayUsername, username: user.username, name: user.name, rolle: user.role })
    .from(zahlungElternAnfrage)
    .innerJoin(user, eq(user.id, zahlungElternAnfrage.userId))
    .where(eq(zahlungElternAnfrage.tokenHash, tokenHash(token)));
  return a ?? null;
}

/** Seite /eltern/plus: was wird angefragt? null = Link ungültig */
export async function elternAnfrageLesen(token: string): Promise<ElternAnfrageAnzeige | null> {
  const a = await anfrageZumToken(token);
  if (!a) return null;
  const k = stripeKonfig();
  const stand: ElternAnfrageAnzeige["stand"] = a.a.stand === "bezahlt" ? "bezahlt" : a.a.tokenBis <= new Date() ? "abgelaufen" : "offen";
  return {
    // nur der Vorname (kein Nachname, kein Benutzername); ohne Vorname ein neutrales Wort
    kindVorname: a.vorname?.trim() || "Ihr Kind",
    plan: "plus",
    preis: k.bereit ? await preisAnzeige() : { ...PREIS_ERSATZ },
    testmodus: k.testmodus,
    stand,
  };
}

/** Seite /eltern/plus: Eltern starten die Kasse (POST über Knopf, nicht beim Öffnen) */
export async function kasseFuerEltern(token: string, e: Omit<KasseEingabe, "plan" | "volljaehrig">): Promise<UrlErgebnis> {
  if (!(await ipBremse("elternKasse", 20, 15))) return { ok: false, fehler: "Zu viele Versuche. Bitte in ein paar Minuten nochmal." };
  const a = await anfrageZumToken(token);
  if (!a) return { ok: false, fehler: "Dieser Link gilt nicht (mehr)." };
  if (a.a.stand === "bezahlt") return { ok: false, fehler: "Das ist schon bezahlt. Danke!" };
  if (a.a.tokenBis <= new Date()) return { ok: false, fehler: "Dieser Link ist abgelaufen. Ihr Kind kann in Prepped eine neue Mail anfordern." };
  if (!stripeKonfig().bereit || !(await schalterAn("bezahlen", { id: a.a.userId, rolle: a.rolle }))) return { ok: false, fehler: "Bezahlen ist gerade nicht möglich. Bitte versuchen Sie es später nochmal." };
  if (!hatHaekchen(e ?? {})) return { ok: false, fehler: HAEKCHEN_FEHLT_SIE };
  if (await laufendesAbo(a.a.userId)) return { ok: false, fehler: "Ihr Kind hat Plus schon." };
  return kasseMitZeile({ userId: a.a.userId, zahler: "eltern", email: a.a.email, anfrageId: a.a.id, erfolgPfad: "/eltern/plus/danke", abbruchPfad: `/eltern/plus?t=${token}` });
}

/** Kundenportal für mich (eigenes Abo, selbst bezahlt) */
export async function kundenportalFuerMich(ich: Ich): Promise<UrlErgebnis> {
  if (!stripeKonfig().schluesselOk) return { ok: false, fehler: NICHT_EINGERICHTET };
  if (!versuchErlaubt(`kundenportal:${ich.id}`, 10, 15)) return { ok: false, fehler: "Zu viele Versuche. Bitte in ein paar Minuten nochmal." };
  const [z] = await db
    .select({ kunde: zahlungAbo.stripeKunde })
    .from(zahlungAbo)
    .where(and(eq(zahlungAbo.userId, ich.id), eq(zahlungAbo.zahler, "selbst"), isNotNull(zahlungAbo.stripeKunde), ne(zahlungAbo.status, "kasse")))
    .orderBy(desc(zahlungAbo.erstelltAm))
    .limit(1);
  if (!z?.kunde) return { ok: false, fehler: "Du hast kein Abo, das du selbst bezahlst." };
  try {
    return { ok: true, url: await kundenportalAnlegen(z.kunde, await seitenUrl("/konto/plan")) };
  } catch (e) {
    console.error("[zahlung] Kundenportal:", e);
    return { ok: false, fehler: "Die Abo-Verwaltung konnte gerade nicht geöffnet werden. Bitte versuch es später nochmal." };
  }
}

/** Kundenportal für Eltern über den Verwalten-Link aus der Bestätigungsmail (/eltern/plus/verwalten?t=…) */
export async function kundenportalFuerEltern(token: string): Promise<UrlErgebnis> {
  if (!(await ipBremse("elternPortal", 20, 15))) return { ok: false, fehler: "Zu viele Versuche. Bitte in ein paar Minuten nochmal." };
  if (!tokenOk(token)) return { ok: false, fehler: "Dieser Link gilt nicht." };
  if (!stripeKonfig().schluesselOk) return { ok: false, fehler: "Die Abo-Verwaltung ist gerade nicht erreichbar. Bitte versuchen Sie es später nochmal." };
  const [z] = await db.select({ kunde: zahlungAbo.stripeKunde }).from(zahlungAbo).where(eq(zahlungAbo.verwaltenTokenHash, tokenHash(token)));
  if (!z?.kunde) return { ok: false, fehler: "Dieser Link gilt nicht." };
  try {
    return { ok: true, url: await kundenportalAnlegen(z.kunde, await seitenUrl(`/eltern/plus/verwalten?t=${token}`)) };
  } catch (e) {
    console.error("[zahlung] Kundenportal (Eltern):", e);
    return { ok: false, fehler: "Die Abo-Verwaltung konnte gerade nicht geöffnet werden. Bitte versuchen Sie es später nochmal." };
  }
}

/** Admin → Pläne → Bezahlen */
export async function adminBezahlUebersicht(): Promise<AdminBezahlUebersicht> {
  const k = stripeKonfig();
  const [stufe, abos, ereignisse] = await Promise.all([
    schalterStufe("bezahlen"),
    db
      .select({ z: zahlungAbo, benutzername: user.displayUsername, username: user.username, name: user.name })
      .from(zahlungAbo)
      .innerJoin(user, eq(user.id, zahlungAbo.userId))
      .where(ne(zahlungAbo.status, "kasse"))
      .orderBy(desc(zahlungAbo.erstelltAm))
      .limit(200),
    db.select().from(zahlungEreignis).orderBy(desc(zahlungEreignis.am)).limit(30),
  ]);
  return {
    schalterStufe: stufe,
    schluessel: k.schluesselDa,
    testmodus: k.testmodus,
    webhookGeheimnis: Boolean(k.webhookGeheimnis),
    preisId: Boolean(k.preisId),
    managedPayments: k.managedPayments,
    abos: abos.map(({ z, benutzername, username, name }) => {
      const a = aboAnzeige(z);
      return { benutzername: benutzername || username || name, plan: a.plan, status: a.status, zahler: a.zahler, bis: a.bis, seit: heuteInWien(z.erstelltAm) };
    }),
    letzteEreignisse: ereignisse.map((e) => ({ art: e.art, am: e.am.toISOString(), ok: e.ok, text: e.text })),
  };
}

/** Zusätzlich (nicht im Vertrag): Hinweis für den Admin, warum Stripe nicht benutzt wird (z. B. echter Schlüssel ohne Freigabe) */
export function stripeSperre(): string {
  return stripeKonfig().sperre;
}
