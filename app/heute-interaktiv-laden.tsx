import "server-only";
/**
 * „Heute“ – Ausbau interaktives Lernen (Server-Teil, nur Schüler:innen): lädt, was die drei Schalter brauchen, und legt
 * fest, was gezeigt wird.
 *   heute_gestern  → gestern: Zeile mit Bezug aufs letzte Lernen statt der festen Zeile unter dem Gruß (lib/heute-gestern.ts)
 *   plan_anpassen  → ausgelassene Lerntage verteilen (idempotent, lib/dranbleiben.ts planAnpassen) und einmal Bescheid sagen
 *   fehler_revanche → Kurz-Revanche: ein fälliger Fehler zum direkt Lösen (lib/fehler-training.ts revancheLesen)
 * Höchstens EIN ungefragter Hinweis zusätzlich zur Begrüßung, in dieser Reihenfolge:
 *   1. „Lernplan angepasst“ (der Plan hat sich gerade geändert – das soll man wissen, Rückgängig nur hier sinnvoll)
 *   2. „Kurz-Revanche“ (kann warten; ersetzt die Zeile „Heute dran: n Fehler“ in der Kachel „Üben“)
 * Während der Einführungs-Tour kein Hinweis. „Als Nutzer ansehen“: nichts davon (privat).
 */
import { cookies } from "next/headers";
import type { Fach, Thema } from "@/lib/inhalte";
import { lernplaeneLesen, planAnpassen, type Lernplan } from "@/lib/dranbleiben";
import { tageListe } from "@/lib/dranbleiben-rechnen";
import { MAX_STUFE, revancheLesen } from "@/lib/fehler-training";
import { gesternZeile, type GesternZeile } from "@/lib/heute-gestern";
import { gesternDaten } from "@/lib/heute-gestern-daten";
import type { AktuellerNutzer } from "@/lib/session";
import { istBeta, schalterAn } from "@/lib/schalter";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { heuteInWien } from "@/lib/zeit";
import { HEUTE_INTERAKTIV, REVANCHE_WEG_COOKIE } from "./heute-interaktiv-texte";
import { PlanHinweis, RevancheKarte } from "./HeuteInteraktiv";

type Zuletzt = { thema: Thema; fach: Fach; bereich: Thema["bereiche"][number] | null }[];

export type HeuteInteraktiv = { gestern: GesternZeile | null; hinweis: React.ReactNode; revanche: boolean };

/** Text des Hinweises „Lernplan angepasst“ (Heute und Dranbleiben) */
export function planHinweisText(plan: Lernplan, heute: string, sprache: Sprache) {
  const t = HEUTE_INTERAKTIV[sprache].plan;
  const a = plan.anpassung!;
  const tage = tageListe(a.nach, heute, t.liste);
  return { text: a.wiederholungstag ? t.nurWiederholung(tage) : a.eng ? t.eng(tage) : t.verteilt(tage), unter: t.unter(a.anzahl, plan.titel) };
}

export async function heuteInteraktivLaden(ich: AktuellerNutzer, d: { zuletzt: Zuletzt; fehlerDran: number; tour: boolean; sprache: Sprache }): Promise<HeuteInteraktiv> {
  const leer: HeuteInteraktiv = { gestern: null, hinweis: null, revanche: false };
  if (ich.rolle !== "mitglied" || ich.ansichtVon) return leer;
  const [gesternAn, revancheAn, anpassenAn, planAn, trainingAn] = await Promise.all([
    schalterAn("heute_gestern", ich),
    // die Kurz-Revanche kommt aus dem Fehlerheft
    Promise.all([schalterAn("fehler_revanche", ich), schalterAn("fehlerheft", ich)]).then(([a, b]) => a && b),
    schalterAn("plan_anpassen", ich),
    // Lernpläne gibt es nur mit „Dranbleiben“ (Schalter „tagesziel“)
    schalterAn("tagesziel", ich),
    schalterAn("fehler_training", ich),
  ]);
  if (!gesternAn && !revancheAn && !anpassenAn) return leer;
  const heute = heuteInWien();
  // Pläne: mit „plan_anpassen“ erst verteilen (nicht in der Demo – die soll nichts speichern)
  const plaene = !planAn ? [] : anpassenAn && !ich.demo ? await planAnpassen(ich.id) : gesternAn ? await lernplaeneLesen(ich.id) : [];
  const gestern = gesternAn ? gesternZeile(await gesternDaten(ich.id, d.zuletzt, plaene, trainingAn), HEUTE_INTERAKTIV[d.sprache].gestern, (tag) => new Intl.DateTimeFormat(SPRACHEN[d.sprache].intl, { day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(`${tag}T12:00:00Z`))) : null;
  if (d.tour) return { ...leer, gestern };

  // 1. Lernplan angepasst
  const angepasst = anpassenAn ? plaene.find((p) => p.anpassung && !p.anpassung.gesehen) : undefined;
  if (angepasst) {
    const { text, unter } = planHinweisText(angepasst, heute, d.sprache);
    return { gestern, hinweis: <PlanHinweis pruefungRef={angepasst.pruefungRef} text={text} unter={unter} aufHeute beta={await istBeta("plan_anpassen")} />, revanche: false };
  }
  // 2. Kurz-Revanche (für heute weggeklickt → nicht)
  if (revancheAn && (await cookies()).get(REVANCHE_WEG_COOKIE)?.value !== heute) {
    const e = await revancheLesen(ich.id);
    if (e) {
      const t = HEUTE_INTERAKTIV[d.sprache].revanche;
      const mehr = trainingAn && d.fehlerDran > 0 ? { href: "/uebungen/fehlerheft/training", text: t.training(d.fehlerDran) } : { href: "/uebungen/fehlerheft", text: t.fehlerheft };
      return {
        gestern,
        hinweis: <RevancheKarte eintrag={{ id: e.id, block: e.block, titel: e.titel, stufe: e.stufe }} seed={`${heute}-${e.wieOft + e.stufe}`} maxStufe={MAX_STUFE} heute={heute} mehr={mehr} beta={await istBeta("fehler_revanche")} />,
        revanche: true,
      };
    }
  }
  return { ...leer, gestern };
}
