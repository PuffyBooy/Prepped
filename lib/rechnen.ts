/**
 * Kleiner, sicherer Formel-Rechner für Rechenaufgaben mit Zufallszahlen (Baustein „rechnen“).
 *
 * Kein eval: Die Formel wird in Zeichen zerlegt und von Hand ausgewertet. Erlaubt sind Zahlen, Variablen aus einem
 * Buchstaben (a … z), + − · / ^, Klammern, die Funktionen sqrt, abs, round, sin, cos, tan, ln, log und die
 * Konstante pi. Alles andere ist ein Fehler. Läuft im Browser und am Server.
 */

export type Werte = Record<string, number>;

type Zeichen = { art: "zahl"; wert: number } | { art: "name"; wert: string } | { art: "op"; wert: string };

const FUNKTIONEN: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
};

function zerlegen(formel: string): Zeichen[] {
  const aus: Zeichen[] = [];
  const s = formel.replace(/·|×/g, "*").replace(/÷|:/g, "/").replace(/−/g, "-").replace(/,/g, ".");
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^[0-9]*\.?[0-9]+(e[+-]?[0-9]+)?|^[0-9]+\.?/i.exec(s.slice(i))!;
      aus.push({ art: "zahl", wert: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[a-z]/i.test(c)) {
      const m = /^[a-z]+/i.exec(s.slice(i))!;
      aus.push({ art: "name", wert: m[0].toLowerCase() });
      i += m[0].length;
      continue;
    }
    if ("+-*/^()".includes(c)) {
      aus.push({ art: "op", wert: c });
      i++;
      continue;
    }
    throw new Error(`Unerlaubtes Zeichen „${c}“`);
  }
  if (aus.length > 200) throw new Error("Formel zu lang");
  return aus;
}

/** Wertet eine Formel mit den gegebenen Variablen aus. Wirft bei Fehlern. */
export function auswerten(formel: string, werte: Werte = {}): number {
  const z = zerlegen(formel);
  let pos = 0;
  const sieh = () => z[pos];
  const nimm = () => z[pos++];
  const istOp = (w: string) => sieh()?.art === "op" && sieh()!.wert === w;

  // Summe := Produkt (('+'|'-') Produkt)*
  function summe(): number {
    let v = produkt();
    while (istOp("+") || istOp("-")) v = nimm().wert === "+" ? v + produkt() : v - produkt();
    return v;
  }
  // Produkt := Vorzeichen (('*'|'/'| implizit) Vorzeichen)*   – „2a“ und „2(a+1)“ heißen 2·a
  function produkt(): number {
    let v = vorzeichen();
    for (;;) {
      if (istOp("*")) {
        nimm();
        v *= vorzeichen();
      } else if (istOp("/")) {
        nimm();
        v /= vorzeichen();
      } else if (sieh() && (sieh()!.art !== "op" || sieh()!.wert === "(")) {
        v *= potenz();
      } else return v;
    }
  }
  // Vorzeichen bindet schwächer als die Potenz: -2^2 = -(2^2) = -4
  function vorzeichen(): number {
    if (istOp("-")) {
      nimm();
      return -vorzeichen();
    }
    if (istOp("+")) {
      nimm();
      return vorzeichen();
    }
    return potenz();
  }
  // Potenz := Grund ('^' Vorzeichen-Potenz)?   (rechtsassoziativ, Hochzahl darf negativ sein: 2^-1)
  function potenz(): number {
    const basis = grund();
    if (istOp("^")) {
      nimm();
      return Math.pow(basis, vorzeichen());
    }
    return basis;
  }
  function grund(): number {
    const t = nimm();
    if (!t) throw new Error("Formel endet zu früh");
    if (t.art === "zahl") return t.wert;
    if (t.art === "op" && t.wert === "(") {
      const v = summe();
      if (!istOp(")")) throw new Error("Klammer fehlt");
      nimm();
      return v;
    }
    if (t.art === "name") {
      if (t.wert === "pi") return Math.PI;
      if (t.wert === "e" && !("e" in werte)) return Math.E;
      const f = FUNKTIONEN[t.wert];
      if (f) {
        if (!istOp("(")) throw new Error(`Nach ${t.wert} fehlt „(“`);
        nimm();
        const v = summe();
        if (!istOp(")")) throw new Error("Klammer fehlt");
        nimm();
        return f(v);
      }
      if (t.wert.length === 1 && t.wert in werte) return werte[t.wert];
      throw new Error(`Unbekannt: „${t.wert}“`);
    }
    throw new Error(`Unerwartet: „${t.wert}“`);
  }

  const v = summe();
  if (pos < z.length) throw new Error("Formel nicht verständlich");
  if (!Number.isFinite(v)) throw new Error("Ergebnis ist keine Zahl");
  return v;
}

