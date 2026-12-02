import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { abhakenErlaubt, fristVorbei, meineBlaetter } from "@/lib/abgaben";
import { alleBeispielIds, beispielText } from "@/lib/aufgaben-parser";
import { FEHLERARTEN, istFehlerart, type Fehlerart } from "@/lib/fehlerarten";
import { fehlerText } from "@/lib/fehler";
import { fachNamen, faecherLesen, type Thema } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { ANZAHLEN, fehlerheftLesen, fehlerSetAnlegen, SCHWIERIGKEITEN, SET_ARTEN, setAnlegen, setBauen, typischeFehler, ZUSAMMENFASSUNG, type Schwierigkeit } from "@/lib/uebungen";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { inhaltOptionen } from "@/lib/zugang";
import { datenText } from "@/lib/ki-sicher";
import { demoSperre, type AktuellerNutzer } from "@/lib/session";
import type { BlockTyp } from "@/lib/bloecke";
import { zeichnungPruefen } from "@/lib/zeichnung";
import { darf } from "@/lib/plaene";
import { FUNKTIONEN, type Funktion } from "@/lib/plaene-katalog";
import type { AbgabeKarte, AbhakenKarte, FehlerKarte, Karte, SetKarte } from "@/lib/tutor-teile";

/**
 * Werkzeuge des KI-Tutors (Claude „tool use“): Die KI darf nachschauen, wie weit die Person bei ihren Abgaben ist,
 * was in ihrem Fehlerheft steht und welche Prüfungen kommen. Ausgeführt wird alles HIER am Server, immer nur mit den
 * Daten der angemeldeten Person – Nummern, die die KI schickt (blatt_id …), gelten nur, wenn sie in deren eigener
 * Liste vorkommen.
 *
 * Ändern kann die KI fast nichts: `beispiel_abhaken_vorschlagen` zeigt nur eine Karte „2.18 abhaken?“. Abgehakt wird erst,
 * wenn die Person auf „Ja“ tippt (Server-Funktion abhakenBestaetigen in app/chats/aktionen.ts).
 *
 * Erstellen (Etappe 2): Übungsset, gezielt üben/Probe-Schularbeit, Lernkarten, Zusammenfassung – über dieselben Wege wie
 * die Formulare unter „Üben“ (setAnlegen/fehlerSetAnlegen + setBauen im Hintergrund), mit KI-Budget und Bremse. Die KI
 * soll das nur tun, wenn die Person darum bittet oder Ja gesagt hat (Prompt in lib/tutor.ts).
 *
 * Zeichnen: `zeichnen` liefert nur eine geprüfte Beschreibung (lib/zeichnung.ts), nie SVG/HTML.
 */

type Eingabe = Record<string, unknown>;
export type WerkzeugErgebnis = { text: string; fehler?: boolean; karten: Karte[]; fertig: string };
/**
 * Wo der Tutor gerade läuft: auf einer Lernseite das Thema (Standard für „mach mir Lernkarten“).
 * zaehler: Aufrufe in dieser Antwort (für die Obergrenzen unten), gilt für alle Runden einer Frage.
 */
export type WerkzeugOrt = { themaId: string | null; zaehler?: WerkzeugZaehler };
export type WerkzeugZaehler = { aufrufe: number; erstellen: number; abhaken: number };
export const neuerZaehler = (): WerkzeugZaehler => ({ aufrufe: 0, erstellen: 0, abhaken: 0 });

/** Obergrenzen pro Frage: damit eine Antwort nicht unbegrenzt Karten bekommt (gespeichert werden höchstens 60 Teile) */
export const MAX_AUFRUFE = 16;
const MAX_ERSTELLEN = 2;
const MAX_ABHAKEN = 8;
const ERSTELLEN = new Set(["uebungsset_erstellen", "lernkarten_erstellen", "zusammenfassung_erstellen", "gezielt_ueben_erstellen"]);

/** Was im Chat steht, solange das Werkzeug läuft, und danach („✓ …“) */
export const WERKZEUG_TEXT: Record<string, { laeuft: string; fertig: string }> = {
  abgaben_stand: { laeuft: "Schaut deine Abgaben nach …", fertig: "Hat deine Abgaben nachgeschaut" },
  fehlerheft_lesen: { laeuft: "Liest dein Fehlerheft …", fertig: "Hat dein Fehlerheft gelesen (letzte 60 Tage)" },
  pruefungen_naechste: { laeuft: "Schaut deine Prüfungstermine nach …", fertig: "Hat deine Prüfungstermine nachgeschaut" },
  beispiel_abhaken_vorschlagen: { laeuft: "Bereitet das Abhaken vor …", fertig: "Fragt dich, ob es abgehakt werden soll" },
  uebungsset_erstellen: { laeuft: "Legt dein Übungsset an …", fertig: "Baut dein Übungsset" },
  gezielt_ueben_erstellen: { laeuft: "Legt ein Set aus deinen Fehlern an …", fertig: "Baut ein Übungsset aus deinen Fehlern" },
  lernkarten_erstellen: { laeuft: "Legt deine Lernkarten an …", fertig: "Schreibt deine Lernkarten" },
  zusammenfassung_erstellen: { laeuft: "Legt deine Zusammenfassung an …", fertig: "Schreibt deine Zusammenfassung" },
  zeichnen: { laeuft: "Zeichnet …", fertig: "Hat eine Skizze gezeichnet" },
  web_search: { laeuft: "Sucht im Internet …", fertig: "Hat im Internet gesucht" },
};

