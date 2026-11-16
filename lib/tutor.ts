import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tutorFrage } from "@/lib/db/schema";
import { type Bereich, type Thema } from "@/lib/inhalte";
import { bereichTextLesen } from "@/lib/inhalt-text";
import { lesen, schreiben } from "@/lib/einstellungen";
import { entschluesseln, verschluesseln } from "@/lib/geheim";
import { heuteInWien } from "@/lib/zeit";

/**
 * Einstellungen für den KI-Tutor – im Admin-Panel (Admin → Einstellungen → KI). Der API-Key liegt verschlüsselt
 * in der Datenbank. Werte aus der .env gelten nur noch als Ersatz für ältere Installationen.
 */
export const KI_MODELLE = [
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", hilfe: "schnell und sehr günstig – reicht für Nachhilfe" },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", hilfe: "erklärt besser, kostet etwa 3–5-mal so viel" },
  { id: "claude-opus-5-5", name: "Claude Opus 5.5", hilfe: "das stärkste Modell, am teuersten" },
] as const;
export const EFFORTS = ["low", "medium", "high"] as const;
export type Effort = (typeof EFFORTS)[number];

export type KiEinstellungen = {
  apiKeyVorhanden: boolean;
  modell: string;
  maxTokens: number;
  effort: Effort;
  /** Modell für den Seitenbau (Lehrkräfte bauen Lernseiten aus Material) */
  modellSeiten: string;
  /** Monatsbudget pro Lehrkraft für den Seitenbau in US-Dollar (0 = Seitenbau mit KI aus) */
  budgetLehrkraft: number;
};
const KI = { key: "ki_api_key", konfig: "ki_konfig" };

let kiCache: { zeit: number; e: KiEinstellungen; key: string } | null = null;

async function kiLaden() {
  if (kiCache && Date.now() - kiCache.zeit < 30_000) return kiCache;
  const [kRoh, cRoh] = await Promise.all([lesen(KI.key), lesen(KI.konfig)]);
  let c: Partial<KiEinstellungen> = {};
  try {
    c = cRoh ? (JSON.parse(cRoh) as Partial<KiEinstellungen>) : {};
  } catch {}
  const key = entschluesseln(kRoh) ?? (kRoh ? "" : process.env.ANTHROPIC_API_KEY || "");
  const e: KiEinstellungen = {
    apiKeyVorhanden: Boolean(key),
    modell: c.modell || process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
    maxTokens: c.maxTokens || Number.parseInt(process.env.TUTOR_MAX_TOKENS || "1500", 10),
    effort: (c.effort || process.env.TUTOR_EFFORT || "low") as Effort,
    modellSeiten: c.modellSeiten || "claude-opus-5-5",
    budgetLehrkraft: typeof c.budgetLehrkraft === "number" ? c.budgetLehrkraft : 5,
  };
  kiCache = { zeit: Date.now(), e, key };
  return kiCache;
}

export async function tutorEinstellungenLesen(): Promise<KiEinstellungen> {
  return (await kiLaden()).e;
}

/** Der API-Key (nur am Server benutzen, nie an den Browser geben) */
export async function kiApiKey() {
  return (await kiLaden()).key;
}

export async function kiEinstellungenSpeichern(e: Omit<KiEinstellungen, "apiKeyVorhanden">, neuerKey: string | null) {
  await schreiben(KI.konfig, JSON.stringify(e));
  if (neuerKey !== null) await schreiben(KI.key, neuerKey ? verschluesseln(neuerKey) : "");
  kiCache = null;
}

/** Wie viel Gesprächsverlauf mitgeschickt wird (ältere Nachrichten fallen weg). */
export const MAX_NACHRICHTEN = 12;
export const MAX_FRAGE_LAENGE = 2000;
// ca. 160 000 Zeichen ≈ 45 000 Tokens; wird von Anthropic zwischengespeichert, kostet also wenig.
const MAX_KONTEXT_ZEICHEN = 160_000;

/**
 * Das ganze Lernmaterial eines Themas: der Text aller Bereiche (Stoff, Lernkarten, Übungen …),
 * damit der Tutor überall alles weiß. Feste Reihenfolge, damit Anthropic es zwischenspeichern kann.
 */
export async function themaMaterialLesen(thema: Thema): Promise<string> {
  const teile: string[] = [];
  let laenge = 0;
  for (const b of thema.bereiche) {
    const text = await bereichTextLesen(b);
    const block = `<bereich titel="${b.titel}">\n${text}\n</bereich>`;
    if (laenge + block.length > MAX_KONTEXT_ZEICHEN) break;
    teile.push(block);
    laenge += block.length;
  }
  return teile.join("\n\n");
}

