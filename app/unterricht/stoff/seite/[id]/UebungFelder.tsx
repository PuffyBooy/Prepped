"use client";
import Auswahl from "@/components/Auswahl";
/**
 * Editor-Felder der Übungen (Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Rechnen, Fehler finden,
 * In eigenen Worten, Vokabeln). Die übrigen Bausteine stehen in Editor.tsx.
 */
import { blockSchema, istFaecherTyp, KRITERIEN_STANDARD, lueckenTeilen, type Block } from "@/lib/bloecke";
import { useState, type ReactNode } from "react";
import { funktionPruefen, rechenaufgabePruefen } from "@/lib/rechnen";
import { listeAendern, ListenKnoepfe, Textfeld, Zeile } from "./EditorTeile";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import type { Sprachdatei } from "@/lib/sprache";
import ErFelder from "./ErFelder";
import { CODE_SPRACHE_NAME, CODE_SPRACHEN, MAX_TESTS, type CodeBlock, type CodeSprache } from "@/lib/code/baustein";
import type { SqlBlock } from "@/lib/code/sql-baustein";

type Props = { b: Block; setze: (b: Block) => void };

function Plus({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={onClick}>
      + {text}
    </button>
  );
}

function Zahl({ label, wert, setze, schritt }: { label: string; wert: number; setze: (n: number) => void; schritt?: number }) {
  return (
    <label className="feld schmal-feld">
      <span className="hilfe">{label}</span>
      <input className="eingabe" type="number" step={schritt ?? "any"} value={Number.isFinite(wert) ? wert : ""} onChange={(e) => setze(Number(e.target.value))} />
    </label>
  );
}

/** Gestufte Tipps (bis zu 3): erst ein Denkanstoß, dann konkreter – ohne die Lösung */
export function TippFelder({ tipps, setze, platzhalter }: { tipps?: string[]; setze: (t: string[]) => void; platzhalter?: string }) {
  const tu = TEXTE[useSprache()].uebung;
  const liste = tipps ?? [];
  return (
    <div className="stapel" style={{ gap: 6 }}>
      {liste.map((t, k) => (
        <div key={k} className="reihe" style={{ gap: 6 }}>
          <input
            className="eingabe klein-eingabe"
            value={t}
            aria-label={tu.tippLabel(k + 1)}
            placeholder={k === 0 ? (platzhalter ?? tu.tipp1) : tu.tippN(k + 1)}
            onChange={(e) => setze(liste.map((x, m) => (m === k ? e.target.value : x)))}
          />
          <button type="button" className="symbol-knopf" onClick={() => setze(liste.filter((_, m) => m !== k))} title={tu.tippEntfernen}>
            ✕
          </button>
        </div>
      ))}
      {liste.length < 3 && <Plus text={liste.length ? tu.nochEinTipp : tu.tipp} onClick={() => setze([...liste, ""])} />}
    </div>
  );
}

/** Schalter code_feld: Texte der Felder des Code-Bausteins */
const CODE_DE = {
  sprache: "Sprache",
  aufgabe: "Aufgabe (Markdown)",
  aufgabePlatzhalter: "Schreib eine Funktion finde(liste, ziel), die …",
  start: "Startcode (steht am Anfang im Feld der Schüler:innen)",
  loesung: "Musterlösung (erst nach 3 Versuchen sichtbar; Tests, an denen sie scheitert, fallen weg)",
  testsHilfe: "Tests: Aufruf und erwartetes Ergebnis als Ausdruck in der Sprache des Bausteins, z. B. finde([4, 8, 15], 15) → 2.",
  testName: (i: number) => `Test ${i}: Name`,
  aufruf: "Aufruf",
  erwartet: "Erwartet",
  sichtbar: "sichtbar (sonst erst nach dem Prüfen, ohne Aufruf)",
  test: "Test",
  tipps: "Gestufte Tipps (höchstens 3, ohne die Lösung)",
  eingabe: "Eingabe für input() / prompt() – eine Zeile pro Aufruf (darf leer sein)",
  ohneCode: "Startcode oder Musterlösung fehlt – ohne beides fällt der Baustein beim Speichern weg.",
};
const CODE_TEXTE: Sprachdatei<typeof CODE_DE> = {
  de: CODE_DE,
  en: {
    sprache: "Language",
    aufgabe: "Task (Markdown)",
    aufgabePlatzhalter: "Write a function find(list, target) that …",
    start: "Starter code (shown in the students' editor at first)",
    loesung: "Model solution (visible after 3 attempts; tests it fails are dropped)",
    testsHilfe: "Tests: call and expected result as an expression in the block's language, e.g. find([4, 8, 15], 15) → 2.",
    testName: (i: number) => `Test ${i}: name`,
    aufruf: "Call",
    erwartet: "Expected",
    sichtbar: "visible (otherwise only after checking, without the call)",
    test: "Test",
    tipps: "Graded hints (at most 3, without the solution)",
    eingabe: "Input for input() / prompt() – one line per call (may be empty)",
    ohneCode: "Starter code or model solution missing – without either the block is dropped on saving.",
  },
};

