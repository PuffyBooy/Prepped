import "server-only";
import { cache } from "react";
import { and, desc, eq, gte, inArray, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { lehrerFrage, mitschrift, stoffVorschlag, user, wunsch } from "@/lib/db/schema";
import { abhakenErlaubt, meineBlaetter } from "@/lib/abgaben";
import { offeneEinreichungen } from "@/lib/einreichungen";
import { kurseDerLehrkraft, kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { feedbackAntwortenFuer } from "@/lib/feedback";
import { meldungAntwortenFuer, meldungenUeberMich, meldungWas } from "@/lib/meldungen";
import { meineAnfragen } from "@/lib/gruppen-anfrage";
import { schalterAn } from "@/lib/schalter";
import { neueSchuelerThemenFuerKurse, schuelerStoffOffenAnzahl } from "@/lib/schueler-stoff-admin";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Postfach (Glocke oben): alles, was eine Person betrifft, an einem Ort.
 * Schüler: Mitteilungen ihrer Kurse, geklärte Fragen, erledigte Wünsche, angenommene Einreichungen, nahe Fristen.
 * Lehrkräfte: offene Fragen und Wünsche ihrer Kurse, Einreichungen, Antworten auf ihre Vorschläge, neue Lernseiten, die
 * Schüler:innen ihrer Kurse selbst gebaut haben (Selbst bauen, lib/schueler-stoff-admin.ts).
 * „Neu“ = jünger als der letzte Besuch des Postfachs. Fristen sind immer oben, zählen aber nicht als neu.
 */

export type PostfachArt = "mitteilung" | "antwort" | "frist" | "stoff" | "frage" | "wunsch" | "einreichung" | "vorschlag" | "einladung";
export type PostfachEintrag = { id: string; art: PostfachArt; titel: string; text: string; href: string; zeit: Date; neu: boolean };

export const POSTFACH_ARTEN: Record<PostfachArt, string> = {
  mitteilung: "Mitteilungen",
  antwort: "Antworten",
  frist: "Fristen",
  stoff: "Stoff",
  frage: "Fragen",
  wunsch: "Wünsche",
  einreichung: "Einreichungen",
  vorschlag: "Vorschläge",
  einladung: "Einladungen",
};

const TAGE = 30;
const seit = () => new Date(Date.now() - TAGE * 86_400_000);

async function gelesenBis(userId: string) {
  const [u] = await db.select({ t: user.postfachGelesenAm }).from(user).where(eq(user.id, userId));
  return u?.t ?? null;
}

export async function postfachGelesen(userId: string) {
  await db.update(user).set({ postfachGelesenAm: new Date() }).where(eq(user.id, userId));
}

/** pro Anfrage einmal (Glocke in der Kopfzeile und „Heute“ brauchen dasselbe; ich kommt aus dem gemerkten nutzerLesen) */
export const postfachLesen = cache(async (ich: AktuellerNutzer): Promise<PostfachEintrag[]> => {
  const [bis, rolleListe, feedback, meldungen, einladungen] = await Promise.all([
    gelesenBis(ich.id),
    ich.rolle === "mitglied" ? fuerSchueler(ich) : fuerLehrkraft(ich),
    feedbackAntworten(ich),
    meldungAntworten(ich),
    gruppenEinladungen(ich),
  ]);
  const liste = [...rolleListe, ...feedback, ...meldungen, ...einladungen];
  return liste
    .map((e) => ({ ...e, neu: e.art !== "frist" && (!bis || e.zeit > bis) }))
    .sort((a, b) => (a.art === "frist" ? 0 : 1) - (b.art === "frist" ? 0 : 1) || b.zeit.getTime() - a.zeit.getTime());
});

/** Zahl an der Glocke */
export async function postfachNeu(ich: AktuellerNutzer) {
  if (ich.ansichtVon) return 0;
  return (await postfachLesen(ich)).filter((e) => e.neu).length;
}

/** Etappe 8: offene Einladungen in Gruppen per Benutzername (Schalter „gruppe_einladen_name“) – annehmen auf /gruppen */
async function gruppenEinladungen(ich: AktuellerNutzer): Promise<Omit<PostfachEintrag, "neu">[]> {
  if (!(await schalterAn("gruppe_einladen_name", ich))) return [];
  const offen = await meineAnfragen(ich);
  return offen.map((a) => ({
    id: `ga${a.id}`,
    art: "einladung" as const,
    titel: `Einladung in die Gruppe ${a.gruppe}`,
    text: `${a.von ? `@${a.von} hat dich eingeladen.` : "Du bist eingeladen."} Annehmen oder ablehnen unter Gruppen.`,
    href: "/gruppen#anfragen",
    zeit: a.erstelltAm,
  }));
}

/** Etappe 3c: Antworten des Admins auf eigenes Feedback (alle Rollen) */
async function feedbackAntworten(ich: AktuellerNutzer): Promise<Omit<PostfachEintrag, "neu">[]> {
  const zeilen = await feedbackAntwortenFuer(ich.id, seit());
  return zeilen.map((f) => ({
    id: `fb${f.id}`,
    art: "antwort" as const,
    titel: "Antwort auf dein Feedback",
    text: `„${f.text.length > 140 ? `${f.text.slice(0, 140)} …` : f.text}“ – ${f.antwort}`,
    href: "/postfach?art=antwort",
    zeit: f.am ?? new Date(),
  }));
}

/** Etappe 4: Entscheidung des Admins zu eigenen Meldungen („Fehler melden“, lib/meldungen.ts) – mit Begründung */
async function meldungAntworten(ich: AktuellerNutzer): Promise<Omit<PostfachEintrag, "neu">[]> {
  const [zeilen, ueberMich] = await Promise.all([meldungAntwortenFuer(ich.id, seit()), meldungenUeberMich(ich.id, seit())]);
  return [
    ...zeilen.map((m) => ({
      id: `me${m.id}`,
      art: "antwort" as const,
      titel: "Antwort auf deine Meldung",
      text: [
        m.was && `Zu ${m.was}`,
        m.text && `„${m.text.length > 140 ? `${m.text.slice(0, 140)} …` : m.text}“`,
        m.entscheidung,
        m.antwort && `Begründung: ${m.antwort}`,
      ]
        .filter(Boolean)
        .join(" – "),
      href: "/postfach?art=antwort",
      zeit: m.am ?? new Date(),
    })),
    // Kinderschutz (DSA Art. 17): etwas von mir wurde nach einer Meldung entfernt – mit Begründung, ohne die meldende Person
    ...ueberMich.map((m) => ({
      id: `mu${m.id}`,
      art: "antwort" as const,
      titel: "Wir haben etwas von dir entfernt",
      text: [`Nach einer Meldung haben wir ${meldungWas(m)} geprüft und entfernt.`, m.antwort && `Begründung: ${m.antwort}`, "Findest du das falsch? Schreib uns über Kontakt."]
        .filter(Boolean)
        .join(" – "),
      href: "/kontakt",
      zeit: m.am ?? new Date(),
    })),
  ];
}

async function fuerSchueler(ich: AktuellerNutzer): Promise<Omit<PostfachEintrag, "neu">[]> {
  // die Abfragen, die die Kurse nicht brauchen, laufen gleich mit
  const kurseP = kurseDesSchuelers(ich.id);
  const [mitteilungen, fragen, wuensche, blaetter, angenommen] = await Promise.all([
    kurseP.then((kurse) =>
      mitteilungenLesen(
        kurse.map((k) => k.id),
        TAGE,
      ),
    ),
    db
      .select()
      .from(lehrerFrage)
      .where(and(eq(lehrerFrage.userId, ich.id), eq(lehrerFrage.status, "geklaert"), gte(lehrerFrage.geklaertAm, seit()))),
    db
      .select()
      .from(wunsch)
      // eigene Wünsche und Wünsche, bei denen die Person „Ich auch“ gedrückt hat (Hinweis „Wunsch ist live“ aus dem HQ, lib/hq/aktionen.ts)
      .where(
        and(
          or(eq(wunsch.userId, ich.id), sql`exists (select 1 from wunsch_stimme ws where ws.wunsch_id = ${wunsch.id} and ws.user_id = ${ich.id})`),
          eq(wunsch.status, "erledigt"),
          gte(wunsch.erledigtAm, seit()),
        ),
      ),
    meineBlaetter(ich.id),
    db
      .select()
      .from(mitschrift)
      .where(and(eq(mitschrift.userId, ich.id), inArray(mitschrift.status, ["verarbeitet", "abgelehnt"]), gte(mitschrift.geprueftAm, seit()))),
  ]);
  const kursName = new Map((await kurseP).map((k) => [k.id, k.anzeige]));
  const jetzt = Date.now();
  const fristen = blaetter.filter(
    (b) => b.blatt.frist && !b.stand.erfuellt && abhakenErlaubt(b.blatt) && b.blatt.frist.getTime() - jetzt < 3 * 86_400_000,
  );
  return [
    ...mitteilungen.map((m) => ({
      id: `m${m.id}`,
      art: "mitteilung" as const,
      titel: `${m.von} · ${kursName.get(m.kursId) ?? "Kurs"}`,
      text: m.text,
      href: "/kurse",
      zeit: m.erstelltAm,
    })),
    ...fragen.map((f) => ({
      id: `f${f.id}`,
      art: "antwort" as const,
      titel: "Deine Frage ist geklärt",
      text: f.text,
      href: "/fragen",
      zeit: f.geklaertAm ?? f.erstelltAm,
    })),
    ...wuensche.map((w) => ({
      id: `w${w.id}`,
      art: "antwort" as const,
      titel: w.userId === ich.id ? "Dein Wunsch ist erledigt" : "Ein Wunsch, den du unterstützt hast, ist umgesetzt",
      text: w.antwort ? `„${w.text}“ – ${w.antwort}` : w.text,
      href: "/wuensche",
      zeit: w.erledigtAm ?? w.erstelltAm,
    })),
    ...angenommen.map((a) => ({
      id: `e${a.id}`,
      art: "stoff" as const,
      titel: a.status === "verarbeitet" ? "Deine Mitschrift wurde angenommen" : "Deine Mitschrift wurde nicht angenommen",
      text: a.antwort || a.dateiname,
      href: "/mitschriften",
      zeit: a.geprueftAm ?? a.erstelltAm,
    })),
    ...fristen.map((b) => ({
      id: `b${b.blatt.id}`,
      art: "frist" as const,
      titel: `${b.blatt.titel} endet bald`,
      text: `${b.klasseName} · noch ${b.stand.noetig - b.stand.erledigt > 0 ? `${b.stand.noetig - b.stand.erledigt} Beispiele` : "abschließen"}`,
      href: `/abgaben/${b.blatt.id}`,
      zeit: b.blatt.frist!,
    })),
  ];
}

async function fuerLehrkraft(ich: AktuellerNutzer): Promise<Omit<PostfachEintrag, "neu">[]> {
  const kurseP = kurseDerLehrkraft(ich);
  const echt = (spalte: typeof lehrerFrage.userId | typeof wunsch.userId) =>
    ich.demo ? sql`exists (select 1 from "user" u where u.id = ${spalte} and u.demo_welt = ${ich.demo})` : sql`not exists (select 1 from "user" u where u.id = ${spalte} and u.demo_welt is not null)`;
  // Fragen, Wünsche und Schüler-Lernseiten brauchen die Kurse; Einreichungen und Vorschläge laufen gleich mit
  const [[fragen, wuensche], schuelerThemen, einreichungen, vorschlaege, schuelerStoffOffen] = await Promise.all([
    kurseP.then((kurse) => {
      const ids = kurse.map((k) => k.id);
      return Promise.all([
        ids.length
          ? db
              .select()
              .from(lehrerFrage)
              .where(and(inArray(lehrerFrage.kursId, ids), eq(lehrerFrage.status, "offen"), echt(lehrerFrage.userId)))
              .orderBy(desc(lehrerFrage.erstelltAm))
              .limit(50)
          : [],
        ids.length
          ? db
              .select()
              .from(wunsch)
              .where(and(inArray(wunsch.kursId, ids), eq(wunsch.status, "offen"), echt(wunsch.userId)))
              .orderBy(desc(wunsch.erstelltAm))
              .limit(50)
          : [],
      ]);
    }),
    // Selbst bauen: Lernseiten, die Schüler:innen dieser Kurse im Fach des Kurses nur für sich gebaut haben (Admin: siehe unten)
    ich.rolle === "lehrkraft"
      ? kurseP.then((kurse) =>
          neueSchuelerThemenFuerKurse(
            kurse.map((k) => k.id),
            seit(),
            ich.demo ?? null,
          ),
        )
      : [],
    offeneEinreichungen(ich),
    db
      .select()
      .from(stoffVorschlag)
      .where(and(eq(stoffVorschlag.vonId, ich.id), isNotNull(stoffVorschlag.erledigtAm), gte(stoffVorschlag.erledigtAm, seit()))),
    // Admin: eine Sammel-Zeile statt aller Themen (die Liste mit den Knöpfen ist unter Admin → Inhalte)
    ich.rolle === "admin" && !ich.demo ? schuelerStoffOffenAnzahl() : 0,
  ]);
  const kursName = new Map((await kurseP).map((k) => [k.id, k.anzeige]));
  return [
    ...fragen.map((f) => ({
      id: `f${f.id}`,
      art: "frage" as const,
      titel: `Frage · ${f.kursId ? (kursName.get(f.kursId) ?? "Kurs") : "allgemein"}`,
      text: f.text,
      href: "/unterricht/rueckmeldungen",
      zeit: f.erstelltAm,
    })),
    ...wuensche.map((w) => ({
      id: `w${w.id}`,
      art: "wunsch" as const,
      titel: `Wunsch · ${w.kursId ? (kursName.get(w.kursId) ?? "Kurs") : "allgemein"}`,
      text: w.text,
      href: "/unterricht/rueckmeldungen",
      zeit: w.erstelltAm,
    })),
    ...schuelerThemen.map((t) => ({
      id: `ss${t.themaId}`,
      art: "stoff" as const,
      titel: `Neue Lernseite von ${t.person} · ${kursName.get(t.kursId) ?? "Kurs"}`,
      text: t.wofuer ? `${t.titel} – ${t.wofuer}` : t.titel,
      href: `/${t.themaId}`,
      zeit: t.zeit,
    })),
    ...(schuelerStoffOffen > 0
      ? [
          {
            id: "schueler-stoff",
            art: "stoff" as const,
            titel: schuelerStoffOffen === 1 ? "1 Lernseite von Schüler:innen" : `${schuelerStoffOffen} Lernseiten von Schüler:innen`,
            text: "Selbst gebaut, bisher nur für die Person sichtbar – für alle oder die Klasse freigeben oder löschen.",
            href: "/admin/schueler-stoff",
            zeit: new Date(),
          },
        ]
      : []),
    ...(einreichungen > 0
      ? [
          {
            id: "einreichungen",
            art: "einreichung" as const,
            titel: einreichungen === 1 ? "1 Einreichung wartet" : `${einreichungen} Einreichungen warten`,
            text: "Mitschriften von Schülern – annehmen oder ablehnen.",
            href: "/unterricht/einreichungen",
            zeit: new Date(),
          },
        ]
      : []),
    ...vorschlaege.map((v) => ({
      id: `v${v.id}`,
      art: "vorschlag" as const,
      titel: v.status === "angenommen" ? "Dein Vorschlag gilt jetzt für alle" : "Dein Vorschlag wurde nicht übernommen",
      text: v.antwort || v.text || v.themaId,
      href: "/unterricht/stoff",
      zeit: v.erledigtAm!,
    })),
  ];
}
