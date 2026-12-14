import "server-only";
import type { Befehl } from "@/components/nav/Befehle";
import type { Fach, Thema } from "@/lib/inhalte";
import { HILFE, hilfeGruppenFuer } from "@/lib/hilfe";
import { kurseDerLehrkraft } from "@/lib/kurse";
import type { Pruefung } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

/** Alles, was die Schnellsuche (Strg+K) findet: Seiten, Fächer, Themen, Prüfungen, Kurse der Lehrkraft. */
export async function befehleLesen(
  nutzer: AktuellerNutzer,
  faecher: (Fach & { themen: Thema[] })[],
  pruefungen: Pruefung[],
  fachNamen: Map<string, string>,
  /** Schüler:innen ohne Lehrkraft sehen „Fragen für den Lehrer“ nicht (lib/kurse.ts hatLehrkraft) */
  mitLehrkraft = true,
): Promise<Befehl[]> {
  const seiten: Befehl[] = [
    { titel: "Heute", unter: "Startseite", href: "/", symbol: "☀️" },
    { titel: "Tutor", unter: "Fragen zum ganzen Stoff", href: "/tutor", symbol: "💬" },
    { titel: "Meine Kurse", href: "/kurse", symbol: "📚" },
    { titel: "Abgaben", unter: "Beispiele abhaken", href: "/abgaben", symbol: "✅" },
    { titel: "Prüfungen", unter: "alle Termine", href: "/pruefungen", symbol: "📅" },
    { titel: "Üben", unter: "eigenes Übungsset bauen", href: "/uebungen/neu", symbol: "🎯" },
    { titel: "Fehlerheft", unter: "falsche Antworten wiederholen", href: "/uebungen/fehlerheft", symbol: "✏️" },
    { titel: "Matura-Training", unter: "Aufgaben im Matura-Format (Mathe, Sprachen, Deutsch, mündlich)", href: "/uebungen/matura", symbol: "🎓" },
    { titel: "Probeschularbeit", unter: "mit Uhr, Punkten und Note – aus deinem Stoff oder für eine Prüfung", href: "/uebungen/probeschularbeit", symbol: "⏱️" },
    { titel: "Erklär's mir zurück", unter: "ein Thema in eigenen Worten erklären, der Tutor findet die Lücken", href: "/uebungen/erklaeren", symbol: "🗣️" },
    { titel: "Notenrechner", unter: "Was brauche ich für den Zweier?", href: "/uebungen/notenrechner", symbol: "🧮" },
    { titel: "Dranbleiben", unter: "Tagesziel, Serie und Lernplan bis zur Prüfung", href: "/uebungen/dranbleiben", symbol: "🔥" },
    { titel: "Formelsammlung", unter: "Mathematik, offiziell (Matura)", href: "/formelsammlung", symbol: "📐" },
    { titel: "Merkzettel", href: "/merkzettel", symbol: "⭐" },
    { titel: "Meine Tutor-Chats", href: "/chats", symbol: "💬" },
    ...(mitLehrkraft ? [{ titel: "Fragen für den Lehrer", href: "/fragen", symbol: "🧑‍🏫" }] : []),
    { titel: "Mitschrift hochladen", href: "/mitschriften", symbol: "📤" },
    { titel: "Mein Konto", unter: "Profil, Schule, Plan, Sicherheit, Erinnerungen, Daten", href: "/konto", symbol: "👤" },
    { titel: "Mitgliedschaft", unter: "Mein Konto · Plan, Plus und was drin ist", href: "/konto/plan", symbol: "⭐" },
    { titel: "Anmeldung und Sicherheit", unter: "Mein Konto · E-Mail, Passwort, Passkeys, Zwei-Faktor, Geräte", href: "/konto/sicherheit", symbol: "🔒" },
    { titel: "Benachrichtigungen", unter: "Mein Konto · Erinnerungen per Mail, Kalender-Abo", href: "/konto/benachrichtigungen", symbol: "🔔" },
    { titel: "Meine Daten", unter: "Mein Konto · herunterladen, KI-Zustimmung, Konto löschen", href: "/konto/daten", symbol: "🗂️" },
  ];
  if (nutzer.rolle !== "mitglied") {
    seiten.push(
      { titel: "Unterricht", unter: "Kurse, Klassen", href: "/unterricht", symbol: "🏫" },
      { titel: "Baukasten", unter: "Meine Themen und Lernseiten, mit KI oder selbst", href: "/unterricht/stoff", symbol: "🧱" },
      { titel: "Mediathek", href: "/unterricht/material", symbol: "📎" },
      { titel: "Termine", unter: "Schularbeitsplan einlesen", href: "/unterricht/termine", symbol: "🗓️" },
      { titel: "Einreichungen", unter: "Uploads der Schüler", href: "/unterricht/einreichungen", symbol: "📥" },
      { titel: "Einladungen", unter: nutzer.rolle === "admin" ? "Schüler und Lehrkräfte einladen" : "Schüler einladen", href: "/unterricht/einladungen", symbol: "✉️" },
      { titel: "Kurs anlegen", href: "/unterricht/kurs-neu", symbol: "➕" },
    );
  }
  if (nutzer.rolle === "admin") {
    seiten.push(
      { titel: "Admin-Übersicht", href: "/admin", symbol: "⚙️" },
      { titel: "Fächer", unter: "Admin – Stoff, Kurse, Prüfungen je Fach", href: "/admin/faecher", symbol: "📚" },
      { titel: "Klassen", unter: "Admin", href: "/admin/klassen", symbol: "🏫" },
      { titel: "Kurse", unter: "Admin", href: "/admin/kurse", symbol: "🎓" },
      { titel: "Personen", unter: "Admin", href: "/admin/nutzer", symbol: "👥" },
      { titel: "Schulen", unter: "Admin – alle Schulen, nach aktiven Schülern", href: "/admin/schulen", symbol: "🏫" },
      { titel: "Tester & Schalter", unter: "Admin → Personen – Tester, Feature-Schalter", href: "/admin/tester", symbol: "🧪" },
      { titel: "Pläne", unter: "Admin – Startphase, Pläne, Einlösecodes", href: "/admin/plaene", symbol: "💳" },
      { titel: "Feedback", unter: "Admin → Postfach – Rückmeldungen aus der App", href: "/admin/feedback", symbol: "📣" },
      { titel: "Umfragen", unter: "Admin → Postfach – Auswertung der kurzen Fragen, Stellen an/aus", href: "/admin/umfragen", symbol: "📊" },
      { titel: "Meldungen", unter: "Admin → Postfach – gemeldete Fehler auf Lernseiten", href: "/admin/meldungen", symbol: "⚑" },
      { titel: "Medienablage", unter: "Admin → Medien – Bilder, Videos, Dateien", href: "/admin/medien", symbol: "🖼️" },
      { titel: "Admin-Suche", unter: "Admin – Personen, Schulen, Klassen, Kurse, Themen finden", href: "/admin/suche", symbol: "🗂️" },
      { titel: "Stoff hochladen", unter: "Admin – KI macht Themen daraus", href: "/admin/hochladen", symbol: "⬆️" },
      { titel: "Postfach", unter: "Admin – Anfragen, Vorschläge, Mitschriften, Wünsche", href: "/admin/postfach", symbol: "📬" },
      { titel: "System", unter: "Admin → Server", href: "/admin/system", symbol: "🩺" },
      { titel: "E-Mail-Einstellungen", unter: "Admin → System", href: "/admin/email", symbol: "✉️" },
      { titel: "KI-Einstellungen", unter: "Admin → KI", href: "/admin/ki", symbol: "🤖" },
      { titel: "Protokoll", unter: "Admin → System", href: "/admin/protokoll", symbol: "📜" },
    );
  }
  const inhalte: Befehl[] = faecher.flatMap((f) => [
    { titel: f.name, unter: "Fach", href: `/${f.slug}`, symbol: f.symbol ?? "📘" },
    ...f.themen.map((t) => ({ titel: t.titel, unter: f.name, href: `/${f.slug}/${t.slug}`, symbol: t.nachschlagen ? "📐" : "📄" })),
  ]);
  const termine: Befehl[] = pruefungen.map((p) => ({ titel: `${p.titel} (${p.fachName})`, unter: `${p.art} · ${datumKurz(p.datum)}`, href: `/pruefungen/${p.id}`, symbol: "📅" }));
  const kurse: Befehl[] =
    nutzer.rolle === "mitglied" ? [] : (await kurseDerLehrkraft(nutzer, fachNamen)).map((k) => ({ titel: k.anzeige, unter: "Kurs", href: `/unterricht/kurs/${k.id}`, symbol: "🎓" }));
  // Hilfe: die Seite und jede Anleitung einzeln („Wie lade ich ein?“)
  const gruppen = hilfeGruppenFuer(nutzer.rolle);
  const hilfe: Befehl[] = [
    { titel: "Hilfe", unter: "Anleitungen zu allem", href: "/hilfe", symbol: "❔" },
    ...HILFE.filter((a) => gruppen.includes(a.gruppe)).map((a) => ({ titel: a.titel, unter: `Hilfe – ${a.kurz}`, href: `/hilfe#${a.id}`, symbol: "❔" })),
  ];
  return [...seiten, ...kurse, ...termine, ...inhalte, ...hilfe];
}
