import { wortmarkeRahmen, wortmarkeTeile } from "@/lib/logo";

/**
 * Das Prepped-Logo: Sticker-Kästchen mit Haken + Wortmarke „prepped“ (Form: lib/logo.ts, die einzige Quelle).
 * hoehe = Höhe der ganzen Marke in px. schlicht = ohne Funken und Limetten-Versatz (kleine Größen, Kopfzeile).
 * Farben für Dunkel und farbige Flächen: app/globals.css (.logo-marke …).
 */
export default function Logo({ hoehe = 28, schlicht = false }: { hoehe?: number; schlicht?: boolean }) {
  const r = wortmarkeRahmen(schlicht);
  return (
    <svg
      className="logo-marke"
      width={Math.round(hoehe * r.verhaeltnis)}
      height={hoehe}
      viewBox={r.viewBox}
      role="img"
      aria-label="prepped"
      // Teile kommen als fester SVG-Text aus lib/logo.ts (keine Eingaben von außen)
      dangerouslySetInnerHTML={{ __html: wortmarkeTeile({ schlicht }) }}
    />
  );
}