export type Variable = { name: string; min: number; max: number; schritt: number };

/** Zufällige Werte für die Variablen (im Raster von „schritt“, z. B. 1 oder 0,5) */
export function zufallsWerte(variablen: Variable[], zufall: () => number = Math.random): Werte {
  const w: Werte = {};
  for (const v of variablen) {
    const schritt = v.schritt > 0 ? v.schritt : 1;
    const anzahl = Math.max(0, Math.floor((v.max - v.min) / schritt));
    const n = v.min + Math.floor(zufall() * (anzahl + 1)) * schritt;
    w[v.name] = Math.round(n * 1e9) / 1e9;
  }
  return w;
}

/** Zahl für die Anzeige: deutsches Komma, höchstens `stellen` Nachkommastellen */
export function zahlText(n: number, stellen = 4): string {
  const r = Math.round(n * 10 ** stellen) / 10 ** stellen;
  return String(r).replace(".", ",");
}

/** Ersetzt {a} durch den Wert und {=formel} durch das berechnete Ergebnis */
export function einsetzen(text: string, werte: Werte, stellen = 4): string {
  return text.replace(/\{(=?)([^{}]{1,120})\}/g, (ganz, gleich: string, innen: string) => {
    try {
      if (gleich) return zahlText(auswerten(innen, werte), stellen);
      const name = innen.trim();
      return /^[a-z]$/.test(name) && name in werte ? zahlText(werte[name], stellen) : ganz;
    } catch {
      return ganz;
    }
  });
}

/** Eingabe des Schülers lesen: „3,5“, „-2“, „1/4“ (Brüche erlaubt), sonst null */
export function eingabeLesen(text: string): number | null {
  const t = text.trim().replace(/\s/g, "");
  if (!t || !/^[-+]?[0-9.,/]+$/.test(t)) return null;
  try {
    return auswerten(t);
  } catch {
    return null;
  }
}

/** Stimmt die Eingabe? Gerundet auf `stellen` Nachkommastellen bzw. innerhalb der Toleranz */
export function stimmt(eingabe: number, richtig: number, stellen: number): boolean {
  const toleranz = Math.max(0.5 * 10 ** -stellen, Math.abs(richtig) * 1e-9);
  return Math.abs(eingabe - richtig) <= toleranz + 1e-12;
}

/** Prüft eine Rechenaufgabe: rechnet sie mit 20 zufälligen Werten durch. Fehlertext oder null. */
export function rechenaufgabePruefen(a: { variablen: Variable[]; ergebnis: string }): string | null {
  const namen = new Set(a.variablen.map((v) => v.name));
  if (namen.size !== a.variablen.length) return "Jede Variable darf nur einmal vorkommen.";
  for (const v of a.variablen) {
    if (!/^[a-z]$/.test(v.name)) return `Variable „${v.name}“: bitte ein kleiner Buchstabe (a–z).`;
    if (!(v.min <= v.max)) return `Variable ${v.name}: „von“ muss kleiner als „bis“ sein.`;
  }
  try {
    for (let i = 0; i < 20; i++) auswerten(a.ergebnis, zufallsWerte(a.variablen));
  } catch (e) {
    return `Ergebnis-Formel: ${e instanceof Error ? e.message : "nicht verständlich"}`;
  }
  return null;
}

/**
 * Prüft einen Funktionsterm (Baustein „funktion“): x und die Schieberegler-Parameter sind erlaubt.
 * Rechnet an einigen Stellen mit den Startwerten; einzelne Definitionslücken (1/x bei 0) sind in Ordnung.
 */
export function funktionPruefen(term: string, regler: { name: string; start: number }[]): string | null {
  const werte: Werte = Object.fromEntries(regler.map((r) => [r.name, r.start]));
  let gut = 0;
  for (const x of [-3.7, -1.3, 0.4, 1.9, 4.2]) {
    try {
      auswerten(term, { ...werte, x });
      gut++;
    } catch (e) {
      // „Ergebnis ist keine Zahl“ (z. B. sqrt einer negativen Zahl) ist eine Definitionslücke, alles andere ein Fehler
      if (!(e instanceof Error && e.message === "Ergebnis ist keine Zahl")) return `Term „${term}“: ${e instanceof Error ? e.message : "nicht verständlich"}`;
    }
  }
  return gut ? null : `Term „${term}“ ergibt für diese Werte nirgends eine Zahl.`;
}
