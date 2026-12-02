import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { funktionSchalter, schulMitglied, user } from "@/lib/db/schema";

/**
 * Feature-Schalter (Etappe 3c): Wer sieht eine neue Funktion?
 *   aus    – niemand (auch der Admin nicht, außer zum Ausprobieren über „nur Tester“)
 *   tester – nur die Tester-Gruppe (und der Admin)
 *   schule – eine Schule (ihre Mitglieder), dazu Tester und Admin
 *   alle   – alle (Funktion noch mit „Beta“-Abzeichen)
 *   fertig – dauerhaft für alle: wie „alle“, aber ohne „Beta“-Abzeichen. So stehen auch die alten, längst
 *            fertigen Funktionen in der Liste (Vorgabe „fertig“), damit man sie im Notfall abschalten kann.
 *
 * Nie hinter einen Schalter: Login, Registrieren, Konto, Admin, Passwort, Rechtliches – sonst sperrt man sich aus.
 *
 * Welche Schalter es gibt, steht hier in SCHALTER (Code). Die Stufe steht in der Tabelle funktion_schalter
 * (Admin → Personen → Tester & Schalter). Fehlt eine Zeile, gilt die Vorgabe aus SCHALTER.
 *
 * Neue Funktion hinter einen Schalter stellen:
 *   1. Eintrag in SCHALTER (Schlüssel, Name, Beschreibung, Vorgabe)
 *   2. im Code: `if (await schalterAn("mein_schluessel", ich)) …` bzw. für Server-Komponenten genauso
 *   3. Funktion mit <BetaAbzeichen /> markieren, solange sie nicht für alle ist
 */

export const STUFEN = ["aus", "tester", "schule", "alle", "fertig"] as const;
export type SchalterStufe = (typeof STUFEN)[number];

export const STUFE_TEXT: Record<SchalterStufe, string> = {
  aus: "Aus",
  tester: "Nur Tester",
  schule: "Eine Schule",
  alle: "Alle",
  fertig: "Dauerhaft für alle",
};

/** Bereiche, nach denen die Admin-Seite die Schalter gruppiert */
export const GRUPPEN = {
  neu: "Neue Funktionen",
  lernen: "Lernen",
  ki: "KI",
  gruppen: "Gruppen und Teilen",
  unterricht: "Unterricht (Lehrkräfte)",
  schule: "Schulen",
  sonstiges: "Sonstiges",
} as const;
export type SchalterGruppe = keyof typeof GRUPPEN;

export type SchalterInfo = { name: string; beschreibung: string; vorgabe: SchalterStufe; gruppe?: SchalterGruppe };

export const SCHALTER = {
  feedback_knopf: {
    name: "Feedback-Knopf",
    beschreibung: "Knopf „Feedback“ unten rechts: Text, Seite und Gerät gehen ins Feedback-Postfach im Admin.",
    vorgabe: "tester",
  },
  schueler_upload: {
    name: "Schüler-Upload in Gruppen",
    beschreibung: "In einer Gruppe Unterlagen hochladen (Fotos, PDF, Word, GoodNotes): Vorprüfung, dann baut die KI Lernseite, Lernkarten, Übungen und Probetest für die Gruppe.",
    vorgabe: "tester",
  },
  fehler_melden: {
    name: "Fehler melden",
    beschreibung: "Knopf „Fehler melden“ und Hinweis „Von KI erstellt“ auf Lernseiten; Meldungen landen im Admin unter Postfach → Meldungen.",
    vorgabe: "tester",
  },
  eltern_zustimmung: {
    name: "Eltern-Zustimmung unter 14",
    beschreibung: "Frage „Bist du mindestens 14?“; unter 14 gehen KI-Funktionen (Tutor, Upload) erst nach der Zustimmung der Eltern per Mail-Link.",
    vorgabe: "tester",
  },
  teilen: {
    name: "Teilen mit Parallelgruppen und nächstem Jahrgang",
    beschreibung: "Gruppen-Admins geben Themen ihrer Gruppe für die Parallelgruppen derselben Schule und Stufe frei (nur lesen) und geben die Gruppe per Link an den nächsten Jahrgang weiter (Kopie der Themen).",
    vorgabe: "tester",
  },
  pruefungskalender: {
    name: "Prüfungskalender in Gruppen",
    beschreibung: "Kalender mit Countdown in jeder Gruppe und ein Lernplan pro Person für die Prüfungen der Gruppe.",
    vorgabe: "tester",
  },
  wer_lernt_was: {
    name: "Wer lernt was",
    beschreibung: "In der Gruppe sieht man, wer in den letzten 7 Tagen welches Thema geübt hat (nur Thema, keine Punkte; im Konto abschaltbar).",
    vorgabe: "tester",
  },
  challenges: {
    name: "Challenges",
    beschreibung: "Ein Probetest, den die Gruppe bis zu einem Datum gemeinsam macht, mit Rangliste (nur wer mitmacht, keine Preise).",
    vorgabe: "tester",
  },
  einladungslinks: {
    name: "Einladungslinks und Gruppen-Pass",
    beschreibung: "Persönlicher Einladungslink für jede Person (Zahlen im Admin), Botschafter-Liste pro Schule und Gruppen-Pass (Plus für alle) ab einer Mindestzahl Mitglieder.",
    vorgabe: "tester",
  },
  baukasten_schueler: {
    name: "Baukasten für Schüler",
    beschreibung: "Wer in einer Gruppe hochgeladen hat und die Gruppen-Admins können die Lernseiten der Gruppe im Baukasten nachbessern.",
    vorgabe: "tester",
  },
} satisfies Record<string, SchalterInfo>;

