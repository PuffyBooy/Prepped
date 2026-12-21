import "server-only";
import { schalterStufe } from "@/lib/schalter";
import { istUmfrageStelle, stelleInfo, UMFRAGE_STELLEN, type UmfrageStelle, type UmfrageStelleInfo } from "@/lib/umfragen-stellen";
import { stellenAus } from "@/lib/umfragen";
import { stellenSummenAb14 } from "@/lib/umfragen-auswertung";
import { UMFRAGE_REGELN, type PreppedUmfrage, type PreppedUmfragen } from "./vertrag";

/**
 * Umfragen im HQ: Prepped hat KEINE frei angelegten Umfragen, sondern feste Stellen für Mini-Fragen (lib/umfragen-stellen.ts,
 * Schalter „umfragen“, einzeln an/aus über die Einstellung „umfragen_stellen_aus“). Der HQ-Vertrag wird so abgebildet:
 *   Umfrage      = eine Stelle (id = Schlüssel der Stelle, z. B. „uebung“)
 *   status       = „aktiv“ (Stelle an, Schalter nicht „aus“) oder „pausiert“; „entwurf“ und „beendet“ gibt es nicht
 *   ausloeser    = nächstliegender Wert des Vertrags (tutor → nach_tutor_chat, empfehlung → nach_7_tagen, sonst nach_erster_lernseite);
 *                  der echte Auslöser steht im Namen der Stelle und ist in Prepped fest
 *   zielgruppe   = aus den Rollen der Stelle (nur Schüler:innen / nur Lehrkräfte / alle)
 *   anteilMax    = quote der Stelle; von/bis = null (keine Laufzeit)
 *   fragen       = die Hauptfrage (Gesichter/Daumen/Weiterempfehlen als „auswahl“) und die Chips der Nachfrage
 * Nur Summen: gezählt werden nur Lehrkräfte und Schüler:innen mit bestätigtem „mindestens 14“, nie Text (Freitext bleibt im
 * Feedback-Postfach), nie Personen. Unter MINDEST_ANTWORTEN Antworten zeigt eine Stelle keine Verteilung, und einzelne
 * Werte unter MINDEST_ANTWORTEN erscheinen als 0 (kleine Gruppen unterdrückt).
 */

export const MINDEST_ANTWORTEN = 5;

type Zielgruppe = PreppedUmfrage["zielgruppe"];
type Ausloeser = PreppedUmfrage["ausloeser"];

export function zielgruppeVon(info: UmfrageStelleInfo): Zielgruppe {
  const r = info.rollen;
  if (!r) return "alle_ab14";
  return r.includes("mitglied") ? "schueler_ab14" : "lehrkraefte";
}

const ausloeserVon = (s: UmfrageStelle): Ausloeser => (s === "tutor" ? "nach_tutor_chat" : s === "empfehlung" ? "nach_7_tagen" : "nach_erster_lernseite");

/** Optionen der Hauptfrage mit dem Zähler (Werte aus umfrage_antwort.wert) */
function hauptOptionen(s: UmfrageStelle): { text: string; werte: number[] }[] {
  const art = stelleInfo(s).art;
  if (art === "skala") return [{ text: "0 bis 6 (Kritiker:innen)", werte: [0, 1, 2, 3, 4, 5, 6] }, { text: "7 bis 8", werte: [7, 8] }, { text: "9 bis 10 (Fans)", werte: [9, 10] }];
  if (art === "daumen") return [{ text: "nicht hilfreich", werte: [1] }, { text: "hilfreich", werte: [3] }];
  return [{ text: "nicht gut", werte: [1] }, { text: "geht so", werte: [2] }, { text: "gut", werte: [3] }];
}

export async function umfragenLesen(): Promise<PreppedUmfragen> {
  const [aus, stufe, summen] = await Promise.all([stellenAus(), schalterStufe("umfragen"), stellenSummenAb14()]);
  const frei = (n: number, genug: boolean) => (genug && n >= MINDEST_ANTWORTEN ? n : 0);
  return {
    umfragen: summen.map((z) => {
      const info = stelleInfo(z.stelle);
      const genug = z.antworten >= MINDEST_ANTWORTEN;
      const fragen: PreppedUmfrage["fragen"] = [
        {
          typ: "auswahl",
          text: info.frage.slice(0, 160),
          ergebnis: { typ: "auswahl", optionen: hauptOptionen(z.stelle).map((o) => ({ text: o.text, n: frei(o.werte.reduce((s, w) => s + (z.werte[w] ?? 0), 0), genug) })) },
        },
      ];
      if (info.gruende.length) {
        fragen.push({
          typ: "auswahl",
          text: info.nachfrage.slice(0, 160),
          ergebnis: { typ: "auswahl", optionen: info.gruende.slice(0, 6).map((g) => ({ text: g.text.slice(0, 60), n: frei(z.chips[g.schluessel] ?? 0, genug) })) },
        });
      }
      return {
        id: z.stelle,
        name: info.name,
        ausloeser: ausloeserVon(z.stelle),
        zielgruppe: zielgruppeVon(info),
        anteilMax: info.quote,
        von: null,
        bis: null,
        status: aus.has(z.stelle) || stufe === "aus" ? ("pausiert" as const) : ("aktiv" as const),
        gezeigt: z.gezeigt,
        antworten: genug ? z.antworten : 0,
        fragen,
        ...UMFRAGE_REGELN,
      };
    }),
  };
}

const norm = (t: string) => t.trim().toLowerCase().replace(/\s+/g, " ");

/** Stelle zu Name oder Hauptfrage der „neuen“ Umfrage suchen (nur Stellen aus der festen Liste) */
export function stelleZuText(name: string, frage: string): UmfrageStelle | null {
  const e = (Object.keys(UMFRAGE_STELLEN) as UmfrageStelle[]).find((s) => norm(UMFRAGE_STELLEN[s].frage) === norm(frage) || norm(UMFRAGE_STELLEN[s].name) === norm(name));
  return e ?? null;
}

export { istUmfrageStelle };
