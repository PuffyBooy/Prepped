"use client";

/**
 * Baustein „Code ausführen“ (Schalter code_feld): Code schreiben, im Browser ausführen und mit Tests prüfen.
 *
 *   - Editor: Textfeld mit Zeilennummern und Syntax-Farben darunter (lib/code/farben.ts), Tab/Shift+Tab rücken ein/aus,
 *     Enter übernimmt die Einrückung (nach „:“ bzw. „{“ eine Stufe mehr), Strg+Enter führt aus.
 *   - Ausführen/Prüfen: lib/code/ausfuehren.ts → abgeschotteter Rahmen (lib/code/sandbox.ts). Nichts geht an den Server.
 *   - Prüfen: führt vorher einmal die Musterlösung mit allen Tests aus; Tests, an denen schon sie scheitert, fallen weg
 *     (z. B. ein falscher KI-Test). Fehlerzeile wird rot markiert.
 *   - Gestufte Tipps, Musterlösung erst nach LOESUNG_AB_VERSUCHEN Prüf-Versuchen (oder wenn alles grün ist).
 *   - „Tutor fragen“ nur, wenn die Lernseite den Tutor erlaubt (LernenInteraktiv: Tutor-Schalter, Eltern-OK unter 14 …).
 *   - Der eigene Code bleibt im Browser gespeichert (localStorage, pro Baustein), damit er nach dem Neuladen noch da ist.
 *
 * CodeBaustein zeigt immer die interaktive Fassung (der Baukasten nutzt das bei Schalter an); in Lernseiten entscheidet
 * CodeMitSchalter über den Kontext (code-kontext.tsx), sonst steht die Aufgabe als Text da (codeText).
 */
import "./code.css";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CODE_DATEI, CODE_SPRACHE_NAME, codeText, LOESUNG_AB_VERSUCHEN, type CodeBlock } from "@/lib/code/baustein";
import { codeAusfuehren, type LaufErgebnis, type LaufStatus, type TestErgebnis } from "@/lib/code/ausfuehren";
import { codeStuecke } from "@/lib/code/farben";
import { anSeitenchat, START_FRAGE } from "@/lib/tutor-start";
import { useSprache } from "@/components/SprachKontext";
import { feiern } from "@/components/wow/feier";
import Md from "./Md";
import { useCodeAn } from "./code-kontext";
import { CODE_TEXTE } from "./code-texte";
import { useLernenInteraktiv } from "./LernenInteraktiv";

export function CodeMitSchalter({ b }: { b: CodeBlock }) {
  const an = useCodeAn();
  if (!an)
    return (
      <div className="fb-ersatz" data-ersatz="code">
        <Md text={codeText(b)} />
      </div>
    );
  return <CodeBaustein b={b} />;
}

type Pruefung = { ergebnis: LaufErgebnis; gueltig: boolean[] };

function speicherSchluessel(id: string) {
  return `prepped-code:${id}`;
}

