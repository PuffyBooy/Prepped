import "server-only";
/**
 * „Gemeinsam lernen“ (Schalter „gemeinsam_lernen“): Lernräume zu einem Thema. Seiten: Karte auf der Themenseite
 * (components/lernraum/GemeinsamKarte.tsx), der Raum unter /r/<code> (app/r/[code]/), Abfrage GET /api/raum/<code>.
 *
 * Regeln (Datenschutz, Kinderschutz):
 *   - Einladen NUR per Code (XXX-XXX, ohne 0/O/1/I), Link /r/<code> oder QR. Keine Listen, kein „wer lernt das auch“.
 *   - höchstens MAX_PERSONEN, gültig GUELTIG_STUNDEN. Wer kommt, klopft an; der Ersteller lässt herein oder nicht und kann
 *     entfernen. Andere sehen nur den Vornamen. Melden/Blockieren (lib/blockieren.ts) gilt auch hier: wer mit dem
 *     Ersteller blockiert ist, kommt nicht hinein (Antwort wie „gibt es nicht“); Blockieren entfernt die blockierte
 *     Person aus dem Raum (blockiert man den Ersteller, verlässt man ihn).
 *   - Kein freier Chat: Austausch nur über Bausteine (Kernsatz teilen, Schritt vorschlagen, Hinweis). Freie Antworten auf
 *     Aufgaben sehen die anderen erst bei der gemeinsamen Auswertung.
 *   - KI: Inhalte erzeugt nur der Ersteller (wenn er KI darf, kiHindernis); Antworten von Personen ohne KI-Erlaubnis
 *     werden ohne KI bewertet (Ankreuzen, kurze Antworten, Markieren, Reihenfolge).
 *   - Räume samt Antworten werden LOESCHEN_NACH_STUNDEN nach Ablauf gelöscht, eigene Duell-Ergebnisse nach ERGEBNIS_TAGE.
 * Live ohne WebSockets: der Browser fragt alle TAKT_MS nach (version zählt jede Änderung mit).
 */
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsNutzer, alsSystem } from "@/lib/db/rls";
import { aufgabeAntwort, blockierung, fehlerheft, lernraum, lernraumAntwort, lernraumErgebnis, lernraumMitglied } from "@/lib/db/schema";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import type { Thema } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { fehlerErzeugen, kopfErzeugen, probeErzeugen, teamErzeugen } from "@/lib/lernraum-ki";
import {
  CODE_LAENGE,
  CODE_ZEICHEN,
  ERGEBNIS_TAGE,
  GUELTIG_STUNDEN,
  LOESCHEN_NACH_STUNDEN,
  MAX_PERSONEN,
  NIVEAU_OHNE_KI,
  type MitgliedSicht,
  type Modus,
  type RaumSicht,
} from "@/lib/lernraum-teile";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { tutorEinstellungenLesen } from "@/lib/tutor";

export type RaumZeile = typeof lernraum.$inferSelect;
export type MitgliedZeile = typeof lernraumMitglied.$inferSelect;
/** Was beim Anlegen über das Thema gemerkt wird (damit niemand im Raum das Thema selbst sehen können muss) */
export type RaumMeta = { titel: string; fachName: string; sprache: boolean };
type InhaltEintrag = { status: "baut" | "fertig" | "fehler"; fehler?: string; daten?: unknown };

/** Wie viele offene Räume eine Person gleichzeitig haben darf */
const OFFENE_RAEUME_MAX = 3;

/* ------------------------------ KI erlaubt? ------------------------------ */

/** null = die Person darf hier KI nutzen; sonst ein freundlicher Grund (Eltern-Zustimmung wie beim Tutor) */
export async function kiHindernis(ich: AktuellerNutzer): Promise<string | null> {
  if (ich.ansichtVon) return "Nur ansehen: KI geht hier nicht.";
  if (ich.demo) return "In der Demo gibt es keine KI-Lernräume.";
  if (!(await schalterAn("ki_tutor", ich))) return "Die KI ist gerade ausgeschaltet.";
  const sperre = await kiSperreStreng(ich);
  if (sperre) return sperre.text;
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return "Stimm zuerst im Tutor dem Hinweis zur KI zu.";
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return "Die KI ist noch nicht eingerichtet.";
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return budget.grund;
  return null;
}

