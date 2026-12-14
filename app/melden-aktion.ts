"use server";
/**
 * Kinderschutz (Schalter „melden“, DSA Art. 16): Personen, Gruppen und Gruppeninhalte melden; Personen blockieren und
 * die Blockierung aufheben. Regeln: lib/meldungen.ts (was man melden kann und darf) und lib/blockieren.ts.
 * Für alle Angemeldeten (auch unter 14); nicht in der Demo und nicht beim „Ansehen als“.
 */
import { revalidatePath } from "next/cache";
import { blockieren, entblocken } from "@/lib/blockieren";
import { pruefeText } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { istKontaktGrund, istMeldeArt, meldeGrenze, meldeZielLesen, meldungAnlegen, TEXT_MAX } from "@/lib/meldungen";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerLesen, type AktuellerNutzer } from "@/lib/session";

export type MeldenErgebnis = { ok: boolean; text: string };

async function wer(): Promise<AktuellerNutzer | MeldenErgebnis> {
  const ich = await nutzerLesen();
  if (!ich) return { ok: false, text: "Bitte melde dich an." };
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Melden geht hier nicht." };
  if (!(await schalterAn("melden", ich))) return { ok: false, text: "Melden ist gerade nicht eingeschaltet. Schreib uns über Kontakt." };
  return ich;
}

/** art: person | gruppe | datei | frage | einladung; ziel: id (Person: user.id, sonst Zahl); grund: KONTAKT_GRUENDE */
export async function meldenAktion(art: string, ziel: string, grund: string, text: string): Promise<MeldenErgebnis> {
  art = pruefeText(art, "art", 20);
  ziel = pruefeText(ziel, "ziel", 100);
  grund = pruefeText(grund, "grund", 40);
  text = pruefeText(text, "text", TEXT_MAX + 100).trim();
  try {
    const ich = await wer();
    if (!("id" in ich)) return ich;
    if (!istMeldeArt(art)) return { ok: false, text: "Das kann man nicht melden." };
    if (!istKontaktGrund(grund)) return { ok: false, text: "Bitte wähle einen Grund." };
    if (text.length > TEXT_MAX) return { ok: false, text: `Höchstens ${TEXT_MAX} Zeichen.` };
    if (grund === "anderes" && !text) return { ok: false, text: "Bitte schreib kurz, worum es geht." };
    const z = await meldeZielLesen(ich, art, ziel);
    if (!z) return { ok: false, text: "Das gibt es nicht (mehr)." };
    const grenze = await meldeGrenze(ich.id);
    if (grenze) return { ok: false, text: grenze };
    const neu = await meldungAnlegen({
      userId: ich.id,
      themaId: "",
      seiteId: null,
      klasseId: z.klasseId,
      grund,
      text,
      pfad: z.pfad,
      art,
      zielUserId: z.zielUserId,
      objektId: z.objektId,
      objektText: z.objektText,
    });
    await protokollieren("warnung", "meldungen", `Meldung #${neu.id} (${art}, ${grund})`, { id: ich.id, name: ich.benutzername }, { zielId: z.zielUserId });
    revalidatePath("/admin/meldungen");
    return { ok: true, text: "Danke, wir schauen es uns an. Du bekommst Bescheid in deinem Postfach." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "melden") };
  }
}

/** Person blockieren (ziel = user.id) */
export async function blockierenAktion(ziel: string): Promise<MeldenErgebnis> {
  ziel = pruefeText(ziel, "ziel", 100);
  try {
    const ich = await wer();
    if (!("id" in ich)) return ich;
    const neu = await blockieren(ich, ziel);
    if (neu) await protokollieren("info", "klassen", `${ich.benutzername} hat eine Person blockiert`, { id: ich.id, name: ich.benutzername }, { zielId: ziel });
    revalidatePath("/", "layout");
    return { ok: true, text: "Blockiert. Die Person kann dich nicht mehr einladen und sieht dein Profil nicht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "blockieren") };
  }
}

/** Blockierung aufheben */
export async function entblockenAktion(ziel: string): Promise<MeldenErgebnis> {
  ziel = pruefeText(ziel, "ziel", 100);
  try {
    const ich = await nutzerLesen();
    if (!ich) return { ok: false, text: "Bitte melde dich an." };
    if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Melden geht hier nicht." };
    await entblocken(ich.id, ziel);
    revalidatePath("/", "layout");
    return { ok: true, text: "Blockierung aufgehoben." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "blockieren") };
  }
}
