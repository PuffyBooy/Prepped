/**
 * Etappe 15 (Schalter „baukasten_modi“): die EINE Liste der Funktionen, die später zu Plus gehören sollen und darum ein
 * kleines Abzeichen „Plus“ tragen (components/PlusAbzeichen.tsx → PlusMarke). Gesperrt wird hier nichts und es gibt kein
 * Bezahlen: Während der Startphase (Admin → Pläne, Vorgabe bis 31.8.2027, lib/plaene.ts startphaseStand) ist alles frei,
 * das Abzeichen zeigt dann „Plus · gerade gratis“. Plus selbst gibt es weiter nur per Einlösecode.
 * Ohne Server-Code: geht in Server- und Browser-Komponenten.
 */

export const PLUS_FUNKTIONEN = {
  baukasten_lernseite: {
    name: "Lernseite mit KI bauen",
    text: "Die KI macht aus deinem Text oder Thema eine ganze Lernseite.",
  },
  baukasten_ki: {
    name: "KI im Baukasten",
    text: "Blöcke verbessern, einfacher erklären, Übungen daraus erzeugen.",
  },
  tutor_foto: {
    name: "Fotos im Tutor",
    text: "Schick dem Tutor ein Foto von Heft, Arbeitsblatt oder Tafel.",
  },
  tutor_muendlich: {
    name: "Mündlich mit dem Tutor",
    text: "Sprich mit dem Tutor und lass dich mündlich prüfen.",
  },
  ki_uebungen: {
    name: "Eigene Übungen mit KI",
    text: "Übungen, Lernkarten und Zusammenfassungen zu deinem Stoff.",
  },
  probetest: {
    name: "Probetests",
    text: "Teste dich wie bei einer echten Schularbeit.",
  },
  podcast: {
    name: "Podcasts und Hörfassung",
    text: "Hör dir den Stoff als Podcast an.",
  },
} as const;
export type PlusFunktion = keyof typeof PLUS_FUNKTIONEN;

/** Was der Browser über die Startphase wissen muss (aus lib/plaene.ts startphaseStand) */
export type PlusPhase = { gratis: boolean; bis: string | null };

/** Text im Abzeichen: in der Startphase „Plus · gerade gratis“, sonst „Plus“ */
export function plusMarkeText(phase: PlusPhase) {
  return phase.gratis ? "Plus · gerade gratis" : "Plus";
}

/** Tooltip: Name der Funktion und bis wann sie gratis ist */
export function plusMarkeTitel(f: PlusFunktion, phase: PlusPhase) {
  const name = PLUS_FUNKTIONEN[f].name;
  if (!phase.gratis) return `${name} – gehört zu Plus (Plus gibt es per Code unter Konto → Schule & Klassen)`;
  if (!phase.bis) return `${name} – später Plus, in der Startphase gratis`;
  const [j, m, t] = phase.bis.split("-").map(Number);
  return `${name} – später Plus, gratis bis ${t}.${m}.${j}`;
}
