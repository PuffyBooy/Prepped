import "server-only";
/**
 * „Gemeinsam lernen“: die vier Modi im Lernraum (lib/lernraum.ts) – Aktionen und was jede Person davon sieht.
 *   Kopf an Kopf  – gleiche Runde (RUNDE_FRAGEN Teilthemen), jede Person auf ihrem Niveau; Punkte nach Schwierigkeit;
 *                   wer zweimal gewinnt, steigt auf; danach „Fehler gemeinsam durchgehen“ und „Revanche mit der schwersten Frage“
 *   Fehler finden – Text mit versteckten Fehlern, Sätze antippen + Begründung; „Jetzt du“: eigener Fehlertext für die anderen
 *   Teamaufgabe   – jede Person sieht nur ihre Quelle(n); Austausch nur über Bausteine; gemeinsam „Prüfen“
 *   Probetest     – prüfungsnahe Aufgaben mit Zeitlimit (Dauern wie die Probeschularbeit), Korrektur über Kreuz nach
 *                   Raster, Prepped prüft gegen (nur Antworten von Personen mit KI-Erlaubnis) und zeigt Uneinigkeiten
 */
import { after } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { lernraum, lernraumAntwort, lernraumErgebnis, lernraumMitglied, user } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import { themaLesen } from "@/lib/inhalte";
import { eigenenFehlertextBauen, freiBewerten, korrekturGegenpruefen } from "@/lib/lernraum-ki";
import {
  antwortenLesen,
  drinnen,
  inhaltVon,
  kiHindernis,
  metaVon,
  raumFuer,
  raumSicht,
  zustandAendern,
  type MitgliedZeile,
  type RaumZeile,
} from "@/lib/lernraum";
import {
  antwortGleich,
  EIGENE_TEXTE_MAX,
  FEHLER_MIN,
  HINWEISE_MAX,
  istFehlerArt,
  NIVEAU_OHNE_KI,
  probeMax,
  punkteFuer,
  SIEGE_FUER_AUFSTIEG,
  WERTUNG,
  type FehlerArt,
  type FehlerInhalt,
  type FehlerText,
  type KopfInhalt,
  type ProbeInhalt,
  type RaumSicht,
  type TeamInhalt,
} from "@/lib/lernraum-teile";
import { noteAusPunkten } from "@/lib/notenschluessel";
import { DAUERN } from "@/lib/probeschularbeit";
import type { AktuellerNutzer } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";

/* ------------------------------ Zustände ------------------------------ */

type KopfZustand = { runde: number; slots: number[]; abgeschlossen: boolean; revanche: boolean; sieger: number[]; aufstieg: number[] };
type FehlerZustand = { texte: FehlerText[]; bonus: string[] };
type TeamZustand = {
  nr: number;
  loesung: { kette: number[]; paare: Record<string, number>; zahl: string };
  verlauf: { art: "teilen" | "vorschlag" | "hinweis" | "pruefen"; von: string; text: string }[];
  hinweise: number;
  pruefung: { richtig: boolean; stimmen: number; von: number } | null;
  geloest: number[];
};
type ProbeZustand = {
  phase: "schreiben" | "korrigieren" | "prueft" | "auswertung";
  minuten: number;
  start: string;
  ende: string;
  reihenfolge: number[];
  ki: Record<string, Record<string, { punkte: number[]; kommentar: string }>>;
  kiOhne: number[];
};

const VERLAUF_MAX = 60;

/** Dauer für den Probetest zu zweit: dieselben Stufen wie die Probeschularbeit */
export const PROBE_DAUERN: number[] = DAUERN.map((d) => d.minuten);

/* ------------------------------ Los geht's ------------------------------ */

/** Ersteller: Modus wählen (im Warteraum). Inhalt baut der Aufrufer, falls er noch fehlt. */
export async function modusSetzen(ich: AktuellerNutzer, code: string, modus: string) {
  const { raum } = await raumFuer(ich, code, { ersteller: true });
  if (raum.status !== "warten") throw new NutzerFehler("Die Runde läuft schon.");
  await db.update(lernraum).set({ modus, version: sql`${lernraum.version} + 1` }).where(eq(lernraum.id, raum.id));
  return raum;
}

/** Ersteller: Start, sobald der Inhalt fertig ist und mindestens zwei drin sind */
export async function losgehen(ich: AktuellerNutzer, code: string, minuten: number | null) {
  const { raum, mitglieder } = await raumFuer(ich, code, { ersteller: true });
  if (raum.status !== "warten") throw new NutzerFehler("Die Runde läuft schon.");
  if (drinnen(mitglieder).length < 2) throw new NutzerFehler("Lass zuerst mindestens eine Person herein.");
  const inhalt = inhaltVon<unknown>(raum);
  if (inhalt.status !== "fertig") throw new NutzerFehler("Die Aufgaben sind noch nicht fertig.");
  const modus = raum.modus;
  await zustandAendern(raum.id, async (z) => {
    if (modus === "kopf") {
      const k = inhalt.daten as KopfInhalt;
      z.kopf = { runde: 1, slots: k.slots.map((_, i) => i), abgeschlossen: false, revanche: false, sieger: [], aufstieg: [] } satisfies KopfZustand;
    } else if (modus === "fehler") {
      z.fehler = { texte: [], bonus: [] } satisfies FehlerZustand;
    } else if (modus === "team") {
      z.team = neueTeamRunde(0, []);
    } else {
      const m = PROBE_DAUERN.includes(minuten ?? 0) ? minuten! : PROBE_DAUERN[0];
      const jetzt = Date.now();
      z.probe = { phase: "schreiben", minuten: m, start: new Date(jetzt).toISOString(), ende: new Date(jetzt + m * 60_000).toISOString(), reihenfolge: drinnen(mitglieder).map((x) => x.id), ki: {}, kiOhne: [] } satisfies ProbeZustand;
    }
    return { zustand: z, status: "laeuft", wert: null };
  });
}

/* ------------------------------ Kopf an Kopf ------------------------------ */

const kopfZustand = (r: RaumZeile) => (r.zustand as { kopf?: KopfZustand }).kopf ?? null;
const maxNiveau = (m: MitgliedZeile) => (m.ki ? 5 : NIVEAU_OHNE_KI);
const frageFuer = (k: KopfInhalt, slot: number, niveau: number) => k.slots[slot]?.fragen[Math.max(1, Math.min(5, niveau)) - 1] ?? null;

