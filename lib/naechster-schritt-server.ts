import "server-only";
/**
 * Schalter „naechster_schritt“: was die Ergebniskarten für ihren einen Vorschlag brauchen (Regeln: lib/naechster-schritt.ts).
 * Nur lesen, nichts speichern. Schalter aus → null (dann sieht jede Karte aus wie vorher).
 */
import { naechstesThemaWaehlen, type Ziel } from "@/lib/naechster-schritt";
import { themenLesen } from "@/lib/inhalte";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { kantenLesen } from "@/lib/wissenslandkarte";
import { inhaltOptionen } from "@/lib/zugang";

export type NaechsterSchrittDaten = {
  /** nächstes Thema (bei 100 %) */
  ziel: Ziel | null;
  /** wohin mit den Fehlern: Fehler-Training (falls an), sonst Fehlerheft; null = Fehlerheft aus */
  fehlerHref: string | null;
  training: boolean;
};

/** fach + themen („fach/thema“) des Sets bzw. der Seite. Ohne Schalter: null. */
export async function naechsterSchrittDaten(ich: AktuellerNutzer, { fach, themen }: { fach: string | null; themen: string[] }): Promise<NaechsterSchrittDaten | null> {
  if (ich.ansichtVon || !(await schalterAn("naechster_schritt", ich))) return null;
  // ins Fehlerheft kommen nur Fehler von Schüler:innen (app/uebungen/aktionen.ts ergebnisseMelden)
  const [heftAn, training] = await Promise.all([schalterAn("fehlerheft", ich), schalterAn("fehler_training", ich)]);
  const heft = heftAn && ich.rolle === "mitglied";
  const q = fach ? `?fach=${encodeURIComponent(fach)}` : "";
  const fehlerHref = heft ? (training ? `/uebungen/fehlerheft/training${q}` : `/uebungen/fehlerheft${q}`) : null;
  return { ziel: fach ? await naechstesThema(ich, fach, themen).catch(() => null) : null, fehlerHref, training: heft && training };
}

/** Das nächste Thema, das die Person sehen darf (Wissenslandkarte nur, wenn ihr Schalter an ist) */
async function naechstesThema(ich: AktuellerNutzer, fach: string, aktuell: string[]): Promise<Ziel | null> {
  const eigene = aktuell.filter((id) => id.startsWith(`${fach}/`));
  if (!eigene.length) return null;
  const [themen, karte] = await Promise.all([inhaltOptionen(ich).then((o) => themenLesen(fach, o)), schalterAn("wissenslandkarte", ich)]);
  const liste = themen.filter((t) => !t.nachschlagen && t.sichtbar);
  const kanten = karte ? await kantenLesen(fach) : [];
  const id = naechstesThemaWaehlen(
    liste.map((t) => t.id),
    eigene,
    kanten,
  );
  const t = id ? liste.find((x) => x.id === id) : null;
  return t ? { titel: t.titel, href: `/${t.fach}/${t.slug}`, art: "thema" } : null;
}