/** Schalter code_feld: Code in Monospace, Tab rückt um 4 Leerzeichen ein */
function CodeTextfeld({ label, wert, setze }: { label: string; wert: string; setze: (s: string) => void }) {
  return (
    <label className="feld">
      <span className="hilfe">{label}</span>
      <textarea
        className="eingabe mono"
        value={wert}
        rows={Math.min(20, Math.max(4, wert.split("\n").length + 1))}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        style={{ whiteSpace: "pre", overflowX: "auto", tabSize: 4 }}
        onKeyDown={(e) => {
          if (e.key !== "Tab" || e.shiftKey) return;
          e.preventDefault();
          const t = e.currentTarget;
          const von = t.selectionStart;
          setze(wert.slice(0, von) + "    " + wert.slice(t.selectionEnd));
          requestAnimationFrame(() => t.setSelectionRange(von + 4, von + 4));
        }}
        onChange={(e) => setze(e.target.value)}
      />
    </label>
  );
}

/** Schalter code_feld: Felder des Bausteins „Code ausführen“ */
function CodeFelder({ b, setze, titel }: { b: CodeBlock; setze: (b: Block) => void; titel: ReactNode }) {
  const tc = CODE_TEXTE[useSprache()];
  const tu = TEXTE[useSprache()].uebung;
  const testAendern = (i: number, neu: Partial<CodeBlock["tests"][number]>) => setze({ ...b, tests: b.tests.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
  return (
    <>
      {titel}
      <label className="feld schmal-feld">
        <span className="hilfe">{tc.sprache}</span>
        <Auswahl className="eingabe" value={b.sprache} onChange={(e) => setze({ ...b, sprache: e.target.value as CodeSprache })}>
          {CODE_SPRACHEN.map((x) => (
            <option key={x} value={x}>
              {CODE_SPRACHE_NAME[x]}
            </option>
          ))}
        </Auswahl>
      </label>
      <Textfeld label={tc.aufgabe} wert={b.text} setze={(text) => setze({ ...b, text })} platzhalter={tc.aufgabePlatzhalter} />
      <CodeTextfeld label={tc.start} wert={b.start} setze={(start) => setze({ ...b, start })} />
      <CodeTextfeld label={tc.loesung} wert={b.loesung} setze={(loesung) => setze({ ...b, loesung })} />
      {!b.start.trim() && !b.loesung.trim() && <span className="meldung fehler klein">{tc.ohneCode}</span>}
      <span className="hilfe">{tc.testsHilfe}</span>
      {b.tests.map((t, i) => (
        <div key={i} className="bk-unterteil">
          <ListenKnoepfe i={i} n={b.tests.length} setze={(a) => setze({ ...b, tests: listeAendern(b.tests, i, a) })} />
          <Zeile label={tc.testName(i + 1)} wert={t.name} setze={(name) => testAendern(i, { name })} />
          <div className="formular-raster">
            <label className="feld">
              <span className="hilfe">{tc.aufruf}</span>
              <input className="eingabe mono" value={t.aufruf} maxLength={1000} spellCheck={false} onChange={(e) => testAendern(i, { aufruf: e.target.value })} />
            </label>
            <label className="feld">
              <span className="hilfe">{tc.erwartet}</span>
              <input className="eingabe mono" value={t.erwartet} maxLength={1000} spellCheck={false} onChange={(e) => testAendern(i, { erwartet: e.target.value })} />
            </label>
          </div>
          <label className="haken">
            <input type="checkbox" checked={t.sichtbar} onChange={(e) => testAendern(i, { sichtbar: e.target.checked })} /> {tc.sichtbar}
          </label>
        </div>
      ))}
      {b.tests.length < MAX_TESTS && <Plus text={tc.test} onClick={() => setze({ ...b, tests: [...b.tests, { name: "", aufruf: "", erwartet: "", sichtbar: true }] })} />}
      <span className="hilfe">{tc.tipps}</span>
      <TippFelder tipps={b.tipps} setze={(tipps) => setze({ ...b, tipps })} platzhalter={tu.tipp1} />
      <Textfeld kurz label={tc.eingabe} wert={b.eingabe} setze={(eingabe) => setze({ ...b, eingabe })} />
    </>
  );
}

/** Schalter sql_uebung: Texte der Felder der SQL-Übung */
const SQL_DE = {
  aufgabe: "Aufgabe (Markdown)",
  aufgabePlatzhalter: "Wie viele Schüler:innen sind in jeder Klasse? …",
  schema: "Beispiel-Datenbank (CREATE TABLE und INSERT – läuft vor jedem Ausführen in einer frischen Datenbank)",
  start: "Start-SQL (steht am Anfang im Feld der Schüler:innen, darf leer sein)",
  loesung: "Musterlösung (Pflicht; ihr Ergebnis ist der Maßstab, sichtbar nach 3 Prüf-Versuchen)",
  pruefung: "Prüf-Abfrage (optional, für UPDATE/INSERT/DELETE-Aufgaben: ein SELECT, das danach läuft und verglichen wird)",
  reihenfolge: "Die Reihenfolge der Zeilen zählt (ORDER BY verlangt)",
  tipps: "Gestufte Tipps (höchstens 3, ohne die Lösung)",
  ohneLoesung: "Die Musterlösung fehlt – ohne sie gibt es kein „Prüfen“.",
};
const SQL_FELD_TEXTE: Sprachdatei<typeof SQL_DE> = {
  de: SQL_DE,
  en: {
    aufgabe: "Task (Markdown)",
    aufgabePlatzhalter: "How many students are in each class? …",
    schema: "Sample database (CREATE TABLE and INSERT – runs in a fresh database before every run)",
    start: "Starter SQL (shown in the students' editor at first, may be empty)",
    loesung: "Model solution (required; its result is the benchmark, visible after 3 checks)",
    pruefung: "Check query (optional, for UPDATE/INSERT/DELETE tasks: a SELECT that runs afterwards and is compared)",
    reihenfolge: "The order of the rows matters (ORDER BY required)",
    tipps: "Graded hints (at most 3, without the solution)",
    ohneLoesung: "The model solution is missing – without it there is no “Check”.",
  },
};

/** Schalter sql_uebung: Felder der SQL-Übung */
function SqlFelder({ b, setze, titel }: { b: SqlBlock; setze: (b: Block) => void; titel: ReactNode }) {
  const ts = SQL_FELD_TEXTE[useSprache()];
  const tu = TEXTE[useSprache()].uebung;
  return (
    <>
      {titel}
      <Textfeld label={ts.aufgabe} wert={b.text} setze={(text) => setze({ ...b, text })} platzhalter={ts.aufgabePlatzhalter} />
      <CodeTextfeld label={ts.schema} wert={b.schema} setze={(schema) => setze({ ...b, schema })} />
      <CodeTextfeld label={ts.start} wert={b.start} setze={(start) => setze({ ...b, start })} />
      <CodeTextfeld label={ts.loesung} wert={b.loesung} setze={(loesung) => setze({ ...b, loesung })} />
      {!b.loesung.trim() && <span className="meldung fehler klein">{ts.ohneLoesung}</span>}
      <CodeTextfeld label={ts.pruefung} wert={b.pruefung} setze={(pruefung) => setze({ ...b, pruefung })} />
      <label className="haken">
        <input type="checkbox" checked={b.reihenfolge} onChange={(e) => setze({ ...b, reihenfolge: e.target.checked })} /> {ts.reihenfolge}
      </label>
      <span className="hilfe">{ts.tipps}</span>
      <TippFelder tipps={b.tipps} setze={(tipps) => setze({ ...b, tipps })} platzhalter={tu.tipp1} />
    </>
  );
}

export default function UebungFelder({ b, setze }: Props) {
  const tx = TEXTE[useSprache()];
  const tu = tx.uebung;
  const mt = useMeldung();
  const titel = <Zeile label={tx.titelOptional} wert={"titel" in b ? b.titel : ""} setze={(t) => setze({ ...b, titel: t } as Block)} />;
  switch (b.typ) {
    case "lueckentext": {
      const anzahl = lueckenTeilen(b.text).filter((t) => t.art === "luecke").length;
      return (
        <>
          {titel}
          <Textfeld
            label={tu.lueckeLabel}
            wert={b.text}
            setze={(text) => setze({ ...b, text })}
            platzhalter={tu.lueckePlatzhalter}
          />
          <span className={`klein ${anzahl ? "leise" : "meldung fehler"}`}>{anzahl ? tu.luecken(anzahl) : tu.keineLuecke}</span>
        </>
      );
    }
    case "zuordnen":
      return (
        <>
          {titel}
          <span className="hilfe">{tu.paareHilfe}</span>
          {b.paare.map((p, i) => (
            <div key={i} className="bk-unterteil">
              <ListenKnoepfe i={i} n={b.paare.length} setze={(a) => setze({ ...b, paare: listeAendern(b.paare, i, a) })} />
              <div className="formular-raster">
                <Zeile label={tu.paarLinks(i + 1)} wert={p.links} setze={(links) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, links } : x)) })} />
                <Zeile label={tu.paarRechts} wert={p.rechts} setze={(rechts) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, rechts } : x)) })} />
              </div>
            </div>
          ))}
          <Plus text={tu.paar} onClick={() => setze({ ...b, paare: [...b.paare, { links: "", rechts: "" }] })} />
        </>
      );
    case "reihenfolge":
      return (
        <>
          {titel}
          <span className="hilfe">{tu.schritteHilfe}</span>
          {b.schritte.map((x, i) => (
            <div key={i} className="bk-unterteil">
              <ListenKnoepfe i={i} n={b.schritte.length} setze={(a) => setze({ ...b, schritte: listeAendern(b.schritte, i, a) })} />
              <Zeile label={`${i + 1}.`} wert={x} setze={(t) => setze({ ...b, schritte: b.schritte.map((y, j) => (j === i ? t : y)) })} />
            </div>
          ))}
          <Plus text={tu.schritt} onClick={() => setze({ ...b, schritte: [...b.schritte, ""] })} />
        </>
      );
    case "richtigfalsch":
      return (
        <>
          {titel}
          {b.aussagen.map((a, i) => {
            const aendern = (neu: Partial<typeof a>) => setze({ ...b, aussagen: b.aussagen.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.aussagen.length} setze={(x) => setze({ ...b, aussagen: listeAendern(b.aussagen, i, x) })} />
                <Textfeld kurz label={tu.aussage(i + 1)} wert={a.aussage} setze={(aussage) => aendern({ aussage })} />
                <div className="reihe" style={{ gap: 12 }}>
                  <label className="haken">
                    <input type="radio" name={`rf-${b.id}-${i}`} checked={a.richtig} onChange={() => aendern({ richtig: true })} /> {tu.stimmt}
                  </label>
                  <label className="haken">
                    <input type="radio" name={`rf-${b.id}-${i}`} checked={!a.richtig} onChange={() => aendern({ richtig: false })} /> {tu.stimmtNicht}
                  </label>
                </div>
                <Textfeld kurz label={tu.erklaerungPruefen} wert={a.erklaerung} setze={(erklaerung) => aendern({ erklaerung })} />
              </div>
            );
          })}
          <Plus text={tu.aussagePlus} onClick={() => setze({ ...b, aussagen: [...b.aussagen, { aussage: "", richtig: true, erklaerung: "" }] })} />
        </>
      );
    case "rechnen":
      return (
        <>
          {titel}
          <span className="hilfe">
            {tu.rechnen1} <code>{"{a}"}</code> {tu.rechnen2} <code>{"{=a*b}"}</code> {tu.rechnen3} <code>a*b</code>,{" "}
            <code>sqrt(a^2+b^2)</code>, <code>(a+b)/2</code>.
          </span>
          {b.aufgaben.map((a, i) => {
            const aendern = (neu: Partial<typeof a>) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            const fehler = a.ergebnis.trim() ? rechenaufgabePruefen(a) : null;
            const freie = "abcdefghijklmnopqrstuvwxyz".split("").find((c) => !a.variablen.some((v) => v.name === c)) ?? "z";
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.aufgaben.length} setze={(x) => setze({ ...b, aufgaben: listeAendern(b.aufgaben, i, x) })} />
                <Textfeld kurz label={tu.angabe(i + 1)} wert={a.frage} setze={(frage) => aendern({ frage })} platzhalter={tu.rechnenPlatzhalter} />
                {a.variablen.map((v, k) => (
                  <div key={k} className="reihe" style={{ gap: 6, alignItems: "flex-end", flexWrap: "wrap" }}>
                    <label className="feld schmal-feld">
                      <span className="hilfe">{tu.variable}</span>
                      <input
                        className="eingabe mono"
                        value={v.name}
                        maxLength={1}
                        onChange={(e) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, name: e.target.value.toLowerCase() } : x)) })}
                      />
                    </label>
                    <Zahl label={tu.von} wert={v.min} setze={(min) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, min } : x)) })} />
                    <Zahl label={tu.bis} wert={v.max} setze={(max) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, max } : x)) })} />
                    <Zahl label={tu.schritt} wert={v.schritt} setze={(schritt) => aendern({ variablen: a.variablen.map((x, m) => (m === k ? { ...x, schritt } : x)) })} />
                    <button type="button" className="symbol-knopf" onClick={() => aendern({ variablen: a.variablen.filter((_, m) => m !== k) })} title={tu.variableEntfernen}>
                      ✕
                    </button>
                  </div>
                ))}
                {a.variablen.length < 6 && <Plus text={tu.variable} onClick={() => aendern({ variablen: [...a.variablen, { name: freie, min: 1, max: 10, schritt: 1 }] })} />}
                <div className="formular-raster">
                  <Zeile label={tu.ergebnis} wert={a.ergebnis} setze={(ergebnis) => aendern({ ergebnis })} platzhalter="a*b" />
                  <Zeile label={tu.einheit} wert={a.einheit} setze={(einheit) => aendern({ einheit })} platzhalter="cm²" />
                  <Zahl label={tu.stellen} wert={a.stellen} schritt={1} setze={(stellen) => aendern({ stellen: Math.max(0, Math.min(6, Math.round(stellen) || 0)) })} />
                </div>
                {fehler && <span className="meldung fehler klein">{mt(fehler)}</span>}
                <Textfeld kurz label={tu.loesungsweg} wert={a.loesung} setze={(loesung) => aendern({ loesung })} platzhalter="A = {a} · {b} = {=a*b} cm²" />
                <TippFelder tipps={a.tipps} setze={(tipps) => aendern({ tipps })} platzhalter={tu.tippRechnen} />
              </div>
            );
          })}
          <Plus text={tu.rechenaufgabe} onClick={() => setze({ ...b, aufgaben: [...b.aufgaben, { frage: "", variablen: [{ name: "a", min: 1, max: 10, schritt: 1 }], ergebnis: "", einheit: "", stellen: 2, loesung: "" }] })} />
        </>
      );
    case "fehlersuche":
      return (
        <>
          {titel}
          {b.aufgaben.map((a, i) => {
            const aendern = (neu: Partial<typeof a>) => setze({ ...b, aufgaben: b.aufgaben.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.aufgaben.length} setze={(x) => setze({ ...b, aufgaben: listeAendern(b.aufgaben, i, x) })} />
                <Textfeld kurz label={tu.angabe(i + 1)} wert={a.angabe} setze={(angabe) => aendern({ angabe })} />
                <span className="hilfe">{tu.fehlerHilfe}</span>
                {a.schritte.map((s, k) => (
                  <div key={k} className="reihe" style={{ gap: 6 }}>
                    <input type="radio" name={`fs-${b.id}-${i}`} checked={a.fehler === k} onChange={() => aendern({ fehler: k })} aria-label={tu.falsch} title={tu.falsch} />
                    <input className="eingabe klein-eingabe" value={s} placeholder={tu.schrittN(k + 1)} onChange={(e) => aendern({ schritte: a.schritte.map((x, m) => (m === k ? e.target.value : x)) })} />
                    <button
                      type="button"
                      className="symbol-knopf"
                      disabled={a.schritte.length <= 2}
                      onClick={() => aendern({ schritte: a.schritte.filter((_, m) => m !== k), fehler: a.fehler > k ? a.fehler - 1 : a.fehler === k ? 0 : a.fehler })}
                      title={tu.schrittEntfernen}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {a.schritte.length < 20 && <Plus text={tu.schritt} onClick={() => aendern({ schritte: [...a.schritte, ""] })} />}
                <Textfeld kurz label={tu.fehlerErklaerung} wert={a.erklaerung} setze={(erklaerung) => aendern({ erklaerung })} />
              </div>
            );
          })}
          <Plus text={tu.aufgabe} onClick={() => setze({ ...b, aufgaben: [...b.aufgaben, { angabe: "", schritte: ["", ""], fehler: 0, erklaerung: "" }] })} />
        </>
      );
    case "erklaeren":
      return (
        <>
          {titel}
          <span className="hilfe">{tu.erklaerenHilfe}</span>
          {b.fragen.map((f, i) => {
            const aendern = (neu: Partial<typeof f>) => setze({ ...b, fragen: b.fragen.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
            return (
              <div key={i} className="bk-unterteil">
                <ListenKnoepfe i={i} n={b.fragen.length} setze={(x) => setze({ ...b, fragen: listeAendern(b.fragen, i, x) })} />
                <Textfeld kurz label={tx.felder.frage(i + 1)} wert={f.frage} setze={(frage) => aendern({ frage })} platzhalter={tu.erklaerenPlatzhalter} />
                <Textfeld kurz label={tu.muster} wert={f.muster} setze={(muster) => aendern({ muster })} />
              </div>
            );
          })}
          <Plus text={tu.frage} onClick={() => setze({ ...b, fragen: [...b.fragen, { frage: "", muster: "" }] })} />
        </>
      );
    case "vokabeln":
      return (
        <>
          <div className="formular-raster">
            {titel}
            <Zeile label={tu.spracheLinks} wert={b.links} setze={(links) => setze({ ...b, links })} platzhalter={tu.spracheLinksPlatzhalter} />
            <Zeile label={tu.spracheRechts} wert={b.rechts} setze={(rechts) => setze({ ...b, rechts })} platzhalter={tu.spracheRechtsPlatzhalter} />
          </div>
          <span className="hilfe">{tu.vokabelHilfe}</span>
          <textarea
            className="eingabe kurz"
            rows={2}
            placeholder={tu.vokabelPlatzhalter}
            aria-label={tu.vokabelListe}
            onPaste={(e) => {
              const zeilen = e.clipboardData
                .getData("text")
                .split(/\r?\n/)
                .map((z) => z.split(/\s*(?:=|\t|;|–| - )\s*/))
                .filter((x) => x.length >= 2 && x[0].trim() && x[1].trim());
              if (!zeilen.length) return;
              e.preventDefault();
              const leer = b.paare.filter((p) => p.wort.trim() || p.bedeutung.trim());
              setze({ ...b, paare: [...leer, ...zeilen.map(([wort, ...rest]) => ({ wort: wort.trim().slice(0, 300), bedeutung: rest.join(" ").trim().slice(0, 500) }))].slice(0, 500) });
            }}
          />
          {b.paare.map((p, i) => (
            <div key={i} className="reihe" style={{ gap: 6 }}>
              <input className="eingabe klein-eingabe" value={p.wort} placeholder={b.links || tu.wort} onChange={(e) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, wort: e.target.value } : x)) })} />
              <input
                className="eingabe klein-eingabe"
                value={p.bedeutung}
                placeholder={b.rechts || tu.bedeutung}
                onChange={(e) => setze({ ...b, paare: b.paare.map((x, j) => (j === i ? { ...x, bedeutung: e.target.value } : x)) })}
              />
              <button type="button" className="symbol-knopf" onClick={() => setze({ ...b, paare: b.paare.filter((_, j) => j !== i) })} title={tx.entfernen}>
                ✕
              </button>
            </div>
          ))}
          <Plus text={tu.vokabel} onClick={() => setze({ ...b, paare: [...b.paare, { wort: "", bedeutung: "" }] })} />
        </>
      );
    case "schreiben":
      return (
        <>
          {titel}
          <Textfeld
            label={tu.auftrag}
            wert={b.auftrag}
            setze={(auftrag) => setze({ ...b, auftrag })}
            platzhalter="Escribe un correo a tu amigo/a sobre tus vacaciones: ¿Dónde estuviste? ¿Qué hiciste? ¿Qué te gustó más?"
          />
          <div className="formular-raster">
            <Zeile label={tu.sprache} wert={b.sprache} setze={(sprache) => setze({ ...b, sprache })} platzhalter={tu.sprachePlatzhalter} />
            <Zahl label={tu.mindestens} wert={b.minWoerter} schritt={10} setze={(n) => setze({ ...b, minWoerter: Math.max(0, Math.min(2000, Math.round(n) || 0)) })} />
            <Zahl label={tu.hoechstens} wert={b.maxWoerter} schritt={10} setze={(n) => setze({ ...b, maxWoerter: Math.max(0, Math.min(5000, Math.round(n) || 0)) })} />
          </div>
          <span className="hilfe">{tu.kriterienHilfe}</span>
          {b.kriterien.map((k, i) => (
            <div key={i} className="reihe" style={{ gap: 6 }}>
              <input className="eingabe klein-eingabe" value={k} aria-label={tu.kriteriumLabel(i + 1)} onChange={(e) => setze({ ...b, kriterien: b.kriterien.map((x, j) => (j === i ? e.target.value : x)) })} />
              <button type="button" className="symbol-knopf" onClick={() => setze({ ...b, kriterien: b.kriterien.filter((_, j) => j !== i) })} title={tx.entfernen}>
                ✕
              </button>
            </div>
          ))}
          <div className="reihe" style={{ gap: 8 }}>
            {b.kriterien.length < 6 && <Plus text={tu.kriterium} onClick={() => setze({ ...b, kriterien: [...b.kriterien, ""] })} />}
            <button type="button" className="knopf geist klein" onClick={() => setze({ ...b, kriterien: [...KRITERIEN_STANDARD] })}>
              {tu.standard}
            </button>
          </div>
          {b.minWoerter > b.maxWoerter && b.maxWoerter > 0 && <span className="meldung fehler klein">{tu.minMax}</span>}
        </>
      );
    case "funktion": {
      const fehler = b.terme.map((t) => (t.term.trim() ? funktionPruefen(t.term, b.regler) : null)).find(Boolean);
      return (
        <>
          {titel}
          <Textfeld kurz label={tu.funktionAuftrag} wert={b.text} setze={(text) => setze({ ...b, text })} platzhalter={tu.funktionPlatzhalter} />
          <span className="hilfe">
            {tu.terme1} <code>x</code> {tu.terme2} <code>k*x+d</code>, <code>a*(x-b)^2+c</code>, <code>a*sin(b*x)</code>, <code>a*e^(b*x)</code>.
          </span>
          {b.terme.map((t, i) => (
            <div key={i} className="reihe" style={{ gap: 6 }}>
              <input className="eingabe mono" style={{ maxWidth: 70 }} value={t.name} aria-label={tu.nameFunktion(i + 1)} placeholder="f" onChange={(e) => setze({ ...b, terme: b.terme.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
              <span className="mono">(x) =</span>
              <input className="eingabe mono klein-eingabe" value={t.term} aria-label={tu.term(i + 1)} placeholder="k*x+d" onChange={(e) => setze({ ...b, terme: b.terme.map((x, j) => (j === i ? { ...x, term: e.target.value } : x)) })} />
              <button type="button" className="symbol-knopf" disabled={b.terme.length <= 1} onClick={() => setze({ ...b, terme: b.terme.filter((_, j) => j !== i) })} title={tx.entfernen}>
                ✕
              </button>
            </div>
          ))}
          {b.terme.length < 3 && <Plus text={tu.zweiteFunktion} onClick={() => setze({ ...b, terme: [...b.terme, { term: "x^2", name: ["f", "g", "h"][b.terme.length] }] })} />}
          {fehler && <span className="meldung fehler klein">{mt(fehler)}</span>}
          <span className="hilfe">{tu.reglerHilfe}</span>
          {b.regler.map((r, k) => {
            const aendern = (neu: Partial<typeof r>) => setze({ ...b, regler: b.regler.map((x, m) => (m === k ? { ...x, ...neu } : x)) });
            return (
              <div key={k} className="reihe" style={{ gap: 6, alignItems: "flex-end", flexWrap: "wrap" }}>
                <label className="feld schmal-feld">
                  <span className="hilfe">{tu.name}</span>
                  <input className="eingabe mono" value={r.name} maxLength={1} onChange={(e) => aendern({ name: e.target.value.toLowerCase() })} />
                </label>
                <Zahl label={tu.von} wert={r.min} setze={(min) => aendern({ min })} />
                <Zahl label={tu.bis} wert={r.max} setze={(max) => aendern({ max })} />
                <Zahl label={tu.schritt} wert={r.schritt} setze={(schritt) => aendern({ schritt })} />
                <Zahl label={tu.start} wert={r.start} setze={(start) => aendern({ start })} />
                <button type="button" className="symbol-knopf" onClick={() => setze({ ...b, regler: b.regler.filter((_, m) => m !== k) })} title={tx.entfernen}>
                  ✕
                </button>
              </div>
            );
          })}
          {b.regler.length < 4 && (
            <Plus
              text={tu.regler}
              onClick={() => setze({ ...b, regler: [...b.regler, { name: "abcdkmnpqrst".split("").find((c) => !b.regler.some((r) => r.name === c)) ?? "z", min: -5, max: 5, schritt: 0.5, start: 1 }] })}
            />
          )}
          <span className="hilfe">{tu.ausschnitt}</span>
          <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
            <Zahl label={tu.xVon} wert={b.xMin} setze={(xMin) => setze({ ...b, xMin })} />
            <Zahl label={tu.xBis} wert={b.xMax} setze={(xMax) => setze({ ...b, xMax })} />
            <Zahl label={tu.yVon} wert={b.yMin} setze={(yMin) => setze({ ...b, yMin })} />
            <Zahl label={tu.yBis} wert={b.yMax} setze={(yMax) => setze({ ...b, yMax })} />
          </div>
          {(!(b.xMin < b.xMax) || !(b.yMin < b.yMax)) && <span className="meldung fehler klein">{tu.vonBis}</span>}
        </>
      );
    }
    // Schalter code_feld
    case "code":
      return <CodeFelder b={b} setze={setze} titel={titel} />;
    // Schalter sql_uebung
    case "sql":
      return <SqlFelder b={b} setze={setze} titel={titel} />;
    // Schalter er_diagramm
    case "er":
      return <ErFelder b={b} setze={setze} titel={titel} />;
    case "rechenweg":
    case "variante":
    case "graph":
    case "waage":
    case "geometrie":
    case "simulation":
    case "bewegung":
    case "kraefte":
    case "welle":
    case "molekuel":
    case "reaktionsgleichung":
    case "karte":
    case "begriffsnetz":
    case "bild_antippen":
    case "bilder_quiz":
      // Etappe 12: Mathe-Bausteine (und die Geometrie-Skizze, Paket A1) bearbeitet man im neuen Baukasten
      return <span className="hilfe">{tu.mathe}</span>;
    default:
      return istFaecherTyp(b.typ) ? <DatenFeld b={b} setze={setze} /> : null;
  }
}

/**
 * Etappe 13: Fach-Bausteine (Ursache → Folge, Personen-Karte …) haben ihre Formulare im neuen Baukasten. Hier im
 * alten Editor lassen sie sich als Daten (JSON) bearbeiten; übernommen wird nur, was zum Baustein passt.
 */
function DatenFeld({ b, setze }: Props) {
  const { id: _id, typ: _typ, ...daten } = b;
  void _id;
  void _typ;
  const tu = TEXTE[useSprache()].uebung;
  const [text, setText] = useState(() => JSON.stringify(daten, null, 2));
  const [fehler, setFehler] = useState("");
  return (
    <>
      <span className="hilfe">{tu.datenHilfe}</span>
      <textarea
        className="eingabe mono"
        rows={Math.min(20, text.split("\n").length + 1)}
        value={text}
        aria-label={tu.daten}
        onChange={(e) => {
          setText(e.target.value);
          try {
            const g = blockSchema.safeParse({ ...JSON.parse(e.target.value), id: b.id, typ: b.typ });
            if (g.success) {
              setFehler("");
              setze(g.data);
            } else setFehler(tu.passtNicht + g.error.issues.map((x) => x.path.join(".") || x.message).slice(0, 3).join(", "));
          } catch {
            setFehler(tu.keinJson);
          }
        }}
      />
      {fehler && <span className="meldung fehler klein">{fehler}</span>}
    </>
  );
}