export type SchalterSchluessel = keyof typeof SCHALTER;
export const SCHALTER_LISTE = Object.keys(SCHALTER) as SchalterSchluessel[];

export function istSchalter(s: string): s is SchalterSchluessel {
  return Object.hasOwn(SCHALTER, s);
}

export function istStufe(s: string): s is SchalterStufe {
  return (STUFEN as readonly string[]).includes(s);
}

type Stand = { stufe: SchalterStufe; schuleId: number | null; geaendertAm: Date | null; geaendertVon: string | null };

// kleine Tabelle, wird bei jeder Seite gebraucht → 30 Sekunden merken (Speichern leert den Speicher)
let zwischen: { bis: number; werte: Map<string, Stand> } | null = null;

export function schalterCacheLeeren() {
  zwischen = null;
}

async function alleZeilen(): Promise<Map<string, Stand>> {
  if (zwischen && zwischen.bis > Date.now()) return zwischen.werte;
  const zeilen = await db.select().from(funktionSchalter);
  const werte = new Map<string, Stand>();
  for (const z of zeilen) {
    werte.set(z.schluessel, { stufe: istStufe(z.stufe) ? z.stufe : "aus", schuleId: z.schuleId, geaendertAm: z.geaendertAm, geaendertVon: z.geaendertVon });
  }
  zwischen = { bis: Date.now() + 30_000, werte };
  return werte;
}

/** Stand aller Schalter (für die Admin-Seite): mit Vorgabe, wenn noch nie gespeichert */
export async function schalterStand(): Promise<(SchalterInfo & Stand & { schluessel: SchalterSchluessel; gespeichert: boolean })[]> {
  const werte = await alleZeilen();
  return SCHALTER_LISTE.map((k) => {
    const info: SchalterInfo = SCHALTER[k];
    const w = werte.get(k);
    return { schluessel: k, ...info, stufe: w?.stufe ?? info.vorgabe, schuleId: w?.schuleId ?? null, geaendertAm: w?.geaendertAm ?? null, geaendertVon: w?.geaendertVon ?? null, gespeichert: Boolean(w) };
  });
}

export async function schalterSpeichern(schluessel: SchalterSchluessel, stufe: SchalterStufe, schuleId: number | null, von: string) {
  const s = stufe === "schule" ? schuleId : null;
  await db
    .insert(funktionSchalter)
    .values({ schluessel, stufe, schuleId: s, geaendertVon: von })
    .onConflictDoUpdate({ target: funktionSchalter.schluessel, set: { stufe, schuleId: s, geaendertVon: von, geaendertAm: sql`now()` } });
  schalterCacheLeeren();
}

/** Ist die Person in der Tester-Gruppe? (pro Anfrage einmal nachschauen) */
export const istTester = cache(async (userId: string): Promise<boolean> => {
  const [z] = await db.select({ t: user.tester }).from(user).where(eq(user.id, userId));
  return Boolean(z?.t);
});

const schulenVon = cache(async (userId: string): Promise<Set<number>> => {
  const [u] = await db.select({ h: user.hauptSchuleId }).from(user).where(eq(user.id, userId));
  const mitglied = await db.select({ s: schulMitglied.schuleId }).from(schulMitglied).where(eq(schulMitglied.userId, userId));
  return new Set([...(u?.h ? [u.h] : []), ...mitglied.map((m) => m.s)]);
});

/** Darf diese Person die Funktion sehen? (ohne Person: nur bei „alle“) */
export async function schalterAn(schluessel: SchalterSchluessel, ich: { id: string; rolle: string } | null): Promise<boolean> {
  const w = (await alleZeilen()).get(schluessel);
  const stufe = w?.stufe ?? SCHALTER[schluessel].vorgabe;
  if (stufe === "alle" || stufe === "fertig") return true;
  if (stufe === "aus" || !ich) return false;
  if (ich.rolle === "admin" || (await istTester(ich.id))) return true;
  if (stufe === "schule" && w?.schuleId) return (await schulenVon(ich.id)).has(w.schuleId);
  return false;
}

/** Gehört an diese Funktion noch ein „Beta“-Abzeichen? (alles außer „fertig“) */
export async function istBeta(schluessel: SchalterSchluessel): Promise<boolean> {
  const w = (await alleZeilen()).get(schluessel);
  return (w?.stufe ?? SCHALTER[schluessel].vorgabe) !== "fertig";
}

/** Tester ein/aus (Admin) */
export async function testerSetzen(userId: string, tester: boolean) {
  await db.update(user).set({ tester }).where(eq(user.id, userId));
}

export async function testerListe() {
  return db
    .select({ id: user.id, name: user.name, username: user.displayUsername, vorname: user.vorname, nachname: user.nachname, nummer: user.nummer, rolle: user.role })
    .from(user)
    .where(eq(user.tester, true))
    .orderBy(user.nachname, user.vorname);
}
