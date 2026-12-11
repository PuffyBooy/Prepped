import { bewegungAn } from "./bewegung";
import { istSprache } from "@/lib/sprache";
import { TEXTE } from "./texte";

/**
 * Idee 2 „Abhak-Moment“: die Feier beim LETZTEN Haken einer Liste (nie bei jedem Haken).
 * Limetten-Kästchen fliegen vom Element weg, dazu ein kurzes, wechselndes Wort. Nur mit Bewegung
 * (components/wow/bewegung.ts); sonst passiert nichts – der Text der Liste sagt dann selbst „Alles abgehakt“.
 */
// Wörter: ./texte.ts (worte), in der Sprache der Seite (<html lang>, app/layout.tsx)
function worte(): string[] {
  const lang = document.documentElement.lang;
  return TEXTE[istSprache(lang) ? lang : "de"].worte;
}

export function feiern(el: Element | null, wort?: string) {
  if (!el || !bewegungAn()) return;
  const r = el.getBoundingClientRect();
  const x = r.left + Math.min(r.width / 2, 160);
  const y = r.top + r.height / 2;

  const funken = document.createElement("div");
  funken.className = "wow-funken";
  funken.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 14; i++) {
    const w = (i / 14) * Math.PI * 2;
    const weite = 60 + Math.random() * 70;
    const f = document.createElement("i");
    f.style.cssText = `--x:${x}px;--y:${y}px;--dx:${Math.cos(w) * weite}px;--dy:${Math.sin(w) * weite}px;--dr:${Math.round(Math.random() * 360)}deg`;
    funken.appendChild(f);
  }
  document.body.appendChild(funken);
  setTimeout(() => funken.remove(), 1000);

  const lob = document.createElement("div");
  lob.className = "wow-lob";
  lob.setAttribute("aria-hidden", "true");
  const WORTE = worte();
  let nr = 0;
  try {
    nr = Number(sessionStorage.getItem("wow-lob") ?? "0");
    sessionStorage.setItem("wow-lob", String(nr + 1));
  } catch {
    nr = Math.floor(Math.random() * WORTE.length);
  }
  lob.textContent = wort ?? WORTE[nr % WORTE.length];
  lob.style.left = `${Math.min(Math.max(x, 110), window.innerWidth - 110)}px`;
  lob.style.top = `${Math.max(y - 10, 70)}px`;
  document.body.appendChild(lob);
  setTimeout(() => lob.remove(), 1750);
  try {
    navigator.vibrate?.(12);
  } catch {
    /* kein Vibrieren (iPhone, Desktop) – egal */
  }
}

/**
 * Hilfe für Listen: aufrufen, NACHDEM die Person einen Punkt abgehakt hat.
 * Feiert nur, wenn dadurch jetzt alles erledigt ist (nicht beim Laden, nicht beim Zurückhaken).
 */
export function feiernWennFertig(el: Element | null, erledigtNachher: number, gesamt: number, wort?: string) {
  if (gesamt > 0 && erledigtNachher === gesamt) feiern(el, wort);
}

/**
 * Der kleine Moment bei JEDEM Haken: die Zeile bekommt kurz .wow-frisch (Strich durch die Zeile, Kästchen federt,
 * siehe wow.css). Nur nach einem echten Klick aufrufen, nie beim Laden. Ohne Bewegung passiert nichts.
 */
export function abhakMoment(zeile: Element | null) {
  if (!zeile || !bewegungAn()) return;
  // erst nach dem nächsten Bild: React rendert die Zeile nach dem Klick neu (className „erledigt“ o. Ä.) und würde
  // eine sofort gesetzte Klasse wieder überschreiben
  requestAnimationFrame(() => {
    zeile.classList.remove("wow-frisch");
    void (zeile as HTMLElement).offsetWidth;
    zeile.classList.add("wow-frisch");
    setTimeout(() => zeile.classList.remove("wow-frisch"), 750);
  });
}
