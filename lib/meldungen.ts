import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, count, desc, eq, gte, inArray, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { gruppenAnfrage, klasse, klassenMitglied, lehrerFrage, meldung, mitschrift, stoffBau, stoffSeite, themaInfo, themaSichtbarkeit, user } from "@/lib/db/schema";
import { gemeinsamDabei, hatBlockiert } from "@/lib/blockieren";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mitKennzeichen } from "@/lib/kennzeichen";
import { mailMeldungAntwort, mailMeldungEntscheidung } from "@/lib/mail-vorlagen";
import { anzeigeNameSql } from "@/lib/nutzer-suche";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { seiteEinstellungen } from "@/lib/stoff";

/**
 * Etappe 4: „Fehler melden“. Auf jeder Lernseite (app/[fach]/[thema]/[bereich], hinter dem Schalter fehler_melden) kann
 * eine angemeldete Person einen Fehler melden: Grund aus einer festen Liste und ein kurzer Text. Mit gespeichert werden
 * Thema, Seite (bei Baukasten-Seiten), Pfad und – wenn der Stoff einer Gruppe gehört – die Gruppe (thema_info.klasse_id).
 * Die Vorprüfung des Schüler-Uploads legt eigene Meldungen an (quelle „vorpruefung“, grund „vorpruefung“, stoff_bau_id).
 *
 * Warteschlange: Admin → Postfach → Meldungen (app/admin/meldungen). Der Admin kann die Seite mit einem Klick ausblenden,
 * die Meldung erledigen oder ablehnen – jeweils mit Begründung (DSA: die meldende Person erfährt die Entscheidung).
 * Die Entscheidung steht im Postfach der Person; mit Begründung geht sie auch per Mail (wenn echte Adresse).
 *
 * Grenze gegen Spam: höchstens PRO_STUNDE Meldungen pro Person und Stunde, PRO_TAG pro Tag.
 *
 * Kinderschutz (DSA Art. 16/17, Schalter „melden“): Melden auch von Personen, Gruppen und Gruppeninhalten (Dateien,
 * Fragen, Einladungen) – art, ziel_user_id (betroffene Person), objekt_id, objekt_text (was zu sehen war). Der Server
 * prüft, dass die meldende Person das Gemeldete wirklich sehen kann (meldeZielLesen). Entscheidung im selben Postfach:
 * „Entfernen“ nimmt Dateien aus der Gruppe, löscht Fragen und zieht Einladungen zurück; bei Personen und Gruppen handelt
 * der Admin auf deren Seite (sperren, löschen) und hält die Entscheidung hier fest. Die meldende Person erfährt die
 * Entscheidung (Postfach, mit Begründung auch per Mail); bei Entfernung auch die betroffene Person – ohne zu erfahren,
 * wer gemeldet hat.
 */

/** Gründe, die eine Person wählen kann (die Vorprüfung setzt „vorpruefung“ selbst) */
export const MELDE_GRUENDE = ["falsch", "unpassend", "urheberrecht", "anderes"] as const;
export type MeldeGrund = (typeof MELDE_GRUENDE)[number];
export const GRUND_TEXT: Record<string, string> = {
  falsch: "Inhalt ist falsch",
  unpassend: "Unpassend oder verletzend",
  urheberrecht: "Urheberrecht verletzt",
  anderes: "Etwas anderes",
  vorpruefung: "Vorprüfung",
  belaestigung: "Belästigung oder Mobbing",
  unangemessen: "Unangemessene Inhalte",
  spam: "Spam",
};

/** Kinderschutz: was man außer Lernseiten melden kann */
export const MELDE_ARTEN = ["person", "gruppe", "datei", "frage", "einladung"] as const;
export type MeldeArt = (typeof MELDE_ARTEN)[number];
export const ART_TEXT: Record<string, string> = { seite: "Lernseite", person: "Person", gruppe: "Gruppe", datei: "Datei in einer Gruppe", frage: "Frage in einer Gruppe", einladung: "Einladung" };
/** Gründe beim Melden von Personen und Gruppeninhalten */
export const KONTAKT_GRUENDE = ["belaestigung", "unangemessen", "spam", "urheberrecht", "anderes"] as const;
export type KontaktGrund = (typeof KONTAKT_GRUENDE)[number];

