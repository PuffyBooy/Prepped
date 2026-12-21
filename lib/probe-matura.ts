import "server-only";
/**
 * Probe-Matura auf Zeit mit Benotung (Schalter „probe_matura“, 12/2026).
 *
 * Eine Erweiterung der Probeschularbeit (lib/probeschularbeit.ts), keine Kopie: gespeichert wird genauso als Übungsset
 * (fokus „probe-matura:{…}“) plus Zeile in probeschularbeit – mit art „matura“ und matura_fach (lib/matura.ts). Uhr,
 * Abgabe, Punkte je Aufgabe (PUNKTE), KI-Bewertung offener Antworten und Fehlerheft kommen aus probeAbgeben.
 * Dazu kommen:
 *   - Teile (Teil 1 / Teil 2 …): die KI baut jeden Teil in einer eigenen Anfrage in den Matura-Formaten von lib/matura.ts.
 *     Im Übungsset trennt eine Überschrift mit der id „pm-teil-<teil>“ die Teile; jede Aufgabe kennt ihren Teil und ihre
 *     Grundkompetenz bzw. ihren Bereich (PmAufgabe).
 *   - Umfang: „ganz“ (offizielle Dauer und Aufgabenzahl) oder „kurz“ (90 Minuten, Aufgaben anteilig).
 *   - Pause: Solange Pause ist, steht pauseSeit im Zwischenstand; beim Weitermachen wird gestartetAm um die Pause nach
 *     hinten geschoben – so zählt die Pausenzeit nicht und die Uhr rechnet wie bei der Probeschularbeit.
 *   - Zwischenspeichern: Bis zur Abgabe liegen die Eingaben (je Baustein, components/bloecke useEntwurf) in
 *     probeschularbeit.ergebnis als { zwischen: … }. Nach der Abgabe steht dort das Ergebnis.
 *   - Benotung nach dem Beurteilungsschlüssel der SRDP (BEURTEILUNG unten): Die Prepped-Punkte je Teil werden anteilig auf
 *     die offiziellen Punkte des Teils umgerechnet (auf halbe Punkte gerundet), zusammengezählt und nach den offiziellen
 *     Grenzen benotet. Bei der kurzen Probe ist das eine Hochrechnung.
 * KI-Regeln: Schalter probe_matura und ki_tutor, KI-Einwilligung, kiSperreStreng (unter 14 bzw. Alter nicht angegeben →
 * nur mit Eltern-OK), API-Key, Budget (budgetStand, Kosten in ki_nutzung wie die Probeschularbeit), Versuchsbremse.
 */
import Anthropic from "@anthropic-ai/sdk";
import { and, desc, eq } from "drizzle-orm";
import { bloeckeSchema, kiBloeckeUebernehmen, kiSeiteLesen, type Block, type BlockTyp } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { alsNutzer } from "@/lib/db/rls";
import { kiNutzung, probeschularbeit, uebungsset } from "@/lib/db/schema";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { FORMELSAMMLUNG_REGEL, istMathe } from "@/lib/formelsammlung";
import { BAUSTEINE_TEXT, budgetStand, KI_SEITE_JSON_REGEL, kiJsonLesen, kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, FRAGEN_REGEL, datenAttribut } from "@/lib/ki-sicher";
import { maturaFach, type MaturaFach } from "@/lib/matura";
import { kiKostenMelden } from "@/lib/nutzung-server";
import { BEWERTUNG_SYSTEM, probeAbgeben, probeLesen, PUNKTE, teileVon, type AufgabenErgebnis, type ProbeAufgabe, type ProbeErgebnis } from "@/lib/probeschularbeit";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";

/* ------------------------------ Beurteilungsschlüssel ------------------------------ */

export type PmTeil = {
  /** Teil-Id aus lib/matura.ts (dort stehen Auftrag und Formate für die KI) */
  id: string;
  name: string;
  /** offizielle (bzw. geschätzte) Punkte dieses Teils, die in die Note eingehen */
  punkte: number;
  /** Aufgaben bei der ganzen Matura */
  aufgaben: number;
  /** Best-of: die erste Aufgabe zählt immer, von den übrigen (ab drei) fällt die schwächste weg */
  bestOf?: boolean;
};

export type PmBeurteilung = {
  /** Dauer der ganzen Matura in Minuten */
  dauer: number;
  teile: PmTeil[];
  /** ab wie vielen Punkten (von der Summe der Teile) Note 1, 2, 3, 4 – darunter 5 */
  grenzen: [number, number, number, number];
  /** true = offizieller Schlüssel der SRDP; false = Schätzung (Prozent-Schlüssel) */
  offiziell: boolean;
  quelle: string;
  stand: string;
  /** Regeln in einfachen Worten (für die Startseite) */
  regeln: string[];
};