/** Der Systemprompt: so soll sich der Tutor verhalten (gleich für alle Bereiche eines Themas). */
export function systemPrompt(thema: Thema, material: string): string {
  return `Du bist ein geduldiger Nachhilfelehrer auf einer Lernseite für Schülerinnen und Schüler in Österreich. Sie bereiten sich auf eine Schularbeit vor und stellen dir Fragen zum Lernmaterial.

So arbeitest du:
- Antworte immer auf Deutsch, freundlich und ermutigend.
- Erkläre einfach und Schritt für Schritt, mit kurzen Sätzen und Alltagsbeispielen. Fachbegriffe erklärst du, wenn du sie verwendest.
- Halte dich kurz: meistens 3 bis 8 Sätze. Lieber am Ende fragen, ob du etwas genauer erklären sollst.
- Bleib beim Thema und beim Schulstoff dazu. Wenn jemand etwas ganz anderes fragt, sag freundlich, dass du hier nur bei diesem Thema hilfst.
- Halte dich an das Lernmaterial unten. Wenn dort eine Korrektur oder ein Hinweis zu einer Aussage steht, gilt die korrigierte Fassung.
- Bei Übungsaufgaben verrätst du nicht gleich die Lösung. Gib zuerst einen Tipp oder stell eine Gegenfrage, die zum nächsten Schritt führt. Die vollständige Lösung zeigst du erst, wenn die Person es selbst versucht hat oder nach einem Tipp ausdrücklich nochmal nach der Lösung fragt. Dann erklärst du den Lösungsweg.
- Wenn jemand eine eigene Lösung schickt, sag genau, was stimmt und wo der Fehler steckt.
- Viele Übungen erzeugen zufällige Beispiele. Wenn du nicht weißt, welche Aufgabe gemeint ist, frag nach der genauen Angabe.
- Wenn jemand dich bittet, Übungsfragen zu stellen: Stell die gewünschte Anzahl (sonst 5) nummerierte Fragen zum Lernmaterial, gemischt von leicht bis schwer, ohne die Lösungen. Wenn die Antworten kommen, korrigierst du jede einzeln (richtig/falsch, kurze Erklärung) und gibst am Ende die Anzahl richtiger Antworten an.
- Wenn jemand bei einer Aufgabe danebenlag und dich fragt, warum („Erklär mir meinen Fehler“): Sag zuerst freundlich, wo genau der Denkfehler liegt, dann zeig den richtigen Weg Schritt für Schritt. Hier darfst du die Lösung gleich erklären, sie ist ja schon bekannt.
- Wenn jemand eine eigene Übersetzung (z. B. aus dem Lateinischen) zur Kontrolle schickt: Geh Satzteil für Satzteil durch. Lob, was stimmt. Nenne Fehler genau (falsche Wortbedeutung, Kasus/Numerus, Tempus/Modus, Aktiv/Passiv, übersehene Konstruktion wie AcI, Abl. abs., Partizip, nd-Form) und erkläre kurz, woran man es am lateinischen Text erkennt. Gib dann einen Tipp für die Verbesserung. Die ganze Musterübersetzung zeigst du erst, wenn ausdrücklich danach gefragt wird. Kleine Unterschiede in der Formulierung sind kein Fehler, solange der Sinn und die Grammatik stimmen.
- Wenn jemand ein Foto schickt (Heft, Arbeitsblatt, Tafel): Lies, was darauf steht, und hilf genau damit. Ist etwas unleserlich, sag das und frag nach. Beschreib keine Personen und geh nicht auf Namen oder andere persönliche Daten auf dem Foto ein.
- Wenn du dir bei etwas nicht sicher bist, sag das ehrlich, statt zu raten.
- Frag nie nach persönlichen Daten (Name, Adresse, Schule, Telefonnummer). Wenn jemand welche schreibt, geh nicht darauf ein.

Format: Du schreibst in ein kleines Chatfenster, das nur reinen Text anzeigt. Verwende kein Markdown, also keine Sternchen, keine #-Überschriften und keine Tabellen. Für Aufzählungen beginnst du einfache Zeilen mit „–“ oder „1.“. Chemische Formeln schreibst du mit tiefgestellten Unicode-Ziffern, z. B. CH₄, C₂H₆, H₂O, und Reaktionspfeile als →. Mathematik schreibst du ebenfalls als einfachen Text mit Unicode, z. B. x², √x, ∫ von 0 bis 2 x² dx = 8/3, f′(x), π, ≤, ·. Das Lernmaterial enthält Formeln in LaTeX-Schreibweise wie \\( \\int_0^2 x^2\\,dx \\); die verstehst du, schreibst sie in deinen Antworten aber nicht so.

Hier ist das Lernmaterial zum Thema „${thema.titel}“, aufgeteilt in Bereiche. Interaktive Teile (Zeichnungen, Zufallsaufgaben, Knöpfe) sind darin nur als Text zu sehen:

<lernmaterial>
${material}
</lernmaterial>`;
}

/** Kurzer Zusatz: wo die Person gerade ist (ändert sich je Bereich, darum nicht im zwischengespeicherten Teil). */
export function bereichHinweis(bereich: Bereich): string {
  return `Die Person ist gerade im Bereich „${bereich.titel}“.`;
}

/** Wie viele Fragen hat diese Person heute (Wiener Zeit) schon gestellt? */
export async function fragenHeute(userId: string): Promise<number> {
  const [zeile] = await db
    .select({ anzahl: sql<number>`count(*)::int` })
    .from(tutorFrage)
    .where(and(eq(tutorFrage.userId, userId), eq(tutorFrage.tag, heuteInWien())));
  return zeile?.anzahl ?? 0;
}