export function istMeldeArt(a: string): a is MeldeArt {
  return (MELDE_ARTEN as readonly string[]).includes(a);
}
export function istKontaktGrund(g: string): g is KontaktGrund {
  return (KONTAKT_GRUENDE as readonly string[]).includes(g);
}

export const MELDUNG_STATUS = ["neu", "ausgeblendet", "erledigt", "abgelehnt"] as const;
export type MeldungStatus = (typeof MELDUNG_STATUS)[number];
export const STATUS_TEXT: Record<MeldungStatus, string> = { neu: "Neu", ausgeblendet: "Ausgeblendet", erledigt: "Erledigt", abgelehnt: "Abgelehnt" };

/** Was die Person im Postfach über die Entscheidung liest */
const ENTSCHEIDUNG_TEXT: Record<Exclude<MeldungStatus, "neu">, string> = {
  ausgeblendet: "Wir haben die Seite ausgeblendet.",
  erledigt: "Wir haben es uns angesehen und korrigiert.",
  abgelehnt: "Wir haben es uns angesehen und lassen die Seite so.",
};
/** … bei Meldungen zu Personen, Gruppen und Gruppeninhalten */
const ENTSCHEIDUNG_KONTAKT: Record<Exclude<MeldungStatus, "neu">, string> = {
  ausgeblendet: "Wir haben es geprüft und entfernt.",
  erledigt: "Wir haben es geprüft und uns darum gekümmert.",
  abgelehnt: "Wir haben es geprüft und nichts entfernt.",
};

export const TEXT_MAX = 1000;
export const ANTWORT_MAX = 2000;
export const PRO_STUNDE = 5;
export const PRO_TAG = 20;

export function istMeldeGrund(g: string): g is MeldeGrund {
  return (MELDE_GRUENDE as readonly string[]).includes(g);
}

/** Für die Lernseite: von der KI erstellt? Gehört der Stoff einer Gruppe? */
export async function themaKiInfo(themaId: string): Promise<{ ki: boolean; klasseId: number | null; selbstGeteilt: boolean }> {
  const [i] = await db
    .select({ ki: themaInfo.ki, klasseId: themaInfo.klasseId, selbstGeteiltAm: themaInfo.selbstGeteiltAm })
    .from(themaInfo)
    .where(eq(themaInfo.themaId, themaId));
  // selbstGeteilt: Schalter „klasse_teilen“ – eine Schülerin/ein Schüler hat das Thema selbst mit der Klasse geteilt
  return { ki: i?.ki ?? false, klasseId: i?.klasseId ?? null, selbstGeteilt: Boolean(i?.selbstGeteiltAm) };
}

/** null = darf melden, sonst der Grund, warum gerade nicht */
export async function meldeGrenze(userId: string): Promise<string | null> {
  const [z] = await db
    .select({
      stunde: sql<number>`count(*) filter (where ${meldung.erstelltAm} >= now() - interval '1 hour')::int`,
      tag: sql<number>`count(*) filter (where ${meldung.erstelltAm} >= now() - interval '1 day')::int`,
    })
    .from(meldung)
    .where(and(eq(meldung.userId, userId), gte(meldung.erstelltAm, sql`now() - interval '1 day'`)));
  if ((z?.stunde ?? 0) >= PRO_STUNDE) return `Du hast in der letzten Stunde schon ${PRO_STUNDE} Meldungen geschickt. Bitte versuch es später nochmal.`;
  if ((z?.tag ?? 0) >= PRO_TAG) return `Du hast heute schon ${PRO_TAG} Meldungen geschickt. Bitte versuch es morgen nochmal.`;
  return null;
}