const FACH_FILTER = { type: "string", description: "Optional: nur dieses Fach, z. B. „Mathematik“ oder „Latein“." } as const;

/** Welcher Stoff: Themen (Titel wie in der Übersicht) und/oder eine Prüfung. Auf einer Lernseite ohne Angabe: deren Thema. */
const STOFF_EINGABE = {
  fach: { type: "string", description: "Fach, z. B. „Mathematik“" },
  themen: { type: "array", items: { type: "string" }, maxItems: 8, description: "1 bis 8 Themen eines Fachs, Titel genau wie in der Themen-Übersicht. Auf einer Lernseite ohne Angabe: dieses Thema." },
  pruefung_id: { type: "string", description: "Optional: pruefung_id einer kommenden Prüfung – dann deren Stoff (und Themen weglassen)" },
} as const;

const PUNKT = { type: "object", properties: { name: { type: "string" }, x: { type: "number" }, y: { type: "number" }, zeigen: { type: "boolean" } }, required: ["name", "x", "y"] } as const;
const DREI = (extra: Record<string, unknown> = {}) => ({ type: "object", properties: { scheitel: { type: "string" }, a: { type: "string" }, b: { type: "string" }, ...extra }, required: ["scheitel", "a", "b"] });

/** Zeichnen: nur eine Beschreibung (lib/zeichnung.ts prüft streng, Felder je nach typ) */
const ZEICHNEN: Anthropic.Messages.Tool = {
  name: "zeichnen",
  description:
    "Zeigt der Person eine Zeichnung im Chat. typ „funktion“: Funktionsgraph mit Schiebereglern für Parameter (z. B. k und d bei k*x+d). typ „geometrie“: Skizze aus Punkten (Koordinaten frei wählbar, wird automatisch eingepasst), Strecken mit Beschriftung, gefüllten Vielecken, rechten Winkeln und Winkelbögen. typ „diagramm“ mit art balken/kreis (werte), zeitstrahl (ereignisse), ablauf (schritte), zahlenstrahl (min, max, markierungen, bereiche für Intervalle/Ungleichungen). Kurze Beschriftungen, keine Lösung hineinschreiben (Gesuchtes als „?“).",
  input_schema: {
    type: "object",
    properties: {
      typ: { type: "string", enum: ["funktion", "geometrie", "diagramm"] },
      titel: { type: "string", description: "kurz, z. B. „y = k·x + d“" },
      text: { type: "string", description: "funktion: ein kurzer Satz, z. B. „Zieh an k und d“" },
      terme: { type: "array", maxItems: 3, items: { type: "object", properties: { term: { type: "string", description: "z. B. k*x+d, x^2-2, sin(x)" }, name: { type: "string" } }, required: ["term"] }, description: "funktion" },
      regler: { type: "array", maxItems: 4, items: { type: "object", properties: { name: { type: "string", description: "ein Buchstabe außer x" }, min: { type: "number" }, max: { type: "number" }, schritt: { type: "number" }, start: { type: "number" } }, required: ["name", "min", "max", "schritt", "start"] }, description: "funktion" },
      xMin: { type: "number" },
      xMax: { type: "number" },
      yMin: { type: "number" },
      yMax: { type: "number" },
      notiz: { type: "string", description: "geometrie: eine Zeile über der Skizze, z. B. die Angabe" },
      punkte: { type: "array", maxItems: 16, items: PUNKT, description: "geometrie: Punkte mit Namen (A, B, C …)" },
      strecken: { type: "array", maxItems: 24, items: { type: "object", properties: { von: { type: "string" }, bis: { type: "string" }, label: { type: "string", description: "z. B. „a = 4 cm“ oder „c = ?“" }, gestrichelt: { type: "boolean" } }, required: ["von", "bis"] } },
      polygone: { type: "array", maxItems: 4, items: { type: "object", properties: { ecken: { type: "array", items: { type: "string" } }, gefuellt: { type: "boolean" } }, required: ["ecken"] } },
      rechte_winkel: { type: "array", maxItems: 6, items: DREI() },
      winkel: { type: "array", maxItems: 6, items: DREI({ label: { type: "string", description: "z. B. „α“ oder „30°“" } }) },
      kreise: { type: "array", maxItems: 3, items: { type: "object", properties: { mitte: { type: "string" }, radius: { type: "number" }, label: { type: "string" } }, required: ["mitte", "radius"] } },
      massstabsgetreu: { type: "boolean", description: "nur true, wenn die Längen wirklich stimmen" },
      art: { type: "string", enum: ["balken", "kreis", "zeitstrahl", "ablauf", "zahlenstrahl"], description: "diagramm" },
      werte: { type: "array", maxItems: 12, items: { type: "object", properties: { label: { type: "string" }, wert: { type: "number" } }, required: ["label", "wert"] }, description: "balken (bis 12), kreis (2 bis 8)" },
      einheit: { type: "string" },
      ereignisse: { type: "array", maxItems: 10, items: { type: "object", properties: { zeit: { type: "string" }, text: { type: "string" } }, required: ["zeit", "text"] }, description: "zeitstrahl" },
      schritte: { type: "array", maxItems: 8, items: { type: "string" }, description: "ablauf" },
      min: { type: "number", description: "zahlenstrahl" },
      max: { type: "number", description: "zahlenstrahl" },
      markierungen: { type: "array", maxItems: 8, items: { type: "object", properties: { wert: { type: "number" }, label: { type: "string" } }, required: ["wert"] } },
      bereiche: { type: "array", maxItems: 3, items: { type: "object", properties: { von: { type: "number" }, bis: { type: "number" }, von_offen: { type: "boolean" }, bis_offen: { type: "boolean" }, label: { type: "string" } }, required: ["von", "bis"] } },
    },
    required: ["typ"],
  },
};

