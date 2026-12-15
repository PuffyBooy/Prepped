"use server";
/**
 * „Gemeinsam lernen“ (Schalter „gemeinsam_lernen“): Server-Aktionen für die Karte auf der Themenseite und den Raum
 * /r/<code>. Regeln und Datenschutz: lib/lernraum.ts, Modi: lib/lernraum-spiel.ts. Nicht in der Demo, nicht beim
 * „Als Nutzer ansehen“.
 */
import { after } from "next/server";
import { pruefeText, pruefeTextOderNull, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import {
  anklopfen,
  entfernen,
  fehlerAntwort,
  inhaltBauen,
  inhaltVon,
  kiHindernis,
  niveauWaehlen,
  raumAnlegen,
  raumFuer,
  reinlassen,
  verlassen,
} from "@/lib/lernraum";
import {
  fehlerAbgeben,
  fehlerJetztDu,
  kopfAntworten,
  kopfBeenden,
  kopfNeueRunde,
  losgehen,
  modusSetzen,
  probeAbgeben,
  probeKorrigieren,
  probeVorzeitig,
  teamHinweis,
  teamPruefen,
  teamTeilen,
  teamVorschlagen,
  teamWeiter,
} from "@/lib/lernraum-spiel";
import { codeNormalisieren, istFehlerArt, istModus, type Modus } from "@/lib/lernraum-teile";
import { NutzerFehler } from "@/lib/fehler";
import { demoSperre, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { inhaltOptionen } from "@/lib/zugang";

export type RaumErgebnis = { ok: boolean; text: string; code?: string; richtig?: boolean; rueckmeldung?: string };

async function wer(): Promise<AktuellerNutzer> {
  await funktionPflicht("gemeinsam_lernen");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) throw new NutzerFehler(demo);
  if (ich.ansichtVon) throw new NutzerFehler("Nur ansehen: im Lernraum geht hier nichts.");
  return ich;
}

function codeAus(c: unknown): string {
  const code = codeNormalisieren(pruefeText(c, "code", 40));
  if (!code) throw new NutzerFehler("Der Code hat 6 Zeichen, z. B. K7Q-42F.");
  return code;
}

/** Thema im Namen des Erstellers lesen (für die KI) */
async function themaFuer(ich: AktuellerNutzer, themaId: string) {
  const [fachSlug, slug] = themaId.split("/");
  const fach = await fachLesen(fachSlug ?? "", { demo: Boolean(ich.demo) });
  const thema = fach ? await themaLesen(fach.slug, slug ?? "", await inhaltOptionen(ich)) : null;
  if (!fach || !thema) throw new NutzerFehler("Dieses Thema gibt es für dich nicht.");
  return { fach, thema, meta: { titel: thema.titel, fachName: fach.name, sprache: (await fachTypLesen(fach)).typ === "sprache" } };
}

async function los(fn: () => Promise<RaumErgebnis | void>): Promise<RaumErgebnis> {
  try {
    return (await fn()) ?? { ok: true, text: "" };
  } catch (e) {
    return fehlerAntwort(e);
  }
}

/** „Raum starten“ auf der Themenseite: die KI des Erstellers baut die Aufgaben einmal für alle */
export async function raumStartenAktion(themaId: unknown, modus: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const ich = await wer();
    const id = pruefeText(themaId, "thema", 200);
    if (!istModus(modus)) throw new NutzerFehler("Bitte einen Modus wählen.");
    const hindernis = await kiHindernis(ich);
    if (hindernis) throw new NutzerFehler(`Einen Raum starten geht nur mit KI: ${hindernis} Beitreten mit einem Code geht trotzdem.`);
    const warten = bremse("lernraum", ich.id);
    if (warten) throw new NutzerFehler(warteText(warten));
    const { thema, meta } = await themaFuer(ich, id);
    const r = await raumAnlegen(ich, thema, meta, modus);
    after(() => inhaltBauen(ich, r.id, modus, thema, meta));
    return { ok: true, text: "", code: r.code };
  });
}

/** „Code eingeben“: nur prüfen, ob es den Code geben kann (die Seite /r/<code> sagt dann mehr) */
export async function codePruefenAktion(code: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    await wer();
    return { ok: true, text: "", code: codeAus(code) };
  });
}

/** „Anklopfen“ */
export async function anklopfenAktion(code: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const ich = await wer();
    const c = codeAus(code);
    const warten = bremse("lernraumCode", ich.id);
    if (warten) throw new NutzerFehler(warteText(warten));
    const r = await anklopfen(ich, c);
    return r.ok ? { ok: true, text: r.status } : { ok: false, text: r.text };
  });
}

export async function reinlassenAktion(code: unknown, nr: unknown, ja: unknown): Promise<RaumErgebnis> {
  return los(async () => reinlassen(await wer(), codeAus(code), pruefeZahl(nr, "nr"), ja === true));
}

export async function entfernenAktion(code: unknown, nr: unknown): Promise<RaumErgebnis> {
  return los(async () => entfernen(await wer(), codeAus(code), pruefeZahl(nr, "nr")));
}

export async function verlassenAktion(code: unknown): Promise<RaumErgebnis> {
  return los(async () => verlassen(await wer(), codeAus(code)));
}

export async function niveauAktion(code: unknown, niveau: unknown): Promise<RaumErgebnis> {
  return los(async () => niveauWaehlen(await wer(), codeAus(code), pruefeZahl(niveau, "niveau")));
}

/** Ersteller im Warteraum: anderen Modus wählen (die KI baut ihn, falls er noch fehlt) */
export async function modusAktion(code: unknown, modus: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const ich = await wer();
    if (!istModus(modus)) throw new NutzerFehler("Bitte einen Modus wählen.");
    const raum = await modusSetzen(ich, codeAus(code), modus);
    await bauenWennNoetig(ich, raum.id, raum.themaId, modus, inhaltVon({ ...raum, modus }, modus).status);
  });
}