type KopfAntwort = { wahl?: number; text?: string; niveau: number; rueckmeldung?: string };

export async function kopfAntworten(ich: AktuellerNutzer, code: string, index: number, wahl: number | null, text: string | null, zeitMs: number) {
  const { raum, ich: m } = await raumFuer(ich, code, { laufend: true });
  const k = kopfZustand(raum);
  const inhalt = inhaltVon<KopfInhalt>(raum, "kopf").daten;
  if (!k || !inhalt || raum.modus !== "kopf") throw new NutzerFehler("Gerade läuft keine Runde.");
  if (k.abgeschlossen) throw new NutzerFehler("Die Runde ist vorbei.");
  const praefix = `kopf:${k.runde}:`;
  const meine = (await antwortenLesen(raum.id, praefix)).filter((a) => a.userId === ich.id);
  if (index !== meine.length || index >= k.slots.length) throw new NutzerFehler("Diese Frage ist schon beantwortet.");
  const niveau = Math.min(m.niveau, maxNiveau(m));
  const f = frageFuer(inhalt, k.slots[index], niveau);
  if (!f) throw new NutzerFehler("Diese Frage gibt es nicht.");
  let richtig = false;
  let rueckmeldung = "";
  const antwort: KopfAntwort = { niveau };
  if (f.art === "wahl") {
    if (wahl === null || wahl < 0 || wahl >= f.optionen.length) throw new NutzerFehler("Bitte eine Antwort wählen.");
    antwort.wahl = wahl;
    richtig = wahl === f.richtig;
  } else {
    const t = (text ?? "").trim().slice(0, 1000);
    if (!t) throw new NutzerFehler("Bitte eine Antwort eingeben.");
    antwort.text = t;
    richtig = f.akzeptiert.some((a) => antwortGleich(a, t));
    if (!richtig && f.art === "frei" && m.ki && !(await kiHindernis(ich))) {
      try {
        const b = await freiBewerten(ich, f, t);
        richtig = b.richtig;
        rueckmeldung = b.rueckmeldung;
      } catch {
        rueckmeldung = "Die KI war gerade nicht erreichbar – verglichen mit der Musterlösung.";
      }
    }
  }
  antwort.rueckmeldung = rueckmeldung;
  const punkte = richtig ? punkteFuer(niveau) : 0;
  const neu = await db
    .insert(lernraumAntwort)
    .values({ raumId: raum.id, userId: ich.id, schritt: `${praefix}${index}`, antwort, richtig, punkte, zeitMs: Math.max(0, Math.min(10 * 60_000, Math.round(zeitMs))) })
    .onConflictDoNothing()
    .returning({ id: lernraumAntwort.id });
  if (neu.length && punkte) await db.update(lernraumMitglied).set({ punkte: sql`${lernraumMitglied.punkte} + ${punkte}` }).where(eq(lernraumMitglied.id, m.id));
  await kopfVielleichtAbschliessen(raum.id, false);
  return { richtig, rueckmeldung };
}

/** Runde fertig, wenn alle drin ihre Fragen beantwortet haben (oder der Ersteller beendet): Sieger, Aufstieg, Ergebnisse */
export async function kopfVielleichtAbschliessen(raumId: number, erzwingen: boolean) {
  await zustandAendern(raumId, async (z, r) => {
    const k = z.kopf as KopfZustand | undefined;
    if (!k || k.abgeschlossen) return { wert: null };
    const m = drinnen(await alsSystem(async () => await db.select().from(lernraumMitglied).where(eq(lernraumMitglied.raumId, raumId))));
    const antworten = await antwortenLesen(raumId, `kopf:${k.runde}:`);
    const jeNr = new Map(m.map((x) => [x.id, antworten.filter((a) => a.userId === x.userId)]));
    const fertig = m.every((x) => (jeNr.get(x.id)?.length ?? 0) >= k.slots.length);
    if (!fertig && !erzwingen) return { wert: null };
    const punkte = new Map(m.map((x) => [x.id, (jeNr.get(x.id) ?? []).reduce((s, a) => s + a.punkte, 0)]));
    const best = Math.max(0, ...punkte.values());
    const sieger = best > 0 && m.length > 1 ? m.filter((x) => punkte.get(x.id) === best).map((x) => x.id) : [];
    const aufstieg: number[] = [];
    await alsSystem(async () => {
      for (const x of m) {
        const gewonnen = sieger.includes(x.id);
        const siege = x.siege + (gewonnen ? 1 : 0);
        const hoch = gewonnen && siege % SIEGE_FUER_AUFSTIEG === 0 && x.niveau < maxNiveau(x);
        if (hoch) aufstieg.push(x.id);
        if (gewonnen) await db.update(lernraumMitglied).set({ siege, niveau: hoch ? x.niveau + 1 : x.niveau }).where(eq(lernraumMitglied.id, x.id));
        const eigene = jeNr.get(x.id) ?? [];
        if (eigene.length && !k.revanche)
          await db.insert(lernraumErgebnis).values({
            userId: x.userId,
            themaId: r.themaId,
            modus: "kopf",
            niveau: hoch ? x.niveau + 1 : x.niveau,
            richtig: eigene.filter((a) => a.richtig).length,
            gesamt: eigene.length,
            punkte: punkte.get(x.id) ?? 0,
            gewonnen,
          });
      }
    });
    return { zustand: { ...z, kopf: { ...k, abgeschlossen: true, sieger, aufstieg } }, wert: null };
  });
}

