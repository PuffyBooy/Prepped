"use client";

/**
 * Baustein „SQL-Übung“ (Schalter sql_uebung, Datenbanken Etappe 2): SQL gegen eine Beispiel-Datenbank schreiben,
 * ausführen und mit der Musterlösung vergleichen.
 *
 *   - Beispiel-Datenbank: Tabellen mit Spalten (aus der echten Datenbank über pg_catalog, geladen, sobald der Baustein
 *     in die Nähe des Bildschirms kommt); Tippen auf eine Tabelle zeigt die ersten 20 Zeilen.
 *   - Editor wie beim Code-Feld (Textfeld über farbiger Schicht, lib/code/farben.ts), Strg+Enter führt aus.
 *   - Ausführen: lib/code/ausfuehren.ts sqlAusfuehren → PGlite im abgeschotteten Rahmen; jeder Lauf mit frischen Daten.
 *     Ergebnistabellen (NULL grau), Fehler mit Zeile (im Editor markiert).
 *   - Prüfen: Musterlösung einmal ausführen, dann vergleichen (lib/code/sql-vergleich.ts) – mit Prüf-Abfrage (UPDATE/
 *     INSERT/…-Aufgaben) deren Ergebnis, sonst die letzte Ergebnistabelle. Konkrete Hinweise (Spalten, Zeilen, fehlende
 *     und überzählige Zeilen, Reihenfolge).
 *   - Gestufte Tipps, Musterlösung nach LOESUNG_AB_VERSUCHEN Prüf-Versuchen oder wenn es stimmt, „Tutor fragen“.
 *   - Das eigene SQL bleibt im Browser gespeichert (localStorage, pro Baustein).
 *
 * SqlBaustein zeigt immer die interaktive Fassung (Baukasten-Vorschau bei Schalter an); in Lernseiten entscheidet
 * SqlMitSchalter über den Kontext (code-kontext.tsx useSqlAn), sonst steht die Aufgabe als Text da (sqlText).
 */
import "./code.css";
import "./sql.css";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { LOESUNG_AB_VERSUCHEN } from "@/lib/code/baustein";
import { sqlTabellenAusSchema, sqlText, type SqlBlock } from "@/lib/code/sql-baustein";
import { sqlBewerten, type SqlUrteil } from "@/lib/code/sql-vergleich";
import { sqlAusfuehren, type LaufStatus, type SqlErgebnis, type SqlTabelle } from "@/lib/code/ausfuehren";
import { codeStuecke } from "@/lib/code/farben";
import { anSeitenchat, START_FRAGE } from "@/lib/tutor-start";
import { useSprache } from "@/components/SprachKontext";
import { feiern } from "@/components/wow/feier";
import Md from "./Md";
import { useSqlAn } from "./code-kontext";
import { SQL_TEXTE } from "./sql-texte";
import { useLernenInteraktiv } from "./LernenInteraktiv";

export function SqlMitSchalter({ b }: { b: SqlBlock }) {
  const an = useSqlAn();
  if (!an)
    return (
      <div className="fb-ersatz" data-ersatz="sql">
        <Md text={sqlText(b)} />
      </div>
    );
  return <SqlBaustein b={b} />;
}

/** Tabellen und Spalten der Beispiel-Datenbank (Reihenfolge wie angelegt) */
const STRUKTUR = `SELECT c.relname, a.attname, format_type(a.atttypid, a.atttypmod),
  EXISTS (SELECT 1 FROM pg_constraint p WHERE p.conrelid = c.oid AND p.contype = 'p' AND a.attnum = ANY (p.conkey)),
  (SELECT f.relname FROM pg_constraint r JOIN pg_class f ON f.oid = r.confrelid WHERE r.conrelid = c.oid AND r.contype = 'f' AND a.attnum = ANY (r.conkey) LIMIT 1)
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'v', 'p') AND a.attnum > 0 AND NOT a.attisdropped
ORDER BY c.oid, a.attnum`;
const ZEIGEN = 20;

