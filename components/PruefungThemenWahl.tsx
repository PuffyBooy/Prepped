/**
 * Prüfungskalender (Schalter „pruefungskalender“): beim Eintragen einer Prüfung in der Gruppe auswählen, was drankommt.
 * Aus den Themen entsteht die Checkliste und „Mein Lernplan“ (lib/lernplan.ts). Zuerst der Lernstoff der Gruppe, dann
 * der übrige Stoff des Fachs. Formularfeld: themen (mehrfach, Ordnername des Themas). Ohne Server-Code.
 */
import BetaAbzeichen from "@/components/BetaAbzeichen";

export type ThemaZurWahl = { fach: string; slug: string; titel: string; gruppe: boolean };

export default function PruefungThemenWahl({ themen, fach, beta = true }: { themen: ThemaZurWahl[]; fach: string; beta?: boolean }) {
  if (!fach) return null;
  const liste = themen.filter((t) => t.fach === fach).sort((a, b) => Number(b.gruppe) - Number(a.gruppe));
  return (
    <fieldset className="stapel" style={{ gap: 6, border: 0, padding: 0, margin: 0 }} data-test="pruefung-themen">
      <legend style={{ fontWeight: 700, marginBottom: 6 }}>
        Was kommt dran? <span className="leise klein">(optional – daraus wird euer Lernplan)</span> {beta && <BetaAbzeichen titel="Neu: Prüfungskalender mit Lernplan" />}
      </legend>
      {liste.length === 0 ? (
        <span className="leise klein">Für dieses Fach gibt es noch keinen Stoff.</span>
      ) : (
        liste.map((t) => (
          <label key={t.slug} className="haken">
            <input type="checkbox" name="themen" value={t.slug} />
            <span>
              {t.titel}
              {t.gruppe && <span className="leise klein"> · Lernstoff der Gruppe</span>}
            </span>
          </label>
        ))
      )}
    </fieldset>
  );
}