/** Werkzeuge für die KI. pruefungen: nur, wenn die Prüfungen nicht schon im Systemprompt stehen. */
export function tutorWerkzeuge({ pruefungen }: { pruefungen: boolean }): Anthropic.Messages.Tool[] {
  const liste: Anthropic.Messages.Tool[] = [
    {
      name: "abgaben_stand",
      description:
        "Liest die Hausübungs-Abgaben (Aufgabenblätter) der Person: pro Blatt erledigt/nötig/gesamt, welche Beispiele noch offen sind, Bonus-Beispiele, Frist und ob man noch abhaken darf. Benutzen bei Fragen wie „Wie viele Beispiele muss ich noch machen?“, „Was ist noch offen?“, „Bis wann ist die HÜ?“. Zeigt der Person dazu eine Karte mit dem Fortschritt.",
      input_schema: {
        type: "object",
        properties: {
          fach: FACH_FILTER,
          blatt_id: { type: "integer", description: "Optional: nur dieses Blatt (blatt_id aus einem früheren Ergebnis)." },
        },
      },
    },
    {
      name: "fehlerheft_lesen",
      description:
        "Liest das Fehlerheft der Person: die häufigsten Fehlerarten der letzten 60 Tage (mit Anzahl und Tipp) und die neuesten offenen Aufgaben, bei denen sie danebenlag (Aufgabe, ihre Antwort, richtige Lösung). Benutzen bei Fragen wie „Was mach ich immer falsch?“, „Worauf soll ich bei der Schularbeit aufpassen?“. Zeigt der Person dazu eine Karte „Deine typischen Fehler“.",
      input_schema: { type: "object", properties: { fach: FACH_FILTER } },
    },
    {
      name: "beispiel_abhaken_vorschlagen",
      description:
        "Schlägt vor, ein Beispiel auf einem Aufgabenblatt als erledigt abzuhaken. Hakt NICHT selbst ab: Die Person sieht eine Karte „… abhaken?“ mit Ja/Nein, erst ihr Tippen auf Ja hakt ab (die Lehrkraft sieht das). Nur benutzen, wenn die Person ausdrücklich sagt, dass sie das Beispiel gemacht hat und es abgehakt haben will. Direkt aufrufen – NICHT vorher abgaben_stand: Ohne blatt_id sucht der Server das Beispiel selbst in den offenen Blättern (bei mehreren passenden kommt eine Liste zurück).",
      input_schema: {
        type: "object",
        properties: {
          beispiel: { type: "string", description: "Nummer des Beispiels, z. B. „2.18“" },
          fach: FACH_FILTER,
          blatt_id: { type: "integer", description: "Optional: blatt_id, falls bekannt (aus abgaben_stand oder einer früheren Liste)" },
        },
        required: ["beispiel"],
      },
    },
    {
      name: "uebungsset_erstellen",
      description:
        "Lässt ein Übungsset aus dem Lernstoff der Person bauen (wie unter „Üben → Neues Set“). Kostet KI-Budget der Person. NUR benutzen, wenn die Person ausdrücklich darum bittet („Mach mir Übungen zu …“) oder auf dein Angebot Ja gesagt hat. Das Set wird im Hintergrund gebaut (meist unter einer Minute); die Person sieht eine Karte mit Fortschritt und „Öffnen“.",
      input_schema: {
        type: "object",
        properties: {
          ...STOFF_EINGABE,
          arten: { type: "array", items: { type: "string", enum: SET_ARTEN.map((a) => a.typ) }, description: `Übungsarten: ${SET_ARTEN.map((a) => `${a.typ} (${a.name})`).join(", ")}. Ohne Angabe: quiz, richtigfalsch, aufgaben.` },
          schwierigkeit: { type: "string", enum: Object.keys(SCHWIERIGKEITEN), description: "Standard: gemischt" },
          anzahl: { type: "integer", enum: [...ANZAHLEN], description: "Anzahl Aufgaben, Standard 10" },
        },
      },
    },
    {
      name: "gezielt_ueben_erstellen",
      description:
        "Baut ein Übungsset aus dem Fehlerheft der Person: mit fehlerart gezielt diese Fehlerart üben, ohne fehlerart eine Probe-Schularbeit für ein Fach (dann fach angeben). Kostet KI-Budget. NUR, wenn die Person darum bittet oder auf dein Angebot Ja gesagt hat. fehlerart (art_id) vorher mit fehlerheft_lesen nachschauen.",
      input_schema: {
        type: "object",
        properties: {
          fehlerart: { type: "string", enum: Object.keys(FEHLERARTEN), description: "art_id aus fehlerheft_lesen" },
          fach: { type: "string", description: "Fach für die Probe-Schularbeit (ohne fehlerart Pflicht), z. B. „Mathematik“" },
        },
      },
    },
    {
      name: "lernkarten_erstellen",
      description:
        "Lässt Lernkarten (Begriff/Frage vorne, Antwort hinten) zu Themen oder zum Stoff einer Prüfung bauen. Sie liegen dann unter „Üben“. Kostet KI-Budget. NUR, wenn die Person darum bittet oder Ja gesagt hat.",
      input_schema: { type: "object", properties: { ...STOFF_EINGABE, anzahl: { type: "integer", enum: [...ANZAHLEN], description: "ungefähre Anzahl Karten, Standard 20" } } },
    },
    {
      name: "zusammenfassung_erstellen",
      description:
        "Lässt eine Zusammenfassung zum Wiederholen (etwa eine Seite: das Wichtigste in Stichpunkten, kurze Abschnitte, Merke-Kästen) zu Themen oder zum Stoff einer Prüfung schreiben. Liegt dann unter „Üben“. Kostet KI-Budget. NUR, wenn die Person darum bittet oder Ja gesagt hat.",
      input_schema: { type: "object", properties: { ...STOFF_EINGABE } },
    },
    ZEICHNEN,
  ];
  if (pruefungen)
    liste.push({
      name: "pruefungen_naechste",
      description: "Liest die nächsten Prüfungen der Person (Datum, Fach, Art, Stoff). Benutzen bei Fragen wie „Wann ist die nächste Schularbeit?“ oder „Was kommt bei der Prüfung?“.",
      input_schema: { type: "object", properties: { fach: FACH_FILTER } },
    });
  return liste;
}

