"use server";
/**
 * „Unklar?“ markieren (Schalter unklar_markieren, lib/unklar.ts): Knopf unter Bausteinen der Lernseite
 * (components/bloecke/LernenInteraktiv.tsx). Nur angemeldete Personen, die die Seite sehen dürfen; nicht beim
 * „Ansehen als“ und nicht in der Demo. `an` = markieren, sonst zurücknehmen („Rückgängig“).
 */
import { bloeckeFlach } from "@/lib/bloecke";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { themaLesen } from "@/lib/inhalte";
import { schalterAn } from "@/lib/schalter";
import { nutzerLesen } from "@/lib/session";
import { seiteRohLesen } from "@/lib/stoff";
import { unklarMarkieren, unklarZuruecknehmen } from "@/lib/unklar";
import { inhaltOptionen } from "@/lib/zugang";

export async function unklarAktion(seiteId: number, blockId: string, an: boolean): Promise<{ ok: boolean }> {
  seiteId = pruefeZahl(seiteId, "seiteId");
  blockId = pruefeText(blockId, "blockId", 40);
  an = pruefeWahr(an, "an");
  const ich = await nutzerLesen();
  if (!ich || ich.ansichtVon || ich.demo || !(await schalterAn("unklar_markieren", ich))) return { ok: false };
  const seite = await seiteRohLesen(seiteId);
  if (!seite || !bloeckeFlach(seite.bloecke).some((b) => b.id === blockId)) return { ok: false };
  // Nur Seiten, die die Person auch sehen darf (wie die Lernseite selbst: lib/inhalte.ts mit lib/zugang.ts)
  const [fach, thema] = seite.themaId.split("/");
  const t = await themaLesen(fach, thema, await inhaltOptionen(ich));
  if (!t?.bereiche.some((b) => b.quelle === "seite" && b.seiteId === seiteId)) return { ok: false };
  if (an) await unklarMarkieren(ich.id, seiteId, blockId);
  else await unklarZuruecknehmen(ich.id, seiteId, blockId);
  return { ok: true };
}
