"use client";
import Auswahl from "@/components/Auswahl";
import { useRef, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export type VorschauMail = { schluessel: string; name: string; betreff: string; html: string; text: string };

const BREITEN = [
  { wert: 375, text: "Handy" },
  { wert: 768, text: "Tablet" },
  { wert: 1200, text: "Desktop" },
];

/** Admin → E-Mail: jede automatische Mail mit Beispieldaten ansehen – in drei Breiten, hell oder dunkel, oder als Text. */
export default function MailVorschau({ mails }: { mails: VorschauMail[] }) {
  const [welche, setWelche] = useState(mails[0]?.schluessel ?? "");
  const [breite, setBreite] = useState(375);
  const [dunkel, setDunkel] = useState(false);
  const [alsText, setAlsText] = useState(false);
  const [hoehe, setHoehe] = useState(900);
  const rahmen = useRef<HTMLIFrameElement>(null);
  const t = TEXTE[useSprache()];
  const m = mails.find((x) => x.schluessel === welche) ?? mails[0];
  if (!m) return null;

  // Dunkel: dieselben Regeln wie in der Mail, über die Klasse m-dunkel erzwungen. Hell: die Abfrage auf den Dunkelmodus abschalten.
  const html = dunkel
    ? m.html.replace('<html lang="de">', '<html lang="de" class="m-dunkel">')
    : m.html.replace("@media (prefers-color-scheme: dark)", "@media not all");

  function messen() {
    const d = rahmen.current?.contentDocument;
    if (d?.documentElement) setHoehe(Math.max(400, d.documentElement.scrollHeight));
  }

  return (
    <div className="stapel">
      <div className="reihe" style={{ gap: 8, alignItems: "end" }}>
        {/* Feld wächst mit, bleibt aber nie breiter als die Kachel (Handy: volle Breite, Knöpfe darunter) */}
        <div className="feld mail-vorschau-feld">
          <label htmlFor="mail-vorschau-wahl">{t.mail}</label>
          <Auswahl id="mail-vorschau-wahl" className="eingabe" value={m.schluessel} onChange={(e) => setWelche(e.target.value)}>
            {mails.map((x) => (
              <option key={x.schluessel} value={x.schluessel}>
                {x.name}
              </option>
            ))}
          </Auswahl>
        </div>
        {BREITEN.map((b) => (
          <button key={b.wert} type="button" className={`knopf klein${breite === b.wert ? "" : " geist"}`} aria-pressed={breite === b.wert} onClick={() => setBreite(b.wert)}>
            {t.breiten[b.wert] ?? b.text} {b.wert}
          </button>
        ))}
        <button type="button" className={`knopf klein${dunkel ? "" : " geist"}`} aria-pressed={dunkel} onClick={() => setDunkel((x) => !x)}>
          {t.dunkel}
        </button>
        <button type="button" className={`knopf klein${alsText ? "" : " geist"}`} aria-pressed={alsText} onClick={() => setAlsText((x) => !x)}>
          {t.textfassung}
        </button>
      </div>
      <p className="leise klein">
        {t.betreffDoppelpunkt} <b>{m.betreff}</b>
      </p>
      {alsText ? (
        <pre className="panel klein" style={{ whiteSpace: "pre-wrap", overflowX: "auto", margin: 0 }}>
          {m.text}
        </pre>
      ) : (
        <div className="mail-vorschau-rahmen wisch-rand" style={{ overflowX: "auto", border: "1px solid var(--line)", borderRadius: 12 }}>
          <iframe
            ref={rahmen}
            title={t.vorschau(m.name)}
            srcDoc={html}
            sandbox="allow-same-origin"
            onLoad={messen}
            style={{ display: "block", border: 0, width: breite, maxWidth: "none", height: hoehe, margin: "0 auto" }}
          />
        </div>
      )}
    </div>
  );
}
