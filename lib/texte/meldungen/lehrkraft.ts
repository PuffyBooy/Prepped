/** Meldungen auf Englisch, Bereich „lehrkraft“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // Postfach der Lehrkräfte (lib/postfach.ts postfachLehrkraft)
  "Mitschriften von Schülern – annehmen oder ablehnen.": "Notes from students: accept or decline.",
  "1 Einreichung wartet": "1 submission waiting",
  "Dein Vorschlag gilt jetzt für alle": "Your suggestion now applies to everyone",
  "Dein Vorschlag wurde nicht übernommen": "Your suggestion wasn't accepted",
  "Frage · allgemein": "Question · general",
  "Wunsch · allgemein": "Request · general",
  "Frage · Kurs": "Question · course",
  "Wunsch · Kurs": "Request · course",
  // Änderung vorschlagen (app/unterricht/stoff/aktionen.ts vorschlagHinweisAktion, VorschlagKnopf)
  "Vorschläge gehen nur für den allgemeinen Stoff.": "Suggestions only work for the general material.",
  "Bitte kurz schreiben, was geändert werden soll.": "Please write briefly what should be changed.",
  "Geschickt – danke!": "Sent, thank you!",
  // Notenschlüssel der Prüfung (app/uebungen/probeschularbeit/aktionen.ts pruefungsSchluesselAktion)
  "Den Notenschlüssel dieser Prüfung kannst du nicht ändern.": "You can't change the grading scale for this exam.",
  "Vier Grenzen in Prozent, von oben nach unten kleiner (z. B. 89, 76, 63, 50).": "Four limits in percent, getting smaller from top to bottom (e.g. 89, 76, 63, 50).",
  "Notenschlüssel gespeichert – die Probeschularbeit rechnet ab jetzt damit.": "Grading scale saved. The mock class test uses it from now on.",
  "Wieder der Standard-Schlüssel.": "Back to the default scale.",
  // Hörfassung/Podcast verwalten (app/podcast/aktionen.ts podcastEntfernen)
  "Hörfassung gelöscht.": "Audio version deleted.",
  "Podcast gelöscht.": "Podcast deleted.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  // Postfach der Lehrkräfte (lib/postfach.ts)
  [/^(\d+) Einreichungen warten$/, "$1 submissions waiting"],
  [/^Frage · (.+)$/, "Question · $1"],
  [/^Wunsch · (.+)$/, "Request · $1"],
];