export async function meldungAnlegen(d: {
  userId: string | null;
  themaId: string;
  seiteId: number | null;
  grund: MeldeGrund | KontaktGrund | "vorpruefung";
  text: string;
  pfad: string;
  klasseId?: number | null;
  stoffBauId?: number | null;
  quelle?: "person" | "vorpruefung";
  /** „Bild melden“: das gemeldete Webbild */
  materialId?: number | null;
  art?: "seite" | MeldeArt;
  zielUserId?: string | null;
  objektId?: number | null;
  objektText?: string;
}) {
  const klasseId = d.klasseId !== undefined ? d.klasseId : d.themaId ? (await themaKiInfo(d.themaId)).klasseId : null;
  const [z] = await db
    .insert(meldung)
    .values({
      userId: d.userId,
      themaId: d.themaId.slice(0, 200),
      seiteId: d.seiteId,
      klasseId,
      stoffBauId: d.stoffBauId ?? null,
      materialId: d.materialId ?? null,
      grund: d.grund,
      quelle: d.quelle ?? "person",
      text: d.text.trim().slice(0, TEXT_MAX),
      pfad: d.pfad.slice(0, 300),
      art: d.art ?? "seite",
      zielUserId: d.zielUserId ?? null,
      objektId: d.objektId ?? null,
      objektText: (d.objektText ?? "").slice(0, 2000),
    })
    .returning({ id: meldung.id });
  return z;
}

/** Offene (neue) Meldungen – ohne Demo-Accounts; dieselbe Bedingung wie in lib/admin-uebersicht.ts */
export async function meldungenOffenAnzahl() {
  const [z] = await db
    .select({ n: count() })
    .from(meldung)
    .where(and(eq(meldung.status, "neu"), sql`not exists (select 1 from "user" u where u.id = ${meldung.userId} and u.demo_welt is not null)`));
  return z?.n ?? 0;
}

export const PRO_SEITE = 50;

/** die betroffene Person einer Meldung (zweiter Bezug auf „user“) */
const betroffen = alias(user, "betroffen");

/** Liste für den Admin, neueste zuerst; dazu Zähler je Status */
export async function meldungenLesen({ status, seite = 0 }: { status?: string; seite?: number }) {
  const st = (MELDUNG_STATUS as readonly string[]).includes(status ?? "") ? (status as MeldungStatus) : null;
  const ohneDemo = sql`not exists (select 1 from "user" u where u.id = ${meldung.userId} and u.demo_welt is not null)`;
  const bed: SQL | undefined = and(st ? eq(meldung.status, st) : undefined, ohneDemo);
  const [zeilen, jeStatus] = await Promise.all([
    db
      .select({
        id: meldung.id,
        userId: meldung.userId,
        themaId: meldung.themaId,
        seiteId: meldung.seiteId,
        klasseId: meldung.klasseId,
        stoffBauId: meldung.stoffBauId,
        materialId: meldung.materialId,
        grund: meldung.grund,
        quelle: meldung.quelle,
        text: meldung.text,
        pfad: meldung.pfad,
        status: meldung.status,
        antwort: meldung.antwort,
        bearbeitetAm: meldung.bearbeitetAm,
        erstelltAm: meldung.erstelltAm,
        name: anzeigeNameSql,
        nummer: user.nummer,
        rolle: user.role,
        email: user.email,
        seiteTitel: stoffSeite.titel,
        seiteSichtbar: stoffSeite.sichtbar,
        gruppe: klasse.name,
        art: meldung.art,
        objektId: meldung.objektId,
        objektText: meldung.objektText,
        zielUserId: meldung.zielUserId,
        zielName: sql<string | null>`coalesce(nullif(trim(${betroffen.vorname} || ' ' || ${betroffen.nachname}), ''), ${betroffen.displayUsername}, ${betroffen.username})`,
        zielNummer: betroffen.nummer,
        zielUnter14: sql<boolean>`coalesce(${betroffen.role} = 'mitglied' and ${betroffen.mind14} is not true, false)`,
      })
      .from(meldung)
      .leftJoin(user, eq(user.id, meldung.userId))
      .leftJoin(betroffen, eq(betroffen.id, meldung.zielUserId))
      .leftJoin(stoffSeite, eq(stoffSeite.id, meldung.seiteId))
      .leftJoin(klasse, eq(klasse.id, meldung.klasseId))
      .where(bed)
      .orderBy(desc(meldung.erstelltAm), desc(meldung.id))
      .limit(PRO_SEITE + 1)
      .offset(Math.max(0, seite) * PRO_SEITE),
    db.select({ status: meldung.status, n: count() }).from(meldung).where(ohneDemo).groupBy(meldung.status),
  ]);
  const zahlen: Record<MeldungStatus | "alle", number> = { neu: 0, ausgeblendet: 0, erledigt: 0, abgelehnt: 0, alle: 0 };
  for (const s of jeStatus) {
    if ((MELDUNG_STATUS as readonly string[]).includes(s.status)) zahlen[s.status as MeldungStatus] = s.n;
    zahlen.alle += s.n;
  }
  // Stapel der Vorprüfung (Schüler-Upload): Status und Ergebnis kurz dazu
  const bauIds = [...new Set(zeilen.map((z) => z.stoffBauId).filter((x): x is number => x !== null))];
  const stapel = bauIds.length
    ? await db.select({ id: stoffBau.id, status: stoffBau.status, vorpruefung: stoffBau.vorpruefung, erstelltAm: stoffBau.erstelltAm }).from(stoffBau).where(inArray(stoffBau.id, bauIds))
    : [];
  const stapelZu = new Map(stapel.map((s) => [s.id, { status: s.status, grund: vorpruefGrund(s.vorpruefung), erstelltAm: s.erstelltAm }]));
  return {
    eintraege: zeilen.slice(0, PRO_SEITE).map((z) => ({
      ...z,
      email: z.email && !istPlatzhalterEmail(z.email) ? z.email : null,
      stapel: z.stoffBauId ? (stapelZu.get(z.stoffBauId) ?? null) : null,
    })),
    mehr: zeilen.length > PRO_SEITE,
    zahlen,
  };
}