/** „Mathe“ passt zu „Mathematik 4A“ und „mathematik/…“: klein, ohne Umlaute, die ersten 4 Buchstaben */
function fachPasst(filter: unknown, ...texte: string[]) {
  if (typeof filter !== "string" || !filter.trim()) return true;
  const n = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
  const f = n(filter).slice(0, 4);
  return !f || texte.some((t) => n(t).includes(f));
}

const kuerzen = (s: string, n: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
};

function fristText(d: Date | null) {
  if (!d) return "keine Frist";
  return d.toLocaleString("de-AT", { timeZone: "Europe/Vienna", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
}

async function abgabenStand(ich: AktuellerNutzer, e: Eingabe): Promise<WerkzeugErgebnis> {
  const alle = await meineBlaetter(ich.id);
  const blattId = typeof e.blatt_id === "number" ? e.blatt_id : null;
  const passend = alle.filter((x) => (blattId ? x.blatt.id === blattId : fachPasst(e.fach, x.klasseName, x.blatt.titel)));
  // offen: noch nicht genug und abhaken geht noch – oder ausdrücklich nach dem Blatt gefragt
  const offen = passend.filter((x) => blattId || (!x.stand.erfuellt && abhakenErlaubt(x.blatt))).slice(0, 6);
  const fertigAnzahl = passend.filter((x) => x.stand.erfuellt).length;
  const karten: AbgabeKarte[] = offen.slice(0, 3).map(({ blatt, stand, klasseName, abgehakt }) => {
    const bonus = new Map(blatt.bonus.flatMap((g) => g.beispiele.map((b) => [b.id, g.belohnung] as const)));
    return {
      art: "abgabe",
      blattId: blatt.id,
      titel: kuerzen(blatt.titel, 200),
      ort: kuerzen(klasseName, 200),
      frist: blatt.frist ? blatt.frist.toISOString() : null,
      erledigt: stand.erledigt,
      noetig: stand.noetig,
      gesamt: stand.gesamt,
      schwelle: blatt.schwelle,
      beispiele: [...blatt.beispiele, ...blatt.bonus.flatMap((g) => g.beispiele)]
        .slice(0, 120)
        .map((b) => ({ id: b.id, text: kuerzen(beispielText(b), 60), erledigt: abgehakt.includes(b.id), bonus: bonus.get(b.id) ?? null })),
      abhakenErlaubt: abhakenErlaubt(blatt),
    };
  });
  const daten = {
    heute: new Date().toLocaleString("de-AT", { timeZone: "Europe/Vienna" }),
    offene_blaetter: offen.map(({ blatt, stand, klasseName, bonus, abgehakt }) => ({
      blatt_id: blatt.id,
      titel: blatt.titel,
      kurs: klasseName,
      frist: fristText(blatt.frist),
      frist_vorbei: fristVorbei(blatt),
      abhaken_erlaubt: abhakenErlaubt(blatt),
      erledigt: stand.erledigt,
      noetig: stand.noetig,
      gesamt: stand.gesamt,
      schwelle_prozent: blatt.schwelle,
      fehlen_noch: Math.max(0, stand.noetig - stand.erledigt),
      offene_beispiele: blatt.beispiele.filter((b) => !abgehakt.includes(b.id)).map(beispielText),
      erledigte_beispiele: blatt.beispiele.filter((b) => abgehakt.includes(b.id)).map(beispielText),
      bonus: blatt.bonus.map((g) => ({ belohnung: g.belohnung, beispiele: g.beispiele.map(beispielText), verdient: bonus.includes(g.belohnung) })),
    })),
    schon_erfuellte_blaetter: fertigAnzahl,
    hinweis: passend.length ? undefined : alle.length ? "Zu diesem Filter gibt es keine Blätter." : "Die Person hat keine Aufgabenblätter (oder ist in keiner Klasse).",
  };
  return { text: datenText(JSON.stringify(daten)), karten, fertig: WERKZEUG_TEXT.abgaben_stand.fertig };
}

async function fehlerheft(ich: AktuellerNutzer, e: Eingabe): Promise<WerkzeugErgebnis> {
  const [typisch, eintraege, namen] = await Promise.all([typischeFehler(ich.id), fehlerheftLesen(ich.id, false), fachNamen()]);
  const fachVon = (themaId: string | null) => (themaId ? themaId.split("/")[0] : "");
  const offen = eintraege.filter((z) => fachPasst(e.fach, fachVon(z.themaId), namen.get(fachVon(z.themaId)) ?? ""));
  const arten = typisch.filter((t) => !e.fach || t.faecher.some((f) => fachPasst(e.fach, f, namen.get(f) ?? ""))).slice(0, 5);
  const fachName = typeof e.fach === "string" && e.fach.trim() ? ([...namen.values()].find((n) => fachPasst(e.fach, n)) ?? e.fach.trim()) : null;
  const karte: FehlerKarte = {
    art: "fehler",
    fach: fachName ? kuerzen(fachName, 80) : null,
    offen: offen.length,
    fehler: arten.map((t) => {
      const bsp = offen.find((z) => z.fehlerart === t.art);
      return { name: FEHLERARTEN[t.art].name, beispiel: kuerzen(bsp ? bsp.frage : t.faecher.map((f) => namen.get(f) ?? f).join(", "), 160), anzahl: t.gesamt };
    }),
  };
  const daten = {
    typische_fehler: arten.map((t) => ({ art_id: t.art, art: FEHLERARTEN[t.art].name, offene_eintraege: t.offen, wie_oft: t.gesamt, faecher: t.faecher.map((f) => namen.get(f) ?? f), tipp: FEHLERARTEN[t.art].tipp })),
    offene_eintraege_gesamt: offen.length,
    neueste_offene: offen.slice(0, 8).map((z) => ({
      fach: namen.get(fachVon(z.themaId)) ?? null,
      titel: kuerzen(z.titel, 80),
      aufgabe: kuerzen(z.frage, 300),
      deine_antwort: kuerzen(z.deine, 150),
      richtige_loesung: kuerzen(z.loesung, 150),
      fehlerart: z.fehlerart && z.fehlerart in FEHLERARTEN ? FEHLERARTEN[z.fehlerart as keyof typeof FEHLERARTEN].name : null,
      wie_oft: z.wieOft,
    })),
  };
  // keine Karte, wenn das Fehlerheft leer ist – dann sagt es die KI in Worten
  return { text: datenText(JSON.stringify(daten)), karten: karte.fehler.length ? [karte] : [], fertig: WERKZEUG_TEXT.fehlerheft_lesen.fertig };
}

async function pruefungenNaechste(ich: AktuellerNutzer, e: Eingabe): Promise<WerkzeugErgebnis> {
  const kommend = aufteilen(await pruefungenLesen(await inhaltOptionen(ich))).kommend.filter((p) => fachPasst(e.fach, p.fach, p.fachName)).slice(0, 6);
  const daten = kommend.map((p) => ({ pruefung_id: p.id, datum: p.datum, fach: p.fachName, art: p.art, titel: p.titel, stoff: p.themen.map((t) => t.titel), notiz: kuerzen(p.notiz, 200) }));
  return { text: datenText(JSON.stringify(daten.length ? daten : { hinweis: "Keine Prüfungen eingetragen." })), karten: [], fertig: WERKZEUG_TEXT.pruefungen_naechste.fertig };
}

async function abhakenVorschlagen(ich: AktuellerNutzer, e: Eingabe): Promise<WerkzeugErgebnis> {
  const nein = (text: string): WerkzeugErgebnis => ({ text, fehler: true, karten: [], fertig: "Konnte das Abhaken nicht vorbereiten" });
  const gewuenscht = typeof e.beispiel === "string" ? e.beispiel.trim() : "";
  // „2.16a“ → „2.16“, wenn es das Beispiel nur mit Unterpunkten gibt
  const passendeId = (ids: string[]) => ids.find((i) => i === gewuenscht) ?? ids.find((i) => i === gewuenscht.replace(/\s*[a-z]$/i, "")) ?? null;
  // nur Blätter der Person selbst
  const alle = await meineBlaetter(ich.id);
  let x;
  if (e.blatt_id != null && e.blatt_id !== "") {
    const blattId = typeof e.blatt_id === "number" ? e.blatt_id : Number(e.blatt_id);
    x = alle.find((b) => b.blatt.id === blattId);
    if (!x) return nein("Dieses Blatt gibt es für die Person nicht. Lass blatt_id weg, dann sucht der Server selbst.");
  } else {
    // ohne blatt_id: Blätter, auf denen es das Beispiel gibt – zuerst die, bei denen man noch abhaken kann
    const kandidaten = alle.filter((b) => fachPasst(e.fach, b.klasseName, b.blatt.titel) && passendeId(alleBeispielIds(b.blatt)));
    const offen = kandidaten.filter((b) => abhakenErlaubt(b.blatt) && !b.abgehakt.includes(passendeId(alleBeispielIds(b.blatt))!));
    const wahl = offen.length ? offen : kandidaten;
    if (!wahl.length) return nein(`Ein Beispiel „${gewuenscht}“ gibt es auf keinem Blatt der Person${e.fach ? " in diesem Fach" : ""}. Frag nach, auf welchem Blatt es steht.`);
    if (wahl.length > 1)
      return nein(`„${gewuenscht}“ gibt es auf mehreren Blättern: ${wahl.slice(0, 6).map((b) => `blatt_id ${b.blatt.id} „${b.blatt.titel}“ (${b.klasseName})`).join("; ")}. Frag die Person, welches gemeint ist, und ruf es dann mit blatt_id auf.`);
    x = wahl[0];
  }
  const ids = alleBeispielIds(x.blatt);
  const id = passendeId(ids);
  if (!id) return nein(`Auf „${x.blatt.titel}“ gibt es das Beispiel „${gewuenscht}“ nicht. Beispiele: ${ids.slice(0, 40).join(", ")}`);
  if (!abhakenErlaubt(x.blatt)) return nein("Die Frist ist vorbei und das Blatt ist gesperrt – abhaken geht nicht mehr.");
  if (x.abgehakt.includes(id)) return nein(`${id} ist schon abgehakt.`);
  const karte: AbhakenKarte = { art: "abhaken", id: randomUUID(), blattId: x.blatt.id, titel: kuerzen(x.blatt.titel, 200), beispiel: id, status: "offen", verspaetet: fristVorbei(x.blatt) };
  return {
    text: `Die Person sieht jetzt eine Karte „${id} als erledigt abhaken?“ mit Ja/Nein. Abgehakt wird erst, wenn sie auf Ja tippt – sag also NICHT, dass es schon abgehakt ist. Schreib höchstens einen kurzen Satz dazu.`,
    karten: [karte],
    fertig: WERKZEUG_TEXT.beispiel_abhaken_vorschlagen.fertig,
  };
}

/* ------------------------------ Erstellen ------------------------------ */

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ß]/g, "");

