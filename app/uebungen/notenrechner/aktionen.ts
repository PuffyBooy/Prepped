"use server";
/** Etappe 14: Notenrechner speichern (lib/notenrechner.ts). Gerechnet wird im Browser (lib/notenrechner-rechnen.ts). */
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { notenSpeichern } from "@/lib/notenrechner";
import { eintraegeLesen, gewichteLesen } from "@/lib/notenrechner-rechnen";
import { nutzerPflicht } from "@/lib/session";

export async function notenSpeichernAktion(fach: string, eintraege: unknown, gewichte: unknown, ziel: number): Promise<{ ok: boolean; text: string }> {
  await funktionPflicht("notenrechner");
  fach = pruefeText(fach, "fach", 60);
  ziel = pruefeZahl(ziel, "ziel");
  const ich = await nutzerPflicht();
  if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(fach)) return { ok: false, text: "Dieses Fach gibt es nicht." };
  if (!Number.isInteger(ziel) || ziel < 1 || ziel > 4) return { ok: false, text: "Zielnote 1 bis 4." };
  await notenSpeichern(ich.id, fach, { eintraege: eintraegeLesen(eintraege), gewichte: gewichteLesen(gewichte), ziel });
  return { ok: true, text: "Gespeichert." };
}
