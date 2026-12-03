"use client";

/**
 * Etappe 13 (Schalter faecher_bausteine): Bausteine für Geschichte und andere Merk-Fächer, dazu Bio/Chemie.
 *   kette        Ursache → Auslöser → Ereignis → Folge, Erklärungen zum Aufklappen
 *   person       Personen-Karte (wer, wann, wofür bekannt, Zitat, Verwechslungsgefahr)
 *   vergleich    Pro/Contra bzw. Perspektiven in zwei bis drei Spalten
 *   zeitquiz     Ereignisse sortieren: ziehen, ↑/↓-Knöpfe oder Alt+Pfeiltasten
 *   memo         Begriff und Erklärung als offene Kärtchen zusammenlegen
 *   quelle       Quellentext mit Leitfragen, Musterantwort zum Aufdecken
 *   beschriftung nummeriertes Schema (aus den Daten gezeichnet), Begriffe zuordnen
 *   kreislauf    Ablauf als Pfeilfolge oder Kreislauf, Schritte aufdecken
 * Ohne Schalter (useFaecherAn) steht der Inhalt als einfacher Text da (faecherBausteinText) – nie ein Fehler.
 * Farben nach der ruhigen Farbregel (Etappe 10): Tinte, Fläche, EINE Akzentfarbe (--fach); Grün/Rot nur für Rückmeldungen.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { antwortNormal, faecherBausteinText, gemischt, KETTEN_NAME, type Block } from "@/lib/bloecke";
import Md from "./Md";
import { useFaecherAn } from "./faecher-kontext";

type B<T extends Block["typ"]> = Extract<Block, { typ: T }>;
export type FaecherBlock = B<"kette" | "person" | "vergleich" | "zeitquiz" | "memo" | "quelle" | "beschriftung" | "kreislauf">;

export default function FaecherBaustein({ b }: { b: FaecherBlock }) {
  const an = useFaecherAn();
  if (!an) return <Ersatz b={b} />;
  switch (b.typ) {
    case "kette":
      return <Kette b={b} />;
    case "person":
      return <Person b={b} />;
    case "vergleich":
      return <Vergleich b={b} />;
    case "zeitquiz":
      return <ZeitQuiz b={b} />;
    case "memo":
      return <Memo b={b} />;
    case "quelle":
      return <Quelle b={b} />;
    case "beschriftung":
      return <Beschriftung b={b} />;
    case "kreislauf":
      return <Kreislauf b={b} />;
  }
}

/** Ohne Schalter: der Inhalt als Text (Liste), damit nichts verloren geht */
function Ersatz({ b }: { b: Block }) {
  const text = faecherBausteinText(b);
  if (!text.trim()) return null;
  return (
    <div className="fb-ersatz" data-ersatz={b.typ}>
      <Md text={text} />
    </div>
  );
}

/** id für SVG-Verweise (url(#…)) – useId liefert Zeichen, die dort stören */
function useSvgId() {
  return "fb" + useId().replace(/[^A-Za-z0-9]/g, "");
}

/* ------------------------------ Ursache → Folge ------------------------------ */

