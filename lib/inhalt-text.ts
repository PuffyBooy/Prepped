import "server-only";
import { promises as fs } from "node:fs";
import { parse } from "node-html-parser";
import { bereichIndexPfad, type Bereich } from "@/lib/inhalte";

// Ausgelesener Text pro Datei, damit nicht bei jeder Anfrage neu geparst wird.
const textSpeicher = new Map<string, { geaendert: number; text: string }>();

/**
 * Holt den lesbaren Text aus der index.html eines Bereichs (ohne Skripte, Styles und HTML-Tags).
 * Wird vom KI-Tutor und von der Suche verwendet.
 */
export async function bereichTextLesen(bereich: Bereich): Promise<string> {
  const datei = bereichIndexPfad(bereich);
  const info = await fs.stat(datei);
  const gemerkt = textSpeicher.get(datei);
  if (gemerkt && gemerkt.geaendert === info.mtimeMs) return gemerkt.text;

  const dokument = parse(await fs.readFile(datei, "utf8"));
  dokument.querySelectorAll("script, style, noscript, template").forEach((el) => el.remove());
  const text = dokument.structuredText
    .split("\n")
    .map((zeile) => zeile.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

  textSpeicher.set(datei, { geaendert: info.mtimeMs, text });
  return text;
}