/** Kurze Probe: so lange, Aufgaben anteilig zur ganzen Matura */
export const KURZ_MINUTEN = 90;
export const UMFAENGE = ["ganz", "kurz"] as const;
export type Umfang = (typeof UMFAENGE)[number];

/**
 * Schätzung, wo es keinen veröffentlichten Punkte-Schlüssel gibt (Sprachen, Deutsch, Latein werden dort mit
 * Beurteilungsrastern und je Kompetenzbereich beurteilt, nicht mit einer Punktesumme): Prozent-Grenzen angelehnt an die
 * offiziellen Mathematik-Schlüssel (AHS 32/27/22/17 von 36 ≈ 89/75/61/47 %, BHS 37/31/25/20 von 42 ≈ 88/74/60/48 %).
 */
const SCHAETZUNG_PROZENT = [88, 75, 62, 50] as const;
function schaetzung(teile: PmTeil[], dauer: number, regeln: string[]): PmBeurteilung {
  const max = teile.reduce((s, t) => s + t.punkte, 0);
  const g = SCHAETZUNG_PROZENT.map((p) => Math.round((max * p) / 100)) as [number, number, number, number];
  return {
    dauer,
    teile,
    grenzen: g,
    offiziell: false,
    quelle: "Schätzung von Prepped (kein veröffentlichter Punkte-Schlüssel)",
    stand: "12/2026",
    regeln: [...regeln, `Schätzung: Note 1 ab ${SCHAETZUNG_PROZENT[0]} %, 2 ab ${SCHAETZUNG_PROZENT[1]} %, 3 ab ${SCHAETZUNG_PROZENT[2]} %, 4 ab ${SCHAETZUNG_PROZENT[3]} % – alle Teile gleich gewichtet.`],
  };
}

const SPRACH_TEILE: PmTeil[] = [
  { id: "lesen", name: "Lesen", punkte: 10, aufgaben: 4 },
  { id: "sprachverwendung", name: "Sprachverwendung", punkte: 10, aufgaben: 4 },
  { id: "schreiben", name: "Schreiben", punkte: 10, aufgaben: 2 },
];
const SPRACH_REGELN = ["Das Hörverstehen der echten Matura gibt es hier nicht – die Dauer ist entsprechend kürzer.", "Schreibaufgaben sind gekürzt (eine offene Antwort, die KI bewertet sie)."];

/**
 * Beurteilung je Matura-Fach (Ids aus lib/matura.ts; die mündliche Matura fehlt – sie ist keine Klausur auf Zeit).
 *
 * Mathematik AHS – offiziell. Quelle: matura.gv.at, Korrekturheft „AHS · 11. Mai 2026 · Mathematik“
 * (KL26_PT1_AHS_MAT_00_DE_LO.pdf, Downloads Matura 2025/26), gleich wie im Korrekturheft vom 8. Mai 2025:
 *   Teil 1: Aufgaben 1–24, je 1 Punkt (manche Items mit halben Punkten) → 24 Punkte
 *   Teil 2: Aufgaben 25–28 zu je 4 Punkten; „Best-of-Wertung“: von 26, 27, 28 wird die mit der niedrigsten Punktezahl
 *           nicht gewertet → 25 + zwei beste = 12 Punkte
 *   Summe 36: Sehr gut 32–36 · Gut 27–31,5 · Befriedigend 22–26,5 · Genügend 17–21,5 · Nicht genügend 0–16,5
 *   Teil 1 und Teil 2 werden zusammengezählt; eine eigene Mindestpunktzahl aus Teil 1 bzw. Ausgleichspunkte nennt das
 *   Korrekturheft nicht (die frühere Regel gilt nicht mehr). Ab 11 Punkten wird die Jahresnote einbezogen.
 *   Arbeitszeit 270 Minuten (Aufgabenheft Haupttermin 2025). Ein Vorschlag der Beratungsgruppe Mathematik (Okt. 2021)
 *   für 42 Punkte „ab 2025/26“ ist laut Korrekturheft 2026 (noch) nicht umgesetzt.
 * Angewandte Mathematik BHS – Grenzen offiziell. Quelle: Korrekturheft „Angewandte Mathematik (BHS) · 11. Mai 2026“
 *   (Cluster HUM, KL26_PT1_HUM_AMT_AB_W1_LO.pdf): Sehr gut 37–42 · Gut 31–36,5 · Befriedigend 25–30,5 · Genügend
 *   20–24,5 · Nicht genügend 0–19,5; Jahresnote ab 13 Punkten. Aufteilung Teil A 24 / Teil B 18 Punkte laut
 *   bildungsberatung-stmk.at (verweist auf matura.gv.at), Teil B = Aufgaben 7–9. Dauer 270 Minuten.
 * Alle anderen: Schätzung (siehe schaetzung oben); Dauer der echten Matura nur ungefähr.
 * Stand der Recherche: 14.12.2026.
 */
