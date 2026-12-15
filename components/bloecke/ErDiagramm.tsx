"use client";

/**
 * Baustein „ER-Diagramm“ (Schalter er_diagramm): Entitäten und Beziehungen als SVG (selbst gezeichnet, Chen-Notation mit
 * 1/n/m an den Linien), dazu umschaltbar das Relationenmodell und CREATE TABLE (lib/code/er-baustein.ts).
 *
 *   - Modus „zeigen“: alle drei Ansichten frei.
 *   - Modus „tabellen“: die Schüler:innen schreiben CREATE TABLE selbst; „Prüfen“ legt die Tabellen in einer echten,
 *     leeren Postgres-Datenbank im Browser an (lib/code/ausfuehren.ts sqlAusfuehren, abgeschotteter Rahmen) und vergleicht
 *     Tabellen, Spalten, Primär- und Fremdschlüssel mit dem Modell (lib/code/er-vergleich.ts) – Rückmeldung je Tabelle.
 *     Relationenmodell und CREATE TABLE erst, wenn alles stimmt oder die Lösung offen ist. Gestufte Tipps, Lösung nach
 *     LOESUNG_AB_VERSUCHEN Prüf-Versuchen, „Tutor fragen“ wie beim Code-Feld. Das SQL bleibt im Browser (localStorage).
 *
 * ErBaustein zeigt immer die interaktive Fassung (der Baukasten nutzt das bei Schalter an); in Lernseiten entscheidet
 * ErMitSchalter über den Kontext (code-kontext.tsx), sonst steht alles als Text da (erText).
 */
import "./er.css";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { LOESUNG_AB_VERSUCHEN } from "@/lib/code/baustein";
import { createTable, erAttribute, erLayout, erTypNormal, kardinalitaetEnden, kastenRand, ER_MASS, modellZeile, rautenRand, relationenModell, erText, type ErBlock, type ErAnordnung } from "@/lib/code/er-baustein";
import { ER_ABFRAGEN, erVergleichen, istAusAbfragen, type ErVergleich } from "@/lib/code/er-vergleich";
import { erSqlStuecke } from "@/lib/code/er-farben";
import { sqlAusfuehren, type LaufStatus, type SqlFehler } from "@/lib/code/ausfuehren";
import { anSeitenchat, START_FRAGE } from "@/lib/tutor-start";
import { useSprache } from "@/components/SprachKontext";
import { feiern } from "@/components/wow/feier";
import Md from "./Md";
import { useErAn } from "./code-kontext";
import { ER_TEXTE } from "./er-texte";
import { useLernenInteraktiv } from "./LernenInteraktiv";

export function ErMitSchalter({ b }: { b: ErBlock }) {
  const an = useErAn();
  if (!an)
    return (
      <div className="fb-ersatz" data-ersatz="er">
        <Md text={erText(b)} />
      </div>
    );
  return <ErBaustein b={b} />;
}

type Ansicht = "diagramm" | "modell" | "sql";
type Pruefung = { fehler: SqlFehler | null; vergleich: ErVergleich } | { art: "zeit" | "kaputt" };

function speicherSchluessel(id: string) {
  return `prepped-er:${id}`;
}

/** Diagramm in Kurzform für den Tutor (ohne Lösung) */
function diagrammKurz(b: ErBlock): string {
  const name = new Map(b.entitaeten.map((e) => [e.id, e.name]));
  return [
    ...b.entitaeten.map((e) => `- Entität ${e.name}: ${erAttribute(e).map((a) => `${a.name}${a.pk ? " (PK)" : ""}`).join(", ")}`),
    ...b.beziehungen.filter((r) => name.has(r.von) && name.has(r.nach)).map((r) => `- Beziehung ${r.name || "?"}: ${name.get(r.von)} ${r.kardinalitaet} ${name.get(r.nach)}${r.attribute?.length ? ` (Attribute: ${r.attribute.map((a) => a.name).join(", ")})` : ""}`),
  ].join("\n");
}