/** Darf die Person jetzt etwas bauen lassen? (Demo, Ansicht als andere Person, KI-Budget, Bremse) – sonst der Grund */
async function bauenErlaubt(ich: AktuellerNutzer, schluessel: "uebungsset" | "fehlerSet"): Promise<string | null> {
  const demo = demoSperre(ich);
  if (demo) return demo;
  if (ich.ansichtVon) return "In der Ansicht als andere Person kann nichts erstellt werden.";
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return budget.grund;
  const warten = bremse(schluessel, ich.id);
  return warten ? warteText(warten) : null;
}

/** Freundliche Rückgabe „ist Plus“: die KI soll es kurz sagen und auf Konto → Mitgliedschaft verweisen, nicht nochmal versuchen */
const istPlus = (funktion: Funktion): WerkzeugErgebnis => ({
  text: `Das geht nicht: „${FUNKTIONEN[funktion].name}“ ist Plus, und die Person hat Plus gerade nicht. Sag ihr freundlich in ein, zwei Sätzen, dass das zu Plus gehört und dass sie unter Mein Konto → Mitgliedschaft sieht, was Plus kann (einen Code löst sie unter Mein Konto → Schule & Klassen ein). Hilf ihr dann ohne das Werkzeug weiter (z. B. stell selbst ein paar Übungsfragen im Chat). Nicht nochmal versuchen.`,
  fehler: true,
  karten: [],
  fertig: "Ist eine Plus-Funktion",
});

