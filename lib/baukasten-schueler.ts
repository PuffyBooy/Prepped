import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { themaInfo, type material } from "@/lib/db/schema";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { gruppeMitRechten } from "@/lib/gruppen";
import { budgetStand } from "@/lib/ki-bau";
import { darfMaterialVerwalten } from "@/lib/material";
import { plusGrund } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { darfThemaBearbeiten } from "@/lib/stoff";

/**
 * Etappe 5: Baukasten für Schüler (Schalter „baukasten_schueler“). Die EINE Stelle, an der entschieden wird, wer eine
 * Seite im Baukasten (/baukasten/<seite>) bearbeiten darf – für die Seite, alle Server-Funktionen des Baukastens und den
 * Knopf „Bearbeiten“ auf der Lernseite.
 *   - wie bisher: Admin und Lehrkräfte auf ihren eigenen Themen (lib/stoff.ts darfThemaBearbeiten)
 *   - NEU, nur mit Schalter: Lernstoff einer Gruppe (thema_info.klasse_id, Gruppe mit art „gruppe“, aus dem Schüler-Upload)
 *       · die Person, die hochgeladen hat (thema_info.besitzerId), solange sie in der Gruppe ist
 *       · die Gruppen-Admins dieser Gruppe – aber nur freigegebene (sichtbare) Seiten, keine Entwürfe anderer
 *     Andere Mitglieder dürfen nicht bearbeiten (sie haben „Fehler melden“). Nicht in der Demo, nicht beim „Ansehen als“.
 *   - Selbst bauen (Schalter „selbst_bauen“ oder „baukasten_schueler“): eigener privater Stoff (thema_info.privat) – nur die
 *     Person, der er gehört (klasseId ist dann null). Dieselben Grenzen wie beim Gruppen-Stoff.
 * Was Schüler im Baukasten NICHT dürfen: veröffentlichen/verstecken, alter Editor (beides Lehrkraft-Aktionen) und
 * die KI nur mit Plus („Eigene Übungen mit KI“), Eltern-OK und solange Kostenbremse/Budget es erlauben (kiGrund).
 */

export type BaukastenZugang =
  | { art: "lehrkraft" }
  /** Schüler-Weg: Gruppen-Stoff (klasseId) oder – Selbst bauen – eigener privater Stoff (klasseId null) */
  | { art: "gruppe"; klasseId: number | null; rolle: "hochgeladen" | "gruppen_admin" };

/** Darf diese Person (Schüler:in) die Seite als Gruppen-Lernstoff bearbeiten? null = nein */
export async function darfGruppenSeiteBearbeiten(
  ich: AktuellerNutzer,
  s: { themaId: string; sichtbar: boolean },
): Promise<Extract<BaukastenZugang, { art: "gruppe" }> | null> {
  if (ich.demo || ich.ansichtVon) return null;
  const [info] = await db
    .select({ klasseId: themaInfo.klasseId, besitzerId: themaInfo.besitzerId, privat: themaInfo.privat, selbstGeteiltAm: themaInfo.selbstGeteiltAm })
    .from(themaInfo)
    .where(eq(themaInfo.themaId, s.themaId));
  // Selbst bauen: eigener privater Stoff
  if (info?.privat) {
    if (info.besitzerId !== ich.id || ich.rolle !== "mitglied") return null;
    if (!(await schalterAn("selbst_bauen", ich)) && !(await schalterAn("baukasten_schueler", ich))) return null;
    return { art: "gruppe", klasseId: null, rolle: "hochgeladen" };
  }
  // Schalter „klasse_teilen“: selbst mit der Klasse geteilter Stoff bleibt für die Besitzerin bearbeitbar (wie privat;
  // Änderungen sieht die Klasse gleich – auf eigene Verantwortung, lib/klasse-teilen.ts)
  if (info?.selbstGeteiltAm) {
    if (info.besitzerId !== ich.id || ich.rolle !== "mitglied") return null;
    if (!(await schalterAn("selbst_bauen", ich)) && !(await schalterAn("baukasten_schueler", ich))) return null;
    return { art: "gruppe", klasseId: null, rolle: "hochgeladen" };
  }
  if (!info?.klasseId) return null;
  if (!(await schalterAn("baukasten_schueler", ich))) return null;
  // Rechte in der Gruppe nur über lib/gruppen.ts (Demo-Welt, Mitgliedschaft)
  const z = await gruppeMitRechten(ich, info.klasseId);
  if (!z || z.g.art !== "gruppe" || !z.rolle) return null;
  if (info.besitzerId === ich.id)
    return { art: "gruppe", klasseId: info.klasseId, rolle: "hochgeladen" };
  if (z.rolle === "gruppen_admin" && s.sichtbar)
    return { art: "gruppe", klasseId: info.klasseId, rolle: "gruppen_admin" };
  return null;
}