export const BEURTEILUNG: Record<string, PmBeurteilung> = {
  "mathematik-ahs": {
    dauer: 270,
    teile: [
      { id: "teil1", name: "Teil 1", punkte: 24, aufgaben: 24 },
      { id: "teil2", name: "Teil 2", punkte: 12, aufgaben: 4, bestOf: true },
    ],
    grenzen: [32, 27, 22, 17],
    offiziell: true,
    quelle: "matura.gv.at – Korrekturheft AHS Mathematik, Haupttermin 11. Mai 2026",
    stand: "Mai 2026",
    regeln: [
      "Teil 1: 24 Aufgaben zu je 1 Punkt (manche mit halben Punkten) – zusammen 24 Punkte.",
      "Teil 2: 4 Aufgaben zu je 4 Punkten. Die erste zählt immer, von den anderen drei fällt die schwächste weg (Best-of) – zusammen 12 Punkte.",
      "Teil 1 und Teil 2 werden zusammengezählt (36 Punkte). Eine eigene Mindestpunktzahl nur für Teil 1 gibt es nicht mehr.",
      "Ab 11 Punkten wird die Jahresnote der letzten Klasse mit einbezogen.",
    ],
  },
  "mathematik-bhs": {
    dauer: 270,
    teile: [
      { id: "teilA", name: "Teil A", punkte: 24, aufgaben: 6 },
      { id: "teilB", name: "Teil B", punkte: 18, aufgaben: 3 },
    ],
    grenzen: [37, 31, 25, 20],
    offiziell: true,
    quelle: "matura.gv.at – Korrekturheft Angewandte Mathematik (BHS), 11. Mai 2026",
    stand: "Mai 2026",
    regeln: ["Teil A (24 Punkte) und Teil B (18 Punkte) werden zusammengezählt (42 Punkte).", "Ab 13 Punkten wird die Jahresnote der letzten Klasse mit einbezogen."],
  },
  deutsch: schaetzung([{ id: "schreiben", name: "Schreibaufgaben", punkte: 20, aufgaben: 2 }], 300, ["Die echte Deutsch-Matura dauert 300 Minuten und wird mit einem Beurteilungsraster bewertet.", "Schreibaufgaben sind gekürzt (Einleitung und ein Hauptteil-Absatz), die KI bewertet sie."]),
  englisch: schaetzung(SPRACH_TEILE, 225, SPRACH_REGELN),
  spanisch: schaetzung(SPRACH_TEILE, 225, SPRACH_REGELN),
  franzoesisch: schaetzung(SPRACH_TEILE, 225, SPRACH_REGELN),
  italienisch: schaetzung(SPRACH_TEILE, 225, SPRACH_REGELN),
  latein: schaetzung([{ id: "matura", name: "Übersetzung und Interpretation", punkte: 20, aufgaben: 6 }], 270, ["Die Übersetzung ist eine offene Antwort, die die KI mit der Musterübersetzung vergleicht."]),
};

export function beurteilung(fachId: string): PmBeurteilung | null {
  return BEURTEILUNG[fachId] ?? null;
}

/** Matura-Fächer, die es als Probe-Matura gibt */
export function pmFaecher(): { fach: MaturaFach; b: PmBeurteilung }[] {
  return Object.entries(BEURTEILUNG)
    .map(([id, b]) => ({ fach: maturaFach(id), b }))
    .filter((x): x is { fach: MaturaFach; b: PmBeurteilung } => Boolean(x.fach && x.b.teile.every((t) => x.fach!.teile.some((y) => y.id === t.id))));
}

export const pmMax = (b: PmBeurteilung) => b.teile.reduce((s, t) => s + t.punkte, 0);
export const pmMinuten = (b: PmBeurteilung, u: Umfang) => (u === "kurz" ? Math.min(KURZ_MINUTEN, b.dauer) : b.dauer);
/** Aufgaben eines Teils je nach Umfang (kurz: anteilig, mindestens 1) */
export const pmAufgaben = (b: PmBeurteilung, t: PmTeil, u: Umfang) => (u === "kurz" ? Math.max(1, Math.ceil((t.aufgaben * pmMinuten(b, u)) / b.dauer)) : t.aufgaben);
/** Note aus Matura-Punkten nach den Grenzen */
export function pmNote(punkte: number, grenzen: readonly number[]): number {
  const i = grenzen.findIndex((g) => punkte >= g);
  return i < 0 ? 5 : i + 1;
}
const halbe = (x: number) => Math.round(x * 2) / 2;

