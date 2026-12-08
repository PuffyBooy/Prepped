/**
 * Formel-Vorschau beim Tippen (Schalter „mitdenken“, components/mitdenken/FormelVorschau.tsx): findet in getipptem
 * Text die Stellen, die nach Mathe aussehen, und macht daraus LaTeX für KaTeX.
 *
 *   x^2          → x^{2}            x^(n+1)      → x^{n+1}
 *   sqrt(2)      → \sqrt{2}         wurzel(x+1)  → \sqrt{x+1}
 *   1/3, (a+b)/c → \frac{…}{…}      2*3          → 2 \cdot 3
 *   2,5          → 2{,}5            pi           → \pi
 *   <=  >=  !=   → \le \ge \ne      $…$ / $$…$$  → so, wie es dasteht
 *
 * Eine Vorschau gibt es nur, wenn sie etwas zeigt, das anders aussieht als das Getippte (Hochzahl, Bruch, Wurzel, …).
 * „3 Äpfel“, „Seite 12“, „und/oder“ oder ein Datum bleiben ohne Vorschau – so flackert bei normalem Text nichts.
 * Rein (ohne Browser), getestet in tests/einheit/formel-vorschau.ts.
 */

/** Wörter, die in einer Formel vorkommen dürfen (alles andere aus mehreren Buchstaben ist Text) */
const FUNKTIONEN: Record<string, string> = {
  sin: "\\sin",
  cos: "\\cos",
  tan: "\\tan",
  ln: "\\ln",
  log: "\\log",
  lg: "\\lg",
  exp: "\\exp",
  lim: "\\lim",
  pi: "\\pi",
};
const WURZEL = new Set(["sqrt", "wurzel"]);
const VERGLEICH: Record<string, string> = { "<=": "\\le", ">=": "\\ge", "!=": "\\ne" };

/** Zeichen, aus denen ein Formel-Wort bestehen darf */
const FORMEL_ZEICHEN = /^[0-9A-Za-z.,+\-*/^()=<>!√π·_]+$/;
/** Zeichen am Wortrand, die zum Satz gehören („Was ist x^2?“) */
const SATZ_ENDE = /[?!:;.,"'“”„‚‘’»«]+$/;
const SATZ_ANFANG = /^["'“”„‚‘’»«]+/;

type Tok =
  | { t: "zahl"; v: string }
  | { t: "name"; v: string }
  | { t: "op"; v: string }
  | { t: "auf" }
  | { t: "zu" }
  | { t: "wurzelzeichen" };

function zerlegen(s: string): Tok[] | null {
  const aus: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " ") {
      i++;
      continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(?:[.,][0-9]+)?/.exec(s.slice(i))!;
      aus.push({ t: "zahl", v: m[0] });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z]/.test(c)) {
      const m = /^[A-Za-z]+/.exec(s.slice(i))!;
      aus.push({ t: "name", v: m[0] });
      i += m[0].length;
      continue;
    }
    const zwei = s.slice(i, i + 2);
    if (zwei === "<=" || zwei === ">=" || zwei === "!=") {
      aus.push({ t: "op", v: zwei });
      i += 2;
      continue;
    }
    if (c === "(") aus.push({ t: "auf" });
    else if (c === ")") aus.push({ t: "zu" });
    else if (c === "√") aus.push({ t: "wurzelzeichen" });
    else if (c === "π") aus.push({ t: "name", v: "pi" });
    else if ("+-*/^=<>·".includes(c)) aus.push({ t: "op", v: c === "·" ? "*" : c });
    else return null; // „!“ allein, „_“, … – keine Formel, die wir verstehen
    i++;
  }
  return aus;
}

/** Ergebnis eines Teilstücks: LaTeX und ob es ein „Operand“ ist (Zahl, Variable, Klammer, Wurzel …) */
type Teil = { tex: string; operand: boolean; klammerInnen?: string };

class Leser {
  i = 0;
  /** Hat die Formel etwas, das anders aussieht als getippt? */
  besonders = false;
  /** Kam ein Wort vor, das keine Formel ist? Dann gibt es keine Vorschau. */
  text = false;
  constructor(private tok: Tok[]) {}

  private da() {
    return this.tok[this.i];
  }

