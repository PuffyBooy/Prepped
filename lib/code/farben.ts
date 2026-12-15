/**
 * Einfache Syntax-Farben fürs Code-Feld (Schalter code_feld): zerlegt Python bzw. JavaScript in Stücke
 * (Kommentar, Text, Zahl, Schlüsselwort, Funktion, eingebaut, sonst). Kein Parser – nur fürs Auge, Fehler sind harmlos.
 * Auch SQL (SQL-Übung, Schalter sql_uebung) – Schlüsselwörter dort ohne Rücksicht auf Groß-/Kleinschreibung.
 */
import type { CodeSprache } from "./baustein";

export type FarbSprache = CodeSprache | "sql";

export type StueckArt = "kom" | "str" | "zahl" | "kw" | "fn" | "ein" | "";
export type Stueck = { art: StueckArt; text: string };

const KW: Record<FarbSprache, Set<string>> = {
  python: new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" ")),
  javascript: new Set("break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield async await".split(" ")),
  sql: new Set(
    "select from where and or not in is null as join inner left right full outer cross on using group by order having limit offset distinct insert into values update set delete create table drop alter add column primary key foreign references unique check default constraint index view union all intersect except case when then else end exists between like ilike asc desc integer int smallint bigint serial varchar char text numeric decimal real boolean date time timestamp true false begin commit rollback with returning if cascade".split(" "),
  ),
};
const EIN: Record<FarbSprache, Set<string>> = {
  python: new Set("print len range input int float str list dict set tuple bool abs min max sum sorted reversed enumerate zip map filter round type isinstance open any all ord chr self".split(" ")),
  javascript: new Set("console Math JSON Array Object String Number Boolean Map Set parseInt parseFloat prompt alert".split(" ")),
  sql: new Set("count sum avg min max round coalesce nullif upper lower length trim substring concat now current_date extract cast abs floor ceil date_part string_agg".split(" ")),
};

const MUSTER: Record<FarbSprache, RegExp> = {
  python: /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|[rRbBfFuU]{0,2}"(?:\\.|[^"\\\n])*"?|[rRbBfFuU]{0,2}'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g,
  sql: /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:''|[^'])*'?)|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_$]*)/g,
  javascript: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?\b)|([A-Za-z_$][A-Za-z0-9_$]*)/g,
};

export function codeStuecke(code: string, sprache: FarbSprache): Stueck[] {
  const aus: Stueck[] = [];
  const re = new RegExp(MUSTER[sprache]);
  let pos = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m.index > pos) aus.push({ art: "", text: code.slice(pos, m.index) });
    let art: StueckArt = "";
    if (m[1]) art = "kom";
    else if (m[2]) art = "str";
    else if (m[3]) art = "zahl";
    else if (m[4]) {
      const w = sprache === "sql" ? m[4].toLowerCase() : m[4];
      if (KW[sprache].has(w)) art = "kw";
      else if (EIN[sprache].has(w)) art = "ein";
      else if (/^\s*\(/.test(code.slice(re.lastIndex))) art = "fn";
    }
    aus.push({ art, text: m[0] });
    pos = re.lastIndex;
    if (m[0].length === 0) re.lastIndex++;
  }
  if (pos < code.length) aus.push({ art: "", text: code.slice(pos) });
  return aus;
}