/** Grund der Vorprüfung aus stoff_bau.vorpruefung ({ ok, unsicher, grund, dateien }) */
function vorpruefGrund(v: unknown): string {
  if (v && typeof v === "object" && "grund" in v && typeof (v as { grund: unknown }).grund === "string") return (v as { grund: string }).grund.slice(0, 500);
  return "";
}

export async function meldungZuId(id: number) {
  const [z] = await db.select().from(meldung).where(eq(meldung.id, id));
  return z ?? null;
}

/**
 * Seite unsichtbar machen (ohne Seite: das ganze Thema). Ein Admin-Schalter für genau diese Seite (thema_sichtbarkeit)
 * würde das überstimmen – deshalb fällt er weg. Gibt zurück, was ausgeblendet wurde.
 */
export async function meldungInhaltAusblenden(m: { themaId: string; seiteId: number | null }): Promise<"seite" | "thema"> {
  if (m.seiteId) {
    const [s] = await db.select({ id: stoffSeite.id, themaId: stoffSeite.themaId, slug: stoffSeite.slug }).from(stoffSeite).where(eq(stoffSeite.id, m.seiteId));
    if (s) {
      await seiteEinstellungen(s.id, { sichtbar: false });
      await db.delete(themaSichtbarkeit).where(and(eq(themaSichtbarkeit.themaId, `${s.themaId}/${s.slug}`), eq(themaSichtbarkeit.sichtbar, true)));
      return "seite";
    }
  }
  await db
    .insert(themaSichtbarkeit)
    .values({ themaId: m.themaId, sichtbar: false })
    .onConflictDoUpdate({ target: themaSichtbarkeit.themaId, set: { sichtbar: false, aktualisiertAm: new Date() } });
  return "thema";
}