/** Ersteller: neue Runde (alle Fragen, jede Person auf ihrem – vielleicht neuen – Niveau) oder Revanche mit der schwersten Frage */
export async function kopfNeueRunde(ich: AktuellerNutzer, code: string, revanche: boolean) {
  const { raum } = await raumFuer(ich, code, { ersteller: true, laufend: true });
  const inhalt = inhaltVon<KopfInhalt>(raum, "kopf").daten;
  if (!inhalt) throw new NutzerFehler("Keine Fragen da.");
  await zustandAendern(raum.id, async (z) => {
    const k = z.kopf as KopfZustand | undefined;
    if (!k?.abgeschlossen) throw new NutzerFehler("Die Runde läuft noch.");
    let slots = inhalt.slots.map((_, i) => i);
    if (revanche) {
      const antworten = await antwortenLesen(raum.id, `kopf:${k.runde}:`);
      const quote = k.slots.map((slot, i) => {
        const a = antworten.filter((x) => x.schritt === `kopf:${k.runde}:${i}`);
        return { slot, q: a.length ? a.filter((x) => x.richtig).length / a.length : 1 };
      });
      quote.sort((a, b) => a.q - b.q || b.slot - a.slot);
      slots = [quote[0]?.slot ?? slots.at(-1)!];
    }
    return { zustand: { ...z, kopf: { runde: k.runde + 1, slots, abgeschlossen: false, revanche, sieger: [], aufstieg: [] } }, wert: null };
  });
}

export async function kopfSicht(raum: RaumZeile, mitglieder: MitgliedZeile[], ich: AktuellerNutzer, sprache: boolean) {
  const inhalt = inhaltVon<KopfInhalt>(raum, "kopf").daten;
  const k = kopfZustand(raum);
  const m = drinnen(mitglieder);
  if (!inhalt || !k) return { phase: "bereit" as const, anzahl: inhalt?.slots.length ?? 0, sprache };
  const antworten = await antwortenLesen(raum.id, `kopf:${k.runde}:`);
  const jeUser = (uid: string) => antworten.filter((a) => a.userId === uid);
  const ohne = (f: ReturnType<typeof frageFuer>, slot: number) => (f ? { niveau: f.niveau, art: f.art, frage: f.frage, zusatz: f.zusatz, optionen: f.optionen, thema: inhalt.slots[slot]?.thema ?? "" } : null);
  const selbst = m.find((x) => x.userId === ich.id);
  const meine = selbst ? jeUser(selbst.userId) : [];
  const nr = meine.length;
  const niveauVon = (x: MitgliedZeile) => Math.min(x.niveau, maxNiveau(x));
  const letzte = meine.at(-1);
  const letzteFrage = letzte ? frageFuer(inhalt, k.slots[meine.length - 1], (letzte.antwort as KopfAntwort).niveau) : null;
  const tabelle = m
    .map((x) => {
      const a = jeUser(x.userId);
      return {
        nr: x.id,
        vorname: x.vorname,
        ich: x.userId === ich.id,
        beantwortet: a.length,
        richtig: a.filter((y) => y.richtig).length,
        zeitMs: a.length ? Math.round(a.reduce((s, y) => s + y.zeitMs, 0) / a.length) : 0,
        niveau: niveauVon(x),
        rundenPunkte: a.reduce((s, y) => s + y.punkte, 0),
        punkte: x.punkte,
      };
    })
    .sort((a, b) => b.rundenPunkte - a.rundenPunkte || b.punkte - a.punkte);
  // „Fehler gemeinsam durchgehen“ – erst nach der Runde sehen alle die Antworten
  const durchgehen = k.abgeschlossen
    ? k.slots
        .map((slot, i) => ({
          thema: inhalt.slots[slot]?.thema ?? "",
          eintraege: m
            .map((x) => {
              const a = antworten.find((y) => y.userId === x.userId && y.schritt === `kopf:${k.runde}:${i}`);
              if (!a) return null;
              const aw = a.antwort as KopfAntwort;
              const f = frageFuer(inhalt, slot, aw.niveau);
              if (!f) return null;
              return { vorname: x.vorname, niveau: aw.niveau, frage: f.frage, zusatz: f.zusatz, antwort: aw.wahl !== undefined ? (f.optionen[aw.wahl] ?? "") : (aw.text ?? ""), richtig: Boolean(a.richtig), muster: f.art === "wahl" ? f.optionen[f.richtig] : f.muster, erklaerung: f.erklaerung };
            })
            .filter((e): e is NonNullable<typeof e> => e !== null),
        }))
        .filter((s) => s.eintraege.some((e) => !e.richtig))
    : [];
  return {
    phase: k.abgeschlossen ? ("auswertung" as const) : ("runde" as const),
    sprache,
    runde: k.runde,
    revanche: k.revanche,
    anzahl: k.slots.length,
    nr,
    frage: selbst && nr < k.slots.length ? ohne(frageFuer(inhalt, k.slots[nr], niveauVon(selbst)), k.slots[nr]) : null,
    letzte: letzte && letzteFrage ? { richtig: Boolean(letzte.richtig), rueckmeldung: (letzte.antwort as KopfAntwort).rueckmeldung ?? "", muster: letzteFrage.art === "wahl" ? letzteFrage.optionen[letzteFrage.richtig] : letzteFrage.muster, punkte: letzte.punkte } : null,
    karten: m.map((x) => {
      const n = jeUser(x.userId).length;
      return { nr: x.id, vorname: x.vorname, ich: x.userId === ich.id, niveau: niveauVon(x), fertig: n >= k.slots.length, frage: n < k.slots.length ? ohne(frageFuer(inhalt, k.slots[n], niveauVon(x)), k.slots[n]) : null };
    }),
    tabelle,
    sieger: m.filter((x) => k.sieger.includes(x.id)).map((x) => x.vorname),
    aufstieg: m.filter((x) => k.aufstieg.includes(x.id)).map((x) => x.vorname),
    durchgehen,
  };
}

/* ------------------------------ Fehler finden ------------------------------ */

const fehlerZustand = (r: RaumZeile): FehlerZustand => (r.zustand as { fehler?: FehlerZustand }).fehler ?? { texte: [], bonus: [] };
const alleTexte = (r: RaumZeile) => [...(inhaltVon<FehlerInhalt>(r, "fehler").daten?.texte ?? []), ...fehlerZustand(r).texte];
const fehlerAnzahl = (t: FehlerText) => t.saetze.filter((s) => s.fehler).length;
type Markiert = { satz: number; art: FehlerArt }[];