const geht = (grund: string): WerkzeugErgebnis => ({
  text: `Konnte nicht erstellt werden: ${grund} Sag das der Person klar und freundlich in einem Satz (nichts erfinden, nicht nochmal versuchen).`,
  fehler: true,
  karten: [],
  fertig: "Konnte nichts erstellen",
});

/**
 * Welcher Stoff: Themen (Titel/ids aus der Übersicht), eine Prüfung (deren Themen) oder – auf einer Lernseite – deren Thema.
 * Nur Themen, die die Person sehen darf, und alle aus EINEM Fach (wie im Formular).
 */
async function stoffFinden(ich: AktuellerNutzer, e: Eingabe, ort: WerkzeugOrt) {
  const optionen = await inhaltOptionen(ich);
  const faecher = await faecherLesen(optionen);
  const nein = (fehler: string) => ({ fehler }) as const;
  let pruefung: Awaited<ReturnType<typeof pruefungenLesen>>[number] | null = null;
  if (e.pruefung_id != null && String(e.pruefung_id).trim()) {
    pruefung = (await pruefungenLesen(optionen)).find((p) => p.id === String(e.pruefung_id).trim()) ?? null;
    if (!pruefung) return nein("Diese Prüfung gibt es für die Person nicht (pruefung_id aus pruefungen_naechste bzw. der Liste der Prüfungen).");
  }
  const fachListe = pruefung ? faecher.filter((f) => f.slug === pruefung.fach) : faecher.filter((f) => fachPasst(e.fach, f.slug, f.name));
  const moegliche = (fachListe.length ? fachListe : faecher).flatMap((f) => f.themen.filter((t) => !t.nachschlagen));
  const wuensche = (Array.isArray(e.themen) ? e.themen : []).filter((t): t is string => typeof t === "string" && Boolean(t.trim())).slice(0, 8);
  let themen: Thema[] = [];
  for (const w of wuensche) {
    const n = norm(w);
    const t =
      moegliche.find((x) => x.id === w.trim() || x.slug === w.trim() || norm(x.titel) === n) ??
      (n.length >= 3 ? moegliche.find((x) => norm(x.titel).includes(n) || n.includes(norm(x.titel))) : undefined);
    if (!t) return nein(`Ein Thema „${kuerzen(w, 60)}“ gibt es nicht. Mögliche Themen: ${moegliche.slice(0, 40).map((x) => x.titel).join(", ")}`);
    if (!themen.includes(t)) themen.push(t);
  }
  if (!themen.length && pruefung) themen = pruefung.themen;
  if (!themen.length && ort.themaId) themen = moegliche.filter((t) => t.id === ort.themaId);
  if (!themen.length) return nein(`Welches Thema? Frag kurz nach. Mögliche Themen: ${moegliche.slice(0, 40).map((x) => x.titel).join(", ")}`);
  const fach = themen[0].fach;
  if (themen.some((t) => t.fach !== fach)) return nein("Ein Set kann nur Themen aus einem Fach haben. Frag, welches Fach zuerst.");
  return { fach, themen: themen.slice(0, 8), pruefungId: pruefung?.dbId ?? null, pruefungTitel: pruefung?.titel ?? null };
}