/** Mail an eine Person (nur echte Adresse, nicht Demo). Gibt zurück, ob sie eingereiht wurde. */
async function mailAn(userId: string, bauen: (name: string, url: string) => Parameters<typeof mailEinreihen>[1], kampagne: string): Promise<boolean> {
  const [u] = await db
    .select({ email: user.email, demo: user.demoWelt, vorname: user.vorname, benutzername: user.displayUsername, username: user.username })
    .from(user)
    .where(eq(user.id, userId));
  if (!u || u.demo || !u.email || istPlatzhalterEmail(u.email)) return false;
  const url = mitKennzeichen(await seitenUrl("/postfach"), { quelle: "email", medium: "benachrichtigung", kampagne });
  return mailEinreihen(u.email, bauen(u.vorname || u.benutzername || u.username || "", url), "meldung");
}

/** Kurz, worum es bei einer Meldung ging (für Mail und Postfach), ohne die meldende Person zu nennen */
export function meldungWas(m: { art: string; objektText: string }): string {
  const t = m.objektText.length > 80 ? `${m.objektText.slice(0, 80)} …` : m.objektText;
  if (m.art === "datei") return `die Datei „${t}“`;
  if (m.art === "frage") return `die Frage „${t}“`;
  if (m.art === "einladung") return `die Einladung ${t}`;
  if (m.art === "gruppe") return `die Gruppe „${t}“`;
  if (m.art === "person") return `das Profil ${t}`;
  return t || "die Lernseite";
}

/**
 * Entscheidung speichern: Status, Begründung (optional), wer und wann. Mit Begründung bekommt die meldende Person eine
 * Mail (wenn echte Adresse); im Postfach steht die Entscheidung immer. Bei Personen, Gruppen und Gruppeninhalten mit
 * „entfernt“ (Status ausgeblendet) bekommt auch die betroffene Person Bescheid (Postfach und Mail, DSA Art. 17).
 */
export async function meldungEntscheiden(
  id: number,
  status: Exclude<MeldungStatus, "neu">,
  antwort: string,
  vonId: string | null,
): Promise<{ mail: boolean; mailBetroffen: boolean; userId: string | null; themaId: string; seiteId: number | null; klasseId: number | null } | null> {
  const m = await meldungZuId(id);
  if (!m) return null;
  const text = antwort.trim().slice(0, ANTWORT_MAX);
  await db.update(meldung).set({ status, antwort: text, bearbeitetAm: new Date(), bearbeitetVon: vonId }).where(eq(meldung.id, id));
  let mail = false;
  let mailBetroffen = false;
  if (m.art === "seite") {
    if (m.userId && text)
      mail = await mailAn(m.userId, (name, url) => mailMeldungAntwort({ name, text: m.text, status, antwort: text, url }), "meldung_antwort");
  } else {
    const was = meldungWas(m);
    if (m.userId && text) mail = await mailAn(m.userId, (name, url) => mailMeldungEntscheidung({ name, rolle: "meldend", was, status, antwort: text, url }), "meldung_antwort");
    if (status === "ausgeblendet" && m.zielUserId && m.zielUserId !== m.userId)
      mailBetroffen = await mailAn(m.zielUserId, (name, url) => mailMeldungEntscheidung({ name, rolle: "betroffen", was, status, antwort: text, url }), "meldung_entfernt");
  }
  return { mail, mailBetroffen, userId: m.userId, themaId: m.themaId, seiteId: m.seiteId, klasseId: m.klasseId };
}

/** Wieder auf „neu“ (z. B. aus Versehen erledigt) – die Begründung bleibt stehen */
export async function meldungWiederOeffnen(id: number) {
  await db.update(meldung).set({ status: "neu" }).where(eq(meldung.id, id));
}