  /** Ausdruck bis zum Ende oder bis zur schließenden Klammer */
  ausdruck(): string {
    const teile: string[] = [];
    let vorher: Teil | null = null;
    while (this.i < this.tok.length) {
      const t = this.da();
      if (t.t === "zu") break;
      if (t.t === "op" && t.v !== "^" && t.v !== "/") {
        this.i++;
        if (t.v === "*") {
          // „*“ nur zwischen zwei Operanden als Malpunkt, sonst bleibt es ein Sternchen (z. B. „*wichtig*“)
          const n = this.da();
          const danach = n && (n.t === "zahl" || n.t === "name" || n.t === "auf" || n.t === "wurzelzeichen");
          if (vorher?.operand && danach) {
            teile.push("\\cdot");
            this.besonders = true;
          } else {
            teile.push("\\ast");
            this.text = true;
          }
        } else if (VERGLEICH[t.v]) {
          teile.push(VERGLEICH[t.v]);
          this.besonders = true;
        } else teile.push(t.v);
        vorher = null;
        continue;
      }
      const b = this.bruch();
      if (!b) {
        // „^“ oder „/“ ohne etwas davor
        const o = this.tok[this.i++] as { v: string };
        teile.push(o.v === "^" ? "\\hat{}" : "/");
        this.text = true;
        vorher = null;
        continue;
      }
      teile.push(b.tex);
      vorher = b;
    }
    return teile.join(" ");
  }

  /** a/b/c … – Zähler und Nenner sind „Produkte“ (2x, 3(a+b), x^2y) */
  private bruch(): Teil | null {
    let links = this.produkt();
    if (!links) return null;
    while (this.da()?.t === "op" && (this.da() as { v: string }).v === "/") {
      const merk = this.i;
      this.i++;
      const rechts = this.produkt();
      if (!rechts) {
        this.i = merk;
        break;
      }
      // „12/2024“ ist eher ein Datum als ein Bruch
      const datum = /^\d{4,}$/.test(links.tex) || /^\d{4,}$/.test(rechts.tex);
      if (links.operand && rechts.operand && !datum) {
        links = { tex: `\\frac{${links.klammerInnen ?? links.tex}}{${rechts.klammerInnen ?? rechts.tex}}`, operand: true };
        this.besonders = true;
      } else links = { tex: `${links.tex}/${rechts.tex}`, operand: false };
    }
    return links;
  }

  private produkt(): Teil | null {
    const teile: Teil[] = [];
    for (;;) {
      const n = this.da();
      if (!n || !(n.t === "zahl" || n.t === "name" || n.t === "auf" || n.t === "wurzelzeichen")) break;
      // nach einer Zahl keine weitere Zahl ohne Zeichen dazwischen („2 3“ bleibt so)
      if (teile.length && n.t === "zahl") break;
      const h = this.hoch();
      if (!h) break;
      teile.push(h);
    }
    if (!teile.length) return null;
    if (teile.length === 1) return teile[0];
    return { tex: teile.map((t) => t.tex).join(" "), operand: teile.every((t) => t.operand) };
  }

  /** Grundteil mit Hochzahl: x^2, x^(n+1), e^-x, 2^10 */
  private hoch(): Teil | null {
    const g = this.grund();
    if (!g) return null;
    if (this.da()?.t === "op" && (this.da() as { v: string }).v === "^") {
      this.i++;
      let minus = "";
      const m = this.da();
      if (m?.t === "op" && m.v === "-") {
        minus = "-";
        this.i++;
      }
      const e = this.grund();
      if (!e) {
        // „x^“ beim Tippen: noch keine Hochzahl – Vorschau bleibt trotzdem stehen (kein Flackern bis zur „2“)
        this.besonders = true;
        return { tex: `${g.tex}^{${minus}}`, operand: g.operand };
      }
      this.besonders = true;
      return { tex: `${g.tex}^{${minus}${e.klammerInnen ?? e.tex}}`, operand: g.operand && e.operand };
    }
    return g;
  }