/* ------------------------------ Ergebnis ------------------------------ */

export type PmAufgabe = ProbeAufgabe & { teil: string; bereich: string };
export type PmTeilErgebnis = { id: string; name: string; punkte: number; max: number; matura: number; maturaMax: number; gestrichen: number[] };
export type PmErgebnis = {
  teile: PmTeilErgebnis[];
  gesamt: number;
  gesamtMax: number;
  note: number;
  grenzen: number[];
  offiziell: boolean;
  kurz: boolean;
  /** Grundkompetenzen bzw. Bereiche mit verlorenen Punkten (meiste zuerst) */
  bereiche: { name: string; punkte: number; max: number }[];
};
export type PmErgebnisGanz = ProbeErgebnis & { matura: PmErgebnis };

/** Rechnet die Prepped-Punkte je Teil in Matura-Punkte um und benotet (rein, ohne Datenbank) */
export function pmBenoten(b: PmBeurteilung, aufgaben: AufgabenErgebnis[], probeAufgaben: PmAufgabe[], kurz: boolean): PmErgebnis {
  const teilVon = new Map(probeAufgaben.map((a) => [a.nr, a]));
  const teile: PmTeilErgebnis[] = b.teile.map((t) => {
    const liste = aufgaben.filter((a) => teilVon.get(a.nr)?.teil === t.id);
    let gestrichen: number[] = [];
    if (t.bestOf && liste.length >= 4) {
      const schwach = [...liste.slice(1)].sort((x, y) => x.punkte / Math.max(1, x.max) - y.punkte / Math.max(1, y.max) || y.nr - x.nr)[0];
      gestrichen = [schwach.nr];
    }
    const zaehlt = liste.filter((a) => !gestrichen.includes(a.nr));
    const punkte = zaehlt.reduce((s, a) => s + a.punkte, 0);
    const max = zaehlt.reduce((s, a) => s + a.max, 0);
    return { id: t.id, name: t.name, punkte, max, matura: max ? halbe((punkte / max) * t.punkte) : 0, maturaMax: t.punkte, gestrichen };
  });
  const gesamt = teile.reduce((s, t) => s + t.matura, 0);
  const nachBereich = new Map<string, { punkte: number; max: number }>();
  for (const a of aufgaben) {
    const name = teilVon.get(a.nr)?.bereich || "";
    if (!name) continue;
    const x = nachBereich.get(name) ?? { punkte: 0, max: 0 };
    nachBereich.set(name, { punkte: x.punkte + a.punkte, max: x.max + a.max });
  }
  const bereiche = [...nachBereich.entries()]
    .map(([name, x]) => ({ name, ...x }))
    .filter((x) => x.punkte < x.max)
    .sort((x, y) => y.max - y.punkte - (x.max - x.punkte) || x.punkte / x.max - y.punkte / y.max);
  return { teile, gesamt, gesamtMax: pmMax(b), note: pmNote(gesamt, b.grenzen), grenzen: [...b.grenzen], offiziell: b.offiziell, kurz, bereiche };
}

/* ------------------------------ Einstellungen und Zwischenstand ------------------------------ */

export type PmWahl = { fach: string; umfang: Umfang; bereich: string; niveau: string; thema: string };
const FOKUS = "probe-matura:";
export const pmFokus = (w: PmWahl) => FOKUS + JSON.stringify({ fach: w.fach, umfang: w.umfang, bereich: w.bereich, niveau: w.niveau, thema: w.thema.slice(0, 120) });
export function pmAusFokus(fokus: string | null | undefined): PmWahl | null {
  if (!fokus?.startsWith(FOKUS)) return null;
  try {
    const w = JSON.parse(fokus.slice(FOKUS.length)) as Partial<PmWahl>;
    if (!w.fach || !beurteilung(w.fach)) return null;
    return { fach: w.fach, umfang: w.umfang === "kurz" ? "kurz" : "ganz", bereich: w.bereich ?? "", niveau: w.niveau ?? "", thema: w.thema ?? "" };
  } catch {
    return null;
  }
}

