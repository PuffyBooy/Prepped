"use client";
import { useMemo } from "react";
import { TourAblauf, type Schritt } from "@/components/Tour";
import { hinweisGesehen } from "@/app/tour/aktionen";
import { useSprache } from "@/components/SprachKontext";
import { SEITEN_TOUREN_EN, TOUR_TEXTE } from "@/components/tour-texte";

/**
 * Kurz-Touren: beim ersten Besuch einer Seite ein bis drei Hinweise (nur neue Accounts, je Seite einmal).
 * Ob sie gezeigt wird, entscheidet der Server (lib/start.ts hinweisOffen); hier stehen nur die Texte.
 */
export const SEITEN_TOUREN = {
  tutor: [
    { titel: "Deine Gespräche", text: "Links stehen deine bisherigen Gespräche – „+ Neues Gespräch“ startet frisch.", ziele: [{ sel: ".tutor-seite-liste" }] },
    {
      titel: "Fach wählen",
      text: "Wähl ein Fach, dann sucht der Tutor nur dort und antwortet genauer. Brauchst du etwas Aktuelles oder Quellen, sucht er selbst im Internet und zeigt dir die Quellen.",
      ziele: [{ sel: "#tutor-fach" }],
    },
    { titel: "Fragen oder Schnellstart", text: "Tipp unten deine Frage ein – mit 📷 auch ein Foto aus dem Heft. Oder tipp auf eine Kachel, z. B. „Mündlich prüfen“ oder „Übungsfragen“.", ziele: [{ sel: ".tutor-schnell" }, { sel: ".tutor-eingabe" }] },
  ],
  thema: [
    { titel: "Die Bereiche", text: "Jedes Thema hat Bereiche: kompletter Stoff, Lernkarten, Übungen, Probetest. Fang mit dem Stoff an.", ziele: [{ sel: "main .kacheln" }] },
    { titel: "Selbst üben", text: "Lass dir Übungen zu genau diesem Thema bauen – oder erklär es der KI und schau, was noch fehlt.", ziele: [{ sel: 'main a[href^="/uebungen/neu"]' }] },
  ],
  abgabe: [
    { titel: "Abhaken", text: "Tipp auf jedes Beispiel, das du gerechnet hast – es wird sofort gespeichert. Das „?“ schickt eine Frage zu dem Beispiel an deine Lehrkraft.", ziele: [{ sel: ".beispiel-raster" }] },
    {
      titel: "Bonus-Beispiele",
      text: "Die goldenen Beispiele sind freiwillig. Schaffst du alle einer Stufe, gibt's das Plus – deine Lehrkraft sieht es in ihrer Tabelle.",
      ziele: [{ sel: ".bonus-stufe" }, { sel: ".beispiel-kachel.bonus" }],
      optional: true,
    },
    { titel: "Dein Stand", text: "Hier siehst du, wie viele schon erledigt sind und wie viele nötig sind (der Strich).", ziele: [{ sel: ".stand-karte" }] },
  ],
  fehlerheft: [
    { titel: "Dein Fehlerheft", text: "Was du in Übungen falsch hattest, landet hier automatisch. Übst du es nochmal richtig, ist es erledigt.", ziele: [{ sel: "main h1" }] },
    {
      titel: "Deine typischen Fehler",
      text: "Prepped erkennt, welche Art Fehler bei dir öfter vorkommt – mit einem Tipp dazu und einem Übungsset genau dagegen.",
      ziele: [{ sel: "#typisch" }],
      optional: true,
    },
    {
      titel: "Probe-Schularbeit",
      text: "Aus deinen Fehlern baut die KI eine Probe-Schularbeit mit neuen Aufgaben – am besten im Prüfungsmodus mit Uhr.",
      ziele: [{ sel: "#probe" }],
      optional: true,
    },
  ],
  kurs: [
    { titel: "Alles zum Kurs", text: "Über diese Leiste springst du zu Mitteilungen, Stoff, Abgaben, Prüfungen und Schüler:innen.", ziele: [{ sel: ".sprung-nav" }] },
    { titel: "Was gerade dran ist", text: "Hak hier die Themen an, die gerade dran sind – genau die sehen die Schüler:innen oben unter „Im Unterricht“.", ziele: [{ sel: "#stoff" }] },
    { titel: "Schüler:innen dazuholen", text: "Code zeigen, Link verschicken oder Accounts selbst anlegen.", ziele: [{ sel: "#schueler" }] },
  ],
  editor: [
    {
      titel: "Bausteine",
      text: "Hier fügst du Bausteine ein – Text, Merke-Kasten, Quiz, Lückentext, Rechnen mit Zufallszahlen, Funktionen mit Schiebereglern, Schreibaufgaben mit KI-Korrektur und mehr. Bei Aufgaben kannst du Tipps in Stufen hinterlegen.",
      ziele: [{ sel: ".bk-einfuegen" }],
    },
    { titel: "Speichern und freigeben", text: "Speichern nicht vergessen. Erst wenn „freigegeben“ angehakt ist, sehen die Schüler:innen die Seite.", ziele: [{ sel: ".bk-leiste" }] },
    { titel: "Vorschau", text: "Rechts siehst du die Seite so, wie sie bei den Schüler:innen aussieht.", ziele: [{ sel: ".bk-vorschau" }] },
    {
      titel: "Hörfassung",
      text: "Die Seite zum Anhören – als Gespräch mit zwei Stimmen. Du kannst sie schon vor der Freigabe probehören und neu erstellen lassen.",
      ziele: [{ sel: "main .podcast" }],
      optional: true,
    },
  ],
  stoffthema: [
    {
      titel: "Neue Seite mit KI",
      text: "Wähl Material aus oder füg den Stoff als Text ein, dazu auf Wunsch ein paar Worte an die KI. Genau eine Art (z. B. offizielle Matura-Aufgaben) baust du unter „Nur eine bestimmte Art bauen …“.",
      ziele: [{ sel: "#ki-text" }, { sel: "#neu" }],
    },
    {
      titel: "KI schlägt vor",
      text: "Die KI schlägt vor, welche Seiten sie baut – Zusammenfassung, Übungen, Lernkarten … Du hakst an, was du willst, antwortest ihr bei Bedarf und baust. Alles bleibt Entwurf, bis du es freigibst.",
      ziele: [{ sel: "#ki-vorschlagen" }],
      optional: true,
    },
    { titel: "Material", text: "PDFs, Fotos, Word-Dateien, Links und Videos – daraus baut die KI deine Seiten.", ziele: [{ sel: "#material > header" }, { sel: "#material" }] },
  ],
  // Baukasten-Editor (/baukasten/<seite>), erstes Öffnen – nur nach der Einführung (app/baukasten/[seite]/page.tsx)
  baukasten: [
    { titel: "Links: Bausteine", text: "Antippen oder auf die Seite ziehen. Mit / geht's auch über die Tastatur.", ziele: [{ sel: ".bkx-palette" }], symbol: "stoff" },
    { titel: "Rechts änderst du, was du angeklickt hast", text: "Klick auf der Seite einen Baustein an – rechts stehen dann seine Felder und die KI-Hilfe.", ziele: [{ sel: ".bkx-eigenschaften" }], symbol: "stift" },
    {
      titel: "Fertig? Veröffentlichen.",
      text: "Bis dahin ist die Seite ein Entwurf. Deine Klasse sieht sie, sobald das Thema ihrem Kurs gegeben ist.",
      ziele: [{ sel: "[data-veroeffentlichen]" }],
      symbol: "haken",
    },
  ],
  matura: [
    { titel: "Fach wählen", text: "Mathematik (AHS oder BHS), Deutsch, Englisch, weitere Sprachen, Latein oder die mündliche Matura.", ziele: [{ sel: ".matura-faecher" }] },
    {
      titel: "Teil, Bereich, Niveau",
      text: "Wie bei der echten Matura: welcher Prüfungsteil, welcher Inhaltsbereich bzw. welches Sprachniveau. Die KI baut jedes Mal neue Aufgaben in den offiziellen Formaten.",
      ziele: [{ sel: "main .formular-raster" }],
      optional: true,
    },
    { titel: "Echte Aufgaben", text: "Die echten Klausuren mit Lösungen gibt's beim Bildungsministerium. Deine Lehrkraft kann sie in Prepped auch interaktiv machen.", ziele: [{ sel: 'main a[href^="https://www.matura.gv.at"]' }] },
  ],
  // Startet nicht von selbst, sondern über „Neu hier? Kurz zeigen“ (components/SeitenHinweis.tsx)
  gruppen: [
    {
      titel: "Deine Gruppen",
      text: "Hier stehen deine Gruppen. Tipp eine an: Prüfungstermine, Lernstoff und Dateien der Gruppe liegen dort.",
      ziele: [{ sel: '[data-test="gruppen-liste"]' }],
      optional: true,
    },
    { titel: "Gruppe gründen", text: "Name eintippen, fertig. Danach lädst du die anderen mit einem Code ein.", ziele: [{ sel: "#neue-gruppe" }] },
    { titel: "Mit Code beitreten", text: "Code von Freund:innen oder deiner Lehrkraft hier eintippen – dann bist du sofort drin.", ziele: [{ sel: "#code-einloesen" }] },
    {
      titel: "Gruppe, Klasse, Kurs",
      text: "Gruppen gründet ihr selbst. Klassen und Kurse legt deine Lehrkraft an – du kommst per Code rein.",
      ziele: [{ sel: "#was-ist-was" }],
      optional: true,
    },
  ],
  uebungen: [
    { titel: "Neues Übungsset", text: "Thema wählen, Übungsarten und Schwierigkeit – die KI baut dir Aufgaben. So oft du willst.", ziele: [{ sel: "main .uebung-kachel.haupt" }] },
    { titel: "Fehlerheft", text: "Was du falsch hattest, landet hier. Übst du es nochmal richtig, ist es erledigt.", ziele: [{ sel: 'main .uebung-kachel[href="/uebungen/fehlerheft"]' }] },
    {
      titel: "Matura-Training",
      text: "Aufgaben in den Formaten der echten Matura – Mathe, Sprachen, Deutsch, Latein und mündlich.",
      ziele: [{ sel: 'main .uebung-kachel[href="/uebungen/matura"]' }],
      optional: true,
    },
  ],
} satisfies Record<string, Schritt[]>;

export type SeitenTourId = keyof typeof SEITEN_TOUREN;

/** `onEnde`: zusätzlich nach dem Ende (z. B. die Zeile „Neu hier?“ ausblenden) */
export default function SeitenTour({ id, onEnde }: { id: SeitenTourId; onEnde?: () => void }) {
  const sprache = useSprache();
  // Englisch: Titel und Text aus components/tour-texte.ts (gleiche Reihenfolge), Seiten ohne Übersetzung bleiben Deutsch
  const liste = useMemo<Schritt[]>(() => {
    const en = sprache === "en" ? SEITEN_TOUREN_EN[id] : undefined;
    const de: Schritt[] = SEITEN_TOUREN[id];
    return en ? de.map((s, i) => ({ ...s, ...(en[i] ?? {}) })) : de;
  }, [id, sprache]);
  return (
    <TourAblauf
      liste={liste}
      letzterText={id === "baukasten" ? TOUR_TEXTE[sprache].knoepfe.losGehts : undefined}
      onEnde={() => {
        void hinweisGesehen(id).catch(() => {});
        onEnde?.();
      }}
    />
  );
}
