import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";
import { heuteInWien } from "@/lib/zeit";

/** Hinweis für alle oben auf jeder Seite (z. B. „Morgen 18–19 Uhr Wartung“). Im Admin unter System einstellbar. */
export type Banner = { text: string; art: "info" | "warnung"; bis: string | null };
const SCHLUESSEL = "banner";

export async function bannerRoh(): Promise<Banner> {
  try {
    const b = JSON.parse((await lesen(SCHLUESSEL)) ?? "{}") as Partial<Banner>;
    return { text: b.text ?? "", art: b.art === "warnung" ? "warnung" : "info", bis: b.bis ?? null };
  } catch {
    return { text: "", art: "info", bis: null };
  }
}

/** Der Banner, falls gerade einer gilt (nicht leer, nicht abgelaufen) */
export async function bannerLesen(): Promise<Banner | null> {
  const b = await bannerRoh();
  if (!b.text.trim()) return null;
  if (b.bis && b.bis < heuteInWien()) return null;
  return b;
}

export async function bannerSpeichern(b: Banner) {
  await schreiben(SCHLUESSEL, JSON.stringify(b));
}