export type PmZwischen = { antworten: Record<string, unknown>; teil: string; pauseSeit: string | null; pausenSek: number };
export function zwischenLesen(ergebnis: unknown): PmZwischen {
  const z = (ergebnis as { zwischen?: Partial<PmZwischen> } | null)?.zwischen;
  return {
    antworten: z?.antworten && typeof z.antworten === "object" ? z.antworten : {},
    teil: typeof z?.teil === "string" ? z.teil : "",
    pauseSeit: typeof z?.pauseSeit === "string" ? z.pauseSeit : null,
    pausenSek: typeof z?.pausenSek === "number" ? z.pausenSek : 0,
  };
}

/* ------------------------------ Lesen ------------------------------ */

export async function pmLesen(userId: string, id: number) {
  const p = await probeLesen(userId, id);
  if (!p || p.probe.art !== "matura" || !p.probe.maturaFach) return null;
  const b = beurteilung(p.probe.maturaFach);
  const wahl = pmAusFokus(p.set.fokus);
  if (!b || !wahl) return null;
  return { ...p, b, wahl, aufgaben: p.aufgaben as PmAufgabe[], zwischen: zwischenLesen(p.probe.status === "abgegeben" ? null : p.probe.ergebnis), ergebnis: p.probe.status === "abgegeben" ? (p.probe.ergebnis as PmErgebnisGanz | null) : null };
}

/** Frühere Probe-Maturen (neueste zuerst) */
export async function pmListe(userId: string) {
  return db
    .select({
      id: probeschularbeit.id,
      maturaFach: probeschularbeit.maturaFach,
      minuten: probeschularbeit.minuten,
      status: probeschularbeit.status,
      note: probeschularbeit.note,
      ergebnis: probeschularbeit.ergebnis,
      erstelltAm: probeschularbeit.erstelltAm,
      titel: uebungsset.titel,
      setStatus: uebungsset.status,
    })
    .from(probeschularbeit)
    .innerJoin(uebungsset, eq(uebungsset.id, probeschularbeit.setId))
    .where(and(eq(probeschularbeit.userId, userId), eq(probeschularbeit.art, "matura")))
    .orderBy(desc(probeschularbeit.erstelltAm))
    .limit(30);
}

/* ------------------------------ KI-Sperre ------------------------------ */

/** Darf die Person die KI für die Probe-Matura nutzen? null = ja, sonst ein freundlicher Satz */
export async function pmKiSperre(ich: AktuellerNutzer): Promise<string | null> {
  if (!(await schalterAn("ki_tutor", ich))) return "Die KI ist gerade abgeschaltet – die Probe-Matura geht deshalb gerade nicht.";
  const eltern = await kiSperreStreng(ich);
  if (eltern) return eltern.text;
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return "Bitte stimme zuerst im Tutor dem Hinweis zur KI zu – dann baut die KI deine Probe-Matura.";
  const e = await tutorEinstellungenLesen();
  if (!e.apiKeyVorhanden) return "Die KI ist noch nicht eingerichtet. Bitte später nochmal versuchen.";
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return budget.grund;
  return null;
}

/* ------------------------------ Anlegen und bauen ------------------------------ */

export async function pmAnlegen(ich: AktuellerNutzer, w: PmWahl): Promise<number> {
  const f = maturaFach(w.fach);
  const b = beurteilung(w.fach);
  if (!f || !b) throw new NutzerFehler("Dieses Matura-Fach gibt es nicht.");
  const bereich = f.bereiche?.find((x) => x.id === w.bereich && x.id !== "gemischt");
  const niveau = f.niveaus?.includes(w.niveau) ? w.niveau : "";
  const wahl: PmWahl = { fach: f.id, umfang: w.umfang, bereich: bereich?.id ?? "", niveau, thema: f.thema ? w.thema.trim().slice(0, 120) : "" };
  const titel = ["Probe-Matura", [f.name, w.umfang === "kurz" ? "kurze Probe" : "ganze Matura", bereich?.name, niveau, wahl.thema].filter(Boolean).join(" · ")].join(": ").slice(0, 120);
  const anzahl = b.teile.reduce((s, t) => s + pmAufgaben(b, t, w.umfang), 0);
  const [set] = await db
    .insert(uebungsset)
    .values({ userId: ich.id, titel, fach: f.fach || "matura", themen: [], arten: PM_ARTEN, schwierigkeit: "schwer", anzahl, fokus: pmFokus(wahl), status: "wartet" })
    .returning({ id: uebungsset.id });
  // schluessel (Prozent) nur der Vollständigkeit halber – benotet wird nach BEURTEILUNG
  const max = pmMax(b);
  const schluessel = b.grenzen.map((g) => Math.min(100, Math.max(1, Math.round((g / max) * 100))));
  const [p] = await db
    .insert(probeschularbeit)
    .values({ userId: ich.id, setId: set.id, fach: f.fach || "matura", minuten: pmMinuten(b, w.umfang), art: "matura", maturaFach: f.id, schluessel })
    .returning({ id: probeschularbeit.id });
  return p.id;
}