/** Im Hintergrund bauen (nach der Antwort), wie die Formulare unter „Üben“ */
function imHintergrundBauen(ich: AktuellerNutzer, id: number) {
  try {
    after(() => setBauen(ich, id));
  } catch {
    // außerhalb einer Anfrage (sollte nicht vorkommen): gleich starten
    void setBauen(ich, id);
  }
}

const BAU_HINWEIS =
  "Es wird jetzt im Hintergrund gebaut (meist unter einer Minute) und liegt danach unter „Üben“. Die Person sieht eine Karte mit Fortschritt und dann „Öffnen“. Sag in einem kurzen Satz, dass es gebaut wird – behaupte nichts über den Inhalt. Du kannst inzwischen eine kurze Aufwärmfrage stellen.";

async function setErstellen(ich: AktuellerNutzer, name: string, e: Eingabe, ort: WerkzeugOrt): Promise<WerkzeugErgebnis> {
  const stoff = await stoffFinden(ich, e, ort);
  if ("fehler" in stoff) return { text: stoff.fehler, fehler: true, karten: [], fertig: "Hat den Stoff nicht gefunden" };
  // Etappe 3: Erstellen ist Plus (lib/plaene.ts) – freundlich zurück an die KI
  if (!(await darf(ich, "ki_uebungen")).erlaubt) return istPlus("ki_uebungen");
  const grund = await bauenErlaubt(ich, "uebungsset");
  if (grund) return geht(grund);
  const sorte = name === "lernkarten_erstellen" ? "lernkarten" : name === "zusammenfassung_erstellen" ? "zusammenfassung" : "uebungen";
  const anzahlWahl = (standard: number) => ((ANZAHLEN as readonly number[]).includes(Number(e.anzahl)) ? Number(e.anzahl) : standard);
  const arten: BlockTyp[] =
    sorte === "lernkarten"
      ? ["lernkarten"]
      : sorte === "zusammenfassung"
        ? ["kasten", "text"]
        : (() => {
            const g = (Array.isArray(e.arten) ? e.arten : []).filter((a): a is BlockTyp => SET_ARTEN.some((x) => x.typ === a));
            return g.length ? [...new Set(g)].slice(0, 6) : ["quiz", "richtigfalsch", "aufgaben"];
          })();
  const schwierigkeit: Schwierigkeit = typeof e.schwierigkeit === "string" && e.schwierigkeit in SCHWIERIGKEITEN ? (e.schwierigkeit as Schwierigkeit) : sorte === "zusammenfassung" ? "mittel" : "gemischt";
  const anzahl = anzahlWahl(sorte === "lernkarten" ? 20 : 10);
  let id: number;
  try {
    id = await setAnlegen(ich, {
      fach: stoff.fach,
      themen: stoff.themen.map((t) => t.id),
      arten,
      schwierigkeit,
      anzahl,
      pruefungId: stoff.pruefungId,
      pruefungTitel: stoff.pruefungTitel,
      ...(sorte === "zusammenfassung" ? { fokus: ZUSAMMENFASSUNG } : {}),
    });
  } catch (err) {
    return geht(fehlerText(err, "uebungsset"));
  }
  imHintergrundBauen(ich, id);
  const themenText = stoff.pruefungTitel ?? stoff.themen.map((t) => t.titel).join(", ");
  const karte: SetKarte = {
    art: "set",
    setId: id,
    sorte,
    titel: kuerzen(sorte === "lernkarten" ? `Lernkarten: ${themenText}` : sorte === "zusammenfassung" ? `Zusammenfassung: ${themenText}` : themenText, 160),
    info:
      sorte === "lernkarten"
        ? `etwa ${anzahl} Karten · aus dem Stoff deiner Klasse`
        : sorte === "zusammenfassung"
          ? "1 Seite · zum Wiederholen"
          : `${anzahl} Aufgaben · ${SCHWIERIGKEITEN[schwierigkeit].split(" ")[0]} · ${arten.map((a) => SET_ARTEN.find((x) => x.typ === a)?.name.split(" (")[0] ?? a).slice(0, 3).join(", ")}`,
  };
  return { text: `Angelegt: ${karte.titel} (${karte.info}). ${BAU_HINWEIS}`, karten: [karte], fertig: WERKZEUG_TEXT[name].fertig };
}