export function CodeBaustein({ b }: { b: CodeBlock }) {
  const t = CODE_TEXTE[useSprache()];
  const sprachName = CODE_SPRACHE_NAME[b.sprache] ?? b.sprache;
  const [code, setCode] = useState(b.start);
  const [eingabe, setEingabe] = useState(b.eingabe ?? "");
  const [status, setStatus] = useState<LaufStatus | null>(null);
  const [lauf, setLauf] = useState<LaufErgebnis | null>(null);
  const [pruefung, setPruefung] = useState<Pruefung | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [tipps, setTipps] = useState(0);
  const [loesungOffen, setLoesungOffen] = useState(false);
  const [bereit, setBereit] = useState(false);
  const musterRef = useRef<{ schluessel: string; gueltig: boolean[] } | null>(null);
  const feldRef = useRef<HTMLTextAreaElement>(null);
  const farbRef = useRef<HTMLPreElement>(null);
  const zahlRef = useRef<HTMLDivElement>(null);
  const ergebnisRef = useRef<HTMLDivElement>(null);

  // gespeicherten Code holen (nach dem ersten Zeichnen, damit Server und Browser gleich anfangen)
  useEffect(() => {
    try {
      const s = localStorage.getItem(speicherSchluessel(b.id));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalig nach dem Laden aus dem Browser-Speicher
      if (s !== null) setCode(s);
    } catch {}
    setBereit(true);
  }, [b.id]);

  function codeSetzen(neu: string) {
    setCode(neu);
    try {
      if (neu === b.start) localStorage.removeItem(speicherSchluessel(b.id));
      else localStorage.setItem(speicherSchluessel(b.id), neu);
    } catch {}
  }

  const laeuft = status !== null;
  const tests = b.tests ?? [];
  const sichtbar = tests.filter((x) => x.sichtbar);
  const brauchtEingabe = b.eingabe?.trim() || (b.sprache === "python" ? /\binput\s*\(/.test(code) : /\bprompt\s*\(/.test(code));

  async function ausfuehren() {
    if (laeuft) return;
    setStatus("laeuft");
    const e = await codeAusfuehren({ sprache: b.sprache, code, tests: [], eingabe }, setStatus);
    setStatus(null);
    setLauf(e);
  }

  /** Musterlösung einmal mit allen Tests: welche Tests sind brauchbar? (ohne Musterlösung: alle) */
  async function gueltigeTests(): Promise<boolean[]> {
    const schluessel = JSON.stringify([b.loesung, tests, b.eingabe]);
    if (musterRef.current?.schluessel === schluessel) return musterRef.current.gueltig;
    let gueltig = tests.map(() => true);
    if (b.loesung.trim()) {
      const m = await codeAusfuehren({ sprache: b.sprache, code: b.loesung, tests, eingabe: b.eingabe ?? "" }, setStatus);
      if (m.art === "ok") gueltig = tests.map((_, i) => !!m.tests[i]?.ok);
      else if (m.art === "zeit") gueltig = tests.map(() => true);
    }
    musterRef.current = { schluessel, gueltig };
    return gueltig;
  }

  async function pruefen() {
    if (laeuft || !tests.length) return;
    setStatus("laeuft");
    const gueltig = await gueltigeTests();
    const e = await codeAusfuehren({ sprache: b.sprache, code, tests, eingabe }, setStatus);
    setStatus(null);
    setLauf(e);
    setPruefung({ ergebnis: e, gueltig });
    setVersuche((v) => v + 1);
    if (e.art === "ok" && gueltig.some(Boolean) && e.tests.every((x, i) => !gueltig[i] || x.ok)) requestAnimationFrame(() => feiern(ergebnisRef.current));
  }

  const fehlerZeile = lauf?.art === "ok" ? (lauf.fehler?.zeile ?? null) : null;
  const testFehlerZeile = pruefung?.ergebnis.art === "ok" ? (pruefung.ergebnis.tests.find((x, i) => pruefung.gueltig[i] && !x.ok && x.zeile)?.zeile ?? null) : null;
  const markiert = fehlerZeile ?? testFehlerZeile;

  const zeilen = code.split("\n");
  const stuecke = useMemo(() => codeStuecke(code, b.sprache), [code, b.sprache]);

  const bewertet = pruefung?.ergebnis.art === "ok" ? pruefung.ergebnis.tests.map((x, i) => ({ x, i, test: tests[i] })).filter((z) => pruefung.gueltig[z.i] && z.test) : [];
  const bestanden = bewertet.filter((z) => z.x.ok).length;
  const alleOk = bewertet.length > 0 && bestanden === bewertet.length;
  const ausgelassen = pruefung ? pruefung.gueltig.filter((g) => !g).length : 0;
  const loesungErlaubt = !!b.loesung.trim() && (versuche >= LOESUNG_AB_VERSUCHEN || alleOk);

  function tasten(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const { selectionStart: a, selectionEnd: z, value: v } = el;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void ausfuehren();
      return;
    }
    if (e.key === "Escape") return el.blur();
    const setzen = (neu: string, start: number, ende = start) => {
      e.preventDefault();
      codeSetzen(neu);
      requestAnimationFrame(() => {
        el.selectionStart = start;
        el.selectionEnd = ende;
      });
    };
    if (e.key === "Tab") {
      const zeilenStart = v.lastIndexOf("\n", a - 1) + 1;
      if (e.shiftKey || a !== z) {
        // markierte Zeilen ein- bzw. ausrücken
        const block = v.slice(zeilenStart, z);
        const neuBlock = e.shiftKey ? block.replace(/^ {1,4}/gm, "") : block.replace(/^/gm, "    ");
        return setzen(v.slice(0, zeilenStart) + neuBlock + v.slice(z), zeilenStart, zeilenStart + neuBlock.length);
      }
      return setzen(v.slice(0, a) + "    " + v.slice(z), a + 4);
    }
    if (e.key === "Enter" && !e.shiftKey) {
      const zeilenStart = v.lastIndexOf("\n", a - 1) + 1;
      const zeile = v.slice(zeilenStart, a);
      let einzug = /^ */.exec(zeile)?.[0] ?? "";
      const ende = zeile.trimEnd();
      if ((b.sprache === "python" && ende.endsWith(":")) || (b.sprache === "javascript" && /[{[(]$/.test(ende))) einzug += "    ";
      return setzen(v.slice(0, a) + "\n" + einzug + v.slice(z), a + 1 + einzug.length);
    }
  }

  function scrollen() {
    const f = feldRef.current;
    if (!f) return;
    if (farbRef.current) {
      farbRef.current.scrollTop = f.scrollTop;
      farbRef.current.scrollLeft = f.scrollLeft;
    }
    if (zahlRef.current) zahlRef.current.scrollTop = f.scrollTop;
  }

  return (
    <section className="code-baustein" data-sprache={b.sprache} data-bereit={bereit ? "" : undefined}>
      {b.titel?.trim() && <h3 className="code-titel">{b.titel}</h3>}
      {b.text?.trim() && (
        <div className="code-aufgabe">
          <span className="code-marke">{t.aufgabe}</span>
          <Md text={b.text} />
        </div>
      )}

      <div className="code-editor">
        <div className="code-kopf">
          <span className="code-datei">{CODE_DATEI[b.sprache]}</span>
          <span className="code-tag">{sprachName}</span>
          <span className="code-leise code-nur-breit">{t.imBrowser}</span>
          <span className="code-knoepfe">
            <button type="button" className="knopf hell klein" disabled={laeuft || code === b.start} onClick={() => window.confirm(t.zuruecksetzenFrage) && codeSetzen(b.start)}>
              {t.zuruecksetzen}
            </button>
            <button type="button" className={`knopf ${tests.length ? "hell" : ""} klein`} disabled={laeuft} onClick={() => void ausfuehren()} data-code="ausfuehren">
              ▶ {t.ausfuehren}
            </button>
            {tests.length > 0 && (
              <button type="button" className="knopf klein" disabled={laeuft} onClick={() => void pruefen()} data-code="pruefen">
                {t.pruefen}
              </button>
            )}
          </span>
        </div>
        <div className="code-flaeche">
          <div className="code-zahlen" ref={zahlRef} aria-hidden="true">
            {zeilen.map((_, i) => (
              <span key={i} className={markiert === i + 1 ? "fehler" : undefined}>
                {i + 1}
              </span>
            ))}
          </div>
          <div className="code-schichten">
            <pre className="code-farben" ref={farbRef} aria-hidden="true">
              {markiert !== null && <span className="code-fehlerband" style={{ top: `calc(${markiert - 1} * var(--code-zeile) + var(--code-oben))` }} />}
              {stuecke.map((s, i) => (s.art ? <span key={i} className={`c-${s.art}`}>{s.text}</span> : s.text))}
              {"\n"}
            </pre>
            <textarea
              ref={feldRef}
              className="code-feld"
              value={code}
              onChange={(e) => codeSetzen(e.target.value)}
              onKeyDown={tasten}
              onScroll={scrollen}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              rows={Math.min(24, Math.max(6, zeilen.length + 1))}
              aria-label={t.editorLabel(sprachName)}
              data-code="feld"
            />
          </div>
        </div>
        {brauchtEingabe && (
          <label className="code-eingabe">
            <span>
              {t.eingabe} <span className="code-leise">({t.eingabeHilfe(b.sprache === "python" ? "input()" : "prompt()")})</span>
            </span>
            <textarea value={eingabe} onChange={(e) => setEingabe(e.target.value)} rows={2} spellCheck={false} />
          </label>
        )}
        <div className="code-konsole" role="status" aria-live="polite" data-code="konsole">
          {status === "laedt" ? <span className="code-k-leise">{t.laedt}</span> : status === "laeuft" ? <span className="code-k-leise">{t.laeuft}</span> : lauf ? <Konsole e={lauf} /> : <span className="code-k-leise">{t.leer}</span>}
        </div>
      </div>

      {(pruefung || sichtbar.length > 0) && (
        <div className="code-tests" ref={ergebnisRef} data-code="tests">
          {!pruefung ? (
            <>
              <div className="code-zeile-kopf">
                <b>{t.tests}</b>
                <span className="code-leise">{t.testsVorher}</span>
              </div>
              <ul>
                {sichtbar.map((x, i) => (
                  <li key={i}>
                    <span className="code-punkt" />
                    <code>{x.aufruf}</code> → <code>{x.erwartet}</code>
                  </li>
                ))}
              </ul>
              {tests.length > sichtbar.length && <p className="code-leise">{t.versteckt(tests.length - sichtbar.length)}</p>}
            </>
          ) : pruefung.ergebnis.art !== "ok" ? null : (
            <>
              <div className="code-zeile-kopf">
                <b className={alleOk ? "code-gut" : undefined} data-code="ergebnis">
                  {alleOk ? `✓ ${t.alleOk}` : t.ergebnis(bestanden, bewertet.length)}
                </b>
              </div>
              <ul>
                {bewertet.map(({ x, test, i }) => (
                  <TestZeile key={i} x={x} name={test.name} aufruf={test.sichtbar ? test.aufruf : null} />
                ))}
              </ul>
              {ausgelassen > 0 && <p className="code-leise">{t.ausgelassen(ausgelassen)}</p>}
            </>
          )}
        </div>
      )}

      <Hilfen b={b} code={code} pruefung={pruefung} tipps={tipps} setTipps={setTipps} loesungErlaubt={loesungErlaubt} loesungOffen={loesungOffen} setLoesungOffen={setLoesungOffen} uebernehmen={() => window.confirm(t.loesungFrage) && codeSetzen(b.loesung)} />
    </section>
  );
}

function Konsole({ e }: { e: LaufErgebnis }) {
  const t = CODE_TEXTE[useSprache()];
  if (e.art === "zeit") return <span className="code-k-fehler">{t.zeit}</span>;
  if (e.art === "kaputt") return <span className="code-k-fehler">{t.kaputt}</span>;
  return (
    <>
      {e.ausgabe ? <span>{e.ausgabe.replace(/\n$/, "")}</span> : !e.fehler && <span className="code-k-leise">{t.keineAusgabe}</span>}
      {e.abgeschnitten && <span className="code-k-leise">{"\n" + t.abgeschnitten}</span>}
      {e.fehler && <span className="code-k-fehler">{(e.ausgabe ? "\n" : "") + t.fehlerZeile(e.fehler.art, e.fehler.text, e.fehler.zeile)}</span>}
    </>
  );
}

function TestZeile({ x, name, aufruf }: { x: TestErgebnis; name: string; aufruf: string | null }) {
  const t = CODE_TEXTE[useSprache()];
  return (
    <li className={x.ok ? "ok" : "nein"} data-ok={x.ok ? "1" : "0"}>
      <span className="code-zeichen" aria-hidden="true">
        {x.ok ? "✓" : "✗"}
      </span>
      <span>
        <b>{name}</b>
        {aufruf ? (
          <>
            {" "}
            <code>{aufruf}</code>
          </>
        ) : (
          <span className="code-leise"> ({t.versteckterTest})</span>
        )}
        {!x.ok && <span className="code-leise code-block">{t.erwartetBekommen(x.erwartet, x.bekommen) + (x.zeile ? ` · ${t.fehlerZeile("", "", x.zeile).trim()}` : "")}</span>}
      </span>
    </li>
  );
}

type HilfenProps = {
  b: CodeBlock;
  code: string;
  pruefung: Pruefung | null;
  tipps: number;
  setTipps: (n: number) => void;
  loesungErlaubt: boolean;
  loesungOffen: boolean;
  setLoesungOffen: (b: boolean) => void;
  uebernehmen: () => void;
};

function Hilfen({ b, code, pruefung, tipps, setTipps, loesungErlaubt, loesungOffen, setLoesungOffen, uebernehmen }: HilfenProps) {
  const t = CODE_TEXTE[useSprache()];
  const { tutor } = useLernenInteraktiv();
  const router = useRouter();
  const loesungStuecke = useMemo(() => (loesungOffen ? codeStuecke(b.loesung, b.sprache) : []), [loesungOffen, b.loesung, b.sprache]);

  function tutorFragen() {
    if (!tutor) return;
    const probleme =
      pruefung?.ergebnis.art === "ok"
        ? [
            ...(pruefung.ergebnis.fehler ? [t.fehlerZeile(pruefung.ergebnis.fehler.art, pruefung.ergebnis.fehler.text, pruefung.ergebnis.fehler.zeile)] : []),
            ...pruefung.ergebnis.tests
              .map((x, i) => ({ x, test: b.tests[i], g: pruefung.gueltig[i] }))
              .filter((z) => z.g && z.test && !z.x.ok)
              .slice(0, 4)
              .map((z) => `- ${z.test.sichtbar ? z.test.aufruf : z.test.name}: ${t.erwartetBekommen(z.x.erwartet, z.x.bekommen)}`),
          ].join("\n")
        : "";
    const aufgabe = (b.titel ? `${b.titel}: ` : "") + b.text.slice(0, 500);
    const nachricht = t.tutorFrage(aufgabe, CODE_SPRACHE_NAME[b.sprache], code.slice(0, 1200), probleme.slice(0, 400)).slice(0, 1990);
    if (anSeitenchat(nachricht, { fach: tutor.fach })) return;
    try {
      sessionStorage.setItem(START_FRAGE, nachricht);
    } catch {}
    router.push(`/tutor?neu=1&fach=${encodeURIComponent(tutor.fach)}`);
  }

  return (
    <div className="code-hilfen">
      {b.tipps.length > 0 && (
        <div className="code-tipps">
          {b.tipps.slice(0, tipps).map((x, i) => (
            <div key={i} className="code-tipp">
              <span className="code-nr">{i + 1}</span>
              <div>
                <b>{t.tipp(i + 1)}</b>
                <Md text={x} />
              </div>
            </div>
          ))}
          {tipps < b.tipps.length && (
            <button type="button" className="knopf geist klein" onClick={() => setTipps(tipps + 1)} data-code="tipp">
              {t.tippZeigen(tipps + 1)}
            </button>
          )}
        </div>
      )}
      <div className="code-hilfe-knoepfe">
        {b.loesung.trim() && !loesungOffen && (
          <button type="button" className="knopf geist klein" disabled={!loesungErlaubt} onClick={() => setLoesungOffen(true)} data-code="loesung">
            {t.loesungZeigen}
            {!loesungErlaubt && <span className="code-leise"> · {t.loesungAb(LOESUNG_AB_VERSUCHEN)}</span>}
          </button>
        )}
        {tutor && (
          <button type="button" className="knopf hell klein" onClick={tutorFragen} title={t.tutorHinweis} data-code="tutor">
            {t.tutor}
          </button>
        )}
      </div>
      {loesungOffen && (
        <div className="code-loesung">
          <div className="code-zeile-kopf">
            <b>{t.loesung}</b>
            <button type="button" className="knopf geist klein" onClick={uebernehmen}>
              {t.loesungUebernehmen}
            </button>
          </div>
          <pre className="code-farben code-statisch">{loesungStuecke.map((s, i) => (s.art ? <span key={i} className={`c-${s.art}`}>{s.text}</span> : s.text))}</pre>
        </div>
      )}
      <p className="code-leise">{t.sicher}</p>
    </div>
  );
}
