"use server";
/**
 * Etappe 4: „Fehler melden“ auf einer Lernseite (components/FehlerMelden.tsx, lib/meldungen.ts).
 * Nur angemeldete Personen, für die der Schalter fehler_melden an ist; nicht in der Demo und nicht beim „Ansehen als“.
 * Thema, Seite und Gruppe liest der Server selbst aus dem Pfad (nur Stoff, den die Person sehen darf).
 */
import { pruefeText } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { bereichLesen, fachLesen } from "@/lib/inhalte";
import { istMeldeGrund, meldeGrenze, meldungAnlegen, TEXT_MAX } from "@/lib/meldungen";
import { nachMeldung } from "@/lib/klasse-teilen";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerLesen } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";

export type MeldenErgebnis = { ok: boolean; text: string };

const SLUG = /^[a-z0-9-]{1,120}$/;

export async function fehlerMeldenAktion(fach: string, thema: string, bereich: string, grund: string, text: string): Promise<MeldenErgebnis> {
  fach = pruefeText(fach, "fach", 120);
  thema = pruefeText(thema, "thema", 120);
  bereich = pruefeText(bereich, "bereich", 120);
  grund = pruefeText(grund, "grund", 40);
  text = pruefeText(text, "text", TEXT_MAX + 100).trim();
  try {
    const ich = await nutzerLesen();
    if (!ich) return { ok: false, text: "Bitte melde dich an." };
    const demo = demoSperre(ich);
    if (demo) return { ok: false, text: demo };
    if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Melden geht hier nicht." };
    if (!(await schalterAn("fehler_melden", ich))) return { ok: false, text: "Fehler melden ist gerade nicht eingeschaltet." };
    if (!istMeldeGrund(grund)) return { ok: false, text: "Bitte wähle einen Grund." };
    if (text.length > TEXT_MAX) return { ok: false, text: `Höchstens ${TEXT_MAX} Zeichen.` };
    if (grund === "anderes" && !text) return { ok: false, text: "Bitte schreib kurz, worum es geht." };
    if (![fach, thema, bereich].every((s) => SLUG.test(s))) return { ok: false, text: "Diese Seite gibt es nicht." };
    const f = await fachLesen(fach);
    const gefunden = f ? await bereichLesen(f.slug, thema, bereich, await inhaltOptionen(ich)) : null;
    if (!gefunden) return { ok: false, text: "Diese Seite gibt es nicht (mehr)." };
    const grenze = await meldeGrenze(ich.id);
    if (grenze) return { ok: false, text: grenze };
    const neu = await meldungAnlegen({
      userId: ich.id,
      themaId: gefunden.thema.id,
      seiteId: gefunden.bereich.quelle === "seite" ? gefunden.bereich.seiteId : null,
      grund,
      text,
      pfad: `/${fach}/${thema}/${bereich}`,
    });
    await protokollieren("info", "meldungen", `Meldung #${neu.id} (${grund}) zu ${gefunden.bereich.id}`, { id: ich.id, name: ich.benutzername }, { zielId: ich.id });
    // Schalter „klasse_teilen“: selbst mit der Klasse geteilter Stoff verschwindet bei „unpassend“/„Urheberrecht“ sofort
    // wieder aus der Klasse (nur noch für die Besitzerin sichtbar), bis der Admin sich die Meldung angesehen hat
    if (await nachMeldung(gefunden.thema.id, grund, ich.id))
      await protokollieren("warnung", "stoff", `Selbst geteilt: ${gefunden.thema.id} nach Meldung #${neu.id} (${grund}) automatisch zurückgezogen`, null, { zielId: ich.id });
    return { ok: true, text: "Danke, wir schauen es uns an." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "fehler-melden") };
  }
}