/* ------------------------------ Code ------------------------------ */

function neuerCode(): string {
  let c = "";
  for (let i = 0; i < CODE_LAENGE; i++) c += CODE_ZEICHEN[randomInt(CODE_ZEICHEN.length)];
  return c;
}

/** Raum zum Code – als System (wer anklopft, ist noch nicht im Raum und sähe ihn über RLS nicht) */
export async function raumNachCode(code: string): Promise<RaumZeile | null> {
  const [r] = await alsSystem(async () => await db.select().from(lernraum).where(eq(lernraum.code, code)));
  return r ?? null;
}

export const istAbgelaufen = (r: Pick<RaumZeile, "gueltigBis" | "status">) => r.gueltigBis.getTime() <= Date.now() || r.status === "fertig";

/* ------------------------------ Startniveau ------------------------------ */

/**
 * Startniveau in diesem Thema: zuerst das letzte eigene Duell-Ergebnis (30 Tage), sonst die eigenen Antworten auf
 * Aufgaben des Themas (aufgabe_antwort, ab 5) und offene Fehler im Fehlerheft; ohne Daten Niveau 2. Ohne KI höchstens 3.
 */
export async function startNiveau(userId: string, themaId: string, ki: boolean): Promise<number> {
  const max = ki ? 5 : NIVEAU_OHNE_KI;
  const [letzt] = await db
    .select({ niveau: lernraumErgebnis.niveau })
    .from(lernraumErgebnis)
    .where(and(eq(lernraumErgebnis.userId, userId), eq(lernraumErgebnis.themaId, themaId)))
    .orderBy(desc(lernraumErgebnis.erstelltAm))
    .limit(1);
  if (letzt) return Math.min(max, Math.max(1, letzt.niveau));
  const [a] = await db
    .select({ n: sql<number>`count(*)::int`, r: sql<number>`count(*) filter (where ${aufgabeAntwort.richtig})::int` })
    .from(aufgabeAntwort)
    .where(and(eq(aufgabeAntwort.userId, userId), eq(aufgabeAntwort.themaId, themaId)));
  const [f] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.themaId, themaId)));
  let n = 2;
  if ((a?.n ?? 0) >= 5) {
    const quote = (a!.r ?? 0) / a!.n;
    n = quote >= 0.9 ? 5 : quote >= 0.75 ? 4 : quote >= 0.55 ? 3 : quote >= 0.35 ? 2 : 1;
  }
  if ((f?.n ?? 0) >= 5) n -= 1;
  return Math.min(max, Math.max(1, n));
}

/* ------------------------------ Anlegen ------------------------------ */

/** Räume, die über LOESCHEN_NACH_STUNDEN abgelaufen sind, samt Antworten; Duell-Ergebnisse nach ERGEBNIS_TAGE (System) */
export async function lernraeumeAufraeumen() {
  await alsSystem(async () => {
    await db.delete(lernraum).where(sql`${lernraum.gueltigBis} < now() - make_interval(hours => ${LOESCHEN_NACH_STUNDEN})`);
    await db.delete(lernraumErgebnis).where(sql`${lernraumErgebnis.erstelltAm} < now() - make_interval(days => ${ERGEBNIS_TAGE})`);
  });
}

/** Neuer Raum: Ersteller ist gleich drin; die KI baut die Inhalte für den Modus im Hintergrund (inhaltBauen). */
export async function raumAnlegen(ich: AktuellerNutzer, thema: Thema, meta: RaumMeta, modus: Modus): Promise<RaumZeile> {
  await lernraeumeAufraeumen();
  const [offen] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(lernraum)
    .where(and(eq(lernraum.erstellerId, ich.id), gt(lernraum.gueltigBis, new Date()), sql`${lernraum.status} <> 'fertig'`));
  if ((offen?.n ?? 0) >= OFFENE_RAEUME_MAX) throw new NutzerFehler(`Du hast schon ${OFFENE_RAEUME_MAX} offene Lernräume. Schließ zuerst einen.`);
  const niveau = await startNiveau(ich.id, thema.id, true);
  for (let versuch = 0; versuch < 8; versuch++) {
    const code = neuerCode();
    const [r] = await db
      .insert(lernraum)
      .values({
        code,
        erstellerId: ich.id,
        themaId: thema.id,
        fach: thema.fach,
        modus,
        inhalt: { [modus]: { status: "baut" } },
        zustand: { meta },
        gueltigBis: new Date(Date.now() + GUELTIG_STUNDEN * 3600_000),
      })
      .onConflictDoNothing()
      .returning();
    if (!r) continue;
    await db.insert(lernraumMitglied).values({ raumId: r.id, userId: ich.id, vorname: vornameVon(ich), status: "drin", niveau, ki: true });
    return r;
  }
  throw new Error("Kein freier Code gefunden");
}

