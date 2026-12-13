import { z } from "zod";
import { kiBloeckeUebernehmen, neueId, type Block, type KiSeite, type KiVideos, type SeitenBlock, type VorhersageBlock } from "@/lib/bloecke";

/**
 * „Erst raten, dann aufdecken“ beim KI-Seitenbau (Schalter lernen_interaktiv, Anweisung VORHERSAGE_TEXT in lib/ki-bau.ts).
 *
 * Die KI liefert nur flache Bausteine. Eine Vorhersage schreibt sie als eigenen Eintrag
 *   {"typ":"vorhersage","frage":"…","antworten":[…],"richtig":0,"erklaerung":"…","aufdecken":1}
 * und die nächsten `aufdecken` Bausteine (1–3) sind der Inhalt, der erst nach dem Raten aufgeht. Das Schema der KI-Seite
 * (kiSeiteSchema) kennt „vorhersage“ nicht – deshalb wird sie vor dem Prüfen herausgezogen und danach als Layout-Block
 * um die folgenden Bausteine gelegt. Höchstens eine pro Seite.
 */

const kiVorhersage = z.object({
  typ: z.literal("vorhersage"),
  frage: z.string().trim().min(1),
  antworten: z.array(z.string()).optional(),
  richtig: z.number().int().optional(),
  erklaerung: z.string().optional(),
  aufdecken: z.number().int().optional(),
});
type KiVorhersage = z.infer<typeof kiVorhersage>;

/** Vorhersagen aus der rohen KI-Antwort holen: zurück kommt die Antwort ohne sie und wo sie standen (Index im Rest) */
export function vorhersageHerausziehen(roh: unknown): { roh: unknown; marken: Map<number, KiVorhersage> } {
  const marken = new Map<number, KiVorhersage>();
  if (!roh || typeof roh !== "object" || !Array.isArray((roh as { bloecke?: unknown }).bloecke)) return { roh, marken };
  const rest: unknown[] = [];
  for (const b of (roh as { bloecke: unknown[] }).bloecke) {
    if (b && typeof b === "object" && (b as { typ?: unknown }).typ === "vorhersage") {
      const g = kiVorhersage.safeParse(b);
      // nur die erste (höchstens eine pro Seite)
      if (g.success && marken.size === 0) marken.set(rest.length, g.data);
      continue;
    }
    rest.push(b);
  }
  return { roh: { ...(roh as object), bloecke: rest }, marken };
}

/** Eine Vorhersage der KI als Layout-Block (ohne Inhalt) – Antworten und Index geprüft */
function alsBlock(v: KiVorhersage): VorhersageBlock {
  const antworten = (v.antworten ?? [])
    .map((a) => a.trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 6);
  const richtig = antworten.length >= 2 && v.richtig !== undefined && v.richtig >= 0 && v.richtig < antworten.length ? v.richtig : -1;
  return {
    id: neueId(),
    typ: "vorhersage",
    frage: v.frage.slice(0, 1000),
    antworten: antworten.length >= 2 ? antworten : [],
    richtig,
    erklaerung: (v.erklaerung ?? "").trim().slice(0, 30_000),
    bloecke: [],
  };
}

/**
 * Wie kiBloeckeUebernehmen, aber mit den herausgezogenen Vorhersagen: die folgenden Bausteine kommen in den Layout-Block.
 * Überschriften werden nie verschluckt; ohne Inhalt fällt die Vorhersage weg.
 */
export function kiSeitenBloeckeUebernehmen(ki: KiSeite["bloecke"], marken: Map<number, KiVorhersage>, alt: Block[], videos: KiVideos = new Map()): SeitenBlock[] {
  const aus: SeitenBlock[] = [];
  const behalten = new Set<string>();
  let offen: { block: VorhersageBlock; rest: number } | null = null;
  const schliessen = () => {
    if (offen && offen.block.bloecke.length) aus.push(offen.block);
    offen = null;
  };
  ki.forEach((k, i) => {
    const v = marken.get(i);
    if (v) {
      schliessen();
      offen = { block: alsBlock(v), rest: Math.min(3, Math.max(1, v.aufdecken ?? 1)) };
    }
    // „behalten“ nur einmal (kiBloeckeUebernehmen sieht hier immer nur einen Baustein)
    if (k.typ === "behalten") {
      if (behalten.has(k.id)) return;
      behalten.add(k.id);
    }
    const [b] = kiBloeckeUebernehmen([k], alt, videos);
    if (!b) return;
    if (offen && b.typ === "ueberschrift") schliessen();
    if (offen) {
      offen.block.bloecke.push(b);
      if (--offen.rest === 0) schliessen();
    } else aus.push(b);
  });
  schliessen();
  return aus;
}