/** Wer darf die Seite im Baukasten bearbeiten – Lehrkraft-Weg (wie bisher) oder Gruppen-Weg (neu)? null = niemand */
export async function baukastenZugang(
  ich: AktuellerNutzer,
  s: { themaId: string; sichtbar: boolean },
): Promise<BaukastenZugang | null> {
  if (await darfThemaBearbeiten(ich, s.themaId)) return { art: "lehrkraft" };
  return darfGruppenSeiteBearbeiten(ich, s);
}

/**
 * Darf die KI im Baukasten laufen? null = ja, sonst ein freundlicher Text. Für alle: KI eingerichtet, Kostenbremse und
 * Monatsbudget (lib/ki-bau.ts budgetStand). Auf dem Gruppen-Weg zusätzlich Eltern-Zustimmung (lib/eltern.ts), die
 * KI-Einwilligung (Schüler:innen, lib/einwilligung.ts – Seitentext, Wunsch und eigene Dateien gehen an die KI) und Plus
 * („Eigene Übungen mit KI“, lib/plaene.ts) – wie beim Gruppen-Upload (lib/schueler-upload.ts).
 * Gilt für alle KI-Wege im Baukasten: KI am Block, „Eigener Wunsch“ (Klären) und „Mach daraus eine Lernseite“.
 */
export async function baukastenKiGrund(
  ich: AktuellerNutzer,
  zugang: BaukastenZugang,
): Promise<string | null> {
  if (ich.demo) return "In der Demo ist die KI im Baukasten aus.";
  if (zugang.art === "gruppe") {
    const eltern = await kiSperrGrund(ich);
    if (eltern) return eltern;
    const einwilligung = await schuelerKiEinwilligungGrund(ich);
    if (einwilligung) return einwilligung;
    const plus = await plusGrund(ich, "ki_uebungen");
    if (plus) return plus;
  }
  const budget = await budgetStand(ich);
  return budget.aktiv ? null : budget.grund;
}

/** Meldung, wenn auf dem Schüler-Weg eine Originaldatei auf die Seite soll (siehe originaleGrund) */
export const ORIGINALE_NICHT_TEILEN =
  "Originaldateien (Fotos, PDFs, z. B. aus Schulbüchern) kommen nicht auf geteilte Lernseiten – dort steht nur, was die KI daraus gemacht hat. Nimm deine Datei stattdessen für „KI aus Material“.";

/**
 * Urheberrecht (§ 42 Abs 5, § 18a UrhG): Auf dem Schüler-Weg (Gruppen-Stoff, Selbst bauen – kann später für alle
 * freigegeben werden) darf keine NEUE Datei als Baustein (Datei, Bild, Video …) auf die Seite. So bleiben hochgeladene
 * Originale privat; geteilt wird nur die Lernseite. Lehrkräfte (eigene Klasse, § 42g UrhG) und der Admin dürfen weiter.
 * null = ok, sonst ORIGINALE_NICHT_TEILEN.
 */
export function originaleGrund(zugang: BaukastenZugang, vorher: number[], nachher: number[]): string | null {
  if (zugang.art !== "gruppe") return null;
  const alt = new Set(vorher);
  return nachher.some((id) => !alt.has(id)) ? ORIGINALE_NICHT_TEILEN : null;
}

/** Darf diese Person das Material im Baukasten verwenden (KI „aus Material“)? Gruppen-Weg: nur eigene Dateien */
export function darfMaterialImBaukasten(
  ich: AktuellerNutzer,
  m: typeof material.$inferSelect,
  zugang: BaukastenZugang,
) {
  if (zugang.art === "gruppe") return m.besitzerId === ich.id;
  return darfMaterialVerwalten(ich, m);
}