/** Ersteller: nochmal bauen lassen, wenn die KI einen Fehler hatte */
export async function nochmalAktion(code: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const ich = await wer();
    const { raum } = await raumFuer(ich, codeAus(code), { ersteller: true });
    await bauenWennNoetig(ich, raum.id, raum.themaId, raum.modus as Modus, inhaltVon(raum).status);
  });
}

async function bauenWennNoetig(ich: AktuellerNutzer, raumId: number, themaId: string, modus: Modus, status: string) {
  if (status === "fertig" || status === "baut") return;
  const hindernis = await kiHindernis(ich);
  if (hindernis) throw new NutzerFehler(hindernis);
  const warten = bremse("lernraum", ich.id);
  if (warten) throw new NutzerFehler(warteText(warten));
  const { thema, meta } = await themaFuer(ich, themaId);
  after(() => inhaltBauen(ich, raumId, modus, thema, meta));
}

export async function losAktion(code: unknown, minuten: unknown): Promise<RaumErgebnis> {
  return los(async () => losgehen(await wer(), codeAus(code), pruefeZahlOderNull(minuten ?? null, "minuten")));
}

/* ---------- Kopf an Kopf ---------- */

export async function kopfAntwortAktion(code: unknown, index: unknown, wahl: unknown, text: unknown, zeitMs: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const r = await kopfAntworten(await wer(), codeAus(code), pruefeZahl(index, "index"), pruefeZahlOderNull(wahl ?? null, "wahl"), pruefeTextOderNull(text ?? null, "text", 1000), pruefeZahl(zeitMs, "zeit"));
    return { ok: true, text: "", ...r };
  });
}

export async function kopfRundeAktion(code: unknown, revanche: unknown): Promise<RaumErgebnis> {
  return los(async () => kopfNeueRunde(await wer(), codeAus(code), revanche === true));
}

export async function kopfBeendenAktion(code: unknown): Promise<RaumErgebnis> {
  return los(async () => kopfBeenden(await wer(), codeAus(code)));
}

/* ---------- Fehler finden ---------- */

export async function fehlerAbgebenAktion(code: unknown, textId: unknown, markiert: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    if (!Array.isArray(markiert) || markiert.length > 10) throw new NutzerFehler("Die Markierung passt nicht.");
    const liste = markiert.map((x) => {
      const o = x as { satz?: unknown; art?: unknown };
      if (!istFehlerArt(o.art)) throw new NutzerFehler("Bitte zu jedem Satz eine Begründung wählen.");
      return { satz: pruefeZahl(o.satz, "satz"), art: o.art };
    });
    await fehlerAbgeben(await wer(), codeAus(code), pruefeText(textId, "text", 40), liste);
  });
}

export async function jetztDuAktion(code: unknown, seite: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const ich = await wer();
    const warten = bremse("lernraumKi", ich.id);
    if (warten) throw new NutzerFehler(warteText(warten));
    await fehlerJetztDu(ich, codeAus(code), pruefeText(seite, "seite", 200));
    return { ok: true, text: "Dein Fehlertext ist fertig. Jetzt sind die anderen dran." };
  });
}

/* ---------- Teamaufgabe ---------- */

export async function teamAktion(code: unknown, art: unknown, wert: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const ich = await wer();
    const c = codeAus(code);
    const w = (wert ?? {}) as Record<string, unknown>;
    const zahl = (k: string) => (w[k] === undefined || w[k] === null ? undefined : pruefeZahl(w[k], k));
    if (art === "teilen") return void (await teamTeilen(ich, c, pruefeZahl(w.quelle, "quelle")));
    if (art === "vorschlag")
      return void (await teamVorschlagen(ich, c, { karte: zahl("karte"), links: zahl("links"), rechts: zahl("rechts"), weg: zahl("weg"), zahl: w.zahl === undefined ? undefined : pruefeText(w.zahl, "zahl", 30) }));
    if (art === "hinweis") return void (await teamHinweis(ich, c));
    if (art === "pruefen") return void (await teamPruefen(ich, c));
    if (art === "weiter") return void (await teamWeiter(ich, c));
    throw new NutzerFehler("Das geht hier nicht.");
  });
}

/* ---------- Probetest zu zweit ---------- */

export async function probeAbgebenAktion(code: unknown, texte: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const t = (texte ?? {}) as Record<string, unknown>;
    const sauber: Record<string, string> = {};
    for (const [k, v] of Object.entries(t).slice(0, 10)) sauber[pruefeText(k, "aufgabe", 20)] = pruefeText(v, "antwort", 4000);
    await probeAbgeben(await wer(), codeAus(code), sauber);
  });
}

export async function probeKorrekturAktion(code: unknown, punkte: unknown): Promise<RaumErgebnis> {
  return los(async () => {
    const p = (punkte ?? {}) as Record<string, unknown>;
    const sauber: Record<string, number[]> = {};
    for (const [k, v] of Object.entries(p).slice(0, 10)) {
      if (!Array.isArray(v) || v.length > 10) throw new NutzerFehler("Bitte jeden Rasterpunkt bewerten.");
      sauber[pruefeText(k, "aufgabe", 20)] = v.map((x) => pruefeZahl(x, "punkte"));
    }
    await probeKorrigieren(await wer(), codeAus(code), sauber);
  });
}

export async function probeVorzeitigAktion(code: unknown): Promise<RaumErgebnis> {
  return los(async () => probeVorzeitig(await wer(), codeAus(code)));
}