/** Nur der Vorname (nie Nachname, Benutzername oder Schule) */
export function vornameVon(ich: Pick<AktuellerNutzer, "vorname">): string {
  const v = (ich.vorname || "").trim().split(/\s+/)[0] ?? "";
  return v.slice(0, 40) || "Jemand";
}

/** Die KI baut den Inhalt für einen Modus (im Namen des Erstellers, läuft nach der Antwort weiter) */
export async function inhaltBauen(ich: AktuellerNutzer, raumId: number, modus: Modus, thema: Thema, meta: RaumMeta) {
  return alsNutzer({ id: ich.id, rolle: ich.rolle }, async () => {
    await inhaltSetzen(raumId, modus, { status: "baut" });
    try {
      const daten =
        modus === "kopf"
          ? await kopfErzeugen(ich, thema, meta.fachName, meta.sprache)
          : modus === "fehler"
            ? { texte: [await fehlerErzeugen(ich, thema, meta.fachName, meta.sprache)] }
            : modus === "team"
              ? await teamErzeugen(ich, thema, meta.fachName, meta.sprache)
              : await probeErzeugen(ich, thema, meta.fachName, meta.sprache);
      await inhaltSetzen(raumId, modus, { status: "fertig", daten });
    } catch (e) {
      await inhaltSetzen(raumId, modus, { status: "fehler", fehler: fehlerText(e, "lernraum") });
    }
  });
}

async function inhaltSetzen(raumId: number, modus: Modus, e: InhaltEintrag) {
  await db
    .update(lernraum)
    .set({ inhalt: sql`${lernraum.inhalt} || jsonb_build_object(${modus}::text, ${JSON.stringify(e)}::jsonb)`, version: sql`${lernraum.version} + 1` })
    .where(eq(lernraum.id, raumId));
}

export function inhaltVon<T>(r: RaumZeile, modus: Modus = r.modus as Modus): { status: InhaltEintrag["status"] | "fehlt"; fehler?: string; daten: T | null } {
  const e = (r.inhalt as Record<string, InhaltEintrag | undefined>)[modus];
  if (!e) return { status: "fehlt", daten: null };
  return { status: e.status, fehler: e.fehler, daten: e.status === "fertig" ? (e.daten as T) : null };
}

export const metaVon = (r: RaumZeile): RaumMeta => ((r.zustand as { meta?: RaumMeta }).meta ?? { titel: r.themaId, fachName: r.fach, sprache: false });

/* ------------------------------ Mitglieder ------------------------------ */

export async function mitgliederLesen(raumId: number): Promise<MitgliedZeile[]> {
  return alsSystem(async () => await db.select().from(lernraumMitglied).where(eq(lernraumMitglied.raumId, raumId)).orderBy(asc(lernraumMitglied.id)));
}

export const drinnen = (m: MitgliedZeile[]) => m.filter((x) => x.status === "drin");

/** Sind beide in einem (noch nicht gelöschten) Raum? Für „Person melden“ (lib/meldungen.ts) */
export async function gemeinsamImRaum(a: string, b: string): Promise<boolean> {
  const [z] = await alsSystem(async () => await
    db.execute<{ n: number }>(sql`select count(*)::int as n from lernraum_mitglied x join lernraum_mitglied y on x.raum_id = y.raum_id where x.user_id = ${a} and y.user_id = ${b} and x.status in ('drin', 'klopft', 'entfernt') and y.status in ('drin', 'klopft', 'entfernt', 'abgelehnt')`).then((r) => r.rows),
  );
  return Number(z?.n ?? 0) > 0;
}

