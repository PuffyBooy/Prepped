/**
 * Vorlesen mit der Sprachausgabe des Geräts (speechSynthesis) – nichts geht an einen fremden Dienst.
 * Gebraucht von „🔊 Vorlesen“ auf Lernseiten (components/Vorlesen.tsx) und im Tutor (Frage vorlesen, „🔊 anhören“).
 */

/** Formeln und Markdown so umschreiben, dass die Sprachausgabe sie halbwegs sinnvoll liest */
export function sprechbar(text: string) {
  return text
    .replace(/\[\[[\s\S]*?\]\]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1 durch $2")
    .replace(/\\sqrt\{([^{}]*)\}/g, "Wurzel aus $1")
    .replace(/\^\{?2\}?/g, " hoch 2")
    .replace(/\^\{?3\}?/g, " hoch 3")
    .replace(/\^\{([^{}]*)\}/g, " hoch $1")
    .replace(/\\cdot|\\times/g, " mal ")
    .replace(/\\int/g, "Integral ")
    .replace(/\\(pi|alpha|beta|gamma|Delta|delta)/g, " $1 ")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}$\\*#_|`>]/g, " ")
    .replace(/\s*=\s*/g, " gleich ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** In Stücke an Satzgrenzen teilen (manche Browser brechen lange Texte sonst ab) */
export function stuecke(text: string) {
  const saetze = text.split(/(?<=[.!?:])\s+|\n+/).filter((s) => s.trim());
  const aus: string[] = [];
  let akt = "";
  for (const s of saetze) {
    if ((akt + " " + s).length > 220 && akt) {
      aus.push(akt);
      akt = s;
    } else akt = akt ? `${akt} ${s}` : s;
  }
  if (akt) aus.push(akt);
  return aus;
}

export function vorlesenMoeglich() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

/** Deutsche Stimme des Geräts (österreichisch, wenn es eine gibt) */
export function deutscheStimme() {
  const stimmen = window.speechSynthesis.getVoices();
  return stimmen.find((v) => v.lang === "de-AT") ?? stimmen.find((v) => v.lang.startsWith("de"));
}

/** Wer gerade vorliest: wird beim nächsten Vorlesen oder Stoppen benachrichtigt (damit nur ein 🔊-Knopf „läuft“) */
let laufend: { ende: () => void } | null = null;

/**
 * Text vorlesen (Formeln vorher sprechbar machen). `ende` kommt, wenn fertig, gestoppt oder etwas anderes vorgelesen wird.
 * Gibt false zurück, wenn das Gerät nicht vorlesen kann.
 */
export function vorlesen(text: string, ende?: () => void, tempo = 1): boolean {
  if (!vorlesenMoeglich()) return false;
  vorlesenStoppen();
  const teile = stuecke(sprechbar(text));
  if (!teile.length) return false;
  const ich = { ende: () => ende?.() };
  laufend = ich;
  let pos = 0;
  const weiter = () => {
    if (laufend !== ich) return;
    if (pos >= teile.length) {
      laufend = null;
      ich.ende();
      return;
    }
    const u = new SpeechSynthesisUtterance(teile[pos]);
    u.lang = "de-AT";
    const v = deutscheStimme();
    if (v) u.voice = v;
    u.rate = tempo;
    u.onend = () => {
      pos++;
      weiter();
    };
    u.onerror = () => {
      if (laufend === ich) laufend = null;
      ich.ende();
    };
    window.speechSynthesis.speak(u);
  };
  weiter();
  return true;
}

export function vorlesenStoppen() {
  const war = laufend;
  laufend = null;
  if (vorlesenMoeglich()) window.speechSynthesis.cancel();
  war?.ende();
}

/**
 * iOS/Safari lassen Vorlesen erst nach einem Tipp zu: einmal in einem Klick aufrufen, dann geht späteres Vorlesen
 * (z. B. wenn die nächste Frage ankommt) auch ohne Tipp.
 */
export function vorlesenFreischalten() {
  if (!vorlesenMoeglich()) return;
  try {
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {}
}

/**
 * Etappe 11 (Vokabeltrainer): ein Wort oder eine Verbform in der Fremdsprache vorlesen – mit einer Stimme dieser Sprache
 * (z. B. „es-ES“), wenn das Gerät eine hat; sonst entscheidet das Gerät anhand von lang. false = Gerät kann nicht vorlesen.
 */
export function wortVorlesen(text: string, lang: string, tempo = 0.9): boolean {
  if (!vorlesenMoeglich() || !text.trim()) return false;
  vorlesenStoppen();
  const u = new SpeechSynthesisUtterance(text.trim());
  u.lang = lang;
  const stimmen = window.speechSynthesis.getVoices();
  const basis = lang.split("-")[0];
  const v = stimmen.find((s) => s.lang === lang) ?? stimmen.find((s) => s.lang.startsWith(basis));
  if (v) u.voice = v;
  u.rate = tempo;
  window.speechSynthesis.speak(u);
  return true;
}