export async function fehlerAbgeben(ich: AktuellerNutzer, code: string, textId: string, markiert: Markiert) {
  const { raum, ich: m } = await raumFuer(ich, code, { laufend: true });
  const t = alleTexte(raum).find((x) => x.id === textId);
  if (!t || raum.modus !== "fehler") throw new NutzerFehler("Diesen Text gibt es nicht.");
  if (t.von === m.id) throw new NutzerFehler("Deinen eigenen Text lösen die anderen.");
  const saetze = new Set<number>();
  for (const x of markiert) {
    if (!Number.isInteger(x.satz) || x.satz < 0 || x.satz >= t.saetze.length || saetze.has(x.satz) || !istFehlerArt(x.art)) throw new NutzerFehler("Die Markierung passt nicht.");
    saetze.add(x.satz);
  }
  if (!markiert.length || markiert.length > fehlerAnzahl(t)) throw new NutzerFehler(`Markiere bis zu ${fehlerAnzahl(t)} Sätze.`);
  let punkte = 0;
  for (const x of markiert) {
    const f = t.saetze[x.satz].fehler;
    if (!f) continue;
    punkte += WERTUNG.gefunden + (f.art === x.art ? WERTUNG.begruendung : 0);
  }
  const gefunden = markiert.filter((x) => t.saetze[x.satz].fehler).length;
  const neu = await db
    .insert(lernraumAntwort)
    .values({ raumId: raum.id, userId: ich.id, schritt: `fehler:${t.id}`, antwort: { markiert }, richtig: gefunden === fehlerAnzahl(t), punkte })
    .onConflictDoNothing()
    .returning({ id: lernraumAntwort.id });
  if (!neu.length) throw new NutzerFehler("Diesen Text hast du schon abgegeben.");
  if (punkte) await db.update(lernraumMitglied).set({ punkte: sql`${lernraumMitglied.punkte} + ${punkte}` }).where(eq(lernraumMitglied.id, m.id));
  await fehlerBonus(raum.id);
}

/** „Dein Fehler bleibt unentdeckt“: haben alle anderen einen eigenen Text gelöst, bekommt die Autorin je unentdecktem Fehler +3 */
async function fehlerBonus(raumId: number) {
  await zustandAendern(raumId, async (z, r) => {
    const fz = (z.fehler as FehlerZustand | undefined) ?? { texte: [], bonus: [] };
    const m = drinnen(await alsSystem(async () => await db.select().from(lernraumMitglied).where(eq(lernraumMitglied.raumId, raumId))));
    const antworten = await antwortenLesen(raumId, "fehler:");
    let geaendert = false;
    for (const t of fz.texte) {
      if (t.von === null || fz.bonus.includes(t.id)) continue;
      const autor = m.find((x) => x.id === t.von);
      const loeser = m.filter((x) => x.id !== t.von);
      if (!autor || !loeser.length) continue;
      const a = antworten.filter((x) => x.schritt === `fehler:${t.id}`);
      if (!loeser.every((x) => a.some((y) => y.userId === x.userId))) continue;
      const entdeckt = new Set(a.flatMap((y) => ((y.antwort as { markiert?: Markiert }).markiert ?? []).map((q) => q.satz)));
      const unentdeckt = t.saetze.filter((s, i) => s.fehler && !entdeckt.has(i)).length;
      if (unentdeckt) await alsSystem(async () => await db.update(lernraumMitglied).set({ punkte: sql`${lernraumMitglied.punkte} + ${unentdeckt * WERTUNG.unentdeckt}` }).where(eq(lernraumMitglied.id, autor.id)));
      fz.bonus.push(t.id);
      geaendert = true;
    }
    void r;
    return geaendert ? { zustand: { ...z, fehler: fz }, wert: null } : { wert: null };
  });
}

/** „Jetzt du“: aus einer Lernseite einen Fehlertext für die anderen bauen lassen (KI, nur mit KI-Erlaubnis) */
export async function fehlerJetztDu(ich: AktuellerNutzer, code: string, bereichSlug: string) {
  const { raum, ich: m } = await raumFuer(ich, code, { laufend: true });
  if (raum.modus !== "fehler") throw new NutzerFehler("Gerade läuft „Fehler finden“ nicht.");
  const hindernis = m.ki ? await kiHindernis(ich) : "Ohne KI-Erlaubnis kannst du keinen Fehlertext bauen lassen – lösen geht aber.";
  if (hindernis) throw new NutzerFehler(hindernis);
  const eigene = fehlerZustand(raum).texte.filter((t) => t.von === m.id).length;
  if (eigene >= EIGENE_TEXTE_MAX) throw new NutzerFehler(`Du hast schon ${EIGENE_TEXTE_MAX} Fehlertexte gebaut.`);
  const [fach, slug] = raum.themaId.split("/");
  const thema = await themaLesen(fach, slug, await inhaltOptionen(ich));
  const bereich = thema?.bereiche.find((b) => b.slug === bereichSlug);
  if (!bereich) throw new NutzerFehler("Diese Lernseite kannst du nicht sehen.");
  const t = await eigenenFehlertextBauen(ich, bereich, FEHLER_MIN, `u${m.id}-${eigene + 1}`, m.id);
  await zustandAendern(raum.id, async (z) => {
    const fz = (z.fehler as FehlerZustand | undefined) ?? { texte: [], bonus: [] };
    return { zustand: { ...z, fehler: { ...fz, texte: [...fz.texte, t] } }, wert: null };
  });
}