/** Blockierungen unter den Personen (in beide Richtungen) */
async function blockiertePaare(ids: string[]): Promise<{ von: string; ziel: string }[]> {
  if (ids.length < 2) return [];
  return db
    .select({ von: blockierung.userId, ziel: blockierung.blockiertId })
    .from(blockierung)
    .where(and(inArray(blockierung.userId, ids), inArray(blockierung.blockiertId, ids)));
}

/**
 * Melden/Blockieren gilt auch hier: Wer blockiert wurde (von wem im Raum auch immer), ist draußen; wer den Ersteller
 * blockiert (oder von ihm blockiert ist), ebenso. Läuft bei jedem Lesen des Raums – so wirkt eine Blockierung sofort.
 */
async function blockierteEntfernen(r: RaumZeile, m: MitgliedZeile[]): Promise<boolean> {
  const aktiv = m.filter((x) => x.status === "drin" || x.status === "klopft");
  const paare = await blockiertePaare(aktiv.map((x) => x.userId));
  if (!paare.length) return false;
  const raus = new Set<string>();
  for (const p of paare) {
    if (p.ziel === r.erstellerId) raus.add(p.von);
    else raus.add(p.ziel);
  }
  raus.delete(r.erstellerId);
  if (!raus.size) return false;
  await alsSystem(async () => {
    await db
      .update(lernraumMitglied)
      .set({ status: "entfernt" })
      .where(and(eq(lernraumMitglied.raumId, r.id), inArray(lernraumMitglied.userId, [...raus])));
    await db.update(lernraum).set({ version: sql`${lernraum.version} + 1` }).where(eq(lernraum.id, r.id));
  });
  for (const x of m) if (raus.has(x.userId)) x.status = "entfernt";
  return true;
}

export type AnklopfenErgebnis = { ok: true; status: string } | { ok: false; text: string };
const NICHT_DA = "Diesen Raum gibt es nicht (mehr). Prüf den Code.";

/** Anklopfen (Code oder Link): legt eine Zeile „klopft“ an. Der Ersteller sieht „Mia möchte rein“. */
export async function anklopfen(ich: AktuellerNutzer, code: string): Promise<AnklopfenErgebnis> {
  const r = await raumNachCode(code);
  if (!r || istAbgelaufen(r)) return { ok: false, text: NICHT_DA };
  const m = await mitgliederLesen(r.id);
  const ich2 = m.find((x) => x.userId === ich.id);
  if (ich2?.status === "drin" || ich2?.status === "klopft") return { ok: true, status: ich2.status };
  if (ich2?.status === "abgelehnt" || ich2?.status === "entfernt") return { ok: false, text: "Du bist in diesem Raum nicht (mehr) dabei." };
  if ((await blockiertePaare([ich.id, r.erstellerId])).length) return { ok: false, text: NICHT_DA };
  if (m.filter((x) => x.status === "drin" || x.status === "klopft").length >= MAX_PERSONEN) return { ok: false, text: `Der Raum ist voll (höchstens ${MAX_PERSONEN} Personen).` };
  const ki = !(await kiHindernis(ich));
  const niveau = await startNiveau(ich.id, r.themaId, ki);
  if (ich2) {
    await db.update(lernraumMitglied).set({ status: "klopft", vorname: vornameVon(ich), ki, niveau }).where(eq(lernraumMitglied.id, ich2.id));
  } else {
    await db.insert(lernraumMitglied).values({ raumId: r.id, userId: ich.id, vorname: vornameVon(ich), status: "klopft", ki, niveau }).onConflictDoNothing();
  }
  await versionHoch(r.id);
  return { ok: true, status: "klopft" };
}

export async function versionHoch(raumId: number) {
  await alsSystem(async () => await db.update(lernraum).set({ version: sql`${lernraum.version} + 1` }).where(eq(lernraum.id, raumId)));
}

/** Raum für eine Person, die drin ist (sonst NutzerFehler) */
export async function raumFuer(ich: AktuellerNutzer, code: string, opt: { ersteller?: boolean; laufend?: boolean } = {}) {
  const r = await raumNachCode(code);
  if (!r) throw new NutzerFehler(NICHT_DA);
  if (istAbgelaufen(r)) throw new NutzerFehler("Dieser Raum ist abgelaufen.");
  const m = await mitgliederLesen(r.id);
  const ich2 = m.find((x) => x.userId === ich.id && x.status === "drin");
  if (!ich2) throw new NutzerFehler("Du bist (noch) nicht im Raum.");
  if (opt.ersteller && r.erstellerId !== ich.id) throw new NutzerFehler("Das darf nur, wer den Raum gestartet hat.");
  if (opt.laufend && r.status !== "laeuft") throw new NutzerFehler("Die Runde hat noch nicht begonnen.");
  return { raum: r, mitglieder: m, ich: ich2 };
}

