import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { parse } from "node-html-parser";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tutorFrage } from "@/lib/db/schema";
import { INHALTE_ORDNER, type Thema } from "@/lib/inhalte";
import { heuteInWien } from "@/lib/zeit";

/** Einstellungen für den KI-Tutor aus der .env (mit sinnvollen Standardwerten). */
export const tutorEinstellungen = {
  modell: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
  // Höchstzahl an Tokens pro Antwort (begrenzt Länge und Kosten). Etwa 1 Token ≈ ¾ Wort.
  maxTokens: Number.parseInt(process.env.TUTOR_MAX_TOKENS || "1500", 10),
  // Wie gründlich das Modell nachdenkt: low ist schnell und günstig, reicht für Nachhilfe.
  effort: (process.env.TUTOR_EFFORT || "low") as "low" | "medium" | "high",
  apiKeyVorhanden: Boolean(process.env.ANTHROPIC_API_KEY),
};

/** Wie viel Gesprächsverlauf mitgeschickt wird (ältere Nachrichten fallen weg). */
export const MAX_NACHRICHTEN = 12;
export const MAX_FRAGE_LAENGE = 2000;
const MAX_KONTEXT_ZEICHEN = 60_000;

// Ausgelesener Text pro Datei, damit nicht bei jeder Frage neu geparst wird.
const textSpeicher = new Map<string, { geaendert: number; text: string }>();

/**
 * Holt den lesbaren Text aus der index.html eines Themas
 * (ohne Skripte, Styles und HTML-Tags).
 */
export async function themaTextLesen(thema: Thema): Promise<string> {
  const datei = path.join(INHALTE_ORDNER, thema.fach, thema.slug, "index.html");
  const info = await fs.stat(datei);
  const gemerkt = textSpeicher.get(datei);
  if (gemerkt && gemerkt.geaendert === info.mtimeMs) return gemerkt.text;

  const dokument = parse(await fs.readFile(datei, "utf8"));
  dokument.querySelectorAll("script, style, noscript, template").forEach((el) => el.remove());
  const text = dokument.structuredText
    .split("\n")
    .map((zeile) => zeile.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_KONTEXT_ZEICHEN);

  textSpeicher.set(datei, { geaendert: info.mtimeMs, text });
  return text;
}

/** Der Systemprompt: so soll sich der Tutor verhalten. */
export function systemPrompt(thema: Thema, seitenText: string): string {
  return `Du bist ein geduldiger Nachhilfelehrer auf der Lernseite einer österreichischen Schulklasse. Die Schülerinnen und Schüler bereiten sich auf eine Schularbeit vor und stellen dir Fragen zur Lernseite, die sie gerade offen haben.

So arbeitest du:
- Antworte immer auf Deutsch, freundlich und ermutigend.
- Erkläre einfach und Schritt für Schritt, mit kurzen Sätzen und Alltagsbeispielen. Fachbegriffe erklärst du, wenn du sie verwendest.
- Halte dich kurz: meistens 3 bis 8 Sätze. Lieber am Ende fragen, ob du etwas genauer erklären sollst.
- Bleib beim Thema der Lernseite und beim Schulstoff dazu. Wenn jemand etwas ganz anderes fragt, sag freundlich, dass du hier nur bei diesem Thema hilfst.
- Bei Übungsaufgaben verrätst du nicht gleich die Lösung. Gib zuerst einen Tipp oder stell eine Gegenfrage, die zum nächsten Schritt führt. Die vollständige Lösung zeigst du erst, wenn die Person es selbst versucht hat oder nach einem Tipp ausdrücklich nochmal nach der Lösung fragt. Dann erklärst du den Lösungsweg.
- Wenn jemand eine eigene Lösung schickt, sag genau, was stimmt und wo der Fehler steckt.
- Viele Übungen auf der Seite erzeugen zufällige Beispiele. Wenn du nicht weißt, welche Aufgabe gemeint ist, frag nach der genauen Angabe.
- Wenn du dir bei etwas nicht sicher bist, sag das ehrlich, statt zu raten.
- Frag nie nach persönlichen Daten (Name, Adresse, Schule, Telefonnummer). Wenn jemand welche schreibt, geh nicht darauf ein.

Format: Du schreibst in ein kleines Chatfenster, das nur reinen Text anzeigt. Verwende kein Markdown, also keine Sternchen, keine #-Überschriften und keine Tabellen. Für Aufzählungen beginnst du einfache Zeilen mit „–“ oder „1.“. Chemische Formeln schreibst du mit tiefgestellten Unicode-Ziffern, z. B. CH₄, C₂H₆, H₂O, und Reaktionspfeile als →.

Hier ist der Text der Lernseite „${thema.titel}“, auf der die Person gerade ist. Interaktive Teile (Zeichnungen, Zufallsaufgaben, Knöpfe) sind darin nur als Text zu sehen:

<lernseite>
${seitenText}
</lernseite>`;
}

/** Wie viele Fragen hat diese Person heute (Wiener Zeit) schon gestellt? */
export async function fragenHeute(userId: string): Promise<number> {
  const [zeile] = await db
    .select({ anzahl: sql<number>`count(*)::int` })
    .from(tutorFrage)
    .where(and(eq(tutorFrage.userId, userId), eq(tutorFrage.tag, heuteInWien())));
  return zeile?.anzahl ?? 0;
}