/** Bausteine, die in der Probe-Matura zählen (text nur als Angabe/Kontext, ohne Punkte) */
const PM_ARTEN: BlockTyp[] = ["quiz", "richtigfalsch", "lueckentext", "zuordnen", "rechnen", "erklaeren"];
const MAX_OFFEN_JE_TEIL = 4;

const SYSTEM = `Du stellst einen Teil einer Probe-Matura für „Prepped“ zusammen, eine Lernplattform für Schülerinnen und Schüler in Österreich (AHS/BHS, Oberstufe). Jemand übt die standardisierte Reife- und Diplomprüfung (SRDP, „Zentralmatura“) unter echten Bedingungen: mit Uhr, ohne Hilfen, mit Punkten und Note nach dem Beurteilungsschlüssel.
Gib den Teil als JSON zurück (titel, beschreibung, bloecke, hinweis – Format unten).

Bausteine:
${BAUSTEINE_TEXT}

Regeln:
- Jeder Übungs-Baustein ist GENAU EINE Matura-Aufgabe. Erlaubt sind nur: quiz, richtigfalsch, lueckentext, zuordnen, rechnen, erklaeren – dazu text-Bausteine als Angabe (Kontext, Lesetext, Tabelle) DIREKT vor der Aufgabe, zu der sie gehören. Keine Überschriften, keine Kästen, keine Lernkarten.
- Wo die Matura-Formate „aufgaben“, „schreiben“ oder „funktion“ nennen, nimm stattdessen „erklaeren“: offene Antwort mit vollständiger Musterlösung in „muster“ (Rechenweg bzw. was eine gute Antwort enthält). Teilaufgaben a), b), c) sind die Fragen eines Bausteins. Höchstens ${MAX_OFFEN_JE_TEIL} offene Fragen in diesem Teil.
- Bilde Format und Niveau der echten Matura nach (österreichischer Lehrplan, Grundkompetenzkatalog bzw. Europäischer Referenzrahmen). Erfinde NEUE Aufgaben mit realistischen Kontexten – schreib keine echten Matura-Aufgaben ab.
- Jede Aufgabe bekommt einen kurzen „titel“. Bei Mathematik (AHS) steht die Grundkompetenz vorne, z. B. „AN 1.3 – Änderungsmaße“; sonst ein kurzes Thema.
- Fachlich korrekt: Prüfe jede Lösung, jede richtige Antwort und jede Rechnung, bevor du sie hinschreibst. Formeln in LaTeX ($…$).
- Die Punkte vergibt Prepped selbst – schreib keine Punkte dazu. „titel“: kurzer Name; „beschreibung“: ein Satz; „hinweis“: leer, außer etwas war unklar.

${FRAGEN_REGEL}

${DATEN_REGEL}

${KI_SEITE_JSON_REGEL}`;

const GK = /\b(AG|FA|AN|WS)\s?(\d{1,2}(?:\.\d{1,2})?)?\b/;

/** Ein Teil: Bausteine der KI → Aufgaben mit Punkten (Überschrift „Aufgabe 3 · 4 Punkte“ davor, Angaben dazwischen) */
function teilAufbauen(teil: PmTeil, ki: Block[], start: number, max: number, mathe: boolean): { aufgaben: PmAufgabe[]; bloecke: Block[] } {
  const aufgaben: PmAufgabe[] = [];
  const bloecke: Block[] = [{ id: `pm-teil-${teil.id}`, typ: "ueberschrift", text: teil.name } as Block];
  let angabe: Block[] = [];
  let offen = 0;
  for (const roh of ki) {
    if (roh.typ === "text") {
      angabe.push(roh);
      continue;
    }
    if (!PM_ARTEN.includes(roh.typ) || aufgaben.length >= max) {
      angabe = [];
      continue;
    }
    let b = roh;
    if (b.typ === "erklaeren") {
      if (offen >= MAX_OFFEN_JE_TEIL) continue;
      b = { ...b, fragen: b.fragen.slice(0, MAX_OFFEN_JE_TEIL - offen) };
      offen += b.fragen.length;
    }
    const teile = teileVon(b);
    if (!teile) continue;
    const proTeil = PUNKTE[b.typ] ?? 1;
    const nr = start + aufgaben.length;
    const titel = (("titel" in b && typeof b.titel === "string" && b.titel.trim()) || `Aufgabe ${nr}`).slice(0, 120);
    const gk = mathe ? GK.exec(titel) : null;
    aufgaben.push({ nr, blockId: b.id, typ: b.typ, titel, teile, proTeil, punkte: teile * proTeil, teil: teil.id, bereich: gk ? [gk[1], gk[2]].filter(Boolean).join(" ") : teil.name });
    bloecke.push({ id: `pa-${nr}`, typ: "ueberschrift", text: `Aufgabe ${nr} · ${teile * proTeil} ${teile * proTeil === 1 ? "Punkt" : "Punkte"}` } as Block, ...angabe, b);
    angabe = [];
  }
  return { aufgaben, bloecke };
}

