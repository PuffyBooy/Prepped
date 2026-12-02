import "server-only";
import { and, count, desc, eq, gte, inArray, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, meldung, stoffBau, stoffSeite, themaInfo, themaSichtbarkeit, user } from "@/lib/db/schema";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailBauen, type MailInhalt } from "@/lib/mail-vorlagen";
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
};

export const MELDUNG_STATUS = ["neu", "ausgeblendet", "erledigt", "abgelehnt"] as const;
export type MeldungStatus = (typeof MELDUNG_STATUS)[number];
export const STATUS_TEXT: Record<MeldungStatus, string> = { neu: "Neu", ausgeblendet: "Ausgeblendet", erledigt: "Erledigt", abgelehnt: "Abgelehnt" };

/** Was die Person im Postfach über die Entscheidung liest */
const ENTSCHEIDUNG_TEXT: Record<Exclude<MeldungStatus, "neu">, string> = {
  ausgeblendet: "Wir haben die Seite ausgeblendet.",
  erledigt: "Wir haben es uns angesehen und korrigiert.",
  abgelehnt: "Wir haben es uns angesehen und lassen die Seite so.",
};

export const TEXT_MAX = 1000;
export const ANTWORT_MAX = 2000;
export const PRO_STUNDE = 5;
export const PRO_TAG = 20;

export function istMeldeGrund(g: string): g is MeldeGrund {
  return (MELDE_GRUENDE as readonly string[]).includes(g);
}

/** Für die Lernseite: von der KI erstellt? Gehört der Stoff einer Gruppe? */
export async function themaKiInfo(themaId: string): Promise<{ ki: boolean; klasseId: number | null }> {
  const [i] = await db.select({ ki: themaInfo.ki, klasseId: themaInfo.klasseId }).from(themaInfo).where(eq(themaInfo.themaId, themaId));
  return { ki: i?.ki ?? false, klasseId: i?.klasseId ?? null };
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
  grund: MeldeGrund | "vorpruefung";
  text: string;
  pfad: string;
  klasseId?: number | null;
  stoffBauId?: number | null;
  quelle?: "person" | "vorpruefung";
}) {
  const klasseId = d.klasseId !== undefined ? d.klasseId : (await themaKiInfo(d.themaId)).klasseId;
  const [z] = await db
    .insert(meldung)
    .values({
      userId: d.userId,
      themaId: d.themaId.slice(0, 200),
      seiteId: d.seiteId,
      klasseId,
      stoffBauId: d.stoffBauId ?? null,
      grund: d.grund,
      quelle: d.quelle ?? "person",
      text: d.text.trim().slice(0, TEXT_MAX),
      pfad: d.pfad.slice(0, 300),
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
      })
      .from(meldung)
      .leftJoin(user, eq(user.id, meldung.userId))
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

export function mailMeldungAntwort(d: { name: string; text: string; entscheidung: string; antwort: string; url: string }): MailInhalt {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  return mailBauen({
    betreff: "Antwort auf deine Meldung",
    vorschau: d.antwort.slice(0, 120),
    ueberzeile: "Fehler melden",
    titel: "Danke für deine Meldung!",
    absaetze: [`Hallo ${d.name},`, ...(kurz ? [`du hast uns geschrieben:\n„${kurz}“`] : []), d.entscheidung, `Begründung:\n${d.antwort}`],
    knopf: ["Zu meinem Postfach", d.url],
    grund: "Du bekommst diese Mail, weil du in Prepped einen Fehler gemeldet hast.",
  });
}

/**
 * Entscheidung speichern: Status, Begründung (optional), wer und wann. Mit Begründung bekommt die Person eine Mail
 * (wenn echte Adresse); im Postfach steht die Entscheidung immer. Gibt zurück, ob eine Mail rausging.
 */
export async function meldungEntscheiden(
  id: number,
  status: Exclude<MeldungStatus, "neu">,
  antwort: string,
  vonId: string,
): Promise<{ mail: boolean; userId: string | null; themaId: string; seiteId: number | null; klasseId: number | null } | null> {
  const m = await meldungZuId(id);
  if (!m) return null;
  const text = antwort.trim().slice(0, ANTWORT_MAX);
  await db.update(meldung).set({ status, antwort: text, bearbeitetAm: new Date(), bearbeitetVon: vonId }).where(eq(meldung.id, id));
  let mail = false;
  if (m.userId && text) {
    const [u] = await db
      .select({ email: user.email, demo: user.demoWelt, vorname: user.vorname, benutzername: user.displayUsername, username: user.username })
      .from(user)
      .where(eq(user.id, m.userId));
    if (u && !u.demo && u.email && !istPlatzhalterEmail(u.email)) {
      mail = await mailEinreihen(
        u.email,
        mailMeldungAntwort({
          name: u.vorname || u.benutzername || u.username || "",
          text: m.text,
          entscheidung: ENTSCHEIDUNG_TEXT[status],
          antwort: text,
          url: await seitenUrl("/postfach"),
        }),
        "meldung",
      );
    }
  }
  return { mail, userId: m.userId, themaId: m.themaId, seiteId: m.seiteId, klasseId: m.klasseId };
}

/** Wieder auf „neu“ (z. B. aus Versehen erledigt) – die Begründung bleibt stehen */
export async function meldungWiederOeffnen(id: number) {
  await db.update(meldung).set({ status: "neu" }).where(eq(meldung.id, id));
}

/** Für das Postfach der Person: Entscheidungen zu eigenen Meldungen der letzten Tage */
export async function meldungAntwortenFuer(userId: string, seit: Date) {
  const zeilen = await db
    .select({ id: meldung.id, text: meldung.text, grund: meldung.grund, status: meldung.status, antwort: meldung.antwort, am: meldung.bearbeitetAm, pfad: meldung.pfad })
    .from(meldung)
    .where(and(eq(meldung.userId, userId), eq(meldung.quelle, "person"), ne(meldung.status, "neu"), gte(meldung.bearbeitetAm, seit)))
    .orderBy(desc(meldung.bearbeitetAm))
    .limit(20);
  return zeilen.map((z) => ({
    ...z,
    entscheidung: ENTSCHEIDUNG_TEXT[z.status as Exclude<MeldungStatus, "neu">] ?? "",
  }));
}
