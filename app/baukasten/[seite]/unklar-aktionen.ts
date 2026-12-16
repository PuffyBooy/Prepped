"use server";
/**
 * Schalter unklar_markieren im Baukasten: „Erledigt“ setzt die Zählung „3× unklar“ eines Bausteins zurück (lib/unklar.ts).
 * Nur wer die Seite im Baukasten bearbeiten darf (lib/baukasten-schueler.ts → baukastenZugang); nicht in der Demo.
 */
import { baukastenZugang } from "@/lib/baukasten-schueler";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { schalterAn } from "@/lib/schalter";
import { demoGesperrt, nutzerPflicht } from "@/lib/session";
import { seiteRohLesen } from "@/lib/stoff";
import { unklarErledigt } from "@/lib/unklar";

export async function unklarErledigtAktion(seiteId: number, blockId: string): Promise<{ ok: boolean }> {
  seiteId = pruefeZahl(seiteId, "seiteId");
  blockId = pruefeText(blockId, "blockId", 40);
  const ich = await nutzerPflicht();
  if ((await demoGesperrt()) || !(await schalterAn("unklar_markieren", ich))) return { ok: false };
  const s = await seiteRohLesen(seiteId);
  if (!s || !(await baukastenZugang(ich, s))) return { ok: false };
  await unklarErledigt(seiteId, blockId);
  return { ok: true };
}