/** Ersteller: Reinlassen oder Nein */
export async function reinlassen(ich: AktuellerNutzer, code: string, nr: number, ja: boolean) {
  const { raum, mitglieder } = await raumFuer(ich, code, { ersteller: true });
  const z = mitglieder.find((x) => x.id === nr && x.status === "klopft");
  if (!z) throw new NutzerFehler("Diese Person klopft nicht (mehr) an.");
  if (ja && drinnen(mitglieder).length >= MAX_PERSONEN) throw new NutzerFehler(`Der Raum ist voll (höchstens ${MAX_PERSONEN} Personen).`);
  await db.update(lernraumMitglied).set({ status: ja ? "drin" : "abgelehnt" }).where(and(eq(lernraumMitglied.id, z.id), eq(lernraumMitglied.raumId, raum.id)));
  await versionHoch(raum.id);
}

/** Ersteller: Person entfernen */
export async function entfernen(ich: AktuellerNutzer, code: string, nr: number) {
  const { raum, mitglieder } = await raumFuer(ich, code, { ersteller: true });
  const z = mitglieder.find((x) => x.id === nr && x.userId !== ich.id);
  if (!z) throw new NutzerFehler("Diese Person ist nicht im Raum.");
  await db.update(lernraumMitglied).set({ status: "entfernt" }).where(and(eq(lernraumMitglied.id, z.id), eq(lernraumMitglied.raumId, raum.id)));
  await versionHoch(raum.id);
}

/** Verlassen; verlässt der Ersteller den Raum, ist er für alle zu (und wird nach 24 h gelöscht) */
export async function verlassen(ich: AktuellerNutzer, code: string) {
  const r = await raumNachCode(code);
  if (!r) return;
  if (r.erstellerId === ich.id) {
    await db.update(lernraum).set({ status: "fertig", gueltigBis: new Date(), version: sql`${lernraum.version} + 1` }).where(eq(lernraum.id, r.id));
    return;
  }
  await db
    .update(lernraumMitglied)
    .set({ status: "verlassen" })
    .where(and(eq(lernraumMitglied.raumId, r.id), eq(lernraumMitglied.userId, ich.id), inArray(lernraumMitglied.status, ["drin", "klopft"])));
  await versionHoch(r.id);
}

/** Eigenes Niveau selbst wählen (Kopf an Kopf, vor der Runde); ohne KI höchstens NIVEAU_OHNE_KI */
export async function niveauWaehlen(ich: AktuellerNutzer, code: string, niveau: number) {
  const { raum, ich: m } = await raumFuer(ich, code);
  const max = m.ki ? 5 : NIVEAU_OHNE_KI;
  if (!Number.isInteger(niveau) || niveau < 1 || niveau > max) throw new NutzerFehler(max === 5 ? "Niveau 1 bis 5." : `Ohne KI geht Niveau 1 bis ${max}.`);
  await db.update(lernraumMitglied).set({ niveau }).where(eq(lernraumMitglied.id, m.id));
  await versionHoch(raum.id);
}

/* ------------------------------ Gemeinsamer Zustand ------------------------------ */

/**
 * Zustand eines Raums ändern – in einer Transaktion mit Sperre auf der Zeile (mehrere Personen klicken gleichzeitig).
 * fn bekommt den aktuellen Zustand und gibt den neuen zurück (oder undefined = unverändert).
 */
export async function zustandAendern<T>(raumId: number, fn: (z: Record<string, unknown>, r: RaumZeile) => Promise<{ zustand?: Record<string, unknown>; status?: string; wert: T }>): Promise<T> {
  return db.transaction(async (tx) => {
    const [r] = await tx.select().from(lernraum).where(eq(lernraum.id, raumId)).for("update");
    if (!r) throw new NutzerFehler(NICHT_DA);
    const z = structuredClone((r.zustand ?? {}) as Record<string, unknown>);
    const e = await fn(z, r);
    if (e.zustand || e.status) {
      await tx
        .update(lernraum)
        .set({ ...(e.zustand ? { zustand: e.zustand } : {}), ...(e.status ? { status: e.status } : {}), version: sql`${lernraum.version} + 1` })
        .where(eq(lernraum.id, raumId));
    }
    return e.wert;
  });
}