/** Für das Postfach der Person: Entscheidungen zu eigenen Meldungen der letzten Tage */
export async function meldungAntwortenFuer(userId: string, seit: Date) {
  const zeilen = await db
    .select({ id: meldung.id, text: meldung.text, grund: meldung.grund, status: meldung.status, antwort: meldung.antwort, am: meldung.bearbeitetAm, pfad: meldung.pfad, art: meldung.art, objektText: meldung.objektText })
    .from(meldung)
    .where(and(eq(meldung.userId, userId), eq(meldung.quelle, "person"), ne(meldung.status, "neu"), gte(meldung.bearbeitetAm, seit)))
    .orderBy(desc(meldung.bearbeitetAm))
    .limit(20);
  return zeilen.map((z) => ({
    ...z,
    was: z.art === "seite" ? null : meldungWas(z),
    entscheidung: (z.art === "seite" ? ENTSCHEIDUNG_TEXT : ENTSCHEIDUNG_KONTAKT)[z.status as Exclude<MeldungStatus, "neu">] ?? "",
  }));
}

/** Für das Postfach der betroffenen Person: was nach einer Meldung entfernt wurde (ohne die meldende Person) */
export async function meldungenUeberMich(userId: string, seit: Date) {
  return db
    .select({ id: meldung.id, art: meldung.art, objektText: meldung.objektText, antwort: meldung.antwort, am: meldung.bearbeitetAm })
    .from(meldung)
    .where(and(eq(meldung.zielUserId, userId), ne(meldung.art, "seite"), eq(meldung.status, "ausgeblendet"), gte(meldung.bearbeitetAm, seit)))
    .orderBy(desc(meldung.bearbeitetAm))
    .limit(20);
}

export type MeldeZiel = { zielUserId: string | null; klasseId: number | null; objektId: number | null; objektText: string; pfad: string };

/** Mitglied in der Klasse/Gruppe? */
async function mitgliedIn(klasseId: number, userId: string) {
  const [z] = await db.select({ r: klassenMitglied.rolle }).from(klassenMitglied).where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
  return Boolean(z);
}

const benutzernameSql = sql<string>`coalesce(${user.displayUsername}, ${user.username}, '')`;

/**
 * Was gemeldet werden soll – nur, wenn die meldende Person es sehen kann (sonst null = „gibt es nicht“):
 *   person    ziel = user.id: gemeinsame Klasse/Gruppe, eine Einladung von ihr an mich oder von mir blockiert
 *   gruppe    ziel = klasse.id: Mitglied oder eingeladen
 *   datei     ziel = mitschrift.id in einer Gruppe, in der ich bin
 *   frage     ziel = lehrer_frage.id in einer Gruppe, in der ich bin
 *   einladung ziel = gruppen_anfrage.id an mich
 */
