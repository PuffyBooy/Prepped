"use server";
/**
 * Etappe 15 (Schalter „baukasten_modi“): Server-Funktionen für Einfach/Profi im Baukasten – Modus merken, KI-Zähler
 * lesen und der KI-Knopf „Mach daraus eine Lernseite“ (Einfach-Modus). Rechte wie in ./aktionen.ts
 * (lib/baukasten-schueler.ts baukastenZugang/baukastenKiGrund).
 */
import { bloeckeFlach, bloeckeZuText, type SeitenBlock } from "@/lib/bloecke";
import { baukastenKiGrund, baukastenZugang } from "@/lib/baukasten-schueler";
import { kiBaustein, type KiBausteinErgebnis } from "@/lib/baukasten/ki";
import { kiBuchen, kiZaehler, MODI, modusMerken, type BaukastenModus, type KiZaehler } from "@/lib/baukasten-modus";
import { pruefeAuswahl, pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { fachLesen } from "@/lib/inhalte";
import { demoGesperrt, nutzerPflicht } from "@/lib/session";
import { seiteRohLesen } from "@/lib/stoff";
import { bremse, warteText } from "@/lib/versuchsbremse";

/** Gewählten Modus merken (pro Person) */
export async function baukastenModusAktion(modus: BaukastenModus): Promise<{ ok: boolean }> {
  await funktionPflicht("baukasten_modi");
  modus = pruefeAuswahl(modus, [...MODI], "modus");
  const ich = await nutzerPflicht();
  // Demo und „Ansehen als“: nur in der Oberfläche umschalten, nichts speichern
  if (ich.demo || ich.ansichtVon) return { ok: true };
  await modusMerken(ich.id, modus);
  return { ok: true };
}

/** KI-Zähler neu lesen (nach einer KI-Aktion) */
export async function baukastenKiZaehlerAktion(): Promise<KiZaehler> {
  await funktionPflicht("baukasten_modi");
  const ich = await nutzerPflicht();
  return kiZaehler(ich.id);
}

/** „Mach daraus eine Lernseite“: Text der Seite (oder das eingetippte Thema) → Bausteine für die ganze Seite */
export async function baukastenLernseiteAktion(
  seiteId: number,
  thema: string,
): Promise<{ ok: true; ergebnis: KiBausteinErgebnis; zaehler: KiZaehler } | { ok: false; text: string }> {
  await funktionPflicht("stoff");
  await funktionPflicht("baukasten_modi");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  seiteId = pruefeZahl(seiteId, "seiteId");
  thema = pruefeText(thema, "thema", 300).trim();
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await nutzerPflicht();
  let buchung: Awaited<ReturnType<typeof kiBuchen>> = null;
  try {
    const s = Number.isInteger(seiteId) && seiteId > 0 ? await seiteRohLesen(seiteId) : null;
    const zugang = s ? await baukastenZugang(ich, s) : null;
    if (!s || !zugang) throw new NutzerFehler("Diese Seite gehört nicht dir.");
    const seitenText = bloeckeZuText(bloeckeFlach(s.bloecke)).trim();
    if (!seitenText && thema.length < 2)
      return {
        ok: false,
        text: "Schreib zuerst ein paar Wörter zum Thema oder etwas Text auf die Seite.",
      };
    const warten = bremse("kiSeiten", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const kiGrund = await baukastenKiGrund(ich, zugang);
    if (kiGrund) return { ok: false, text: kiGrund };
    buchung = await kiBuchen(ich, zugang);
    if (buchung && !buchung.ok) return { ok: false, text: buchung.text };
    const fach = await fachLesen(s.themaId.split("/")[0]);
    const auswahl: SeitenBlock = {
      id: "lernseite",
      typ: "text",
      md: [thema ? `Thema: ${thema}` : "", seitenText.slice(0, 15_000)].filter(Boolean).join("\n\n"),
    };
    const ergebnis = await kiBaustein(ich, {
      aktion: "lernseite",
      auswahl,
      seitenTitel: s.titel,
      fach: fach?.name ?? s.themaId.split("/")[0],
      umfeld: [],
      materialIds: [],
    });
    return { ok: true, ergebnis, zaehler: await kiZaehler(ich.id) };
  } catch (e) {
    // Ein Fehlversuch der KI zählt nie
    if (buchung?.ok) await buchung.stornieren();
    return { ok: false, text: fehlerText(e, "baukasten-ki") };
  }
}