export async function fehlerSicht(raum: RaumZeile, mitglieder: MitgliedZeile[], ich: AktuellerNutzer) {
  const m = drinnen(mitglieder);
  const selbst = m.find((x) => x.userId === ich.id);
  const texte = alleTexte(raum);
  const antworten = await antwortenLesen(raum.id, "fehler:");
  const name = (von: number | null) => (von === null ? null : (mitglieder.find((x) => x.id === von)?.vorname ?? ""));
  const meineA = antworten.filter((a) => a.userId === ich.id);
  const offen = texte.filter((t) => t.von !== selbst?.id && !meineA.some((a) => a.schritt === `fehler:${t.id}`));
  const aktuell = offen[0] ?? null;
  const [fach, slug] = raum.themaId.split("/");
  const thema = selbst?.ki ? await themaLesen(fach, slug, await inhaltOptionen(ich)) : null;
  return {
    aktuell: aktuell ? { id: aktuell.id, von: name(aktuell.von), quelle: aktuell.quelle, saetze: aktuell.saetze.map((s) => s.text), anzahl: fehlerAnzahl(aktuell) } : null,
    offen: offen.length,
    ergebnisse: meineA
      .map((a) => {
        const t = texte.find((x) => `fehler:${x.id}` === a.schritt);
        if (!t) return null;
        const mk = (a.antwort as { markiert?: Markiert }).markiert ?? [];
        return {
          id: t.id,
          von: name(t.von),
          quelle: t.quelle,
          anzahl: fehlerAnzahl(t),
          gefunden: mk.filter((x) => t.saetze[x.satz]?.fehler).length,
          punkte: a.punkte,
          saetze: t.saetze.map((s, i) => ({ text: s.text, fehler: s.fehler, markiert: mk.find((x) => x.satz === i)?.art ?? null })),
        };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null)
      .reverse(),
    eigene: texte
      .filter((t) => t.von !== null && t.von === selbst?.id)
      .map((t) => {
        const a = antworten.filter((x) => x.schritt === `fehler:${t.id}`);
        const entdeckt = new Set(a.flatMap((y) => ((y.antwort as { markiert?: Markiert }).markiert ?? []).map((q) => q.satz)));
        return { id: t.id, quelle: t.quelle, anzahl: fehlerAnzahl(t), geloest: a.length, unentdeckt: t.saetze.filter((s, i) => s.fehler && !entdeckt.has(i)).length };
      }),
    wertung: m.map((x) => ({ nr: x.id, vorname: x.vorname, punkte: x.punkte, ich: x.userId === ich.id })).sort((a, b) => b.punkte - a.punkte),
    seiten: thema ? thema.bereiche.filter((b) => b.sichtbar).map((b) => ({ slug: b.slug, titel: b.titel })) : [],
    kannBauen: Boolean(selbst?.ki) && texte.filter((t) => t.von === selbst?.id).length < EIGENE_TEXTE_MAX,
  };
}

/* ------------------------------ Teamaufgabe ------------------------------ */

const neueTeamRunde = (nr: number, geloest: number[]): TeamZustand => ({ nr, loesung: { kette: [], paare: {}, zahl: "" }, verlauf: [], hinweise: 0, pruefung: null, geloest });

/** Feste Mischung je Raum und Aufgabe (die Anzeige verrät die Reihenfolge nicht) */
function mischung(n: number, saat: number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  let s = saat * 9301 + 49297;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  // nie zufällig schon richtig
  if (n > 1 && idx.every((x, i) => x === i)) idx.push(idx.shift()!);
  return idx;
}

/** Wer sieht welche Quelle? Quelle i gehört der Person an Stelle i % n (nach Eintritt sortiert) */
function quellenVon(aufgabe: TeamInhalt["aufgaben"][number], m: MitgliedZeile[], nr: number) {
  const pos = m.findIndex((x) => x.id === nr);
  return aufgabe.quellen.map((q, i) => ({ ...q, i, besitzer: m[i % m.length]?.id ?? -1 })).filter((q) => pos >= 0 && q.besitzer === nr);
}

async function teamAendern(ich: AktuellerNutzer, code: string, fn: (t: TeamZustand, a: TeamInhalt["aufgaben"][number], m: MitgliedZeile, alle: MitgliedZeile[], raum: RaumZeile) => void) {
  const { raum, ich: m, mitglieder } = await raumFuer(ich, code, { laufend: true });
  const inhalt = inhaltVon<TeamInhalt>(raum, "team").daten;
  if (!inhalt || raum.modus !== "team") throw new NutzerFehler("Gerade läuft keine Teamaufgabe.");
  await zustandAendern(raum.id, async (z) => {
    const t = (z.team as TeamZustand | undefined) ?? neueTeamRunde(0, []);
    const a = inhalt.aufgaben[t.nr];
    if (!a) throw new NutzerFehler("Alle Aufgaben sind gelöst.");
    fn(t, a, m, drinnen(mitglieder), raum);
    t.verlauf = t.verlauf.slice(-VERLAUF_MAX);
    return { zustand: { ...z, team: t }, wert: null };
  });
}

export const teamTeilen = (ich: AktuellerNutzer, code: string, quelle: number) =>
  teamAendern(ich, code, (t, a, m, alle) => {
    const q = quellenVon(a, alle, m.id).find((x) => x.i === quelle);
    if (!q) throw new NutzerFehler("Das ist nicht deine Quelle.");
    if (t.verlauf.some((v) => v.art === "teilen" && v.text === `${q.titel}: ${q.kernsatz}`)) throw new NutzerFehler("Schon geteilt.");
    t.verlauf.push({ art: "teilen", von: m.vorname, text: `${q.titel}: ${q.kernsatz}` });
  });

/** Schritt vorschlagen: kette = Karte (Position in der gemischten Liste), zuordnung = links + rechts (gemischt), zahl = Wert */
export const teamVorschlagen = (ich: AktuellerNutzer, code: string, v: { karte?: number; links?: number; rechts?: number; zahl?: string; weg?: number }) =>
  teamAendern(ich, code, (t, a, m, _alle, raum) => {
    t.pruefung = null;
    if (a.art === "kette") {
      const mix = mischung(a.schritte.length, raum.id + t.nr);
      if (v.weg !== undefined) {
        const orig = t.loesung.kette[v.weg];
        if (orig === undefined) throw new NutzerFehler("Diesen Schritt gibt es nicht.");
        t.loesung.kette.splice(v.weg, 1);
        t.verlauf.push({ art: "vorschlag", von: m.vorname, text: `nimmt „${a.schritte[orig]}“ heraus` });
        return;
      }
      const orig = mix[v.karte ?? -1];
      if (orig === undefined || t.loesung.kette.includes(orig)) throw new NutzerFehler("Diesen Schritt gibt es nicht (mehr).");
      t.loesung.kette.push(orig);
      t.verlauf.push({ art: "vorschlag", von: m.vorname, text: `${t.loesung.kette.length}. ${a.schritte[orig]}` });
    } else if (a.art === "zuordnung") {
      const mix = mischung(a.paare.length, raum.id + t.nr);
      const l = v.links ?? -1;
      if (!a.paare[l]) throw new NutzerFehler("Diese Zuordnung gibt es nicht.");
      if (v.weg !== undefined) {
        delete t.loesung.paare[String(l)];
        return;
      }
      const r = mix[v.rechts ?? -1];
      if (r === undefined) throw new NutzerFehler("Diese Zuordnung gibt es nicht.");
      t.loesung.paare[String(l)] = r;
      t.verlauf.push({ art: "vorschlag", von: m.vorname, text: `${a.paare[l].links} → ${a.paare[r].rechts}` });
    } else {
      const z = String(v.zahl ?? "").trim().replace(",", ".").slice(0, 30);
      if (!z || !Number.isFinite(Number(z))) throw new NutzerFehler("Bitte eine Zahl eingeben.");
      t.loesung.zahl = z;
      t.verlauf.push({ art: "vorschlag", von: m.vorname, text: `${z}${a.einheit ? " " + a.einheit : ""}` });
    }
  });

export const teamHinweis = (ich: AktuellerNutzer, code: string) =>
  teamAendern(ich, code, (t, a, m) => {
    if (t.hinweise >= Math.min(HINWEISE_MAX, a.hinweise.length)) throw new NutzerFehler("Kein Hinweis mehr übrig.");
    t.verlauf.push({ art: "hinweis", von: m.vorname, text: a.hinweise[t.hinweise] });
    t.hinweise += 1;
  });

export const teamPruefen = (ich: AktuellerNutzer, code: string) =>
  teamAendern(ich, code, (t, a, m) => {
    let stimmen = 0;
    let von = 0;
    if (a.art === "kette") {
      von = a.schritte.length;
      stimmen = t.loesung.kette.filter((orig, i) => orig === i).length;
    } else if (a.art === "zuordnung") {
      von = a.paare.length;
      stimmen = a.paare.filter((_, i) => t.loesung.paare[String(i)] === i).length;
    } else {
      von = 1;
      stimmen = Math.abs(Number(t.loesung.zahl) - a.wert) <= Math.max(a.toleranz, Math.abs(a.wert) * 1e-9) && t.loesung.zahl !== "" ? 1 : 0;
    }
    const richtig = stimmen === von;
    t.pruefung = { richtig, stimmen, von };
    if (richtig && !t.geloest.includes(t.nr)) t.geloest.push(t.nr);
    t.verlauf.push({ art: "pruefen", von: m.vorname, text: richtig ? "Gelöst!" : `${stimmen} von ${von} stimmen` });
  });

export async function teamWeiter(ich: AktuellerNutzer, code: string) {
  const { raum } = await raumFuer(ich, code, { laufend: true });
  const inhalt = inhaltVon<TeamInhalt>(raum, "team").daten;
  await zustandAendern(raum.id, async (z) => {
    const t = (z.team as TeamZustand | undefined) ?? neueTeamRunde(0, []);
    if (!inhalt || t.nr + 1 >= inhalt.aufgaben.length) {
      return { zustand: { ...z, team: { ...t, nr: inhalt?.aufgaben.length ?? 0 } }, wert: null };
    }
    return { zustand: { ...z, team: neueTeamRunde(t.nr + 1, t.geloest) }, wert: null };
  });
}

export function teamSicht(raum: RaumZeile, mitglieder: MitgliedZeile[], ich: AktuellerNutzer) {
  const inhalt = inhaltVon<TeamInhalt>(raum, "team").daten;
  const t = (raum.zustand as { team?: TeamZustand }).team ?? null;
  const m = drinnen(mitglieder);
  const selbst = m.find((x) => x.userId === ich.id);
  if (!inhalt || !t) return { phase: "bereit" as const, anzahl: inhalt?.aufgaben.length ?? 0 };
  const a = inhalt.aufgaben[t.nr];
  if (!a) return { phase: "fertig" as const, anzahl: inhalt.aufgaben.length, geloest: t.geloest.length };
  const mix = mischung(a.art === "kette" ? a.schritte.length : a.paare.length, raum.id + t.nr);
  const pos = (orig: number) => mix.indexOf(orig);
  const eigene = selbst ? quellenVon(a, m, selbst.id) : [];
  const geloest = t.geloest.includes(t.nr);
  return {
    phase: "aufgabe" as const,
    nr: t.nr,
    anzahl: inhalt.aufgaben.length,
    frage: a.frage,
    einleitung: a.einleitung,
    art: a.art,
    einheit: a.einheit,
    karten: a.art === "kette" ? mix.map((orig, p) => ({ id: p, text: a.schritte[orig], gelegt: t.loesung.kette.includes(orig) })) : [],
    kette: t.loesung.kette.map((orig) => ({ id: pos(orig), text: a.schritte[orig] })),
    kettenLaenge: a.schritte.length,
    links: a.art === "zuordnung" ? a.paare.map((p, i) => ({ id: i, text: p.links, rechts: t.loesung.paare[String(i)] !== undefined ? pos(t.loesung.paare[String(i)]) : null })) : [],
    rechts: a.art === "zuordnung" ? mix.map((orig, p) => ({ id: p, text: a.paare[orig].rechts })) : [],
    zahl: t.loesung.zahl,
    meineQuellen: eigene.map((q) => ({ i: q.i, titel: q.titel, herkunft: q.herkunft, text: q.text, kernsatz: q.kernsatz, geteilt: t.verlauf.some((v) => v.art === "teilen" && v.text === `${q.titel}: ${q.kernsatz}`) })),
    andere: a.quellen
      .map((q, i) => ({ i, titel: q.titel, besitzer: m[i % m.length] }))
      .filter((q) => q.besitzer && q.besitzer.userId !== ich.id)
      .map((q) => ({ i: q.i, titel: q.titel, vorname: q.besitzer!.vorname })),
    verlauf: t.verlauf,
    hinweiseUebrig: Math.max(0, Math.min(HINWEISE_MAX, a.hinweise.length) - t.hinweise),
    pruefung: t.pruefung,
    geloest,
    erklaerung: geloest ? a.erklaerung : "",
    letzte: t.nr + 1 >= inhalt.aufgaben.length,
  };
}

/* ------------------------------ Probetest zu zweit ------------------------------ */

const probeZustand = (r: RaumZeile) => (r.zustand as { probe?: ProbeZustand }).probe ?? null;
type ProbeTexte = Record<string, string>;
type ProbeKorrektur = { autor: number; punkte: Record<string, number[]> };

/** Wer korrigiert wen? Im Kreis: Person i korrigiert Person i+1 */
function partner(p: ProbeZustand, m: MitgliedZeile[]) {
  const teil = p.reihenfolge.filter((nr) => m.some((x) => x.id === nr && x.status === "drin"));
  return { teil, autorVon: (nr: number) => (teil.length > 1 ? teil[(teil.indexOf(nr) + 1) % teil.length] : -1) };
}

export async function probeAbgeben(ich: AktuellerNutzer, code: string, texte: ProbeTexte) {
  const { raum } = await raumFuer(ich, code, { laufend: true });
  const p = probeZustand(raum);
  const inhalt = inhaltVon<ProbeInhalt>(raum, "probe").daten;
  if (!p || !inhalt || raum.modus !== "probe") throw new NutzerFehler("Gerade läuft kein Probetest.");
  if (p.phase !== "schreiben" || Date.now() > new Date(p.ende).getTime() + 2 * 60_000) throw new NutzerFehler("Die Zeit ist um.");
  const sauber: ProbeTexte = {};
  for (const a of inhalt.aufgaben) sauber[a.id] = String(texte[a.id] ?? "").slice(0, 4000);
  await db.insert(lernraumAntwort).values({ raumId: raum.id, userId: ich.id, schritt: "probe:antwort", antwort: sauber }).onConflictDoNothing();
  await probeWeiter(raum.id);
}

export async function probeKorrigieren(ich: AktuellerNutzer, code: string, punkte: Record<string, number[]>) {
  const { raum, ich: m, mitglieder } = await raumFuer(ich, code, { laufend: true });
  const p = probeZustand(raum);
  const inhalt = inhaltVon<ProbeInhalt>(raum, "probe").daten;
  if (!p || !inhalt || p.phase !== "korrigieren") throw new NutzerFehler("Gerade wird nicht korrigiert.");
  const autor = partner(p, mitglieder).autorVon(m.id);
  if (autor < 0) throw new NutzerFehler("Du hast niemanden zum Korrigieren.");
  const sauber: Record<string, number[]> = {};
  for (const a of inhalt.aufgaben) {
    const z = punkte[a.id];
    if (!Array.isArray(z) || z.length !== a.raster.length) throw new NutzerFehler("Bitte jeden Rasterpunkt bewerten.");
    sauber[a.id] = a.raster.map((r, i) => Math.max(0, Math.min(r.punkte, Math.round(Number(z[i]) || 0))));
  }
  await db.insert(lernraumAntwort).values({ raumId: raum.id, userId: ich.id, schritt: "probe:korrektur", antwort: { autor, punkte: sauber } }).onConflictDoNothing();
  await probeWeiter(raum.id);
}

/** Phasen weiterschalten: alle abgegeben oder Zeit um → korrigieren; alle korrigiert → Prepped prüft gegen → Auswertung */
export async function probeWeiter(raumId: number) {
  let pruefen = false;
  await zustandAendern(raumId, async (z) => {
    const p = z.probe as ProbeZustand | undefined;
    if (!p) return { wert: null };
    const m = await alsSystem(async () => await db.select().from(lernraumMitglied).where(eq(lernraumMitglied.raumId, raumId)));
    const { teil } = partner(p, m);
    const antworten = await antwortenLesen(raumId, "probe:");
    const hat = (nr: number, schritt: string) => antworten.some((a) => a.schritt === schritt && a.userId === m.find((x) => x.id === nr)?.userId);
    if (p.phase === "schreiben" && (teil.every((nr) => hat(nr, "probe:antwort")) || Date.now() > new Date(p.ende).getTime() + 60_000)) {
      return { zustand: { ...z, probe: { ...p, phase: teil.length > 1 ? "korrigieren" : "auswertung" } }, wert: null };
    }
    if (p.phase === "korrigieren" && teil.every((nr) => hat(nr, "probe:korrektur"))) {
      pruefen = true;
      return { zustand: { ...z, probe: { ...p, phase: "prueft" } }, wert: null };
    }
    return { wert: null };
  });
  if (pruefen) after(() => probeGegenpruefen(raumId));
}

/** Prepped prüft die Korrekturen gegen – nur Antworten von Personen mit KI-Erlaubnis; Kosten trägt der Ersteller */
async function probeGegenpruefen(raumId: number) {
  await alsSystem(async () => {
    const [r] = await db.execute<{ ersteller_id: string; inhalt: unknown; zustand: unknown }>(sql`select ersteller_id, inhalt, zustand from lernraum where id = ${raumId}`).then((x) => x.rows);
    if (!r) return;
    const inhalt = ((r.inhalt as Record<string, { daten?: ProbeInhalt }>).probe?.daten ?? null) as ProbeInhalt | null;
    const p = (r.zustand as { probe?: ProbeZustand }).probe;
    if (!inhalt || !p) return;
    const [e] = await db.select({ id: user.id, rolle: user.role, benutzername: user.username }).from(user).where(eq(user.id, r.ersteller_id));
    const m = await db.select().from(lernraumMitglied).where(eq(lernraumMitglied.raumId, raumId));
    const antworten = await antwortenLesen(raumId, "probe:antwort");
    const ki: ProbeZustand["ki"] = {};
    const kiOhne: number[] = [];
    for (const nr of partner(p, m).teil) {
      const autor = m.find((x) => x.id === nr);
      const a = antworten.find((x) => x.userId === autor?.userId);
      if (!autor || !a) continue;
      if (!autor.ki || !e) {
        kiOhne.push(nr);
        continue;
      }
      try {
        ki[String(nr)] = await korrekturGegenpruefen({ id: e.id, rolle: (e.rolle ?? "mitglied") as AktuellerNutzer["rolle"], benutzername: e.benutzername ?? "", demo: null, ansichtVon: null }, inhalt, a.antwort as ProbeTexte);
      } catch (err) {
        console.warn("[lernraum] Gegenprüfung", err);
        kiOhne.push(nr);
      }
    }
    await zustandAendern(raumId, async (z) => ({ zustand: { ...z, probe: { ...(z.probe as ProbeZustand), phase: "auswertung", ki, kiOhne } }, wert: null }));
  });
}

export async function probeSicht(raum: RaumZeile, mitglieder: MitgliedZeile[], ich: AktuellerNutzer) {
  const inhalt = inhaltVon<ProbeInhalt>(raum, "probe").daten;
  const p0 = probeZustand(raum);
  if (!inhalt || !p0) return { phase: "bereit" as const, dauern: PROBE_DAUERN, aufgaben: inhalt?.aufgaben.length ?? 0 };
  // Zeit um? Dann beim Lesen weiterschalten
  if (p0.phase === "schreiben" && Date.now() > new Date(p0.ende).getTime() + 60_000) await probeWeiter(raum.id);
  const p = p0;
  const selbst = mitglieder.find((x) => x.userId === ich.id);
  const { teil, autorVon } = partner(p, mitglieder);
  const antworten = await antwortenLesen(raum.id, "probe:");
  const name = (nr: number) => mitglieder.find((x) => x.id === nr)?.vorname ?? "";
  const uid = (nr: number) => mitglieder.find((x) => x.id === nr)?.userId ?? "";
  const textVon = (nr: number) => (antworten.find((a) => a.schritt === "probe:antwort" && a.userId === uid(nr))?.antwort as ProbeTexte | undefined) ?? null;
  const korrekturVon = (nr: number) => (antworten.find((a) => a.schritt === "probe:korrektur" && a.userId === uid(nr))?.antwort as ProbeKorrektur | undefined) ?? null;
  const ichNr = selbst?.id ?? -1;
  const autor = autorVon(ichNr);
  const basis = {
    phase: p.phase,
    titel: inhalt.titel,
    minuten: p.minuten,
    ende: p.ende,
    status: teil.map((nr) => ({ vorname: name(nr), abgegeben: Boolean(textVon(nr)), korrigiert: Boolean(korrekturVon(nr)), ich: nr === ichNr })),
    aufgaben: inhalt.aufgaben.map((a) => ({ id: a.id, frage: a.frage, max: probeMax(a) })),
    meine: textVon(ichNr),
  };
  if (p.phase === "schreiben") return basis;
  const mitRaster = inhalt.aufgaben.map((a) => ({ id: a.id, frage: a.frage, max: probeMax(a), raster: a.raster, muster: a.muster }));
  if (p.phase === "korrigieren" || p.phase === "prueft") {
    return { ...basis, korrektur: autor >= 0 ? { autor: name(autor), antworten: textVon(autor) ?? {}, aufgaben: mitRaster, abgegeben: Boolean(korrekturVon(ichNr)) } : null };
  }
  const auswertung = teil.map((nr) => {
    const korrektor = teil.find((k) => autorVon(k) === nr) ?? -1;
    const k = korrekturVon(korrektor);
    const ki = p.ki[String(nr)] ?? null;
    const texte = textVon(nr) ?? {};
    let peer = 0;
    let kiSumme = 0;
    const max = inhalt.aufgaben.reduce((s, a) => s + probeMax(a), 0);
    const aufgaben = inhalt.aufgaben.map((a) => {
      const pp = k?.punkte[a.id] ?? a.raster.map(() => 0);
      const kp = ki?.[a.id]?.punkte ?? null;
      peer += pp.reduce((s, x) => s + x, 0);
      kiSumme += (kp ?? []).reduce((s, x) => s + x, 0);
      return {
        id: a.id,
        frage: a.frage,
        antwort: texte[a.id] ?? "",
        muster: a.muster,
        raster: a.raster.map((r, i) => ({ punkt: r.punkt, max: r.punkte, peer: pp[i] ?? 0, ki: kp ? (kp[i] ?? 0) : null })),
        kommentar: ki?.[a.id]?.kommentar ?? "",
        uneinig: kp ? a.raster.some((_, i) => (pp[i] ?? 0) !== (kp[i] ?? 0)) : false,
      };
    });
    return { autor: name(nr), korrektor: korrektor >= 0 ? name(korrektor) : "", ich: nr === ichNr, max, peer, ki: ki ? kiSumme : null, note: noteAusPunkten(peer, max), aufgaben, ohneKi: p.kiOhne.includes(nr) };
  });
  return { ...basis, auswertung };
}

/* ------------------------------ Sicht je Modus ------------------------------ */

export async function spielSicht(raum: RaumZeile, mitglieder: MitgliedZeile[], ich: AktuellerNutzer): Promise<unknown> {
  const meta = metaVon(raum);
  if (raum.modus === "kopf") return kopfSicht(raum, mitglieder, ich, meta.sprache);
  if (raum.modus === "fehler") return fehlerSicht(raum, mitglieder, ich);
  if (raum.modus === "team") return teamSicht(raum, mitglieder, ich);
  return probeSicht(raum, mitglieder, ich);
}

/** Ersteller: Runde erzwungen beenden (Kopf an Kopf), wenn jemand nicht weitermacht */
export async function kopfBeenden(ich: AktuellerNutzer, code: string) {
  const { raum } = await raumFuer(ich, code, { ersteller: true, laufend: true });
  await kopfVielleichtAbschliessen(raum.id, true);
}

/** Ersteller: Korrigieren/Schreiben vorzeitig beenden (Probetest), z. B. wenn jemand gegangen ist */
export async function probeVorzeitig(ich: AktuellerNutzer, code: string) {
  const { raum } = await raumFuer(ich, code, { ersteller: true, laufend: true });
  await zustandAendern(raum.id, async (z) => {
    const p = z.probe as ProbeZustand | undefined;
    if (!p || p.phase !== "schreiben") return { wert: null };
    return { zustand: { ...z, probe: { ...p, ende: new Date(Date.now() - 61_000).toISOString() } }, wert: null };
  });
  await probeWeiter(raum.id);
}


/** Alles, was der Browser im Raum braucht (Grunddaten + Modus), oder null, wenn es den Raum nicht gibt */
export async function raumVollSicht(ich: AktuellerNutzer, code: string): Promise<RaumSicht | null> {
  const s = await raumSicht(ich, code);
  if (!s) return null;
  const drin = s.sicht.ich?.status === "drin" && !s.sicht.abgelaufen;
  return { ...s.sicht, spiel: drin ? await spielSicht(s.raum, s.mitglieder, ich) : null };
}