/** Antworten im Raum (alle Personen) – nur nach der Rechteprüfung, für die gemeinsame Auswertung */
export async function antwortenLesen(raumId: number, praefix: string) {
  return alsSystem(async () => await
    db
      .select()
      .from(lernraumAntwort)
      .where(and(eq(lernraumAntwort.raumId, raumId), sql`${lernraumAntwort.schritt} like ${praefix + "%"}`))
      .orderBy(asc(lernraumAntwort.id)),
  );
}

/* ------------------------------ Sicht für den Browser ------------------------------ */

export function mitgliedSicht(m: MitgliedZeile, r: RaumZeile, ich: AktuellerNutzer, blockiert: Set<string>): MitgliedSicht {
  const selbst = m.userId === ich.id;
  return {
    nr: m.id,
    vorname: m.vorname,
    status: m.status,
    ersteller: m.userId === r.erstellerId,
    ich: selbst,
    niveau: m.niveau,
    punkte: m.punkte,
    siege: m.siege,
    ki: selbst ? m.ki : false,
    // für Melden/Blockieren (components/MeldenBlockieren.tsx); kein Profil, kein Name
    ...(selbst ? {} : { uid: m.userId, blockiert: blockiert.has(m.userId) }),
  };
}

export type SichtGrund = Omit<RaumSicht, "spiel">;

/** Grunddaten des Raums für die Person (null = Raum gibt es nicht). Wer nicht drin ist, sieht nur sich selbst. */
export async function raumSicht(ich: AktuellerNutzer, code: string): Promise<{ sicht: SichtGrund; raum: RaumZeile; mitglieder: MitgliedZeile[] } | null> {
  const r = await raumNachCode(code);
  if (!r) return null;
  const m = await mitgliederLesen(r.id);
  if (!istAbgelaufen(r)) await blockierteEntfernen(r, m);
  const selbst = m.find((x) => x.userId === ich.id) ?? null;
  const drin = selbst?.status === "drin";
  const ersteller = r.erstellerId === ich.id;
  const meta = metaVon(r);
  const blockiert = new Set((await blockiertePaare(m.map((x) => x.userId))).filter((p) => p.von === ich.id).map((p) => p.ziel));
  const inhalt = inhaltVon(r);
  const sicht: SichtGrund = {
    code: r.code,
    modus: r.modus as Modus,
    status: r.status as SichtGrund["status"],
    abgelaufen: istAbgelaufen(r),
    gueltigBis: r.gueltigBis.toISOString(),
    version: r.version,
    thema: { id: r.themaId, titel: meta.titel, fach: r.fach, fachName: meta.fachName, sprache: meta.sprache },
    ersteller,
    ich: selbst ? mitgliedSicht(selbst, r, ich, blockiert) : null,
    mitglieder: drin ? drinnen(m).map((x) => mitgliedSicht(x, r, ich, blockiert)) : [],
    klopfende: ersteller ? m.filter((x) => x.status === "klopft").map((x) => mitgliedSicht(x, r, ich, blockiert)) : [],
    inhalt: { status: inhalt.status, fehler: inhalt.fehler },
    kiIch: drin ? selbst!.ki : false,
  };
  // Ersteller nur mit Vornamen, auch für Wartende („Warte, bis Alex dich hereinlässt“)
  if (!drin) {
    const e = m.find((x) => x.userId === r.erstellerId);
    if (e) sicht.mitglieder = [{ nr: e.id, vorname: e.vorname, status: "drin", ersteller: true, ich: false, niveau: 0, punkte: 0, siege: 0, ki: false }];
  }
  return { sicht, raum: r, mitglieder: m };
}

/** Fehlertext für die Antwort an den Browser */
export function fehlerAntwort(e: unknown): { ok: false; text: string } {
  return { ok: false, text: fehlerText(e, "lernraum") };
}
