/**
 * Syntax-Farben für SQL im ER-Diagramm (Schalter er_diagramm, Übungsmodus „tabellen“). Eigene Funktion neben
 * codeStuecke (lib/code/farben.ts), gleiche Stück-Arten und CSS-Klassen (c-kw, c-ein …). Kein Parser – nur fürs Auge.
 */
import type { Stueck, StueckArt } from "./farben";

const KW = new Set(
  "add all alter and as asc by cascade check column constraint create default delete desc distinct drop exists foreign from group having if in index insert into is join key left limit not null on or order primary references restrict right select set table unique update values where".split(" "),
);
const TYPEN = new Set("integer int int2 int4 int8 smallint bigint serial bigserial smallserial text varchar char character varying date time timestamp timestamptz numeric decimal boolean bool real double precision float money uuid".split(" "));

const MUSTER = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:''|[^'])*'?)|(\b\d+(?:\.\d+)?\b)|("(?:""|[^"])*"?|[A-Za-zÄÖÜäöüß_][A-Za-z0-9ÄÖÜäöüß_]*)/g;

export function erSqlStuecke(code: string): Stueck[] {
  const aus: Stueck[] = [];
  const re = new RegExp(MUSTER);
  let pos = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m.index > pos) aus.push({ art: "", text: code.slice(pos, m.index) });
    let art: StueckArt = "";
    if (m[1]) art = "kom";
    else if (m[2]) art = "str";
    else if (m[3]) art = "zahl";
    else if (m[4] && !m[4].startsWith('"')) {
      const w = m[4].toLowerCase();
      if (KW.has(w)) art = "kw";
      else if (TYPEN.has(w)) art = "ein";
    }
    aus.push({ art, text: m[0] });
    pos = re.lastIndex;
    if (m[0].length === 0) re.lastIndex++;
  }
  if (pos < code.length) aus.push({ art: "", text: code.slice(pos) });
  return aus;
}
