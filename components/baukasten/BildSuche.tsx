"use client";

import { useId, useState, useTransition } from "react";
import type { MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import { bildSucheAktion, bildUebernehmenAktion, type BildSucheErgebnis } from "@/app/baukasten/[seite]/bild-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  knopf: "🔎 Bild aus dem Internet suchen",
  zu: "Suche schließen",
  label: "Suchbegriff",
  platzhalter: "z. B. Pflanzenzelle, plant cell diagram",
  suchen: "Suchen",
  sucht: "Sucht …",
  hinweis: "Nur freie Bilder (gemeinfrei, CC0, CC BY, CC BY-SA) aus Wikimedia Commons, NASA und Openverse. Das Bild wird geprüft und auf unseren Server kopiert; die Lizenz steht unter dem Bild. Suche mit Openverse – nicht von Openverse empfohlen.",
  nehmen: "Dieses Bild nehmen",
  prueft: "Wird geprüft …",
  ergebnisse: "Gefundene Bilder",
  von: "von",
  fertig: "Bild eingesetzt.",
};

const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    knopf: "🔎 Search the web for an image",
    zu: "Close search",
    label: "Search term",
    platzhalter: "e.g. plant cell diagram",
    suchen: "Search",
    sucht: "Searching …",
    hinweis: "Only free images (public domain, CC0, CC BY, CC BY-SA) from Wikimedia Commons, NASA and Openverse. The image is checked and copied to our server; the licence is shown below the image. Search by Openverse – not endorsed by Openverse.",
    nehmen: "Use this image",
    prueft: "Checking …",
    ergebnisse: "Images found",
    von: "by",
    fertig: "Image added.",
  },
};

/**
 * Baukasten (Schalter freie_bilder): im Bild-Baustein ein freies Bild suchen. Ergebnisse als Raster mit Lizenz und Quelle
 * (Vorschau kommt vom eigenen Server); „Nehmen“ lässt den Server das Bild prüfen und kopieren, dann ist es Material.
 */
export default function BildSuche({ seiteId, onGewaehlt }: { seiteId: number; onGewaehlt: (m: MaterialInfo) => void }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [offen, setOffen] = useState(false);
  const [suche, setSuche] = useState("");
  const [ergebnis, setErgebnis] = useState<BildSucheErgebnis | null>(null);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [waehlt, setWaehlt] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const id = useId();

  const los = () => {
    if (!suche.trim()) return;
    setMeldung(null);
    starten(async () => setErgebnis(await bildSucheAktion(seiteId, suche).catch(() => ({ ok: false, text: "Keine Verbindung.", treffer: [] }))));
  };
  const nehmen = (schluessel: string) => {
    setWaehlt(schluessel);
    setMeldung(null);
    starten(async () => {
      const r = await bildUebernehmenAktion(seiteId, schluessel, suche).catch(() => ({ ok: false as const, text: "Keine Verbindung." }));
      setWaehlt(null);
      if (r.ok) {
        onGewaehlt(r.material);
        setMeldung({ ok: true, text: t.fertig });
        setOffen(false);
      } else setMeldung({ ok: false, text: r.text });
    });
  };

  return (
    <div className="bk-bildsuche stapel">
      <button type="button" className="knopf geist klein" aria-expanded={offen} aria-controls={id} onClick={() => setOffen((o) => !o)} data-aktion="bild-suchen">
        {offen ? t.zu : t.knopf}
      </button>
      {offen && (
        <div id={id} className="stapel" style={{ gap: 8 }}>
          {/* kein <form>: die Felder des Baukastens liegen schon in einem Formular von Puck */}
          <div className="reihe" style={{ gap: 6 }} role="search">
            <input
              className="eingabe"
              type="search"
              name="bildsuche"
              aria-label={t.label}
              placeholder={t.platzhalter}
              value={suche}
              maxLength={120}
              onChange={(e) => setSuche(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  los();
                }
              }}
              style={{ flex: 1, minWidth: 0 }}
            />
            <button type="button" className="knopf klein" disabled={laeuft || !suche.trim()} onClick={los} data-aktion="bild-suche-los">
              {laeuft && !waehlt ? t.sucht : t.suchen}
            </button>
          </div>
          <p className="klein leise" style={{ margin: 0 }}>
            {t.hinweis}
          </p>
          {ergebnis && !ergebnis.ok && ergebnis.text && <p className="meldung fehler klein">{m(ergebnis.text)}</p>}
          {ergebnis?.ok && ergebnis.text && <p className="leise klein">{m(ergebnis.text)}</p>}
          {ergebnis?.treffer.length ? (
            <ul className="bk-bildsuche-raster" aria-label={t.ergebnisse}>
              {ergebnis.treffer.map((x) => (
                <li key={x.schluessel} data-treffer={x.schluessel}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Vorschau als data:-URL vom eigenen Server */}
                  <img src={x.vorschau} alt={x.titel} loading="lazy" />
                  <span className="klein" title={x.titel}>
                    {x.titel}
                  </span>
                  <span className="klein leise">
                    {t.von} {x.urheber} · {x.lizenz} · {x.quelle}
                  </span>
                  <button type="button" className="knopf klein" disabled={laeuft} onClick={() => nehmen(x.schluessel)}>
                    {waehlt === x.schluessel ? t.prueft : t.nehmen}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </div>
  );
}
