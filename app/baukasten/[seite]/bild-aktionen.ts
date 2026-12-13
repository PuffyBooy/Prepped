"use server";
/**
 * Baukasten → Bild-Baustein → „Bild aus dem Internet suchen“ (Schalter freie_bilder, lib/freie-bilder.ts).
 * Rechte wie beim Speichern der Seite (baukastenZugang), nicht in der Demo und nicht beim „Ansehen als“, mit Bremse.
 * Der Browser schickt beim Übernehmen nur den Schlüssel des Treffers – Lizenz und Urheber liest der Server neu.
 */
import type { MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import { baukastenZugang } from "@/lib/baukasten-schueler";
import { kiSperrGrund } from "@/lib/eltern";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { bilderSuchen, bildUebernehmen, mitVorschau, type TrefferAnzeige } from "@/lib/freie-bilder";
import { materialInfos } from "@/lib/material";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { seiteRohLesen } from "@/lib/stoff";
import { bremse, warteText } from "@/lib/versuchsbremse";

async function pruefen(seiteId: number) {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) throw new NutzerFehler(demo);
  if (ich.ansichtVon) throw new NutzerFehler("Nur ansehen: Das geht hier nicht.");
  if (!(await schalterAn("freie_bilder", ich))) throw new NutzerFehler("Bilder aus dem Internet sind noch nicht eingeschaltet.");
  // die Bildsuche prüft jedes Bild mit der KI – unter 14 ohne Eltern-OK gesperrt wie alle KI-Funktionen
  const kiGrund = await kiSperrGrund(ich);
  if (kiGrund) throw new NutzerFehler(kiGrund);
  const s = Number.isInteger(seiteId) && seiteId > 0 ? await seiteRohLesen(seiteId) : null;
  if (!s || !(await baukastenZugang(ich, s))) throw new NutzerFehler("Diese Seite gehört nicht dir.");
  return { ich, s };
}

export type BildSucheErgebnis = { ok: boolean; text: string; treffer: TrefferAnzeige[] };

export async function bildSucheAktion(seiteId: number, suche: string): Promise<BildSucheErgebnis> {
  seiteId = pruefeZahl(seiteId, "seiteId");
  suche = pruefeText(suche, "suche", 200);
  try {
    const { ich } = await pruefen(seiteId);
    const warten = bremse("bildSuche", ich.id);
    if (warten) return { ok: false, text: warteText(warten), treffer: [] };
    const { treffer, fehler } = await bilderSuchen(suche);
    if (fehler) return { ok: false, text: fehler, treffer: [] };
    const anzeige = await mitVorschau(treffer, 12);
    return { ok: true, text: anzeige.length ? "" : "Keine freien Bilder gefunden. Probier einen anderen Begriff (gern auch auf Englisch).", treffer: anzeige };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "bildsuche"), treffer: [] };
  }
}

export type BildUebernahme = { ok: true; material: MaterialInfo } | { ok: false; text: string };

export async function bildUebernehmenAktion(seiteId: number, schluessel: string, suche: string): Promise<BildUebernahme> {
  seiteId = pruefeZahl(seiteId, "seiteId");
  schluessel = pruefeText(schluessel, "schluessel", 400);
  suche = pruefeText(suche, "suche", 200);
  try {
    const { ich, s } = await pruefen(seiteId);
    const warten = bremse("bildUebernehmen", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const r = await bildUebernehmen(ich, schluessel, { themaId: s.themaId, suche });
    if (!r.ok) return { ok: false, text: r.geprueft ? `Dieses Bild passt nicht: ${r.grund} Bitte ein anderes wählen.` : r.grund };
    const info = (await materialInfos([r.materialId]))[r.materialId];
    if (!info) return { ok: false, text: "Das Bild ist nicht mehr da." };
    return { ok: true, material: { ...info, url: info.url ?? undefined } };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "bildsuche") };
  }
}
