import "@/app/uebungen/etappe14.css";
import { type ZielArt } from "@/lib/dranbleiben-rechnen";
import { spracheAktuell } from "@/lib/sprache-server";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";

/**
 * Etappe 14: Fortschrittsring fürs Tagesziel (lib/dranbleiben.ts). Tinte auf Linie; geschafft: Limette (Haken-Farbe).
 * groesse: 112 (Seite „Dranbleiben“) oder klein (z. B. 40 auf „Heute“).
 */
export default async function TageszielRing({ prozent, ist, ziel, art, groesse = 112 }: { prozent: number; ist: number; ziel: number; art: ZielArt; groesse?: number }) {
  // Texte wie lib/dranbleiben-rechnen.ts ZIEL_ARTEN (name, einheit), in der Sprache der Seite
  const t = HINWEIS_TEXTE[await spracheAktuell()].ring;
  const minuten = art === "minuten";
  const strich = groesse < 60 ? 5 : 10;
  const r = (groesse - strich) / 2;
  const umfang = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, prozent));
  const erreicht = p >= 100;
  return (
    <span
      className={`tz-ring${erreicht ? " erreicht" : ""}${groesse < 60 ? " klein" : ""}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={p}
      aria-label={t.label(ist, ziel, minuten)}
      data-test="tagesziel-ring"
      data-prozent={p}
    >
      <svg width={groesse} height={groesse} viewBox={`0 0 ${groesse} ${groesse}`} aria-hidden>
        <circle className="tz-spur" cx={groesse / 2} cy={groesse / 2} r={r} fill="none" strokeWidth={strich} />
        <circle
          className="tz-wert"
          cx={groesse / 2}
          cy={groesse / 2}
          r={r}
          fill="none"
          strokeWidth={strich}
          strokeLinecap="round"
          strokeDasharray={umfang}
          strokeDashoffset={umfang * (1 - p / 100)}
        />
      </svg>
      <span className="tz-ring-mitte" aria-hidden>
        <b>{erreicht ? "✓" : `${p} %`}</b>
        <small>
          {ist}/{ziel} {t.einheit(minuten)}
        </small>
      </span>
    </span>
  );
}
