"use client";
import { useMemo } from "react";
import { TourAblauf, type Schritt } from "@/components/Tour";
import { hinweisGesehen } from "@/app/tour/aktionen";

/**
 * Kurz-Touren: beim ersten Besuch einer Seite ein bis drei Hinweise (nur neue Accounts, je Seite einmal).
 * Ob sie gezeigt wird, entscheidet der Server (lib/start.ts hinweisOffen); hier stehen nur die Texte.
 */
export const SEITEN_TOUREN = {
  tutor: [
    { titel: "Deine Gespräche", text: "Links stehen deine bisherigen Gespräche – „+ Neues Gespräch“ startet frisch.", ziele: [{ sel: ".tutor-seite-liste" }] },
    { titel: "Fach wählen", text: "Wähl ein Fach, dann sucht der Tutor nur dort und antwortet genauer.", ziele: [{ sel: "#tutor-fach" }] },
    { titel: "Fragen oder Schnellstart", text: "Tipp unten deine Frage ein – mit 📷 auch ein Foto aus dem Heft. Oder starte mit „Mündlich prüfen“ bzw. „Übungsfragen“.", ziele: [{ sel: ".tutor-schnell" }, { sel: ".tutor-eingabe" }] },
  ],
  thema: [
    { titel: "Die Bereiche", text: "Jedes Thema hat Bereiche: kompletter Stoff, Lernkarten, Übungen, Probetest. Fang mit dem Stoff an.", ziele: [{ sel: "main .kacheln" }] },
    { titel: "Selbst üben", text: "Lass dir Übungen zu genau diesem Thema bauen – oder erklär es Mia und schau, was noch fehlt.", ziele: [{ sel: 'main a[href^="/uebungen/neu"]' }] },
  ],
  abgabe: [
    { titel: "Abhaken", text: "Tipp auf jedes Beispiel, das du gerechnet hast – es wird sofort gespeichert. Das „?“ schickt eine Frage zu dem Beispiel an deine Lehrkraft.", ziele: [{ sel: ".beispiel-raster" }] },
    { titel: "Dein Stand", text: "Hier siehst du, wie viele schon erledigt sind und wie viele nötig sind (der Strich).", ziele: [{ sel: ".stand-karte" }] },
  ],
  fehlerheft: [
    { titel: "Dein Fehlerheft", text: "Was du in Übungen falsch hattest, landet hier automatisch. Übst du es nochmal richtig, ist es erledigt.", ziele: [{ sel: "main h1" }] },
  ],
  kurs: [
    { titel: "Alles zum Kurs", text: "Über diese Leiste springst du zu Mitteilungen, Stoff, Abgaben, Prüfungen und Schüler:innen.", ziele: [{ sel: ".sprung-nav" }] },
    { titel: "Was gerade dran ist", text: "Hak hier die Themen an, die gerade dran sind – genau die sehen die Schüler:innen oben unter „Im Unterricht“.", ziele: [{ sel: "#stoff" }] },
    { titel: "Schüler:innen dazuholen", text: "Code zeigen, Link verschicken oder Accounts selbst anlegen.", ziele: [{ sel: "#schueler" }] },
  ],
  editor: [
    { titel: "Bausteine", text: "Hier fügst du Bausteine ein – Text, Merke-Kasten, Quiz, Lückentext, Rechnen mit Zufallszahlen und mehr.", ziele: [{ sel: ".bk-einfuegen" }] },
    { titel: "Speichern und freigeben", text: "Speichern nicht vergessen. Erst wenn „freigegeben“ angehakt ist, sehen die Schüler:innen die Seite.", ziele: [{ sel: ".bk-leiste" }] },
    { titel: "Vorschau", text: "Rechts siehst du die Seite so, wie sie bei den Schüler:innen aussieht.", ziele: [{ sel: ".bk-vorschau" }] },
  ],
} satisfies Record<string, Schritt[]>;

export type SeitenTourId = keyof typeof SEITEN_TOUREN;

export default function SeitenTour({ id }: { id: SeitenTourId }) {
  const liste = useMemo(() => SEITEN_TOUREN[id], [id]);
  return <TourAblauf liste={liste} onEnde={() => void hinweisGesehen(id).catch(() => {})} />;
}
