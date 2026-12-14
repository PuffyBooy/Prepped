/**
 * Simulationen zum Ausprobieren (Schalter `simulationen`): feste Modelle als reiner TypeScript-Code – keine frei
 * eingegebenen Formeln, kein eval. Läuft im Browser (Baustein „simulation“, components/bloecke/Simulation.tsx, Galerie
 * /uebungen/simulationen) und am Server (Text ohne Schalter, KI-Seitenbau prüft die Modell-Namen).
 *
 * Jedes Modell hat Parameter (Regler mit Einheit, min, max, Schritt, Start), rechnet daraus Kurven (mit Achsen) und
 * Kennwerte (Wurfweite, Periode, Endkapital …) und – wo es Sinn ergibt – eine kleine Animation (Punkt auf der Kurve,
 * dazu ein einfaches Bild aus Linien und Flächen). Physik in SI-Einheiten mit g = 9,81 m/s².
 */

export const G = 9.81;

export const SIM_FAECHER = ["physik", "mathematik", "wirtschaft"] as const;
export type SimFach = (typeof SIM_FAECHER)[number];
export const SIM_FACH_NAME: Record<SimFach, string> = { physik: "Physik", mathematik: "Mathematik", wirtschaft: "Wirtschaft" };

export type SimWerte = Record<string, number>;
export type Punkt = [number, number];

export type SimParameter = {
  name: string;
  /** Anzeige, z. B. „Abwurfwinkel α“ */
  label: string;
  /** kurzes Zeichen für Texte, z. B. „α“ */
  zeichen: string;
  einheit: string;
  min: number;
  max: number;
  schritt: number;
  start: number;
};

/** farbe: 0 = Akzent, 1 = zweite Farbe … (Reihenfolge in components/bloecke/Simulation.tsx) */
export type SimKurve = { name: string; punkte: Punkt[]; gestrichelt?: boolean; farbe?: number };
/** wert null = gibt es hier nicht (dann steht `text` da, z. B. „keine Schwingung“) */
export type SimKennwert = { name: string; wert: number | null; einheit: string; stellen: number; text?: string };
export type SimMarke = { x: number; y: number; text: string };

/** Ein kleines Bild für die Animation (SVG-Koordinaten: y nach unten) */
export type SzeneTeil =
  | { art: "linie"; x1: number; y1: number; x2: number; y2: number; leise?: boolean; gestrichelt?: boolean }
  | { art: "kreis"; x: number; y: number; r: number; akzent?: boolean }
  | { art: "flaeche"; punkte: Punkt[]; akzent?: boolean }
  | { art: "pfad"; punkte: Punkt[] }
  | { art: "text"; x: number; y: number; text: string };
export type SimSzene = { breite: number; hoehe: number; teile: SzeneTeil[] };

export type SimAnimation = {
  /** Länge in Sekunden Simulationszeit */
  dauer: number;
  /** so viel schneller als echt läuft sie ab (1 = Echtzeit) */
  tempo: number;
  /** Punkt auf der ersten Kurve zur Zeit t */
  punkt: (t: number) => Punkt;
  szene?: (t: number) => SimSzene;
};

export type SimErgebnis = { kurven: SimKurve[]; kennwerte: SimKennwert[]; marken: SimMarke[]; animation?: SimAnimation };

export type SimModell = {
  id: string;
  name: string;
  fach: SimFach;
  /** ein, zwei Sätze: Was zeigt das Modell? */
  kurz: string;
  x: { name: string; einheit: string };
  y: { name: string; einheit: string };
  parameter: SimParameter[];
  rechnen: (w: SimWerte) => SimErgebnis;
  /** Beispiel-Frage (Baukasten, Galerie) */
  beispiel: { frage: string; antwort: number; toleranz: number; einheit: string };
};

const grad = (x: number) => (x * Math.PI) / 180;
const p = (name: string, label: string, zeichen: string, einheit: string, min: number, max: number, schritt: number, start: number): SimParameter => ({
  name,
  label,
  zeichen,
  einheit,
  min,
  max,
  schritt,
  start,
});
/** n+1 gleichmäßige Werte von a bis b */
const reihe = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** Wert auf einer Kurve, deren x-Werte aufsteigen (linear zwischen zwei Punkten) */
export function aufKurve(punkte: Punkt[], x: number): Punkt {
  if (!punkte.length) return [x, 0];
  if (x <= punkte[0][0]) return punkte[0];
  const letzter = punkte[punkte.length - 1];
  if (x >= letzter[0]) return letzter;
  let lo = 0;
  let hi = punkte.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (punkte[mid][0] <= x) lo = mid;
    else hi = mid;
  }
  const [x1, y1] = punkte[lo];
  const [x2, y2] = punkte[hi];
  return [x, x2 === x1 ? y1 : y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)];
}

/* ------------------------------ Physik ------------------------------ */