export function ErBaustein({ b }: { b: ErBlock }) {
  const t = ER_TEXTE[useSprache()];
  const ueben = b.modus === "tabellen";
  const [ansicht, setAnsicht] = useState<Ansicht>("diagramm");
  const [sql, setSql] = useState(t.start);
  const [status, setStatus] = useState<LaufStatus | null>(null);
  const [pruefung, setPruefung] = useState<Pruefung | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [tipps, setTipps] = useState(0);
  const [loesungOffen, setLoesungOffen] = useState(false);
  const [bereit, setBereit] = useState(false);
  const ergebnisRef = useRef<HTMLDivElement>(null);

  const modell = useMemo(() => relationenModell(b), [b]);
  const loesung = useMemo(() => createTable(b), [b]);

  useEffect(() => {
    if (ueben)
      try {
        const s = localStorage.getItem(speicherSchluessel(b.id));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalig nach dem Laden aus dem Browser-Speicher
        if (s !== null) setSql(s);
      } catch {}
    setBereit(true);
  }, [b.id, ueben]);

  function sqlSetzen(neu: string) {
    setSql(neu);
    try {
      if (neu === t.start) localStorage.removeItem(speicherSchluessel(b.id));
      else localStorage.setItem(speicherSchluessel(b.id), neu);
    } catch {}
  }

  const laeuft = status !== null;
  const alleOk = !!pruefung && "vergleich" in pruefung && pruefung.vergleich.alleOk && !pruefung.fehler;
  const frei = !ueben || alleOk || loesungOffen;
  const loesungErlaubt = versuche >= LOESUNG_AB_VERSUCHEN || alleOk;

  async function pruefen() {
    if (laeuft) return;
    setStatus("laeuft");
    const e = await sqlAusfuehren({ schema: "", code: sql, nachher: ER_ABFRAGEN }, setStatus);
    setStatus(null);
    setVersuche((v) => v + 1);
    if (e.art !== "ok") return setPruefung({ art: e.art });
    const vergleich = erVergleichen(modell, istAusAbfragen(e.nachher[0], e.nachher[1]));
    setPruefung({ fehler: e.fehler ?? e.schemaFehler, vergleich });
    if (vergleich.alleOk && !e.fehler) requestAnimationFrame(() => feiern(ergebnisRef.current));
  }

  return (
    <section className="er-baustein" data-er-modus={b.modus} data-bereit={bereit ? "" : undefined}>
      {b.titel?.trim() && <h3 className="er-titel">{b.titel}</h3>}
      {b.text?.trim() && (
        <div className="er-aufgabe">
          <span className="er-marke">{t.aufgabe}</span>
          <Md text={b.text} />
        </div>
      )}

      <div className="er-karte">
        <div className="er-reiter" role="tablist" aria-label={t.ansichten}>
          {(["diagramm", "modell", "sql"] as const).map((a) => {
            const gesperrt = a !== "diagramm" && !frei;
            return (
              <button
                key={a}
                type="button"
                role="tab"
                aria-selected={ansicht === a}
                className={ansicht === a ? "an" : undefined}
                disabled={gesperrt}
                title={gesperrt ? t.gesperrtHinweis : undefined}
                onClick={() => setAnsicht(a)}
                data-er-ansicht={a}
              >
                {a === "diagramm" ? t.diagramm : a === "modell" ? t.modell : t.sql}
                {gesperrt && <span className="er-leise"> · 🔒 {t.gesperrt}</span>}
              </button>
            );
          })}
        </div>
        {ansicht === "diagramm" || !frei ? (
          <div className="er-ansicht">
            <div className="er-flaeche" data-er="diagramm">
              <ErSvg b={b} titel={t.diagrammLabel(b.titel ?? "")} />
            </div>
            <p className="er-leise er-legende">{t.legendeDiagramm}</p>
          </div>
        ) : ansicht === "modell" ? (
          <div className="er-ansicht">
            <ul className="er-modell" data-er="modell">
              {modell.tabellen.map((tab) => {
                const z = modellZeile(tab);
                return (
                  <li key={tab.name} data-er-tabelle={tab.name}>
                    <b>{z.name}</b>(
                    {z.teile.map((s, i) => (
                      <span key={s.name}>
                        {i > 0 && ", "}
                        <span className={`${s.pk ? "er-pk" : ""} ${s.fk ? "er-fk" : ""}`}>
                          {s.fk && "#"}
                          {s.name}
                        </span>
                      </span>
                    ))}
                    )
                  </li>
                );
              })}
            </ul>
            <p className="er-leise er-legende">{t.legende}</p>
          </div>
        ) : (
          <div className="er-ansicht">
            <SqlBlock code={loesung} daten="sql" />
          </div>
        )}
      </div>

      {ueben && (
        <>
          <SqlEditor sql={sql} setzen={sqlSetzen} start={t.start} laeuft={laeuft} pruefen={() => void pruefen()} />
          <div className="er-rueck" role="status" aria-live="polite" ref={ergebnisRef} data-er="rueckmeldung">
            {status === "laedt" ? <span className="er-leise">{t.laedt}</span> : status === "laeuft" ? <span className="er-leise">{t.laeuft}</span> : pruefung ? <Rueckmeldung p={pruefung} /> : <span className="er-leise">{t.leer}</span>}
          </div>
          <Hilfen b={b} sql={sql} pruefung={pruefung} tipps={tipps} setTipps={setTipps} loesung={loesung} loesungErlaubt={loesungErlaubt} loesungOffen={loesungOffen} setLoesungOffen={setLoesungOffen} uebernehmen={() => window.confirm(t.loesungFrage) && sqlSetzen(loesung)} />
        </>
      )}
    </section>
  );
}

