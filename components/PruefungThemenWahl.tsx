/**
 * Prüfungskalender (Schalter „pruefungskalender“): beim Eintragen einer Prüfung in der Gruppe auswählen, was drankommt.
 * Aus den Themen entsteht die Checkliste und „Mein Lernplan“ (lib/lernplan.ts). Zuerst der Lernstoff der Gruppe, dann
 * der übrige Stoff des Fachs. Formularfeld: themen (mehrfach, Ordnername des Themas). Ohne Server-Code.
 */
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/app/pruefungen/texte";

export type ThemaZurWahl = { fach: string; slug: string; titel: string; gruppe: boolean };

export default function PruefungThemenWahl({ themen, fach, beta = true }: { themen: ThemaZurWahl[]; fach: string; beta?: boolean }) {
  const t = TEXTE[useSprache()];
  if (!fach) return null;
  const liste = themen.filter((t) => t.fach === fach).sort((a, b) => Number(b.gruppe) - Number(a.gruppe));
  return (
    <fieldset className="stapel" style={{ gap: 6, border: 0, padding: 0, margin: 0 }} data-test="pruefung-themen">
      <legend style={{ fontWeight: 700, marginBottom: 6 }}>
        {t.wasKommt} <span className="leise klein">{t.lernplanHinweis}</span> {beta && <BetaAbzeichen titel={t.betaTitel} />}
      </legend>
      {liste.length === 0 ? (
        <span className="leise klein">{t.keinStoff}</span>
      ) : (
        liste.map((th) => (
          <label key={th.slug} className="haken">
            <input type="checkbox" name="themen" value={th.slug} />
            <span>
              {th.titel}
              {th.gruppe && <span className="leise klein">{t.lernstoffGruppe}</span>}
            </span>
          </label>
        ))
      )}
    </fieldset>
  );
}