  private grund(): Teil | null {
    const t = this.da();
    if (!t) return null;
    if (t.t === "zahl") {
      this.i++;
      return { tex: t.v.replace(",", "{,}"), operand: true };
    }
    if (t.t === "auf") {
      this.i++;
      const innen = this.ausdruck();
      if (this.da()?.t === "zu") this.i++;
      return { tex: `\\left(${innen}\\right)`, operand: true, klammerInnen: innen };
    }
    if (t.t === "wurzelzeichen") {
      this.i++;
      const g = this.grund();
      this.besonders = true;
      return { tex: `\\sqrt{${g ? (g.klammerInnen ?? g.tex) : ""}}`, operand: true };
    }
    if (t.t === "name") {
      const name = t.v;
      const klein = name.toLowerCase();
      if (WURZEL.has(klein) && this.tok[this.i + 1]?.t === "auf") {
        this.i += 2;
        const innen = this.ausdruck();
        if (this.da()?.t === "zu") this.i++;
        this.besonders = true;
        return { tex: `\\sqrt{${innen}}`, operand: true };
      }
      this.i++;
      if (klein === "pi") {
        this.besonders = true;
        return { tex: "\\pi", operand: true };
      }
      if (FUNKTIONEN[klein]) return { tex: FUNKTIONEN[klein], operand: true };
      // Variablen: einzelne Buchstaben, auch zwei (xy, km, cm); längere Wörter sind Text
      if (name.length > 2) this.text = true;
      return { tex: name, operand: name.length <= 2 };
    }
    return null;
  }
}

/** Ein Stück Formel (ohne $) nach LaTeX. null, wenn es keine Formel ist oder nichts Besonderes zeigt. */
export function formelNachLatex(s: string): string | null {
  const tok = zerlegen(s.trim());
  if (!tok || !tok.length) return null;
  const l = new Leser(tok);
  let tex = "";
  while (l.i < tok.length) {
    tex += (tex ? " " : "") + l.ausdruck();
    // überzählige „)“
    if (l.i < tok.length) {
      l.i++;
      tex += " )";
    }
  }
  if (l.text || !l.besonders) return null;
  return tex;
}

/** Ist ein Wort (durch Leerzeichen getrennt) Teil einer Formel? Nur bekannte Zeichen und keine langen Wörter. */
function formelWort(w: string): boolean {
  if (!w || !FORMEL_ZEICHEN.test(w)) return false;
  const tok = zerlegen(w);
  if (!tok) return false;
  return tok.every((t) => t.t !== "name" || t.v.length <= (/^[A-Za-z]+$/.test(w) ? 1 : 2) || FUNKTIONEN[t.v.toLowerCase()] !== undefined || WURZEL.has(t.v.toLowerCase()));
}

/** Satzzeichen am Rand weg; eine Klammer nur, wenn sie keine Partnerin im Wort hat („(siehe x^2)“) */
function wortSaeubern(roh: string): string {
  let w = roh.replace(SATZ_ENDE, "").replace(SATZ_ANFANG, "");
  const offen = (w.match(/\(/g) ?? []).length;
  const zu = (w.match(/\)/g) ?? []).length;
  if (zu > offen && w.endsWith(")")) w = w.slice(0, -1).replace(SATZ_ENDE, "");
  else if (offen > zu && w.startsWith("(")) w = w.slice(1);
  return w;
}

/**
 * LaTeX-Stücke für die Vorschau. Leer = keine Vorschau zeigen.
 * Mit $…$ im Text: genau diese Stücke. Sonst: zusammenhängende Formel-Wörter, die etwas Besonderes zeigen.
 */
export function formelTeile(text: string): string[] {
  if (!text || text.length > 2000) return [];
  if (text.includes("$")) {
    const teile: string[] = [];
    const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const t = (m[1] ?? m[2]).trim();
      if (t) teile.push(t);
    }
    return teile.slice(0, 6);
  }
  const teile: string[] = [];
  let lauf: string[] = [];
  const fertig = () => {
    if (lauf.length) {
      const tex = formelNachLatex(lauf.join(" "));
      if (tex) teile.push(tex);
    }
    lauf = [];
  };
  for (const roh of text.split(/\s+/)) {
    const w = wortSaeubern(roh);
    if (formelWort(w)) {
      lauf.push(w);
      // Satzende („… x^2? Und …“): die Formel ist hier zu Ende
      if (/[?!:;]$|[^0-9]\.$/.test(roh)) fertig();
    } else fertig();
  }
  fertig();
  return teile.slice(0, 6);
}
