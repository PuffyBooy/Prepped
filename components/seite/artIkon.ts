import type { IkonName } from "@/components/Ikon";
import type { SeitenArt } from "@/lib/stile/seite";

/** Strich-Icon je Art einer Lernseite (statt Emojis/Glyphen): Stoff, Lernkarten, Übungen, Probetest, sonstige */
export const ART_IKON: Record<SeitenArt, IkonName> = {
  stoff: "stoff",
  lernkarten: "karten",
  uebungen: "ziel",
  probetest: "uhr",
  andere: "datei",
};