function Kette({ b }: { b: B<"kette"> }) {
  const glieder = b.glieder.filter((g) => g.titel.trim());
  const [offen, setOffen] = useState<Set<number>>(new Set());
  const basis = useId();
  if (glieder.length === 0) return null;
  const mitErklaerung = glieder.map((g, i) => (g.erklaerung.trim() ? i : -1)).filter((i) => i >= 0);
  const alleOffen = mitErklaerung.length > 0 && mitErklaerung.every((i) => offen.has(i));
  const umschalten = (i: number) =>
    setOffen((o) => {
      const n = new Set(o);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  return (
    <section className="fb fb-kette">
      <div className="fb-kopf">
        <h3>{b.titel || "Ursache und Folge"}</h3>
        {mitErklaerung.length > 1 && (
          <button type="button" className="knopf geist klein" onClick={() => setOffen(alleOffen ? new Set() : new Set(mitErklaerung))}>
            {alleOffen ? "Alle zuklappen" : "Alle aufklappen"}
          </button>
        )}
      </div>
      <ol className="fb-kette-liste">
        {glieder.map((g, i) => {
          const neueArt = i === 0 || glieder[i - 1].art !== g.art;
          const id = `${basis}-g${i}`;
          const auf = offen.has(i);
          return (
            <li key={i} className={`fb-glied${neueArt ? " neue-art" : ""}`} data-art={g.art}>
              {neueArt && <span className="fb-art">{KETTEN_NAME[g.art]}</span>}
              {g.erklaerung.trim() ? (
                <>
                  <button type="button" className="fb-glied-knopf" aria-expanded={auf} aria-controls={id} onClick={() => umschalten(i)}>
                    <span className="fb-glied-titel">{g.titel}</span>
                    <span className="fb-glied-warum" aria-hidden>
                      {auf ? "▴" : "Warum? ▾"}
                    </span>
                  </button>
                  {auf && (
                    <div id={id} className="fb-glied-erklaerung">
                      <Md text={g.erklaerung} />
                    </div>
                  )}
                </>
              ) : (
                <span className="fb-glied-titel fb-glied-fest">{g.titel}</span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ------------------------------ Personen-Karte ------------------------------ */

function monogramm(name: string) {
  const w = name.split(/\s+/).filter((x) => /^[\p{L}]/u.test(x));
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] ?? "?").slice(0, 2)).toUpperCase();
}

function Person({ b }: { b: B<"person"> }) {
  if (!b.name.trim()) return null;
  const fakten = b.fakten.filter((f) => f.trim());
  return (
    <article className="fb fb-person">
      <header className="fb-person-kopf">
        <span className="fb-monogramm" aria-hidden>
          {monogramm(b.name)}
        </span>
        <div>
          <h3>{b.name}</h3>
          {(b.zeit || b.rolle) && <p className="fb-person-zeit">{[b.zeit, b.rolle].filter(Boolean).join(" · ")}</p>}
        </div>
      </header>
      <dl className="fb-person-daten">
        {b.bekannt.trim() && (
          <>
            <dt>Bekannt für</dt>
            <dd>
              <Md text={b.bekannt} />
            </dd>
          </>
        )}
        {fakten.length > 0 && (
          <>
            <dt>Merken</dt>
            <dd>
              <ul>
                {fakten.map((f, i) => (
                  <li key={i}>
                    <Md text={f} inline />
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
      </dl>
      {b.zitat.trim() && (
        <figure className="fb-zitat">
          <blockquote>„{b.zitat.replace(/^[„"“]+|[“"”]+$/g, "")}“</blockquote>
          {b.zitatQuelle && <figcaption>{b.zitatQuelle}</figcaption>}
        </figure>
      )}
      {b.achtung.trim() && (
        <p className="fb-person-achtung">
          <b>Achtung:</b> {b.achtung}
        </p>
      )}
    </article>
  );
}

/* ------------------------------ Pro/Contra, Perspektiven ------------------------------ */

function Vergleich({ b }: { b: B<"vergleich"> }) {
  const spalten = b.spalten.filter((s) => s.titel.trim() || s.punkte.some((p) => p.trim()));
  if (spalten.length === 0) return null;
  return (
    <section className="fb fb-vergleich">
      {b.titel && <h3>{b.titel}</h3>}
      <div className="fb-spalten" data-anzahl={spalten.length}>
        {spalten.map((s, i) => (
          <div key={i} className="fb-spalte">
            <h4>{s.titel || `Sicht ${i + 1}`}</h4>
            <ul>
              {s.punkte
                .filter((p) => p.trim())
                .map((p, j) => (
                  <li key={j}>
                    <Md text={p} inline />
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {b.fazit.trim() && (
        <div className="fb-fazit">
          <b>Fazit</b>
          <Md text={b.fazit} />
        </div>
      )}
    </section>
  );
}

/* ------------------------------ Zeitstrahl-Quiz ------------------------------ */

function ZeitQuiz({ b }: { b: B<"zeitquiz"> }) {
  const ereignisse = b.ereignisse.filter((e) => e.text.trim());
  const startOrdnung = (runde: number) => {
    let m = gemischt(
      ereignisse.map((_, i) => i),
      `${b.id}:${runde}`,
    );
    // nicht schon richtig sortiert anfangen
    if (m.length > 1 && m.every((x, i) => x === i)) m = [...m.slice(1), m[0]];
    return m;
  };
  const [runde, setRunde] = useState(0);
  const [ordnung, setOrdnung] = useState<number[]>(() => startOrdnung(0));
  const [geprueft, setGeprueft] = useState(false);
  const [ansage, setAnsage] = useState("");
  const [gezogen, setGezogen] = useState<number | null>(null);
  const zeilen = useRef(new Map<number, HTMLLIElement>());
  const [fokus, setFokus] = useState<{ e: number; wo: "zeile" | "hoch" | "runter" } | null>(null);

  useEffect(() => {
    if (!fokus) return;
    const li = zeilen.current.get(fokus.e);
    const knopf = fokus.wo === "zeile" ? null : li?.querySelector<HTMLButtonElement>(`button[data-richtung="${fokus.wo}"]:not(:disabled)`);
    (knopf ?? li)?.focus();
  }, [fokus, ordnung]);

  if (ereignisse.length < 2) return null;
  const n = ordnung.length;

  const verschieben = (von: number, nach: number, wo: "zeile" | "hoch" | "runter") => {
    if (geprueft || nach < 0 || nach >= n || von === nach) return;
    const neu = [...ordnung];
    const [e] = neu.splice(von, 1);
    neu.splice(nach, 0, e);
    setOrdnung(neu);
    setAnsage(`„${ereignisse[e].text}“ steht jetzt an Stelle ${nach + 1} von ${n}.`);
    setFokus({ e, wo });
  };
  const taste = (ev: KeyboardEvent<HTMLLIElement>, pos: number) => {
    if (ev.target !== ev.currentTarget) return;
    if (ev.altKey && ev.key === "ArrowUp") {
      ev.preventDefault();
      verschieben(pos, pos - 1, "zeile");
    } else if (ev.altKey && ev.key === "ArrowDown") {
      ev.preventDefault();
      verschieben(pos, pos + 1, "zeile");
    }
  };
  const richtig = ordnung.filter((x, i) => x === i).length;
  return (
    <section className="fb fb-zeitquiz bk-uebung">
      <h3>{b.titel || "Zeitstrahl-Quiz"}</h3>
      <p className="fb-hilfe">Bring die Ereignisse in die richtige Reihenfolge (das früheste oben): ziehen, mit ↑/↓ oder Alt + Pfeiltaste.</p>
      <ol className="fb-zeit-liste" aria-label="Ereignisse, früheste oben">
        {ordnung.map((e, pos) => {
          const zustand = geprueft ? (e === pos ? " richtig" : " falsch") : "";
          return (
            <li
              key={e}
              ref={(el) => {
                if (el) zeilen.current.set(e, el);
                else zeilen.current.delete(e);
              }}
              className={`fb-zeit-ereignis${zustand}${gezogen === pos ? " gezogen" : ""}`}
              tabIndex={geprueft ? undefined : 0}
              aria-label={geprueft ? undefined : `${ereignisse[e].text}, Stelle ${pos + 1} von ${n}. Mit Alt und Pfeiltaste verschieben.`}
              draggable={!geprueft}
              onKeyDown={(ev) => taste(ev, pos)}
              onDragStart={(ev) => {
                ev.dataTransfer.effectAllowed = "move";
                ev.dataTransfer.setData("text/plain", String(pos));
                setGezogen(pos);
              }}
              onDragEnd={() => setGezogen(null)}
              onDragOver={(ev) => {
                if (gezogen !== null) ev.preventDefault();
              }}
              onDrop={(ev) => {
                ev.preventDefault();
                if (gezogen !== null) verschieben(gezogen, pos, "zeile");
                setGezogen(null);
              }}
            >
              <span className="fb-zeit-punkt" aria-hidden />
              <span className="fb-zeit-text">
                {geprueft && <span className="fb-zeit-datum">{ereignisse[e].datum}</span>}
                <span>{ereignisse[e].text}</span>
                {geprueft && e !== pos && <span className="bk-luecke-loesung"> – gehört an Stelle {e + 1}</span>}
              </span>
              {!geprueft && (
                <span className="bk-ordnen-knoepfe">
                  <button type="button" className="symbol-knopf" data-richtung="hoch" onClick={() => verschieben(pos, pos - 1, "hoch")} disabled={pos === 0} aria-label={`„${ereignisse[e].text}“ nach oben`}>
                    ↑
                  </button>
                  <button type="button" className="symbol-knopf" data-richtung="runter" onClick={() => verschieben(pos, pos + 1, "runter")} disabled={pos === n - 1} aria-label={`„${ereignisse[e].text}“ nach unten`}>
                    ↓
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">
        {ansage}
      </p>
      <div className="reihe" style={{ gap: 10 }}>
        {geprueft ? (
          <>
            <b className="fb-ergebnis" role="status">
              {richtig === n ? "Alles richtig!" : `${richtig} von ${n} an der richtigen Stelle`}
            </b>
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                setGeprueft(false);
                setRunde(runde + 1);
                setOrdnung(startOrdnung(runde + 1));
                setAnsage("");
              }}
            >
              Nochmal
            </button>
          </>
        ) : (
          <button type="button" className="knopf klein" onClick={() => setGeprueft(true)}>
            Prüfen
          </button>
        )}
      </div>
    </section>
  );
}

/* ------------------------------ Begriffe-Memo ------------------------------ */

type MemoKarte = { art: "begriff" | "erklaerung"; paar: number };

function Memo({ b }: { b: B<"memo"> }) {
  const paare = b.paare.filter((p) => p.begriff.trim() && p.erklaerung.trim());
  const [runde, setRunde] = useState(0);
  const [gewaehlt, setGewaehlt] = useState<MemoKarte | null>(null);
  const [gefunden, setGefunden] = useState<Set<number>>(new Set());
  const [falsch, setFalsch] = useState<MemoKarte[]>([]);
  const [fehlversuche, setFehlversuche] = useState(0);
  const [meldung, setMeldung] = useState("");
  if (paare.length < 2) return null;
  const karten = gemischt<MemoKarte>(
    paare.flatMap((_, i) => [
      { art: "begriff" as const, paar: i },
      { art: "erklaerung" as const, paar: i },
    ]),
    `${b.id}:${runde}`,
  );
  const gleich = (a: MemoKarte | null, c: MemoKarte) => Boolean(a && a.art === c.art && a.paar === c.paar);
  const text = (k: MemoKarte) => (k.art === "begriff" ? paare[k.paar].begriff : paare[k.paar].erklaerung);
  const waehlen = (k: MemoKarte) => {
    if (gefunden.has(k.paar)) return;
    setFalsch([]);
    if (!gewaehlt || gewaehlt.art === k.art) {
      setGewaehlt(gleich(gewaehlt, k) ? null : k);
      setMeldung("");
      return;
    }
    const begriff = paare[(gewaehlt.art === "begriff" ? gewaehlt : k).paar].begriff;
    if (gewaehlt.paar === k.paar) {
      const neu = new Set(gefunden).add(k.paar);
      setGefunden(neu);
      setMeldung(neu.size === paare.length ? `Richtig: „${begriff}“. Alle Paare gefunden!` : `Richtig: „${begriff}“ passt.`);
    } else {
      setFehlversuche((f) => f + 1);
      setFalsch([gewaehlt, k]);
      setMeldung(`Passt nicht: Diese Erklärung gehört nicht zu „${begriff}“.`);
    }
    setGewaehlt(null);
  };
  const fertig = gefunden.size === paare.length;
  return (
    <section className="fb fb-memo bk-uebung">
      <h3>{b.titel || "Begriffe-Memo"}</h3>
      <p className="fb-hilfe">Tipp einen Begriff und dann die passende Erklärung an (oder umgekehrt).</p>
      <div className="fb-memo-raster">
        {karten.map((k) => {
          const zustand = gefunden.has(k.paar) ? " gefunden" : falsch.some((f) => gleich(f, k)) ? " falsch" : gleich(gewaehlt, k) ? " gewaehlt" : "";
          return (
            <button
              key={`${k.art}-${k.paar}`}
              type="button"
              className={`fb-memo-karte${zustand}`}
              data-art={k.art}
              aria-pressed={gleich(gewaehlt, k)}
              disabled={gefunden.has(k.paar)}
              onClick={() => waehlen(k)}
            >
              <span className="fb-memo-art">{k.art === "begriff" ? "Begriff" : "Erklärung"}</span>
              <span className="fb-memo-text">{text(k)}</span>
            </button>
          );
        })}
      </div>
      <p className="fb-memo-meldung" aria-live="polite">
        {meldung}
      </p>
      <div className="reihe" style={{ gap: 10 }}>
        <b className="fb-ergebnis">
          {fertig ? `Alle ${paare.length} Paare gefunden` : `${gefunden.size} von ${paare.length} Paaren`}
          {fehlversuche ? ` · ${fehlversuche} ${fehlversuche === 1 ? "Fehlversuch" : "Fehlversuche"}` : ""}
        </b>
        {(fertig || gefunden.size > 0 || fehlversuche > 0) && (
          <button
            type="button"
            className="knopf geist klein"
            onClick={() => {
              setRunde((r) => r + 1);
              setGefunden(new Set());
              setGewaehlt(null);
              setFalsch([]);
              setFehlversuche(0);
              setMeldung("");
            }}
          >
            Nochmal
          </button>
        )}
      </div>
    </section>
  );
}

/* ------------------------------ Quellen-Arbeit ------------------------------ */

function Quelle({ b }: { b: B<"quelle"> }) {
  const [offen, setOffen] = useState<Set<number>>(new Set());
  const basis = useId();
  if (!b.text.trim()) return null;
  const fragen = b.fragen.filter((f) => f.frage.trim());
  return (
    <section className="fb fb-quelle">
      <h3>{b.titel || "Quelle"}</h3>
      <figure className="fb-quelle-text">
        <blockquote>
          <Md text={b.text} />
        </blockquote>
        {b.herkunft && <figcaption>{b.herkunft}</figcaption>}
      </figure>
      {fragen.length > 0 && (
        <ol className="fb-quelle-fragen">
          {fragen.map((f, i) => {
            const auf = offen.has(i);
            const id = `${basis}-m${i}`;
            return (
              <li key={i}>
                <Md text={f.frage} />
                <textarea className="eingabe" rows={2} aria-label={`Deine Antwort zu Frage ${i + 1} (nur für dich, wird nicht gespeichert)`} placeholder="Deine Antwort (nur für dich)" />
                {f.muster.trim() && (
                  <button
                    type="button"
                    className="knopf geist klein fb-aufdecken"
                    aria-expanded={auf}
                    aria-controls={id}
                    onClick={() =>
                      setOffen((o) => {
                        const n = new Set(o);
                        if (n.has(i)) n.delete(i);
                        else n.add(i);
                        return n;
                      })
                    }
                  >
                    {auf ? "Musterantwort zudecken" : "Musterantwort aufdecken"}
                  </button>
                )}
                {auf && (
                  <div id={id} className="fb-muster">
                    <b>Musterantwort</b>
                    <Md text={f.muster} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ------------------------------ Beschriftung ------------------------------ */

function Beschriftung({ b }: { b: B<"beschriftung"> }) {
  const teile = b.teile.filter((t) => t.begriff.trim());
  const [runde, setRunde] = useState(0);
  const [wahl, setWahl] = useState<Record<number, string>>({});
  const [geprueft, setGeprueft] = useState(false);
  if (teile.length < 2) return null;
  const bank = gemischt([...new Set(teile.map((t) => t.begriff.trim()))], `${b.id}:${runde}`);
  const stimmt = (i: number) => antwortNormal(wahl[i] ?? "") === antwortNormal(teile[i].begriff);
  const richtig = teile.filter((_, i) => stimmt(i)).length;
  return (
    <section className="fb fb-beschriftung bk-uebung">
      <h3>{b.titel || "Beschriftung"}</h3>
      {b.form !== "liste" && <SchemaBild form={b.form} anzahl={teile.length} mitte={b.mitte} ergebnis={geprueft ? teile.map((_, i) => stimmt(i)) : null} />}
      <ol className="fb-schema-liste">
        {teile.map((t, i) => (
          <li key={i} className={geprueft ? (stimmt(i) ? "richtig" : "falsch") : ""}>
            <span className="fb-nr" aria-hidden>
              {i + 1}
            </span>
            <span className="fb-schema-hinweis">{t.hinweis || `Stelle ${i + 1}`}</span>
            <select className="eingabe" value={wahl[i] ?? ""} disabled={geprueft} onChange={(e) => setWahl((w) => ({ ...w, [i]: e.target.value }))} aria-label={`Begriff für Nummer ${i + 1}`}>
              <option value="">– wählen –</option>
              {bank.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
            {geprueft && !stimmt(i) && <span className="bk-luecke-loesung">richtig: {t.begriff}</span>}
          </li>
        ))}
      </ol>
      <div className="reihe" style={{ gap: 10 }}>
        {geprueft ? (
          <>
            <b className="fb-ergebnis" role="status">
              {richtig === teile.length ? "Alles richtig!" : `${richtig} von ${teile.length} richtig`}
            </b>
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                setWahl({});
                setGeprueft(false);
                setRunde((r) => r + 1);
              }}
            >
              Nochmal
            </button>
          </>
        ) : (
          <button type="button" className="knopf klein" onClick={() => setGeprueft(true)} disabled={Object.keys(wahl).length === 0}>
            Prüfen
          </button>
        )}
      </div>
    </section>
  );
}

/** Einfaches Schema aus den Daten: Schichten (1 = außen) oder Punkte rund um eine Form, mit Nummern */
function SchemaBild({ form, anzahl, mitte, ergebnis }: { form: "schichten" | "punkte"; anzahl: number; mitte: string; ergebnis: boolean[] | null }) {
  const B = 340;
  const H = 230;
  const cx = B / 2;
  const cy = H / 2;
  const marke = (i: number, x: number, y: number) => (
    <g key={i} className={`fb-marke${ergebnis ? (ergebnis[i] ? " richtig" : " falsch") : ""}`}>
      <circle cx={x} cy={y} r={11} />
      <text x={x} y={y} dy="0.35em" textAnchor="middle">
        {i + 1}
      </text>
    </g>
  );
  const inhalt =
    form === "schichten"
      ? (() => {
          const rx0 = 160;
          const ry0 = 105;
          const innen = 0.28;
          const schritt = (1 - innen) / anzahl;
          const ringe = Array.from({ length: anzahl }, (_, i) => 1 - i * schritt);
          // Nummer in der Mitte des Bandes zwischen Ring i und Ring i+1, auf einem Strahl nach rechts oben
          const winkel = (-35 * Math.PI) / 180;
          return (
            <>
              {ringe.map((f, i) => (
                <ellipse key={i} className={i % 2 ? "fb-schicht zwei" : "fb-schicht"} cx={cx} cy={cy} rx={rx0 * f} ry={ry0 * f} />
              ))}
              {ringe.map((f, i) => {
                const mittel = f - schritt / 2;
                const w = winkel + (i % 2 ? 0.25 : 0);
                return marke(i, cx + rx0 * mittel * Math.cos(w), cy + ry0 * mittel * Math.sin(w));
              })}
            </>
          );
        })()
      : (() => {
          const rx = 80;
          const ry = 52;
          return (
            <>
              <ellipse className="fb-schicht" cx={cx} cy={cy} rx={rx} ry={ry} />
              {Array.from({ length: anzahl }, (_, i) => {
                const w = (2 * Math.PI * i) / anzahl - Math.PI / 2;
                const x = cx + 150 * Math.cos(w);
                const y = cy + 96 * Math.sin(w);
                return (
                  <g key={i}>
                    <line className="fb-leitlinie" x1={cx + rx * 0.92 * Math.cos(w)} y1={cy + ry * 0.92 * Math.sin(w)} x2={x} y2={y} />
                    {marke(i, x, y)}
                  </g>
                );
              })}
            </>
          );
        })();
  return (
    <svg className="fb-schema" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Schema${mitte ? ` „${mitte}“` : ""} mit ${anzahl} nummerierten Stellen – die Beschreibung steht in der Liste darunter`}>
      {inhalt}
      {mitte && (
        <text className="fb-schema-mitte" x={cx} y={cy} dy="0.35em" textAnchor="middle">
          {mitte}
        </text>
      )}
    </svg>
  );
}

/* ------------------------------ Ablauf / Kreislauf ------------------------------ */

function Kreislauf({ b }: { b: B<"kreislauf"> }) {
  const schritte = b.schritte.filter((s) => s.titel.trim());
  const [offen, setOffen] = useState<Set<number>>(new Set());
  const basis = useId();
  if (schritte.length < 2) return null;
  const alle = offen.size === schritte.length;
  const naechster = schritte.findIndex((_, i) => !offen.has(i));
  const umschalten = (i: number) =>
    setOffen((o) => {
      const n = new Set(o);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  return (
    <section className={`fb fb-kreislauf${b.kreis ? " kreis" : ""}`}>
      <div className="fb-kopf">
        <h3>{b.titel || (b.kreis ? "Kreislauf" : "Ablauf")}</h3>
        <span className="reihe" style={{ gap: 6 }}>
          {!alle && (
            <button type="button" className="knopf geist klein" onClick={() => umschalten(naechster)}>
              Nächster Schritt
            </button>
          )}
          <button type="button" className="knopf geist klein" onClick={() => setOffen(alle ? new Set() : new Set(schritte.map((_, i) => i)))}>
            {alle ? "Alle zudecken" : "Alle aufdecken"}
          </button>
        </span>
      </div>
      {b.kreis && <KreisBild anzahl={schritte.length} offen={offen} titel={schritte.map((s) => s.titel)} />}
      <ol className="fb-ablauf">
        {schritte.map((s, i) => {
          const auf = offen.has(i);
          const id = `${basis}-s${i}`;
          return (
            <li key={i} className={auf ? "offen" : undefined}>
              <button type="button" className="fb-schritt-knopf" aria-expanded={auf} aria-controls={id} onClick={() => umschalten(i)}>
                <span className="fb-nr" aria-hidden>
                  {i + 1}
                </span>
                <span className="fb-schritt-titel">{auf ? s.titel : `Schritt ${i + 1} – aufdecken`}</span>
              </button>
              {auf && s.text.trim() && (
                <div id={id} className="fb-schritt-text">
                  <Md text={s.text} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {b.kreis && <p className="fb-hilfe">Nach Schritt {schritte.length} beginnt der Kreislauf wieder bei 1.</p>}
    </section>
  );
}

/** Kreis mit nummerierten Knoten und Pfeilen im Uhrzeigersinn; aufgedeckte Knoten in der Akzentfarbe */
function KreisBild({ anzahl, offen, titel }: { anzahl: number; offen: Set<number>; titel: string[] }) {
  const pfeil = useSvgId();
  const G = 220;
  const c = G / 2;
  const r = 82;
  const knoten = Array.from({ length: anzahl }, (_, i) => {
    const w = (2 * Math.PI * i) / anzahl - Math.PI / 2;
    return { x: c + r * Math.cos(w), y: c + r * Math.sin(w), w };
  });
  // Bogen von Knoten i zu i+1, ein Stück vor und nach den Knoten (Knotenradius 15)
  const luecke = 19 / r;
  const boegen = knoten.map((k, i) => {
    const w1 = k.w + luecke;
    const w2 = knoten[(i + 1) % anzahl].w + (i === anzahl - 1 ? 2 * Math.PI : 0) - luecke;
    const gross = w2 - w1 > Math.PI ? 1 : 0;
    return `M ${c + r * Math.cos(w1)} ${c + r * Math.sin(w1)} A ${r} ${r} 0 ${gross} 1 ${c + r * Math.cos(w2)} ${c + r * Math.sin(w2)}`;
  });
  const aufgedeckt = titel.filter((_, i) => offen.has(i));
  return (
    <svg className="fb-kreis" viewBox={`0 0 ${G} ${G}`} role="img" aria-label={`Kreislauf mit ${anzahl} Schritten${aufgedeckt.length ? `, aufgedeckt: ${aufgedeckt.join(", ")}` : ""}`}>
      <defs>
        <marker id={pfeil} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className="fb-pfeilspitze" />
        </marker>
      </defs>
      {boegen.map((d, i) => (
        <path key={i} d={d} className="fb-bogen" markerEnd={`url(#${pfeil})`} />
      ))}
      {knoten.map((k, i) => (
        <g key={i} className={`fb-knoten${offen.has(i) ? " offen" : ""}`}>
          <circle cx={k.x} cy={k.y} r={15} />
          <text x={k.x} y={k.y} dy="0.35em" textAnchor="middle">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