const wurf: SimModell = {
  id: "wurf",
  name: "Schiefer Wurf",
  fach: "physik",
  kurz: "Ein Ball wird mit der Geschwindigkeit v₀ unter dem Winkel α abgeworfen (ohne Luftwiderstand). Wie weit und wie hoch fliegt er?",
  x: { name: "Weite x", einheit: "m" },
  y: { name: "Höhe y", einheit: "m" },
  parameter: [p("v0", "Abwurfgeschwindigkeit v₀", "v₀", "m/s", 1, 40, 0.5, 15), p("alpha", "Abwurfwinkel α", "α", "°", 0, 90, 1, 45), p("h0", "Abwurfhöhe h₀", "h₀", "m", 0, 30, 0.5, 0)],
  rechnen: ({ v0, alpha, h0 }) => {
    const vx = v0 * Math.cos(grad(alpha));
    const vy = v0 * Math.sin(grad(alpha));
    const T = (vy + Math.sqrt(vy * vy + 2 * G * h0)) / G;
    const ort = (t: number): Punkt => [vx * t, Math.max(0, h0 + vy * t - (G / 2) * t * t)];
    const punkte = reihe(0, T, 200).map(ort);
    const weite = vx * T;
    const gipfel = h0 + (vy * vy) / (2 * G);
    const marken: SimMarke[] = [];
    if (vy > 0.01) marken.push({ x: (vx * vy) / G, y: gipfel, text: "Gipfel" });
    marken.push({ x: weite, y: 0, text: "Landung" });
    return {
      kurven: [{ name: "Flugbahn", punkte }],
      kennwerte: [
        { name: "Wurfweite", wert: weite, einheit: "m", stellen: 2 },
        { name: "Gipfelhöhe", wert: gipfel, einheit: "m", stellen: 2 },
        { name: "Flugzeit", wert: T, einheit: "s", stellen: 2 },
        { name: "Aufprallgeschwindigkeit", wert: Math.hypot(vx, vy - G * T), einheit: "m/s", stellen: 2 },
      ],
      marken,
      animation: { dauer: T, tempo: 1, punkt: ort },
    };
  },
  beispiel: { frage: "Stell $h_0 = 0$ ein. Bei welchem Winkel fliegt der Ball am weitesten?", antwort: 45, toleranz: 1, einheit: "°" },
};

