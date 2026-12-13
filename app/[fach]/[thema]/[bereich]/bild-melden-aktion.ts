"use server";
/**
 * „Bild melden“ unter Bildern aus freien Quellen (Schalter freie_bilder, lib/freie-bilder.ts). Für alle Angemeldeten, die
 * das Bild sehen dürfen; nicht in der Demo und nicht beim „Ansehen als“. Landet als Meldung (mit material_id) im Admin
 * unter Postfach → Meldungen – dort kann der Admin das Bild entfernen oder ersetzen.
 */
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { webbildZuMaterial } from "@/lib/freie-bilder";
import { darfMaterialSehen, materialLesen } from "@/lib/material";
import { istMeldeGrund, meldeGrenze, meldungAnlegen, TEXT_MAX } from "@/lib/meldungen";
import { protokollieren } from "@/lib/protokoll";
import { demoSperre, nutzerLesen } from "@/lib/session";
import { seitenMitMaterial } from "@/lib/stoff";

export async function bildMeldenAktion(materialId: number, grund: string, text: string, pfad: string): Promise<{ ok: boolean; text: string }> {
  materialId = pruefeZahl(materialId, "materialId");
  grund = pruefeText(grund, "grund", 40);
  text = pruefeText(text, "text", TEXT_MAX + 100).trim();
  pfad = pruefeText(pfad, "pfad", 400);
  try {
    const ich = await nutzerLesen();
    if (!ich) return { ok: false, text: "Bitte melde dich an." };
    const demo = demoSperre(ich);
    if (demo) return { ok: false, text: demo };
    if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Melden geht hier nicht." };
    if (!istMeldeGrund(grund)) return { ok: false, text: "Bitte wähle einen Grund." };
    if (text.length > TEXT_MAX) return { ok: false, text: `Höchstens ${TEXT_MAX} Zeichen.` };
    const m = await materialLesen(materialId);
    const w = m ? await webbildZuMaterial(materialId) : null;
    if (!m || !w || !(await darfMaterialSehen(ich, m))) return { ok: false, text: "Dieses Bild gibt es nicht (mehr)." };
    const grenze = await meldeGrenze(ich.id);
    if (grenze) return { ok: false, text: grenze };
    const seite = (await seitenMitMaterial(materialId))[0];
    const neu = await meldungAnlegen({
      userId: ich.id,
      themaId: seite?.themaId ?? m.themaId ?? "",
      seiteId: seite?.id ?? null,
      materialId,
      grund,
      text: `Bild „${w.titel}“ (${w.lizenz}, ${w.quelleName})${text ? `: ${text}` : ""}`,
      pfad: pfad.startsWith("/") ? pfad : "",
    });
    await protokollieren("info", "meldungen", `Meldung #${neu.id} (${grund}) zu Webbild #${materialId}`, { id: ich.id, name: ich.benutzername }, { zielId: ich.id });
    return { ok: true, text: "Danke, wir schauen es uns an." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "fehler-melden") };
  }
}