/** KI baut alle Teile (je eine Anfrage, parallel). Läuft im Hintergrund (after) im Namen der Person. */
export async function pmBauen(ich: AktuellerNutzer, probeId: number) {
  return alsNutzer({ id: ich.id, rolle: ich.rolle }, async () => {
    const p = await pmLesen(ich.id, probeId);
    if (!p) return;
    const setId = p.set.id;
    await db.update(uebungsset).set({ status: "laeuft", fehler: null, aktualisiertAm: new Date() }).where(eq(uebungsset.id, setId));
    try {
      const f = maturaFach(p.wahl.fach);
      if (!f) throw new NutzerFehler("Dieses Matura-Fach gibt es nicht.");
      const bereich = f.bereiche?.find((x) => x.id === p.wahl.bereich && x.id !== "gemischt");
      const e = await tutorEinstellungenLesen();
      const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
      const antworten = await Promise.all(
        p.b.teile.map(async (teil) => {
          const mTeil = f.teile.find((x) => x.id === teil.id)!;
          const n = pmAufgaben(p.b, teil, p.wahl.umfang);
          const auftrag = [
            istMathe(f.fach) ? FORMELSAMMLUNG_REGEL : "",
            `Probe-Matura (SRDP) – ${f.name}, ${teil.name} (${mTeil.name}). ${p.wahl.umfang === "kurz" ? `Kurze Probe (${pmMinuten(p.b, "kurz")} Minuten für die ganze Probe).` : `Ganze Matura (${p.b.dauer} Minuten für alle Teile).`}`,
            mTeil.auftrag,
            `Genau ${n} ${n === 1 ? "Aufgabe" : "Aufgaben"} in diesem Teil, von leichter zu schwerer.`,
            teil.bestOf ? "Alle Aufgaben dieses Teils sind gleich umfangreich (gleich viele Teilaufgaben)." : "",
            bereich ? `Nur Grundkompetenzen aus dem Inhaltsbereich ${bereich.name}.` : "",
            p.wahl.niveau ? `Sprachniveau: ${p.wahl.niveau} (Europäischer Referenzrahmen).` : "",
            p.wahl.thema ? `Thema bzw. Themenbereich: ${datenAttribut(p.wahl.thema)}` : "",
          ]
            .filter(Boolean)
            .join("\n");
          const antwort = await client.messages
            .stream({
              model: e.modellSeiten,
              max_tokens: 16_000,
              system: SYSTEM,
              messages: [{ role: "user", content: [{ type: "text", text: "(Kein Lernmaterial – Aufgaben nach dem österreichischen Lehrplan.)" }, { type: "text", text: auftrag }] }],
              output_config: { effort: "low" },
            })
            .finalMessage();
          await db.insert(kiNutzung).values({
            userId: ich.id,
            zweck: "probe_matura",
            modell: antwort.model,
            eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
            ausgabeTokens: antwort.usage.output_tokens,
            kostenMikro: kostenMikro(antwort.model, antwort.usage),
          });
          void kiKostenMelden(ich, "probe_matura", kostenMikro(antwort.model, antwort.usage));
          if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat die Probe-Matura abgelehnt. Bitte nochmal versuchen.");
          const g = kiSeiteLesen(kiJsonLesen(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
          if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
          return { teil, n, bloecke: kiBloeckeUebernehmen(g.data.bloecke.filter((b) => b.typ === "text" || (PM_ARTEN as string[]).includes(b.typ)), []) };
        }),
      );
      const aufgaben: PmAufgabe[] = [];
      const bloecke: Block[] = [];
      for (const a of antworten) {
        const t = teilAufbauen(a.teil, a.bloecke, aufgaben.length + 1, a.n + 1, istMathe(f.fach));
        if (!t.aufgaben.length) throw new NutzerFehler("Die KI hat zu wenige brauchbare Aufgaben geliefert. Bitte nochmal versuchen.");
        aufgaben.push(...t.aufgaben);
        bloecke.push(...t.bloecke);
      }
      const geprueft = bloeckeSchema.safeParse(bloecke);
      if (!geprueft.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
      await db.update(uebungsset).set({ bloecke: geprueft.data, status: "fertig", anzahl: aufgaben.length, aktualisiertAm: new Date() }).where(eq(uebungsset.id, setId));
      await db
        .update(probeschularbeit)
        .set({ aufgaben, maxPunkte: aufgaben.reduce((s, a) => s + a.punkte, 0) })
        .where(eq(probeschularbeit.id, probeId));
    } catch (err) {
      const text = err instanceof Anthropic.APIError ? fehlerText(err, "probe_matura", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "probe_matura");
      await db.update(uebungsset).set({ status: "fehler", fehler: text, aktualisiertAm: new Date() }).where(eq(uebungsset.id, setId));
    }
  });
}

/* ------------------------------ Zwischenspeichern und Pause ------------------------------ */

const MAX_ZWISCHEN = 200_000;

async function zwischenSetzen(userId: string, id: number, z: PmZwischen, gestartetAm?: Date) {
  await db
    .update(probeschularbeit)
    .set({ ergebnis: { zwischen: z }, ...(gestartetAm ? { gestartetAm } : {}) })
    .where(and(eq(probeschularbeit.id, id), eq(probeschularbeit.userId, userId), eq(probeschularbeit.status, "offen")));
}

/** Eingaben bis zur Abgabe merken (je Baustein), dazu den offenen Teil */
export async function pmSpeichern(userId: string, id: number, antworten: Record<string, unknown>, teil: string): Promise<boolean> {
  const p = await pmLesen(userId, id);
  if (!p || p.probe.status !== "offen" || !p.probe.gestartetAm) return false;
  const ids = new Set(p.set.bloecke.map((b) => b.id));
  const sauber = Object.fromEntries(Object.entries(antworten).filter(([k, v]) => ids.has(k) && v && typeof v === "object" && !Array.isArray(v)));
  if (JSON.stringify(sauber).length > MAX_ZWISCHEN) return false;
  await zwischenSetzen(userId, id, { ...p.zwischen, antworten: sauber, teil: p.b.teile.some((t) => t.id === teil) ? teil : p.zwischen.teil });
  return true;
}

/** Pause an (Uhr steht) oder aus (die Pause wird an die Startzeit angehängt). Gibt Startzeit und Pausenbeginn zurück. */
export async function pmPause(userId: string, id: number, an: boolean): Promise<{ gestartet: string | null; pauseSeit: string | null }> {
  const p = await pmLesen(userId, id);
  if (!p || p.probe.status !== "offen" || !p.probe.gestartetAm) return { gestartet: p?.probe.gestartetAm?.toISOString() ?? null, pauseSeit: null };
  const jetzt = new Date();
  let gestartet = p.probe.gestartetAm;
  const z = { ...p.zwischen };
  if (an && !z.pauseSeit) z.pauseSeit = jetzt.toISOString();
  else if (!an && z.pauseSeit) {
    const ms = Math.max(0, jetzt.getTime() - Date.parse(z.pauseSeit));
    gestartet = new Date(gestartet.getTime() + ms);
    z.pausenSek += Math.round(ms / 1000);
    z.pauseSeit = null;
  }
  await zwischenSetzen(userId, id, z, gestartet);
  return { gestartet: gestartet.toISOString(), pauseSeit: z.pauseSeit };
}

/* ------------------------------ Abgabe ------------------------------ */

const PM_BEWERTUNG_SYSTEM = BEWERTUNG_SYSTEM.replace("einer Probeschularbeit", "einer Probe-Matura (SRDP-Niveau, streng wie bei der Matura)");

export async function pmAbgeben(ich: AktuellerNutzer, id: number, roh: unknown, dauerSek: number) {
  const p = await pmLesen(ich.id, id);
  if (!p) return { ok: false, text: "Diese Probe-Matura gibt es nicht." };
  const kurz = p.wahl.umfang === "kurz";
  return probeAbgeben(ich, id, roh, dauerSek, {
    sperre: pmKiSperre,
    bewertungSystem: PM_BEWERTUNG_SYSTEM,
    zweck: "probe_matura_bewerten",
    benoten: (aufgaben) => {
      const m = pmBenoten(p.b, aufgaben, p.aufgaben, kurz);
      return { note: m.note, extra: { matura: m } };
    },
  });
}
