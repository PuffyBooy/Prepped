"use client";
import Auswahl from "@/components/Auswahl";
import { useState, useTransition } from "react";
import { videoLinkLesen, webLinkLesen } from "@/lib/bloecke";
import { materialAendernAktion, materialLoeschenAktion } from "./aktionen";

export type MaterialEintrag = {
  id: number;
  titel: string;
  art: string;
  dateiname: string;
  typ: string;
  groesse: number;
  url: string;
  themaId: string | null;
  kiLesbar: boolean;
  besitzer?: string | null;
};

function symbol(m: MaterialEintrag) {
  if (m.art === "link") return videoLinkLesen(m.url) ? "▶" : "🔗";
  if (m.art === "video") return "🎬";
  if (m.typ.startsWith("image/")) return "🖼";
  if (m.typ === "application/pdf") return "📄";
  return "📎";
}

function groesse(b: number) {
  if (!b) return "";
  return b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

/** Liste des Materials: ansehen, umbenennen, einem Thema zuordnen, löschen */
export default function MaterialListe({ liste, themen }: { liste: MaterialEintrag[]; themen?: { id: string; name: string }[] }) {
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  if (liste.length === 0) return <p className="leise">Noch kein Material.</p>;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      {meldung && <p className="meldung fehler klein">{meldung}</p>}
      <ul className="material-liste">
        {liste.map((m) => (
          <li key={m.id}>
            <span className="material-symbol" aria-hidden>
              {symbol(m)}
            </span>
            <div className="material-text">
              <a href={m.art === "link" ? (webLinkLesen(m.url)?.url ?? undefined) : `/api/material/${m.id}`} target="_blank" rel="noopener noreferrer nofollow">
                {m.titel}
              </a>
              <span className="leise klein">
                {m.art === "link" ? m.url : `${m.dateiname} · ${groesse(m.groesse)}`}
                {m.art !== "link" &&
                  (/\.goodnotes$/i.test(m.dateiname)
                    ? " · KI liest eingebettete PDFs und Bilder"
                    : m.kiLesbar
                      ? " · KI kann es lesen"
                      : m.art === "video"
                        ? ""
                        : " · KI kann es nicht lesen")}
                {m.besitzer ? ` · ${m.besitzer}` : ""}
              </span>
            </div>
            <div className="reihe" style={{ gap: 6 }}>
              {themen && (
                <Auswahl
                  className="eingabe klein-eingabe"
                  style={{ flex: "0 1 200px" }}
                  value={m.themaId ?? ""}
                  disabled={laeuft}
                  aria-label="Thema"
                  onChange={(e) =>
                    starten(async () => {
                      const r = await materialAendernAktion(m.id, { themaId: e.target.value || null });
                      setMeldung(r.ok ? null : r.text);
                    })
                  }
                >
                  <option value="">ohne Thema</option>
                  {themen.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Auswahl>
              )}
              <button
                type="button"
                className="symbol-knopf"
                title="Umbenennen"
                disabled={laeuft}
                onClick={() => {
                  const t = prompt("Neuer Titel:", m.titel);
                  if (t && t.trim() !== m.titel)
                    starten(async () => {
                      const r = await materialAendernAktion(m.id, { titel: t });
                      setMeldung(r.ok ? null : r.text);
                    });
                }}
              >
                ✎
              </button>
              <button
                type="button"
                className="symbol-knopf"
                title="Löschen"
                disabled={laeuft}
                onClick={() => {
                  if (confirm(`„${m.titel}“ löschen? Auf Seiten verschwindet es dann auch.`))
                    starten(async () => {
                      const r = await materialLoeschenAktion(m.id);
                      setMeldung(r.ok ? null : r.text);
                    });
                }}
              >
                ✕
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