async function gezieltErstellen(ich: AktuellerNutzer, e: Eingabe): Promise<WerkzeugErgebnis> {
  const art = typeof e.fehlerart === "string" && e.fehlerart.trim() ? e.fehlerart.trim() : null;
  if (art !== null && !istFehlerart(art)) return { text: `Diese Fehlerart gibt es nicht. Erlaubt: ${Object.keys(FEHLERARTEN).join(", ")}`, fehler: true, karten: [], fertig: "Konnte nichts erstellen" };
  let fach: string | null = null;
  if (art === null) {
    const faecher = await faecherLesen(await inhaltOptionen(ich));
    const f = typeof e.fach === "string" && e.fach.trim() ? faecher.find((x) => fachPasst(e.fach, x.slug, x.name)) : undefined;
    if (!f) return { text: `Für eine Probe-Schularbeit brauche ich das Fach. Fächer: ${faecher.map((x) => x.name).join(", ")}`, fehler: true, karten: [], fertig: "Konnte nichts erstellen" };
    fach = f.slug;
  }
  // Etappe 3: gezielt üben = eigene Übungen mit KI, Probe-Schularbeit = Probetest (beides Plus)
  const funktion: Funktion = art === null ? "probetest" : "ki_uebungen";
  if (!(await darf(ich, funktion)).erlaubt) return istPlus(funktion);
  const grund = await bauenErlaubt(ich, "fehlerSet");
  if (grund) return geht(grund);
  let id: number;
  try {
    id = await fehlerSetAnlegen(ich, { fach, art: art as Fehlerart | null });
  } catch (err) {
    return geht(fehlerText(err, "uebungsset"));
  }
  imHintergrundBauen(ich, id);
  const karte: SetKarte = art
    ? { art: "set", setId: id, sorte: "gezielt", titel: `Gezielt üben: ${FEHLERARTEN[art as Fehlerart].name}`, info: "12 Aufgaben · gemischt · aus deinem Fehlerheft" }
    : { art: "set", setId: id, sorte: "probe", titel: "Probe-Schularbeit aus deinen Fehlern", info: "15 Aufgaben · wie bei der Schularbeit" };
  return { text: `Angelegt: ${karte.titel}. ${BAU_HINWEIS}`, karten: [karte], fertig: WERKZEUG_TEXT.gezielt_ueben_erstellen.fertig };
}

/* ------------------------------ Zeichnen ------------------------------ */

function zeichnen(e: Eingabe): WerkzeugErgebnis {
  const g = zeichnungPruefen(e);
  if (!g.ok) return { text: `Zeichnung ungültig: ${g.fehler}. Korrigier die Angaben und ruf zeichnen nochmal auf (oder erklär es ohne Zeichnung).`, fehler: true, karten: [], fertig: "Zeichnung hat nicht geklappt" };
  const fertig = g.z.typ === "funktion" ? "Hat einen Graphen gezeichnet" : g.z.typ === "geometrie" ? "Hat eine Skizze gezeichnet" : "Hat ein Diagramm gezeichnet";
  return {
    text: "Die Zeichnung wird der Person jetzt angezeigt (nicht beschreiben, was sie sieht). Erklär in 2 bis 4 Sätzen, worauf es ankommt, und stell eine Gegenfrage – keine fertige Lösung.",
    karten: [{ art: "zeichnung", zeichnung: g.z }],
    fertig,
  };
}

/** Ein Werkzeug ausführen. Fehler gehen als Text an die KI zurück, nie an die Person. */
export async function werkzeugAusfuehren(ich: AktuellerNutzer, name: string, eingabe: unknown, ort: WerkzeugOrt = { themaId: null }): Promise<WerkzeugErgebnis> {
  const e: Eingabe = eingabe && typeof eingabe === "object" ? (eingabe as Eingabe) : {};
  const z = ort.zaehler;
  if (z) {
    const genug = (text: string): WerkzeugErgebnis => ({ text, fehler: true, karten: [], fertig: "Hat es bei dieser Frage gelassen" });
    if (++z.aufrufe > MAX_AUFRUFE) return genug("Zu viele Werkzeug-Aufrufe in dieser Antwort. Antworte jetzt mit dem, was du schon weißt (ohne weitere Werkzeuge).");
    if (ERSTELLEN.has(name) && ++z.erstellen > MAX_ERSTELLEN)
      return genug(`Pro Frage kann höchstens ${MAX_ERSTELLEN}-mal etwas erstellt werden. Sag der Person, sie soll weitere Wünsche in einer neuen Nachricht schicken.`);
    if (name === "beispiel_abhaken_vorschlagen" && ++z.abhaken > MAX_ABHAKEN)
      return genug(`Pro Antwort höchstens ${MAX_ABHAKEN} „abhaken?“-Karten. Sag der Person, sie soll die restlichen Beispiele in einer neuen Nachricht nennen.`);
  }
  try {
    if (name === "zeichnen") return zeichnen(e);
    if (name === "uebungsset_erstellen" || name === "lernkarten_erstellen" || name === "zusammenfassung_erstellen") return await setErstellen(ich, name, e, ort);
    if (name === "gezielt_ueben_erstellen") return await gezieltErstellen(ich, e);
    if (name === "abgaben_stand") return await abgabenStand(ich, e);
    if (name === "fehlerheft_lesen") return await fehlerheft(ich, e);
    if (name === "pruefungen_naechste") return await pruefungenNaechste(ich, e);
    if (name === "beispiel_abhaken_vorschlagen") return await abhakenVorschlagen(ich, e);
    return { text: `Unbekanntes Werkzeug „${name}“.`, fehler: true, karten: [], fertig: "Fertig" };
  } catch (err) {
    console.error(`[tutor] Werkzeug ${name} fehlgeschlagen:`, err);
    return { text: "Das hat gerade nicht geklappt. Sag der Person, sie soll es auf der Seite selbst nachsehen.", fehler: true, karten: [], fertig: "Konnte nicht nachschauen" };
  }
}