export async function meldeZielLesen(ich: { id: string; demo: number | null }, art: MeldeArt, ziel: string): Promise<MeldeZiel | null> {
  const nr = /^\d{1,9}$/.test(ziel) ? Number(ziel) : null;
  if (art === "person") {
    if (ziel === ich.id) return null;
    const [u] = await db
      .select({ id: user.id, benutzername: benutzernameSql, vorname: user.vorname, nachname: user.nachname, demo: user.demoWelt })
      .from(user)
      .where(eq(user.id, ziel.slice(0, 100)));
    if (!u || (u.demo ?? null) !== (ich.demo ?? null)) return null;
    const [einladung] = await db
      .select({ id: gruppenAnfrage.id })
      .from(gruppenAnfrage)
      .where(and(eq(gruppenAnfrage.userId, ich.id), eq(gruppenAnfrage.vonId, u.id)))
      .limit(1);
    // „Gemeinsam lernen“: wer mit mir in einem Lernraum war (oder angeklopft hat), lässt sich auch melden
    if (!einladung && !(await gemeinsamDabei(ich.id, u.id)) && !(await hatBlockiert(ich.id, u.id)) && !(await (await import("@/lib/lernraum")).gemeinsamImRaum(ich.id, u.id))) return null;
    const name = [u.vorname, u.nachname].filter(Boolean).join(" ");
    return { zielUserId: u.id, klasseId: null, objektId: null, objektText: `@${u.benutzername}${name ? ` (${name})` : ""}`, pfad: `/@${u.benutzername}` };
  }
  if (nr === null) return null;
  if (art === "gruppe") {
    const [g] = await db.select({ id: klasse.id, name: klasse.name, demo: klasse.demoWelt, besitzer: klasse.besitzerId }).from(klasse).where(eq(klasse.id, nr));
    if (!g || (g.demo ?? null) !== (ich.demo ?? null)) return null;
    const [eingeladen] = await db.select({ id: gruppenAnfrage.id }).from(gruppenAnfrage).where(and(eq(gruppenAnfrage.klasseId, g.id), eq(gruppenAnfrage.userId, ich.id))).limit(1);
    if (!eingeladen && !(await mitgliedIn(g.id, ich.id))) return null;
    return { zielUserId: g.besitzer ?? null, klasseId: g.id, objektId: g.id, objektText: g.name, pfad: `/gruppen/${g.id}` };
  }
  if (art === "datei") {
    const [d] = await alsSystem(() => db.select({ id: mitschrift.id, userId: mitschrift.userId, klasseId: mitschrift.klasseId, dateiname: mitschrift.dateiname }).from(mitschrift).where(eq(mitschrift.id, nr)));
    if (!d?.klasseId || !(await mitgliedIn(d.klasseId, ich.id)) || d.userId === ich.id) return null;
    return { zielUserId: d.userId, klasseId: d.klasseId, objektId: d.id, objektText: d.dateiname, pfad: `/gruppen/${d.klasseId}#dateien` };
  }
  if (art === "frage") {
    const [f] = await db.select({ id: lehrerFrage.id, userId: lehrerFrage.userId, klasseId: lehrerFrage.klasseId, text: lehrerFrage.text }).from(lehrerFrage).where(eq(lehrerFrage.id, nr));
    if (!f?.klasseId || !(await mitgliedIn(f.klasseId, ich.id)) || f.userId === ich.id) return null;
    return { zielUserId: f.userId, klasseId: f.klasseId, objektId: f.id, objektText: f.text, pfad: `/fragen?gruppe=${f.klasseId}` };
  }
  const [a] = await db
    .select({ id: gruppenAnfrage.id, userId: gruppenAnfrage.userId, vonId: gruppenAnfrage.vonId, klasseId: gruppenAnfrage.klasseId, gruppe: klasse.name })
    .from(gruppenAnfrage)
    .innerJoin(klasse, eq(klasse.id, gruppenAnfrage.klasseId))
    .where(eq(gruppenAnfrage.id, nr));
  if (!a || a.userId !== ich.id) return null;
  const [von] = a.vonId ? await db.select({ n: benutzernameSql }).from(user).where(eq(user.id, a.vonId)) : [];
  return { zielUserId: a.vonId, klasseId: a.klasseId, objektId: a.id, objektText: `in die Gruppe „${a.gruppe}“${von ? ` von @${von.n}` : ""}`, pfad: "/gruppen#anfragen" };
}

/**
 * „Entfernen“ für Gruppeninhalte: Datei aus der Gruppe nehmen (bleibt bei der Person selbst), Frage löschen, Einladung
 * zurückziehen. Personen und Gruppen: nichts automatisch (der Admin sperrt bzw. löscht auf deren Seite). Gibt einen
 * kurzen Text fürs Protokoll zurück.
 */
export async function meldungInhaltEntfernen(m: { art: string; objektId: number | null }): Promise<string> {
  if (!m.objektId) return "";
  const id = m.objektId;
  if (m.art === "datei") {
    await alsSystem(() => db.update(mitschrift).set({ klasseId: null }).where(eq(mitschrift.id, id)));
    return `Datei #${id} aus der Gruppe genommen`;
  }
  if (m.art === "frage") {
    await db.delete(lehrerFrage).where(eq(lehrerFrage.id, id));
    return `Frage #${id} gelöscht`;
  }
  if (m.art === "einladung") {
    await db.update(gruppenAnfrage).set({ status: "zurueckgezogen", beantwortetAm: new Date() }).where(and(eq(gruppenAnfrage.id, id), eq(gruppenAnfrage.status, "offen")));
    return `Einladung #${id} zurückgezogen`;
  }
  return "";
}