type Spalte = { name: string; typ: string; pk: boolean; fk: string | null };
type Struktur = { art: "ok"; tabellen: { name: string; spalten: Spalte[] }[] } | { art: "fehler"; text: string };
type Daten = { name: string; tabelle: SqlTabelle | null; anzahl: number | null; fehler: string | null };

function bezeichner(name: string) {
  return `"${name.replace(/"/g, '""')}"`;
}

function kurzTyp(t: string) {
  return t.replace("character varying", "varchar").replace("timestamp without time zone", "timestamp").replace("double precision", "double");
}

function speicherSchluessel(id: string) {
  return `prepped-sql:${id}`;
}

export function SqlBaustein({ b }: { b: SqlBlock }) {
  const t = SQL_TEXTE[useSprache()];
  const [code, setCode] = useState(b.start);
  const [status, setStatus] = useState<LaufStatus | null>(null);
  const [lauf, setLauf] = useState<SqlErgebnis | null>(null);
  const [urteil, setUrteil] = useState<SqlUrteil | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [tipps, setTipps] = useState(0);
  const [loesungOffen, setLoesungOffen] = useState(false);
  const [bereit, setBereit] = useState(false);
  const musterRef = useRef<{ schluessel: string; e: SqlErgebnis } | null>(null);
  const feldRef = useRef<HTMLTextAreaElement>(null);
  const farbRef = useRef<HTMLPreElement>(null);
  const zahlRef = useRef<HTMLDivElement>(null);
  const urteilRef = useRef<HTMLDivElement>(null);
  const mitPruefung = !!b.pruefung?.trim();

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
  const nachher = mitPruefung ? [b.pruefung] : [];

  async function ausfuehren() {
    if (laeuft) return;
    setStatus("laeuft");
    const e = await sqlAusfuehren({ schema: b.schema, code, nachher }, setStatus);
    setStatus(null);
    setLauf(e);
  }

  async function muster(): Promise<SqlErgebnis> {
    const schluessel = JSON.stringify([b.schema, b.loesung, b.pruefung]);
    if (musterRef.current?.schluessel === schluessel) return musterRef.current.e;
    const e = await sqlAusfuehren({ schema: b.schema, code: b.loesung, nachher }, setStatus);
    if (e.art === "ok") musterRef.current = { schluessel, e };
    return e;
  }

  async function pruefen() {
    if (laeuft || !b.loesung.trim()) return;
    setStatus("laeuft");
    const soll = await muster();
    const e = await sqlAusfuehren({ schema: b.schema, code, nachher }, setStatus);
    setStatus(null);
    setLauf(e);
    const u = sqlBewerten(e, soll, mitPruefung, b.reihenfolge);
    setUrteil(u);
    setVersuche((v) => v + 1);
    if (u.art === "vergleich" && u.ok) requestAnimationFrame(() => feiern(urteilRef.current));
  }

  const markiert = lauf?.art === "ok" ? (lauf.fehler?.zeile ?? null) : null;
  const zeilen = code.split("\n");
  const stuecke = useMemo(() => codeStuecke(code, "sql"), [code]);
  const richtig = urteil?.art === "vergleich" && urteil.ok;
  const loesungErlaubt = !!b.loesung.trim() && (versuche >= LOESUNG_AB_VERSUCHEN || richtig);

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
        const block = v.slice(zeilenStart, z);
        const neuBlock = e.shiftKey ? block.replace(/^ {1,4}/gm, "") : block.replace(/^/gm, "    ");
        return setzen(v.slice(0, zeilenStart) + neuBlock + v.slice(z), zeilenStart, zeilenStart + neuBlock.length);
      }
      return setzen(v.slice(0, a) + "    " + v.slice(z), a + 4);
    }
    if (e.key === "Enter" && !e.shiftKey) {
      const zeilenStart = v.lastIndexOf("\n", a - 1) + 1;
      const einzug = /^ */.exec(v.slice(zeilenStart, a))?.[0] ?? "";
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
    <section className="code-baustein sql-baustein" data-sprache="sql" data-bereit={bereit ? "" : undefined}>
      {b.titel?.trim() && <h3 className="code-titel">{b.titel}</h3>}
      {b.text?.trim() && (
        <div className="code-aufgabe">
          <span className="code-marke">{t.aufgabe}</span>
          <Md text={b.text} />
          {b.reihenfolge && <span className="code-leise">{t.reihenfolgeZaehlt}</span>}
        </div>
      )}

      {b.schema?.trim() && <Datenbank schema={b.schema} />}

      <div className="code-editor">
        <div className="code-kopf">
          <span className="code-datei">abfrage.sql</span>
          <span className="code-tag">SQL</span>
          <span className="code-leise code-nur-breit">{t.imBrowser}</span>
          <span className="code-knoepfe">
            <button type="button" className="knopf hell klein" disabled={laeuft || code === b.start} onClick={() => window.confirm(t.zuruecksetzenFrage) && codeSetzen(b.start)}>
              {t.zuruecksetzen}
            </button>
            <button type="button" className={`knopf ${b.loesung.trim() ? "hell" : ""} klein`} disabled={laeuft} onClick={() => void ausfuehren()} data-sql="ausfuehren">
              ▶ {t.ausfuehren}
            </button>
            {b.loesung.trim() && (
              <button type="button" className="knopf klein" disabled={laeuft} onClick={() => void pruefen()} data-sql="pruefen">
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
              {/* jedes Stück als span: ein Text, der mit einem Zeilenumbruch beginnt, ginge direkt nach <pre> beim Hydrieren verloren */}
              {stuecke.map((s, i) => (
                <span key={i} className={s.art ? `c-${s.art}` : undefined}>
                  {s.text}
                </span>
              ))}
              <span>{"\n"}</span>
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
              rows={Math.min(20, Math.max(5, zeilen.length + 1))}
              aria-label={t.editorLabel}
              data-sql="feld"
            />
          </div>
        </div>
        <div className="sql-ausgabe" role="status" aria-live="polite" data-sql="ergebnis">
          {status === "laedt" ? <span className="code-leise">{t.laedt}</span> : status === "laeuft" ? <span className="code-leise">{t.laeuft}</span> : lauf ? <Ausgabe e={lauf} pruefung={mitPruefung ? b.pruefung : null} /> : <span className="code-leise">{t.leer}</span>}
        </div>
      </div>

      {urteil && !laeuft && (
        <div className={`sql-urteil ${richtig ? "ok" : "nein"}`} ref={urteilRef} data-sql="urteil" data-ok={richtig ? "1" : "0"} data-versuch={versuche}>
          <Urteil u={urteil} />
        </div>
      )}

      <Hilfen b={b} code={code} lauf={lauf} urteil={urteil} tipps={tipps} setTipps={setTipps} loesungErlaubt={loesungErlaubt} loesungOffen={loesungOffen} setLoesungOffen={setLoesungOffen} uebernehmen={() => window.confirm(t.loesungFrage) && codeSetzen(b.loesung)} />
    </section>
  );
}

/* ------------------------------ Beispiel-Datenbank ------------------------------ */

function Datenbank({ schema }: { schema: string }) {
  const t = SQL_TEXTE[useSprache()];
  const [struktur, setStruktur] = useState<Struktur | null>(null);
  const [laden, setLaden] = useState(false);
  const [daten, setDaten] = useState<Daten | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // erst laden, wenn der Baustein in die Nähe des Bildschirms kommt (PGlite sind ein paar MB)
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (eintraege) => {
        if (eintraege.some((x) => x.isIntersecting)) {
          setLaden(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!laden) return;
    let aus = false;
    // kurz warten: im Baukasten ändert sich das Schema beim Tippen laufend
    const uhr = setTimeout(() => void sqlAusfuehren({ schema, code: "", nachher: [STRUKTUR] }).then((e) => {
      if (aus) return;
      if (e.art !== "ok") return setStruktur({ art: "fehler", text: e.art === "zeit" ? t.zeit : t.kaputt });
      if (e.schemaFehler) return setStruktur({ art: "fehler", text: t.datenbankFehler(e.schemaFehler.zeile, e.schemaFehler.text) });
      const r = e.nachher[0];
      if (!r || "fehler" in r) return setStruktur({ art: "fehler", text: r ? r.fehler.text : t.kaputt });
      const tabellen: { name: string; spalten: Spalte[] }[] = [];
      for (const [tab, spalte, typ, pk, fk] of r.zeilen) {
        if (!tab || !spalte) continue;
        let x = tabellen.find((y) => y.name === tab);
        if (!x) tabellen.push((x = { name: tab, spalten: [] }));
        x.spalten.push({ name: spalte, typ: kurzTyp(typ ?? ""), pk: pk === "true", fk: fk ?? null });
      }
      setStruktur({ art: "ok", tabellen });
    }), struktur ? 600 : 0);
    return () => {
      aus = true;
      clearTimeout(uhr);
    };
    // t ändert sich nur mit der Sprache – nicht neu laden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laden, schema]);

  async function zeigen(name: string) {
    if (daten?.name === name) return setDaten(null);
    setDaten({ name, tabelle: null, anzahl: null, fehler: null });
    const e = await sqlAusfuehren({ schema, code: "", nachher: [`SELECT * FROM ${bezeichner(name)} LIMIT ${ZEIGEN}`, `SELECT count(*) FROM ${bezeichner(name)}`] });
    if (e.art !== "ok") return setDaten({ name, tabelle: null, anzahl: null, fehler: e.art === "zeit" ? t.zeit : t.kaputt });
    const [r, n] = e.nachher;
    if (!r || "fehler" in r) return setDaten({ name, tabelle: null, anzahl: null, fehler: r && "fehler" in r ? r.fehler.text : t.kaputt });
    setDaten({ name, tabelle: r, anzahl: n && !("fehler" in n) ? Number(n.zeilen[0]?.[0] ?? 0) : null, fehler: null });
  }

  return (
    <div className="sql-db" ref={ref} data-sql="datenbank">
      <div className="code-zeile-kopf">
        <span className="code-marke">{t.datenbank}</span>
        {struktur?.art === "ok" && struktur.tabellen.length > 0 && <span className="code-leise">{t.datenbankHilfe}</span>}
      </div>
      {!struktur ? (
        laden ? (
          <span className="code-leise">{t.datenbankLaedt}</span>
        ) : (
          <button type="button" className="knopf geist klein" onClick={() => setLaden(true)}>
            {t.datenbankLaden}
          </button>
        )
      ) : struktur.art === "fehler" ? (
        <span className="sql-fehler" data-sql="db-fehler">
          {struktur.text}
        </span>
      ) : !struktur.tabellen.length ? (
        <span className="code-leise">{t.keineTabellen}</span>
      ) : (
        <>
          <div className="sql-tabellen">
            {struktur.tabellen.map((x) => (
              <button key={x.name} type="button" className={`sql-tab ${daten?.name === x.name ? "an" : ""}`} aria-expanded={daten?.name === x.name} onClick={() => void zeigen(x.name)} data-sql="tabelle" data-name={x.name}>
                <b>{x.name}</b>
                <span className="sql-spalten">
                  {x.spalten.map((s) => (
                    <span key={s.name} className={s.pk ? "pk" : undefined} title={[s.typ, s.pk ? t.schluessel : "", s.fk ? t.verweis(s.fk) : ""].filter(Boolean).join(" · ")}>
                      {s.name}
                      {s.fk && <span className="sql-fk"> → {s.fk}</span>}
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </div>
          {daten && (
            <div className="sql-daten" data-sql="daten">
              {daten.fehler ? (
                <span className="sql-fehler">{daten.fehler}</span>
              ) : !daten.tabelle ? (
                <span className="code-leise">{t.laeuft}</span>
              ) : (
                <>
                  <div className="code-leise">
                    <b>{daten.name}</b> · {daten.anzahl !== null && daten.anzahl > ZEIGEN ? t.ersteZeilen(ZEIGEN, daten.anzahl) : t.zeilenAnzahl(daten.anzahl ?? daten.tabelle.anzahl)}
                  </div>
                  <Tabelle x={daten.tabelle} />
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------ Ergebnis ------------------------------ */

function Tabelle({ x }: { x: SqlTabelle }) {
  const t = SQL_TEXTE[useSprache()];
  return (
    <div className="sql-tabelle-rahmen">
      <table className="sql-tabelle">
        <thead>
          <tr>
            {x.spalten.map((s, i) => (
              <th key={i}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {x.zeilen.map((z, i) => (
            <tr key={i}>
              {z.map((w, j) => (
                <td key={j} className={w === null ? "sql-null" : /^-?\d+(\.\d+)?$/.test(w) ? "zahl" : undefined}>
                  {w === null ? "NULL" : w}
                </td>
              ))}
            </tr>
          ))}
          {!x.zeilen.length && (
            <tr>
              <td colSpan={Math.max(1, x.spalten.length)} className="code-leise">
                {t.keineZeilen}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const MAX_ERGEBNISSE = 3;

function Ausgabe({ e, pruefung }: { e: SqlErgebnis; pruefung: string | null }) {
  const t = SQL_TEXTE[useSprache()];
  if (e.art === "zeit") return <span className="sql-fehler">{t.zeit}</span>;
  if (e.art === "kaputt") return <span className="sql-fehler">{t.kaputt}</span>;
  if (e.schemaFehler) return <span className="sql-fehler">{t.datenbankFehler(e.schemaFehler.zeile, e.schemaFehler.text)}</span>;
  const n = e.ergebnisse.length;
  const gezeigt = e.ergebnisse.slice(-MAX_ERGEBNISSE);
  const danach = pruefung ? e.nachher[0] : undefined;
  return (
    <div className="sql-ergebnisse">
      {n > MAX_ERGEBNISSE && <span className="code-leise">{t.weitereErgebnisse(n - MAX_ERGEBNISSE)}</span>}
      {gezeigt.map((x, i) => {
        const nr = n - gezeigt.length + i + 1;
        return x.spalten.length ? (
          <div key={nr} className="sql-ergebnis" data-sql="tabelle-ergebnis">
            <div className="code-leise">
              {t.ergebnis(nr, n)} · {t.zeilenAnzahl(x.anzahl)}
              {x.anzahl > x.zeilen.length && ` · ${t.gekuerzt(x.zeilen.length, x.anzahl)}`}
            </div>
            <Tabelle x={x} />
          </div>
        ) : (
          <div key={nr} className="sql-ok">
            ✓ {n > 1 ? `${t.ergebnis(nr, n)}: ` : ""}
            {t.ok(x.betroffen)}
          </div>
        );
      })}
      {e.fehler && (
        <div className="sql-fehler" data-sql="fehler">
          {t.fehler(e.fehler.zeile, e.fehler.text)}
        </div>
      )}
      {!e.fehler && danach && (
        <div className="sql-ergebnis sql-nachher" data-sql="nachher">
          <div className="code-leise">
            {t.nachher}: <code>{pruefung}</code>
          </div>
          {"fehler" in danach ? <span className="sql-fehler">{t.fehler(null, danach.fehler.text)}</span> : <Tabelle x={danach} />}
        </div>
      )}
      {!n && !e.fehler && !danach && <span className="code-leise">{t.ok(null)}</span>}
    </div>
  );
}

function Urteil({ u }: { u: SqlUrteil }) {
  const t = SQL_TEXTE[useSprache()];
  if (u.art === "vergleich") {
    if (u.ok) return <b className="code-gut">✓ {t.urteilOk}</b>;
    return (
      <>
        <b>{t.urteilNein}</b>
        <ul>
          {u.hinweise.map((h, i) => (
            <li key={i} data-art={h.art}>
              {t.hinweis(h)}
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (u.art === "fehler") return <span>{t.urteilFehler}</span>;
  if (u.art === "keineTabelle") return <span>{t.urteilKeineTabelle}</span>;
  if (u.art === "musterKaputt") return <span>{t.urteilMuster}</span>;
  if (u.art === "zeit") return <span>{t.urteilZeit}</span>;
  return <span>{t.kaputt}</span>;
}

/* ------------------------------ Hilfen ------------------------------ */

type HilfenProps = {
  b: SqlBlock;
  code: string;
  lauf: SqlErgebnis | null;
  urteil: SqlUrteil | null;
  tipps: number;
  setTipps: (n: number) => void;
  loesungErlaubt: boolean;
  loesungOffen: boolean;
  setLoesungOffen: (b: boolean) => void;
  uebernehmen: () => void;
};

function Hilfen({ b, code, lauf, urteil, tipps, setTipps, loesungErlaubt, loesungOffen, setLoesungOffen, uebernehmen }: HilfenProps) {
  const t = SQL_TEXTE[useSprache()];
  const { tutor } = useLernenInteraktiv();
  const router = useRouter();
  const loesungStuecke = useMemo(() => (loesungOffen ? codeStuecke(b.loesung, "sql") : []), [loesungOffen, b.loesung]);

  function tutorFragen() {
    if (!tutor) return;
    const probleme: string[] = [];
    if (lauf?.art === "ok" && lauf.fehler) probleme.push(t.fehler(lauf.fehler.zeile, lauf.fehler.text));
    else if (urteil?.art === "vergleich" && !urteil.ok) probleme.push(...urteil.hinweise.map((h) => `- ${t.hinweis(h)}`));
    else if (lauf?.art === "ok") {
      const letzte = [...lauf.ergebnisse].reverse().find((x) => x.spalten.length);
      if (letzte) probleme.push(`${t.ergebnis(1, 1)}: ${letzte.spalten.join(" | ")}`, ...letzte.zeilen.slice(0, 5).map((z) => z.map((w) => w ?? "NULL").join(" | ")));
    }
    const tabellen = sqlTabellenAusSchema(b.schema)
      .map((x) => `${x.name}(${x.spalten.join(", ")})`)
      .join("; ");
    const aufgabe = (b.titel ? `${b.titel}: ` : "") + b.text.slice(0, 500);
    const nachricht = t.tutorFrage(aufgabe, tabellen.slice(0, 400), code.slice(0, 1000), probleme.join("\n").slice(0, 400)).slice(0, 1990);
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
            <button type="button" className="knopf geist klein" onClick={() => setTipps(tipps + 1)} data-sql="tipp">
              {t.tippZeigen(tipps + 1)}
            </button>
          )}
        </div>
      )}
      <div className="code-hilfe-knoepfe">
        {b.loesung.trim() && !loesungOffen && (
          <button type="button" className="knopf geist klein" disabled={!loesungErlaubt} onClick={() => setLoesungOffen(true)} data-sql="loesung">
            {t.loesungZeigen}
            {!loesungErlaubt && <span className="code-leise"> · {t.loesungAb(LOESUNG_AB_VERSUCHEN)}</span>}
          </button>
        )}
        {tutor && (
          <button type="button" className="knopf hell klein" onClick={tutorFragen} title={t.tutorHinweis} data-sql="tutor">
            {t.tutor}
          </button>
        )}
      </div>
      {loesungOffen && (
        <div className="code-loesung" data-sql="loesung-text">
          <div className="code-zeile-kopf">
            <b>{t.loesung}</b>
            <button type="button" className="knopf geist klein" onClick={uebernehmen} data-sql="uebernehmen">
              {t.loesungUebernehmen}
            </button>
          </div>
          <pre className="code-farben code-statisch">
            {loesungStuecke.map((s, i) => (
              <span key={i} className={s.art ? `c-${s.art}` : undefined}>
                {s.text}
              </span>
            ))}
          </pre>
        </div>
      )}
      <p className="code-leise">{t.sicher}</p>
    </div>
  );
}
