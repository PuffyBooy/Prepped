import "server-only";
import { randomUUID } from "node:crypto";
import type Anthropic from "@anthropic-ai/sdk";
import { abhakenErlaubt, fristVorbei, meineBlaetter } from "@/lib/abgaben";
import { alleBeispielIds, beispielText } from "@/lib/aufgaben-parser";
import { FEHLERARTEN } from "@/lib/fehlerarten";
import { fachNamen } from "@/lib/inhalte";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { fehlerheftLesen, typischeFehler } from "@/lib/uebungen";
import { inhaltOptionen } from "@/lib/zugang";
import { datenText } from "@/lib/ki-sicher";
import type { AktuellerNutzer } from "@/lib/session";
import type { AbgabeKarte, AbhakenKarte, FehlerKarte, Karte } from "@/lib/tutor-teile";

/**
 * Werkzeuge des KI-Tutors (Claude „tool use“): Die KI darf nachschauen, wie weit die Person bei ihren Abgaben ist,
 * was in ihrem Fehlerheft steht und welche Prüfungen kommen. Ausgeführt wird alles HIER am Server, immer nur mit den
 * Daten der angemeldeten Person – Nummern, die die KI schickt (blatt_id …), gelten nur, wenn sie in deren eigener
 * Liste vorkommen.
 *
 * Ändern kann die KI nichts: `beispiel_abhaken_vorschlagen` zeigt nur eine Karte „2.18 abhaken?“. Abgehakt wird erst,
 * wenn die Person auf „Ja“ tippt (Server-Funktion abhakenBestaetigen in app/chats/aktionen.ts).
 */

type Eingabe = Record<string, unknown>;
export type WerkzeugErgebnis = { text: string; fehler?: boolean; karten: Karte[]; fertig: string };

/** Was im Chat steht, solange das Werkzeug läuft, und danach („✓ …“) */
export const WERKZEUG_TEXT: Record<string, { laeuft: string; fertig: string }> = {
  abgaben_stand: { laeuft: "Schaut deine Abgaben nach …", fertig: "Hat deine Abgaben nachgeschaut" },
  fehlerheft_lesen: { laeuft: "Liest dein Fehlerheft …", fertig: "Hat dein Fehlerheft gelesen (letzte 60 Tage)" },
  pruefungen_naechste: { laeuft: "Schaut deine Prüfungstermine nach …", fertig: "Hat deine Prüfungstermine nachgeschaut" },
  beispiel_abhaken_vorschlagen: { laeuft: "Bereitet das Abhaken vor …", fertig: "Fragt dich, ob es abgehakt werden soll" },
  web_search: { laeuft: "Sucht im Internet …", fertig: "Hat im Internet gesucht" },
};

const FACH_FILTER = { type: "string", description: "Optional: nur dieses Fach, z. B. „Mathematik“ oder „Latein“." } as const;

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
        "Schlägt vor, ein Beispiel auf einem Aufgabenblatt als erledigt abzuhaken. Hakt NICHT selbst ab: Die Person sieht eine Karte „… abhaken?“ mit Ja/Nein, erst ihr Tippen auf Ja hakt ab (die Lehrkraft sieht das). Nur benutzen, wenn die Person ausdrücklich sagt, dass sie das Beispiel gemacht hat und es abgehakt haben will. blatt_id vorher mit abgaben_stand nachschauen.",
      input_schema: {
        type: "object",
        properties: {
          blatt_id: { type: "integer", description: "blatt_id aus abgaben_stand" },
          beispiel: { type: "string", description: "Nummer des Beispiels genau wie in abgaben_stand, z. B. „2.18“" },
        },
        required: ["blatt_id", "beispiel"],
      },
    },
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
    typische_fehler: arten.map((t) => ({ art: FEHLERARTEN[t.art].name, offene_eintraege: t.offen, wie_oft: t.gesamt, faecher: t.faecher.map((f) => namen.get(f) ?? f), tipp: FEHLERARTEN[t.art].tipp })),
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
  const daten = kommend.map((p) => ({ datum: p.datum, fach: p.fachName, art: p.art, titel: p.titel, stoff: p.themen.map((t) => t.titel), notiz: kuerzen(p.notiz, 200) }));
  return { text: datenText(JSON.stringify(daten.length ? daten : { hinweis: "Keine Prüfungen eingetragen." })), karten: [], fertig: WERKZEUG_TEXT.pruefungen_naechste.fertig };
}

async function abhakenVorschlagen(ich: AktuellerNutzer, e: Eingabe): Promise<WerkzeugErgebnis> {
  const nein = (text: string): WerkzeugErgebnis => ({ text, fehler: true, karten: [], fertig: "Konnte das Abhaken nicht vorbereiten" });
  const blattId = typeof e.blatt_id === "number" ? e.blatt_id : Number(e.blatt_id);
  const gewuenscht = typeof e.beispiel === "string" ? e.beispiel.trim() : "";
  // nur Blätter der Person selbst
  const x = (await meineBlaetter(ich.id)).find((b) => b.blatt.id === blattId);
  if (!x) return nein("Dieses Blatt gibt es für die Person nicht. Schau zuerst mit abgaben_stand nach.");
  const ids = alleBeispielIds(x.blatt);
  // „2.16a“ → „2.16“, wenn es das Beispiel nur mit Unterpunkten gibt
  const id = ids.find((i) => i === gewuenscht) ?? ids.find((i) => i === gewuenscht.replace(/\s*[a-z]$/i, "")) ?? null;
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

/** Ein Werkzeug ausführen. Fehler gehen als Text an die KI zurück, nie an die Person. */
export async function werkzeugAusfuehren(ich: AktuellerNutzer, name: string, eingabe: unknown): Promise<WerkzeugErgebnis> {
  const e: Eingabe = eingabe && typeof eingabe === "object" ? (eingabe as Eingabe) : {};
  try {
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
