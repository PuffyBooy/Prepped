/**
 * Einfache Syntax-Farben fürs Code-Feld (Schalter code_feld): zerlegt Python bzw. JavaScript in Stücke
 * (Kommentar, Text, Zahl, Schlüsselwort, Funktion, eingebaut, sonst). Kein Parser – nur fürs Auge, Fehler sind harmlos.
 */
import type { CodeSprache } from "./baustein";

export type StueckArt = "kom" | "str" | "zahl" | "kw" | "fn" | "ein" | "";
export type Stueck = { art: StueckArt; text: string };

const KW: Record<CodeSprache, Set<string>> = {
  python: new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" ")),
  javascript: new Set("break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield async await".split(" ")),
};
const EIN: Record<CodeSprache, Set<string>> = {
  python: new Set("print len range input int float str list dict set tuple bool abs min max sum sorted reversed enumerate zip map filter round type isinstance open any all ord chr self".split(" ")),
  javascript: new Set("console Math JSON Array Object String Number Boolean Map Set parseInt parseFloat prompt alert".split(" ")),
};

const MUSTER: Record<CodeSprache, RegExp> = {
  python: /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|[rRbBfFuU]{0,2}"(?:\\.|[^"\\\n])*"?|[rRbBfFuU]{0,2}'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g,
  javascript: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?\b)|([A-Za-z_$][A-Za-z0-9_$]*)/g,
};

export function codeStuecke(code: string, sprache: CodeSprache): Stueck[] {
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
      const w = m[4];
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
