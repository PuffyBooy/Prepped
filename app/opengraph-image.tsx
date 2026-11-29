import { ImageResponse } from "next/og";

/**
 * Vorschaubild, wenn jemand einen Link zu Prepped teilt (WhatsApp, Teams, Google …), 1200 × 630.
 * Wird beim Bauen einmal erzeugt – ohne Login, ohne Cookies. Schrift: die eingebaute von next/og
 * (unsere Schriften liegen nur als woff2 vor, das kann der Bild-Erzeuger nicht lesen).
 */
export const alt = "Prepped – Lernplattform für Schulen. Be prepared."; // gleich wie BILD in lib/suchmaschinen.ts
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPIER = "#f2f2ec";
const TINTE = "#111111";
const LIME = "#c6f432";

export default function Bild() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: PAPIER, color: TINTE }}>
        {/* Logo: abgehaktes Kästchen und Schriftzug wie components/Logo.tsx */}
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="76" height="76" viewBox="0 0 54 54">
            <rect x="3" y="3" width="48" height="48" rx="12" fill={LIME} stroke={TINTE} strokeWidth="4" />
            <path d="M15 28l8 8 16-18" fill="none" stroke={TINTE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 64, letterSpacing: "-0.04em" }}>prepped</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 112, lineHeight: 1, letterSpacing: "-0.055em" }}>
            Be&nbsp;
            <span style={{ display: "flex", padding: "0 10px", backgroundImage: `linear-gradient(to bottom, transparent 62%, ${LIME} 62%, ${LIME} 94%, transparent 94%)` }}>prepared.</span>
          </div>
          <div style={{ display: "flex", fontSize: 40, lineHeight: 1.25, color: "#3a3a36", maxWidth: 940 }}>Der Stoff eurer Klasse, fertig zum Lernen. Bis zur nächsten Prüfung.</div>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 26 }}>
          {["Lernplattform für Schulen in Österreich", "Lernkarten", "Probetest", "KI-Tutor"].map((t) => (
            <span key={t} style={{ display: "flex", padding: "8px 18px", borderRadius: 99, border: `2px solid ${TINTE}` }}>
              {t}
            </span>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
