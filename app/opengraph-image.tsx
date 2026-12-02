import { ImageResponse } from "next/og";
import { FARBE, alsDatenUrl, wortmarkeRahmen, wortmarkeSvg } from "@/lib/logo";

/**
 * Vorschaubild, wenn jemand einen Link zu Prepped teilt (WhatsApp, Teams, Google …), 1200 × 630.
 * Wird beim Bauen einmal erzeugt – ohne Login, ohne Cookies. Schrift: die eingebaute von next/og
 * (unsere Schriften liegen nur als woff2 vor, das kann der Bild-Erzeuger nicht lesen). Das Logo kommt als SVG-Bild
 * aus lib/logo.ts (Schrift als Umriss) und sieht darum genau so aus wie in der App.
 * Etappe 6: Look aus dem Styleguide – Papier, Tinte, Limette, Sticker mit 2-px-Rand und hartem Schatten.
 */
export const alt = "Prepped – Lernplattform für Schulen. Be prepared."; // gleich wie BILD in lib/suchmaschinen.ts
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const { tinte: TINTE, papier: PAPIER, limette: LIME } = FARBE;
const LOGO_HOEHE = 76;
const LOGO_BREITE = Math.round(LOGO_HOEHE * wortmarkeRahmen().verhaeltnis);

export default function Bild() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: PAPIER, color: TINTE }}>
        <img src={alsDatenUrl(wortmarkeSvg({ hoehe: LOGO_HOEHE }))} width={LOGO_BREITE} height={LOGO_HOEHE} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 112, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.055em" }}>
            Be&nbsp;
            <span style={{ display: "flex", padding: "0 10px", backgroundImage: `linear-gradient(to bottom, transparent 62%, ${LIME} 62%, ${LIME} 94%, transparent 94%)` }}>prepared.</span>
          </div>
          <div style={{ display: "flex", fontSize: 40, lineHeight: 1.25, color: "#55554f", maxWidth: 940 }}>Der Stoff eurer Klasse, fertig zum Lernen. Bis zur nächsten Prüfung.</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 26, fontWeight: 700 }}>
          {["Lernplattform für Schulen in Österreich", "Lernkarten", "Probetest", "KI-Tutor"].map((t, i) => (
            <span
              key={t}
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: 12,
                border: `2px solid ${TINTE}`,
                background: i === 0 ? LIME : "#ffffff",
                boxShadow: `4px 4px 0 ${TINTE}`,
              }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