/* ------------------------------ Zeichnung ------------------------------ */

/** Das ER-Diagramm als SVG (auch für den Baukasten): Kästen, Rauten, Linien mit 1/n/m */
export function ErSvg({ b, titel, anordnung }: { b: ErBlock; titel: string; anordnung?: ErAnordnung }) {
  const a = useMemo(() => anordnung ?? erLayout(b), [anordnung, b]);
  const ents = b.entitaeten.filter((e) => a.kaesten.has(e.id));
  const bez = b.beziehungen.filter((r) => a.rauten.has(r.id));
  const mindest = Math.min(a.breite, 560);
  return (
    <svg className="er-svg" viewBox={`${a.links} ${a.oben} ${a.breite} ${a.hoehe}`} style={{ maxWidth: a.breite, minWidth: mindest }} role="img" aria-label={titel}>
      <title>{titel}</title>
      {bez.map((r) => {
        const raute = a.rauten.get(r.id)!;
        const von = a.kaesten.get(r.von)!;
        const nach = a.kaesten.get(r.nach)!;
        const [lv, ln] = kardinalitaetEnden(r.kardinalitaet);
        // Linien: Kastenrand ↔ Rautenrand; bei einer Beziehung mit sich selbst von oben bzw. rechts
        const enden = raute.selbst
          ? [
              { k: { x: von.x + von.b / 4, y: von.y - von.h / 2 }, r: { x: raute.x - raute.b / 2, y: raute.y }, text: lv },
              { k: { x: von.x + von.b / 2, y: von.y - von.h / 4 }, r: { x: raute.x, y: raute.y + raute.h / 2 }, text: ln },
            ]
          : [
              { k: kastenRand(von, raute, von.b, von.h), r: rautenRand(raute, von, raute.b, raute.h), text: lv },
              { k: kastenRand(nach, raute, nach.b, nach.h), r: rautenRand(raute, nach, raute.b, raute.h), text: ln },
            ];
        const attr = (r.attribute ?? []).filter((x) => x.name.trim());
        return (
          <g key={r.id} className="er-beziehung" data-er-beziehung={r.name} data-kardinalitaet={r.kardinalitaet}>
            {enden.map((e, i) => {
              const dx = e.r.x - e.k.x;
              const dy = e.r.y - e.k.y;
              const l = Math.hypot(dx, dy) || 1;
              const ux = dx / l;
              const uy = dy / l;
              const lx = e.k.x + ux * 15 + -uy * 10;
              const ly = e.k.y + uy * 15 + ux * 10;
              return (
                <g key={i}>
                  {raute.selbst ? <polyline className="er-linie" points={i === 0 ? `${e.k.x},${e.k.y} ${e.k.x},${e.r.y} ${e.r.x},${e.r.y}` : `${e.k.x},${e.k.y} ${e.r.x},${e.k.y} ${e.r.x},${e.r.y}`} /> : <line className="er-linie" x1={e.k.x} y1={e.k.y} x2={e.r.x} y2={e.r.y} />}
                  <text className="er-kard" x={raute.selbst ? e.k.x + (i === 0 ? -10 : 10) : lx} y={raute.selbst ? e.k.y + (i === 0 ? -8 : -6) : ly} textAnchor="middle" dominantBaseline="middle" data-er="kard">
                    {e.text}
                  </text>
                </g>
              );
            })}
            <polygon className="er-raute" points={`${raute.x},${raute.y - raute.h / 2} ${raute.x + raute.b / 2},${raute.y} ${raute.x},${raute.y + raute.h / 2} ${raute.x - raute.b / 2},${raute.y}`} />
            <text className="er-rname" x={raute.x} y={raute.y} textAnchor="middle" dominantBaseline="central">
              {r.name}
            </text>
            {raute.attr && (
              <g className="er-battr">
                <line className="er-linie er-gestrichelt" x1={raute.x} y1={raute.y + raute.h / 2} x2={raute.attr.x} y2={raute.attr.y - raute.attr.h / 2} />
                <rect x={raute.attr.x - raute.attr.b / 2} y={raute.attr.y - raute.attr.h / 2} width={raute.attr.b} height={raute.attr.h} rx={raute.attr.h / 2 > 14 ? 10 : raute.attr.h / 2} />
                {attr.map((x, i) => (
                  <text key={x.name} className="er-attr" x={raute.attr!.x} y={raute.attr!.y - raute.attr!.h / 2 + 5 + i * ER_MASS.zeile + 13} textAnchor="middle">
                    {x.name}
                    <tspan className="er-typ"> {erTypNormal(x.typ)}</tspan>
                  </text>
                ))}
              </g>
            )}
          </g>
        );
      })}
      {ents.map((e) => {
        const k = a.kaesten.get(e.id)!;
        const x0 = k.x - k.b / 2;
        const y0 = k.y - k.h / 2;
        return (
          <g key={e.id} className="er-entitaet" data-er-entitaet={e.name}>
            <rect className="er-kasten" x={x0} y={y0} width={k.b} height={k.h} rx={6} />
            <line className="er-trenner" x1={x0} y1={y0 + ER_MASS.kopf} x2={x0 + k.b} y2={y0 + ER_MASS.kopf} />
            <text className="er-ename" x={k.x} y={y0 + ER_MASS.kopf / 2} textAnchor="middle" dominantBaseline="central">
              {e.name}
            </text>
            {erAttribute(e).map((x, i) => (
              <g key={x.name}>
                <text className={`er-attr${x.pk ? " er-pk" : ""}`} x={x0 + ER_MASS.rand} y={y0 + ER_MASS.kopf + 5 + i * ER_MASS.zeile + 13} textDecoration={x.pk ? "underline" : undefined} data-pk={x.pk ? "1" : undefined}>
                  {x.name}
                </text>
                <text className="er-typ" x={x0 + k.b - ER_MASS.rand + 2} y={y0 + ER_MASS.kopf + 5 + i * ER_MASS.zeile + 13} textAnchor="end">
                  {erTypNormal(x.typ, x.pk)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------ SQL ------------------------------ */

function SqlBlock({ code, daten }: { code: string; daten: string }) {
  const t = ER_TEXTE[useSprache()];
  const [kopiert, setKopiert] = useState(false);
  const stuecke = useMemo(() => erSqlStuecke(code), [code]);
  return (
    <div className="er-sqlblock">
      <button
        type="button"
        className="knopf geist klein er-kopieren"
        onClick={() => {
          void navigator.clipboard?.writeText(code).then(() => {
            setKopiert(true);
            setTimeout(() => setKopiert(false), 1500);
          });
        }}
      >
        {kopiert ? t.kopiert : t.kopieren}
      </button>
      <pre className="er-sql" data-er={daten}>
        {stuecke.map((s, i) => (s.art ? <span key={i} className={`c-${s.art}`}>{s.text}</span> : s.text))}
      </pre>
    </div>
  );
}

function SqlEditor({ sql, setzen, start, laeuft, pruefen }: { sql: string; setzen: (s: string) => void; start: string; laeuft: boolean; pruefen: () => void }) {
  const t = ER_TEXTE[useSprache()];
  const feldRef = useRef<HTMLTextAreaElement>(null);
  const farbRef = useRef<HTMLPreElement>(null);
  const zahlRef = useRef<HTMLDivElement>(null);
  const stuecke = useMemo(() => erSqlStuecke(sql), [sql]);
  const zeilen = sql.split("\n");

  function tasten(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const { selectionStart: a, selectionEnd: z, value: v } = el;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      pruefen();
      return;
    }
    if (e.key === "Escape") return el.blur();
    const setzenBei = (neu: string, pos: number) => {
      e.preventDefault();
      setzen(neu);
      requestAnimationFrame(() => {
        el.selectionStart = pos;
        el.selectionEnd = pos;
      });
    };
    if (e.key === "Tab" && !e.shiftKey && a === z) return setzenBei(v.slice(0, a) + "  " + v.slice(z), a + 2);
    if (e.key === "Enter" && !e.shiftKey) {
      const zeile = v.slice(v.lastIndexOf("\n", a - 1) + 1, a);
      let einzug = /^ */.exec(zeile)?.[0] ?? "";
      if (/\($/.test(zeile.trimEnd())) einzug += "  ";
      return setzenBei(v.slice(0, a) + "\n" + einzug + v.slice(z), a + 1 + einzug.length);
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
    <div className="er-editor">
      <div className="er-kopf">
        <span className="er-datei">tabellen.sql</span>
        <span className="er-tag">SQL · Postgres</span>
        <span className="er-knoepfe">
          <button type="button" className="knopf hell klein" disabled={laeuft || sql === start} onClick={() => window.confirm(t.zuruecksetzenFrage) && setzen(start)}>
            {t.zuruecksetzen}
          </button>
          <button type="button" className="knopf klein" disabled={laeuft} onClick={pruefen} data-er="pruefen">
            {t.pruefen}
          </button>
        </span>
      </div>
      <div className="er-flaeche-code">
        <div className="er-zahlen" ref={zahlRef} aria-hidden="true">
          {zeilen.map((_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <div className="er-schichten">
          <pre className="er-farben" ref={farbRef} aria-hidden="true">
            {stuecke.map((s, i) => (s.art ? <span key={i} className={`c-${s.art}`}>{s.text}</span> : s.text))}
            {"\n"}
          </pre>
          <textarea
            ref={feldRef}
            className="er-feld"
            value={sql}
            onChange={(e) => setzen(e.target.value)}
            onKeyDown={tasten}
            onScroll={scrollen}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            rows={Math.min(26, Math.max(8, zeilen.length + 1))}
            aria-label={t.editorLabel}
            data-er="feld"
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Rückmeldung und Hilfen ------------------------------ */

function Rueckmeldung({ p }: { p: Pruefung }) {
  const t = ER_TEXTE[useSprache()];
  if ("art" in p) return <span className="er-schlecht">{p.art === "zeit" ? t.zeit : t.kaputt}</span>;
  const { vergleich: v, fehler } = p;
  const ok = v.tabellen.filter((x) => x.status === "ok").length;
  const alleOk = v.alleOk && !fehler;
  // ein Fehler im Skript rollt alles zurück (eine Anfrage = eine Transaktion): dann keine Liste „fehlt, fehlt, fehlt“
  const nichts = !!fehler && v.tabellen.every((x) => x.status === "fehlt") && !v.zusaetzlich.length;
  if (nichts)
    return (
      <div className="er-ergebnis">
        <p className="er-schlecht" data-er="sqlfehler">
          {t.sqlFehler(fehler.text, fehler.zeile)}
        </p>
        <p className="er-leise" data-er="ergebnis">
          {t.sqlFehlerNichts}
        </p>
      </div>
    );
  return (
    <div className="er-ergebnis">
      <b className={alleOk ? "er-gut" : undefined} data-er="ergebnis">
        {alleOk ? `✓ ${t.alleOk}` : t.ergebnis(ok, v.tabellen.length)}
      </b>
      {fehler && (
        <p className="er-schlecht" data-er="sqlfehler">
          {t.sqlFehler(fehler.text, fehler.zeile)} <span className="er-leise">{t.sqlFehlerHinweis}</span>
        </p>
      )}
      <ul>
        {v.tabellen.map((x) => (
          <li key={x.name} className={x.status === "ok" ? "ok" : "nein"} data-er-tabelle={x.name} data-ok={x.status === "ok" ? "1" : "0"}>
            <span className="er-zeichen" aria-hidden="true">
              {x.status === "ok" ? "✓" : "✗"}
            </span>
            <div>
              <b>{x.name}</b>
              {x.status === "ok" && !x.meldungen.length && <span className="er-leise"> – {t.stimmt}</span>}
              {x.meldungen.length > 0 && (
                <ul className="er-meldungen">
                  {x.meldungen.map((m, i) => (
                    <li key={i} className={m.schwer ? undefined : "er-leise"}>
                      {m.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>
      {v.zusaetzlich.length > 0 && <p className="er-leise">{t.zusaetzlich(v.zusaetzlich.join(", "))}</p>}
    </div>
  );
}

type HilfenProps = {
  b: ErBlock;
  sql: string;
  pruefung: Pruefung | null;
  tipps: number;
  setTipps: (n: number) => void;
  loesung: string;
  loesungErlaubt: boolean;
  loesungOffen: boolean;
  setLoesungOffen: (b: boolean) => void;
  uebernehmen: () => void;
};

function Hilfen({ b, sql, pruefung, tipps, setTipps, loesung, loesungErlaubt, loesungOffen, setLoesungOffen, uebernehmen }: HilfenProps) {
  const t = ER_TEXTE[useSprache()];
  const { tutor } = useLernenInteraktiv();
  const router = useRouter();

  function tutorFragen() {
    if (!tutor) return;
    const probleme =
      pruefung && "vergleich" in pruefung
        ? [
            ...(pruefung.fehler ? [t.sqlFehler(pruefung.fehler.text, pruefung.fehler.zeile)] : []),
            ...pruefung.vergleich.tabellen.flatMap((x) => x.meldungen.filter((m) => m.schwer).map((m) => `- ${m.text}`)),
          ]
            .slice(0, 8)
            .join("\n")
        : "";
    const aufgabe = (b.titel ? `${b.titel}: ` : "") + b.text.slice(0, 400);
    const nachricht = t.tutorFrage(aufgabe, diagrammKurz(b).slice(0, 700), sql.slice(0, 1000), probleme.slice(0, 500)).slice(0, 1990);
    if (anSeitenchat(nachricht, { fach: tutor.fach })) return;
    try {
      sessionStorage.setItem(START_FRAGE, nachricht);
    } catch {}
    router.push(`/tutor?neu=1&fach=${encodeURIComponent(tutor.fach)}`);
  }

  return (
    <div className="er-hilfen">
      {b.tipps.length > 0 && (
        <div className="er-tipps">
          {b.tipps.slice(0, tipps).map((x, i) => (
            <div key={i} className="er-tipp">
              <span className="er-nr">{i + 1}</span>
              <div>
                <b>{t.tipp(i + 1)}</b>
                <Md text={x} />
              </div>
            </div>
          ))}
          {tipps < b.tipps.length && (
            <button type="button" className="knopf geist klein" onClick={() => setTipps(tipps + 1)} data-er="tipp">
              {t.tippZeigen(tipps + 1)}
            </button>
          )}
        </div>
      )}
      <div className="er-hilfe-knoepfe">
        {!loesungOffen && (
          <button type="button" className="knopf geist klein" disabled={!loesungErlaubt} onClick={() => setLoesungOffen(true)} data-er="loesung">
            {t.loesungZeigen}
            {!loesungErlaubt && <span className="er-leise"> · {t.loesungAb(LOESUNG_AB_VERSUCHEN)}</span>}
          </button>
        )}
        {tutor && (
          <button type="button" className="knopf hell klein" onClick={tutorFragen} title={t.tutorHinweis} data-er="tutor">
            {t.tutor}
          </button>
        )}
      </div>
      {loesungOffen && (
        <div className="er-loesung" data-er="loesung-text">
          <div className="er-zeile-kopf">
            <b>{t.loesung}</b>
            <button type="button" className="knopf geist klein" onClick={uebernehmen} data-er="uebernehmen">
              {t.loesungUebernehmen}
            </button>
          </div>
          <SqlBlock code={loesung} daten="loesung-sql" />
        </div>
      )}
      <p className="er-leise">{t.sicher}</p>
    </div>
  );
}
