"use server";
/** Konto → Sicherheit: angemeldete Geräte abmelden (lib/geraete.ts) */
import { revalidatePath } from "next/cache";
import { pruefeText } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { aktuelleSitzungId, andereAbmelden, geraetAbmelden } from "@/lib/geraete";
import { protokollieren } from "@/lib/protokoll";
import { demoSperre, nutzerPflicht } from "@/lib/session";

type Antwort = { ok: boolean; text: string };

/** Ein anderes Gerät abmelden */
export async function geraetAbmeldenAktion(id: string): Promise<Antwort> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeText(id, "id", 100);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Beim „Als Nutzer ansehen“ können keine Geräte abgemeldet werden." };
  try {
    const weg = await geraetAbmelden(ich.id, id);
    if (!weg) return { ok: false, text: "Dieses Gerät gibt es nicht mehr – oder es ist das, mit dem du gerade da bist." };
    await protokollieren("info", "konten", `${ich.benutzername} hat ein Gerät abgemeldet`, { id: ich.id, name: ich.benutzername });
    revalidatePath("/konto/sicherheit");
    return { ok: true, text: "Das Gerät ist abgemeldet." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "geraet-abmelden") };
  }
}

/** Alle anderen Geräte abmelden – nur dieses bleibt angemeldet */
export async function andereAbmeldenAktion(): Promise<Antwort> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Beim „Als Nutzer ansehen“ können keine Geräte abgemeldet werden." };
  try {
    const aktuellId = await aktuelleSitzungId();
    if (!aktuellId) return { ok: false, text: "Du bist nicht mehr angemeldet. Bitte melde dich neu an." };
    const anzahl = await andereAbmelden(ich.id, aktuellId);
    if (anzahl === 0) return { ok: true, text: "Du warst sonst nirgends angemeldet." };
    await protokollieren("info", "konten", `${ich.benutzername} hat sich auf ${anzahl === 1 ? "1 anderen Gerät" : `${anzahl} anderen Geräten`} abgemeldet`, {
      id: ich.id,
      name: ich.benutzername,
    });
    revalidatePath("/konto/sicherheit");
    return { ok: true, text: anzahl === 1 ? "1 anderes Gerät ist abgemeldet." : `${anzahl} andere Geräte sind abgemeldet.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "andere-abmelden") };
  }
}