/** arithmetisch-geometrisches Mittel (für die genaue Periode des Pendels) */
function agm(a: number, b: number) {
  for (let i = 0; i < 30 && Math.abs(a - b) > 1e-14; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
}

const pendel: SimModell = {
  id: "pendel",
  name: "Fadenpendel",
  fach: "physik",
  kurz: "Ein Pendel schwingt hin und her. Hängt die Schwingungsdauer von der Länge, vom Winkel oder von g ab? Gestrichelt: die Näherung für kleine Winkel.",
  x: { name: "Zeit t", einheit: "s" },
  y: { name: "Auslenkung φ", einheit: "°" },
  parameter: [p("l", "Pendellänge l", "l", "m", 0.1, 3, 0.05, 1), p("phi0", "Startauslenkung φ₀", "φ₀", "°", 1, 90, 1, 20), p("g", "Fallbeschleunigung g", "g", "m/s²", 1, 25, 0.01, 9.81)],
  rechnen: ({ l, phi0, g }) => {
    const ende = 10;
    const dt = 0.002;
    const w2 = g / l;
    // Runge-Kutta 4 für φ'' = −(g/l)·sin φ (genau, auch bei großen Winkeln)
    let phi = grad(phi0);
    let om = 0;
    const punkte: Punkt[] = [[0, phi0]];
    const f = (ph: number) => -w2 * Math.sin(ph);
    const schritte = Math.round(ende / dt);
    for (let i = 1; i <= schritte; i++) {
      const k1p = om;
      const k1o = f(phi);
      const k2p = om + (dt / 2) * k1o;
      const k2o = f(phi + (dt / 2) * k1p);
      const k3p = om + (dt / 2) * k2o;
      const k3o = f(phi + (dt / 2) * k2p);
      const k4p = om + dt * k3o;
      const k4o = f(phi + dt * k3p);
      phi += (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p);
      om += (dt / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
      if (i % 5 === 0) punkte.push([i * dt, (phi * 180) / Math.PI]);
    }
    const w0 = Math.sqrt(w2);
    const naeherung = reihe(0, ende, 800).map((t): Punkt => [t, phi0 * Math.cos(w0 * t)]);
    const T0 = (2 * Math.PI) / w0;
    const T = T0 / agm(1, Math.cos(grad(phi0) / 2));
    const laengePx = 20 + 80 * (l / 3);
    return {
      kurven: [
        { name: "Pendel", punkte },
        { name: "Näherung (kleine Winkel)", punkte: naeherung, gestrichelt: true, farbe: 1 },
      ],
      kennwerte: [
        { name: "Schwingungsdauer T", wert: T, einheit: "s", stellen: 3 },
        { name: "Näherung 2π·√(l/g)", wert: T0, einheit: "s", stellen: 3 },
        { name: "Frequenz f", wert: 1 / T, einheit: "Hz", stellen: 3 },
        { name: "Höchste Geschwindigkeit", wert: Math.sqrt(2 * g * l * (1 - Math.cos(grad(phi0)))), einheit: "m/s", stellen: 2 },
      ],
      marken: [],
      animation: {
        dauer: ende,
        tempo: 1,
        punkt: (t) => aufKurve(punkte, t),
        szene: (t) => {
          const winkel = grad(aufKurve(punkte, t)[1]);
          const x = 100 + laengePx * Math.sin(winkel);
          const y = 12 + laengePx * Math.cos(winkel);
          return {
            breite: 200,
            hoehe: 125,
            teile: [
              { art: "linie", x1: 70, y1: 12, x2: 130, y2: 12 },
              { art: "linie", x1: 100, y1: 12, x2: 100, y2: 12 + laengePx + 8, leise: true, gestrichelt: true },
              { art: "linie", x1: 100, y1: 12, x2: x, y2: y },
              { art: "kreis", x, y, r: 7, akzent: true },
            ],
          };
        },
      },
    };
  },
  beispiel: { frage: "Wie lange dauert eine Schwingung bei $l = 1$ m und $\\varphi_0 = 20°$?", antwort: 2.02, toleranz: 0.02, einheit: "s" },
};

const feder: SimModell = {
  id: "feder",
  name: "Federpendel mit Dämpfung",
  fach: "physik",
  kurz: "Eine Masse schwingt an einer Feder. Mit Dämpfung wird die Schwingung immer kleiner – bei starker Dämpfung schwingt sie gar nicht mehr.",
  x: { name: "Zeit t", einheit: "s" },
  y: { name: "Auslenkung x", einheit: "cm" },
  parameter: [
    p("m", "Masse m", "m", "kg", 0.1, 5, 0.1, 1),
    p("k", "Federkonstante k", "k", "N/m", 1, 100, 1, 20),
    p("b", "Dämpfung b", "b", "kg/s", 0, 10, 0.05, 0.4),
    p("x0", "Startauslenkung x₀", "x₀", "cm", 1, 20, 1, 10),
  ],
  rechnen: ({ m, k, b, x0 }) => {
    const ende = 10;
    const w0 = Math.sqrt(k / m);
    const d = b / (2 * m);
    let lage: (t: number) => number;
    let art: string;
    let periode: number | null = null;
    if (Math.abs(d - w0) < 1e-6 * w0) {
      lage = (t) => x0 * Math.exp(-d * t) * (1 + d * t);
      art = "aperiodischer Grenzfall";
    } else if (d < w0) {
      const wd = Math.sqrt(w0 * w0 - d * d);
      lage = (t) => x0 * Math.exp(-d * t) * (Math.cos(wd * t) + (d / wd) * Math.sin(wd * t));
      art = d === 0 ? "ungedämpft" : "gedämpfte Schwingung";
      periode = (2 * Math.PI) / wd;
    } else {
      const s = Math.sqrt(d * d - w0 * w0);
      const r1 = -d + s;
      const r2 = -d - s;
      const A = (x0 * r2) / (r2 - r1);
      const B = (-x0 * r1) / (r2 - r1);
      lage = (t) => A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
      art = "Kriechfall (keine Schwingung)";
    }
    const punkte = reihe(0, ende, 800).map((t): Punkt => [t, lage(t)]);
    const kurven: SimKurve[] = [{ name: "Auslenkung", punkte }];
    if (periode !== null && d > 0) kurven.push({ name: "Hüllkurve", punkte: reihe(0, ende, 100).map((t): Punkt => [t, x0 * Math.exp(-d * t)]), gestrichelt: true, farbe: 1 });
    return {
      kurven,
      kennwerte: [
        { name: "Eigenfrequenz f₀", wert: w0 / (2 * Math.PI), einheit: "Hz", stellen: 3 },
        { name: "Schwingungsdauer T", wert: periode, einheit: "s", stellen: 3, text: "keine Schwingung" },
        { name: "Abklingkonstante δ", wert: d, einheit: "1/s", stellen: 3 },
        { name: "Art", wert: null, einheit: "", stellen: 0, text: art },
      ],
      marken: [],
      animation: {
        dauer: ende,
        tempo: 1,
        punkt: (t) => [t, lage(t)],
        szene: (t) => {
          const y = 70 + 2.2 * lage(t);
          const windungen = 10;
          const feder: Punkt[] = [[100, 8], [100, 16]];
          const unten = y - 12;
          for (let i = 1; i < windungen * 2; i++) feder.push([100 + (i % 2 ? -9 : 9), 16 + ((unten - 22) * i) / (windungen * 2)]);
          feder.push([100, unten - 6], [100, unten]);
          return {
            breite: 200,
            hoehe: 125,
            teile: [
              { art: "linie", x1: 60, y1: 8, x2: 140, y2: 8 },
              { art: "linie", x1: 130, y1: 70, x2: 150, y2: 70, leise: true, gestrichelt: true },
              { art: "pfad", punkte: feder },
              { art: "flaeche", punkte: [[86, unten], [114, unten], [114, unten + 24], [86, unten + 24]], akzent: true },
            ],
          };
        },
      },
    };
  },
  beispiel: { frage: "Ab welcher Dämpfung $b$ schwingt die Masse (1 kg, $k = 20$ N/m) gerade nicht mehr?", antwort: 8.94, toleranz: 0.1, einheit: "kg/s" },
};

const RHO_LUFT = 1.2;

const fall: SimModell = {
  id: "fall",
  name: "Freier Fall mit Luftwiderstand",
  fach: "physik",
  kurz: "Ein Fallschirmspringer fällt: Der Luftwiderstand wächst mit der Geschwindigkeit, bis er so groß wie die Gewichtskraft ist. Gestrichelt: der Fall ohne Luft.",
  x: { name: "Zeit t", einheit: "s" },
  y: { name: "Geschwindigkeit v", einheit: "m/s" },
  parameter: [p("m", "Masse m", "m", "kg", 0.5, 150, 0.5, 80), p("cw", "Luftwiderstandsbeiwert c_w", "c_w", "", 0.1, 1.5, 0.05, 0.8), p("A", "Querschnittsfläche A", "A", "m²", 0.05, 30, 0.05, 0.7)],
  rechnen: ({ m, cw, A }) => {
    const ende = 20;
    const vEnd = Math.sqrt((2 * m * G) / (RHO_LUFT * cw * A));
    const v = (t: number) => vEnd * Math.tanh((G * t) / vEnd);
    const s = (t: number) => ((vEnd * vEnd) / G) * Math.log(Math.cosh((G * t) / vEnd));
    const punkte = reihe(0, ende, 400).map((t): Punkt => [t, v(t)]);
    // ohne Luft nur so weit zeichnen, dass die Kurve mit Luft gut sichtbar bleibt
    const ohneBis = Math.min(ende, (1.3 * vEnd) / G);
    const t95 = (vEnd / G) * Math.atanh(0.95);
    return {
      kurven: [
        { name: "mit Luftwiderstand", punkte },
        { name: "ohne Luftwiderstand", punkte: reihe(0, ohneBis, 40).map((t): Punkt => [t, G * t]), gestrichelt: true, farbe: 1 },
      ],
      kennwerte: [
        { name: "Endgeschwindigkeit", wert: vEnd, einheit: "m/s", stellen: 1 },
        { name: "Endgeschwindigkeit", wert: vEnd * 3.6, einheit: "km/h", stellen: 0 },
        { name: "Zeit bis 95 % davon", wert: t95, einheit: "s", stellen: 1 },
        { name: "Fallweg nach 10 s", wert: s(10), einheit: "m", stellen: 0 },
      ],
      marken: t95 <= ende ? [{ x: t95, y: 0.95 * vEnd, text: "95 %" }] : [],
      animation: {
        dauer: ende,
        tempo: 2,
        punkt: (t) => [t, v(t)],
        szene: (t) => {
          const anteil = Math.min(1, s(t) / Math.max(1, s(ende)));
          const y = 14 + anteil * 96;
          return {
            breite: 200,
            hoehe: 125,
            teile: [
              { art: "linie", x1: 70, y1: 8, x2: 70, y2: 116, leise: true },
              { art: "linie", x1: 64, y1: 8, x2: 76, y2: 8, leise: true },
              { art: "linie", x1: 64, y1: 116, x2: 76, y2: 116, leise: true },
              { art: "kreis", x: 100, y, r: 7, akzent: true },
              { art: "linie", x1: 100, y1: y - 8, x2: 100, y2: y - 8 - Math.min(30, v(t) * 0.5), leise: true },
              { art: "text", x: 120, y: y + 4, text: `${zahlDe(v(t), 1)} m/s` },
            ],
          };
        },
      },
    };
  },
  beispiel: { frage: "Mit den Startwerten: Wie schnell wird der Springer höchstens?", antwort: 48.3, toleranz: 0.5, einheit: "m/s" },
};

const ebene: SimModell = {
  id: "ebene",
  name: "Schiefe Ebene mit Reibung",
  fach: "physik",
  kurz: "Ein Klotz rutscht eine schiefe Ebene hinunter. Die Hangabtriebskraft zieht ihn nach unten, die Reibung bremst. Ist der Winkel zu klein, bleibt er liegen.",
  x: { name: "Zeit t", einheit: "s" },
  y: { name: "Geschwindigkeit v", einheit: "m/s" },
  parameter: [
    p("alpha", "Neigungswinkel α", "α", "°", 0, 60, 1, 30),
    p("mu", "Reibungszahl μ", "μ", "", 0, 1, 0.01, 0.2),
    p("m", "Masse m", "m", "kg", 0.1, 20, 0.1, 2),
    p("L", "Länge der Ebene s", "s", "m", 0.5, 10, 0.5, 4),
  ],
  rechnen: ({ alpha, mu, m, L }) => {
    const a = G * (Math.sin(grad(alpha)) - mu * Math.cos(grad(alpha)));
    const rutscht = a > 1e-9;
    const T = rutscht ? Math.sqrt((2 * L) / a) : 3;
    const weg = (t: number) => (rutscht ? Math.min(L, (a / 2) * t * t) : 0);
    const punkte = reihe(0, T, 100).map((t): Punkt => [t, rutscht ? a * t : 0]);
    const fh = m * G * Math.sin(grad(alpha));
    const fn = m * G * Math.cos(grad(alpha));
    return {
      kurven: [{ name: "Geschwindigkeit", punkte }],
      kennwerte: [
        { name: "Beschleunigung a", wert: rutscht ? a : 0, einheit: "m/s²", stellen: 2 },
        { name: "Zeit bis unten", wert: rutscht ? T : null, einheit: "s", stellen: 2, text: "bleibt liegen" },
        { name: "Geschwindigkeit unten", wert: rutscht ? Math.sqrt(2 * a * L) : null, einheit: "m/s", stellen: 2, text: "bleibt liegen" },
        { name: "Hangabtriebskraft F_H", wert: fh, einheit: "N", stellen: 1 },
        { name: "Normalkraft F_N", wert: fn, einheit: "N", stellen: 1 },
        { name: "Reibungskraft F_R", wert: rutscht ? mu * fn : fh, einheit: "N", stellen: 1 },
        { name: "Grenzwinkel (rutscht ab)", wert: (Math.atan(mu) * 180) / Math.PI, einheit: "°", stellen: 1 },
      ],
      marken: [],
      animation: {
        dauer: T,
        tempo: 1,
        punkt: (t) => [Math.min(t, T), rutscht ? a * Math.min(t, T) : 0],
        szene: (t) => {
          const lang = 150;
          const w = grad(alpha);
          const unten: Punkt = [25 + lang * Math.cos(w), 115];
          const oben: Punkt = [25, 115 - lang * Math.sin(w)];
          const richtung: Punkt = [Math.cos(w), Math.sin(w)];
          const normal: Punkt = [Math.sin(w), -Math.cos(w)];
          const klotz = 18;
          const s = ((lang - klotz) * weg(t)) / L;
          const ecke = (u: number, n: number): Punkt => [oben[0] + richtung[0] * u + normal[0] * n, oben[1] + richtung[1] * u + normal[1] * n];
          return {
            breite: 200,
            hoehe: 125,
            teile: [
              { art: "linie", x1: 10, y1: 115, x2: 195, y2: 115, leise: true },
              { art: "flaeche", punkte: [oben, unten, [25, 115]] },
              { art: "flaeche", punkte: [ecke(s, 0), ecke(s + klotz, 0), ecke(s + klotz, 12), ecke(s, 12)], akzent: true },
              { art: "text", x: unten[0] - 34, y: 110, text: `${zahlDe(alpha, 0)}°` },
            ],
          };
        },
      },
    };
  },
  beispiel: { frage: "Ab welchem Winkel rutscht der Klotz bei $\\mu = 0{,}2$ los?", antwort: 11.3, toleranz: 0.7, einheit: "°" },
};

const ohm: SimModell = {
  id: "ohm",
  name: "Ohmsches Gesetz: Reihe und parallel",
  fach: "physik",
  kurz: "I = U / R: Je größer der Widerstand, desto flacher die Gerade. In Reihe addieren sich die Widerstände, parallel wird der Gesamtwiderstand kleiner.",
  x: { name: "Spannung U", einheit: "V" },
  y: { name: "Stromstärke I", einheit: "mA" },
  parameter: [p("U", "Spannung U", "U", "V", 0, 24, 0.5, 12), p("R1", "Widerstand R₁", "R₁", "Ω", 1, 500, 1, 100), p("R2", "Widerstand R₂", "R₂", "Ω", 1, 500, 1, 220)],
  rechnen: ({ U, R1, R2 }) => {
    const reihe2 = R1 + R2;
    const par = (R1 * R2) / (R1 + R2);
    const gerade = (R: number): Punkt[] => [
      [0, 0],
      [24, (24 / R) * 1000],
    ];
    const mA = (R: number) => (U / R) * 1000;
    return {
      kurven: [
        { name: "nur R₁", punkte: gerade(R1), farbe: 2 },
        { name: "nur R₂", punkte: gerade(R2), farbe: 3 },
        { name: "Reihe R₁ + R₂", punkte: gerade(reihe2), farbe: 0 },
        { name: "parallel R₁ ∥ R₂", punkte: gerade(par), farbe: 1 },
      ],
      kennwerte: [
        { name: "Gesamtwiderstand Reihe", wert: reihe2, einheit: "Ω", stellen: 0 },
        { name: "Gesamtwiderstand parallel", wert: par, einheit: "Ω", stellen: 1 },
        { name: "Strom in Reihe", wert: mA(reihe2), einheit: "mA", stellen: 1 },
        { name: "Strom parallel (gesamt)", wert: mA(par), einheit: "mA", stellen: 1 },
        { name: "Spannung an R₁ (Reihe)", wert: (U * R1) / reihe2, einheit: "V", stellen: 2 },
        { name: "Leistung parallel", wert: (U * U) / par, einheit: "W", stellen: 2 },
      ],
      marken: [
        { x: U, y: mA(reihe2), text: "Reihe" },
        { x: U, y: mA(par), text: "parallel" },
      ],
    };
  },
  beispiel: { frage: "Wie groß ist der Gesamtwiderstand, wenn $R_1 = R_2 = 100\\,\\Omega$ parallel geschaltet sind?", antwort: 50, toleranz: 0.5, einheit: "Ω" },
};

/* ------------------------------ Mathematik ------------------------------ */

const wachstum: SimModell = {
  id: "wachstum",
  name: "Exponentielles Wachstum und Zerfall",
  fach: "mathematik",
  kurz: "N(t) = N₀ · aᵗ mit a = 1 + p/100. Ist p negativ, nimmt die Menge ab (Zerfall) – nach jeder Halbwertszeit ist nur mehr die Hälfte da.",
  x: { name: "Zeit t", einheit: "Jahre" },
  y: { name: "Menge N", einheit: "" },
  parameter: [p("N0", "Anfangswert N₀", "N₀", "", 1, 1000, 1, 100), p("p", "Änderung pro Jahr p", "p", "%", -50, 50, 0.5, -10), p("T", "Zeitraum", "t", "Jahre", 1, 100, 1, 30)],
  rechnen: ({ N0, p: proz, T }) => {
    const a = 1 + proz / 100;
    const N = (t: number) => N0 * a ** t;
    const punkte = reihe(0, T, 300).map((t): Punkt => [t, N(t)]);
    const halb = proz < 0 ? Math.log(0.5) / Math.log(a) : null;
    const doppelt = proz > 0 ? Math.log(2) / Math.log(a) : null;
    const marken: SimMarke[] = [];
    if (halb !== null && halb <= T) marken.push({ x: halb, y: N0 / 2, text: "Hälfte" });
    if (doppelt !== null && doppelt <= T) marken.push({ x: doppelt, y: 2 * N0, text: "doppelt" });
    return {
      kurven: [{ name: "N(t)", punkte }],
      kennwerte: [
        { name: "Wachstumsfaktor a", wert: a, einheit: "", stellen: 4 },
        { name: "Halbwertszeit", wert: halb, einheit: "Jahre", stellen: 2, text: "– (kein Zerfall)" },
        { name: "Verdopplungszeit", wert: doppelt, einheit: "Jahre", stellen: 2, text: "– (kein Wachstum)" },
        { name: "Wert am Ende N(t)", wert: N(T), einheit: "", stellen: 2 },
      ],
      marken,
    };
  },
  beispiel: { frage: "Nach wie vielen Jahren ist bei $p = -10\\,\\%$ nur mehr die Hälfte da?", antwort: 6.58, toleranz: 0.05, einheit: "Jahre" },
};

/* ------------------------------ Wirtschaft ------------------------------ */

const zinseszins: SimModell = {
  id: "zinseszins",
  name: "Zinseszins mit Sparrate",
  fach: "wirtschaft",
  kurz: "Startkapital und jeden Monat eine Sparrate – die Zinsen bringen selbst wieder Zinsen. Gestrichelt: nur das, was du einzahlst. (Monatlich verzinst mit dem passenden Monatszinssatz, ohne KESt.)",
  x: { name: "Zeit", einheit: "Jahre" },
  y: { name: "Kapital", einheit: "€" },
  parameter: [p("K0", "Startkapital K₀", "K₀", "€", 0, 20000, 100, 1000), p("rate", "Sparrate pro Monat", "R", "€", 0, 1000, 10, 100), p("p", "Zinssatz pro Jahr", "p", "%", 0, 12, 0.1, 3), p("n", "Laufzeit", "n", "Jahre", 1, 50, 1, 20)],
  rechnen: ({ K0, rate, p: proz, n }) => {
    const im = (1 + proz / 100) ** (1 / 12) - 1;
    const monate = Math.round(n * 12);
    let K = K0;
    const konto: Punkt[] = [[0, K0]];
    const ein: Punkt[] = [[0, K0]];
    for (let i = 1; i <= monate; i++) {
      K = K * (1 + im) + rate;
      konto.push([i / 12, K]);
      ein.push([i / 12, K0 + rate * i]);
    }
    const eingezahlt = K0 + rate * monate;
    return {
      kurven: [
        { name: "Kontostand", punkte: konto },
        { name: "eingezahlt", punkte: ein, gestrichelt: true, farbe: 1 },
      ],
      kennwerte: [
        { name: "Endkapital", wert: K, einheit: "€", stellen: 2 },
        { name: "eingezahlt", wert: eingezahlt, einheit: "€", stellen: 2 },
        { name: "Zinsen gesamt", wert: K - eingezahlt, einheit: "€", stellen: 2 },
        { name: "Anteil der Zinsen", wert: K > 0 ? ((K - eingezahlt) / K) * 100 : 0, einheit: "%", stellen: 1 },
      ],
      marken: [],
    };
  },
  beispiel: { frage: "Mit den Startwerten: Wie viel Zinsen bekommst du insgesamt (auf ganze Euro)?", antwort: 9492, toleranz: 5, einheit: "€" },
};

const kredit: SimModell = {
  id: "kredit",
  name: "Kredit mit Annuität",
  fach: "wirtschaft",
  kurz: "Ein Kredit wird mit gleich hohen Monatsraten (Annuität) zurückgezahlt. Am Anfang ist der Zinsanteil groß, deshalb sinkt die Restschuld zuerst langsam.",
  x: { name: "Zeit", einheit: "Jahre" },
  y: { name: "Betrag", einheit: "€" },
  parameter: [p("K", "Kreditbetrag", "K", "€", 1000, 500000, 1000, 200000), p("p", "Zinssatz pro Jahr", "p", "%", 0, 12, 0.05, 4), p("n", "Laufzeit", "n", "Jahre", 1, 40, 1, 25)],
  rechnen: ({ K, p: proz, n }) => {
    const i = proz / 100 / 12;
    const N = Math.round(n * 12);
    const A = i > 0 ? (K * i) / (1 - (1 + i) ** -N) : K / N;
    let R = K;
    let zinsen = 0;
    const rest: Punkt[] = [[0, K]];
    const zins: Punkt[] = [[0, 0]];
    let halb = K;
    for (let k = 1; k <= N; k++) {
      const z = R * i;
      zinsen += z;
      R = Math.max(0, R + z - A);
      rest.push([k / 12, R]);
      zins.push([k / 12, zinsen]);
      if (k === Math.round(N / 2)) halb = R;
    }
    return {
      kurven: [
        { name: "Restschuld", punkte: rest },
        { name: "bezahlte Zinsen (summiert)", punkte: zins, gestrichelt: true, farbe: 1 },
      ],
      kennwerte: [
        { name: "Monatsrate", wert: A, einheit: "€", stellen: 2 },
        { name: "Gesamt zurückgezahlt", wert: A * N, einheit: "€", stellen: 2 },
        { name: "Zinsen gesamt", wert: A * N - K, einheit: "€", stellen: 2 },
        { name: "Restschuld nach halber Laufzeit", wert: halb, einheit: "€", stellen: 2 },
      ],
      marken: [{ x: N / 24, y: halb, text: "halbe Laufzeit" }],
    };
  },
  beispiel: { frage: "Mit den Startwerten: Wie hoch ist die Monatsrate (auf Cent genau)?", antwort: 1055.67, toleranz: 0.05, einheit: "€" },
};

export const SIM_MODELLE: SimModell[] = [wurf, pendel, feder, fall, ebene, ohm, wachstum, zinseszins, kredit];
export const SIM_MODELL_IDS = SIM_MODELLE.map((m) => m.id);

export function simModell(id: string): SimModell | null {
  return SIM_MODELLE.find((m) => m.id === id) ?? null;
}

/** Startwerte des Modells, überschrieben mit `start` (auf min/max und den Schritt gebracht; Unbekanntes fällt weg) */
export function simStartwerte(m: SimModell, start?: Record<string, number> | null): SimWerte {
  return Object.fromEntries(m.parameter.map((q) => [q.name, simWertSauber(q, start?.[q.name] ?? q.start)]));
}

/** Wert in die Grenzen des Reglers bringen (und auf den Schritt runden, damit der Regler ihn genau zeigt) */
export function simWertSauber(q: SimParameter, wert: number): number {
  if (!Number.isFinite(wert)) return q.start;
  const w = Math.min(q.max, Math.max(q.min, wert));
  const n = Math.round((w - q.min) / q.schritt);
  const gerundet = q.min + n * q.schritt;
  // Kommastellen des Schritts behalten (0,1 + 0,2 = 0,30000000000000004)
  const stellen = Math.min(6, (String(q.schritt).split(".")[1] ?? "").length + (String(q.min).split(".")[1] ?? "").length);
  return Math.min(q.max, Number(gerundet.toFixed(stellen)));
}

/* ------------------------------ Zahlen auf Deutsch ------------------------------ */

/** 1234.5 → „1.234,50“ (stellen Nachkommastellen, Tausenderpunkte ab 1.000, echtes Minus) */
export function zahlDe(n: number, stellen = 2): string {
  if (!Number.isFinite(n)) return "–";
  const fest = Math.abs(n).toFixed(stellen);
  const [ganz, nach] = fest.split(".");
  const gruppen = ganz.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const null_ = Number(fest) === 0;
  return `${n < 0 && !null_ ? "−" : ""}${gruppen}${nach ? `,${nach}` : ""}`;
}

/** Wert eines Reglers für Texte: so viele Stellen wie der Schritt („0,25“, „45“, „1.000“) */
export function parameterText(q: SimParameter, wert: number): string {
  const stellen = Math.min(4, (String(q.schritt).split(".")[1] ?? "").length);
  return zahlDe(wert, Math.abs(wert - Math.round(wert)) < 1e-9 ? 0 : stellen);
}

/** Kennwert als Text („22,94 m“, „keine Schwingung“) */
export function kennwertText(k: SimKennwert): string {
  if (k.wert === null || !Number.isFinite(k.wert)) return k.text ?? "–";
  const e = k.einheit ? (k.einheit === "°" ? k.einheit : ` ${k.einheit}`) : "";
  return `${zahlDe(k.wert, k.stellen)}${e}`;
}

/** Zahl aus einer Eingabe: Komma oder Punkt, Tausenderpunkte, Einheit/°/%/€ dürfen dabei sein; null = keine Zahl */
export function simZahlLesen(text: string, einheit = ""): number | null {
  let t = text.trim().replace(/[\s  ]/g, "");
  const e = einheit.replace(/\s/g, "");
  if (e && t.toLowerCase().endsWith(e.toLowerCase())) t = t.slice(0, -e.length);
  t = t.replace(/[°%€]/g, "").replace(/[−–]/g, "-");
  if (!t) return null;
  if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, "").replace(",", ".");
  else if (t.includes(",")) t = t.replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Stimmt die Antwort auf die Ablese-Frage? */
export function simAntwortStimmt(f: { antwort: number; toleranz: number; einheit: string }, eingabe: string): boolean {
  const n = simZahlLesen(eingabe, f.einheit);
  return n !== null && Math.abs(n - f.antwort) <= Math.max(f.toleranz, Math.abs(f.antwort) * 1e-9) + 1e-9;
}

/** Lösung der Ablese-Frage als Text („45 °“, „1.055,67 € (± 0,05)“) */
export function simLoesungText(f: { antwort: number; toleranz: number; einheit: string }): string {
  const stellen = Math.min(6, Math.max((String(f.antwort).split(".")[1] ?? "").length, (String(f.toleranz).split(".")[1] ?? "").length));
  const e = f.einheit.trim() ? (f.einheit.trim() === "°" ? "°" : ` ${f.einheit.trim()}`) : "";
  return `${zahlDe(f.antwort, stellen)}${e}${f.toleranz > 0 ? ` (± ${zahlDe(f.toleranz, stellen)})` : ""}`;
}

/* ------------------------------ Achsen ------------------------------ */

/** schöne Schrittweite (1, 2, 5, 10 …), so dass etwa `ziel` Striche entstehen */
export function achsenSchritt(spanne: number, ziel = 6): number {
  if (!(spanne > 0)) return 1;
  const roh = spanne / ziel;
  const p10 = 10 ** Math.floor(Math.log10(roh));
  return [1, 2, 5, 10].map((f) => f * p10).find((x) => x >= roh) ?? roh;
}

/** Bereich für eine Achse: Anfang bei 0, wenn alles positiv ist, auf schöne Werte gerundet */
export function achsenBereich(min: number, max: number, ziel = 6): { min: number; max: number; schritt: number } {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1, schritt: 0.2 };
  let lo = Math.min(min, 0);
  let hi = Math.max(max, 0);
  if (hi - lo < 1e-9) {
    hi = lo + 1;
  }
  const schritt = achsenSchritt(hi - lo, ziel);
  lo = Math.floor(lo / schritt + 1e-9) * schritt;
  hi = Math.ceil(hi / schritt - 1e-9) * schritt;
  if (hi <= lo) hi = lo + schritt;
  return { min: lo, max: hi, schritt };
}
