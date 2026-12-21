import "server-only";
import { randomInt } from "node:crypto";
import { cache as proAnfrage } from "react";
import { and, asc, eq, gt, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einloeseCode, einloesung, klassenMitglied, plan, planZuweisung, schulMitglied, user } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { gruppenPassVon } from "@/lib/gruppen-pass";
import { heuteInWien } from "@/lib/zeit";
import { FUNKTIONS_LISTE, GRENZEN_LISTE, plusText, plusTitel, type Aufgabe, type Funktion, type Grenze, type PlanInfo, type PlanQuelle, type PlusAnzeige } from "@/lib/plaene-katalog";

/**
 * Etappe 3: Pläne (Gratis, Plus, Schul-Plan …), Startphase, Gründer-Vorteil und Einlösecodes.
 *
 * Wer was darf, entscheidet planVon():
 *   1. Admin → alles
 *   2. der beste gültige Plan aus plan_zuweisung (Person, eine ihrer Klassen, eine ihrer BESTÄTIGTEN Schulen)
 *   2b. Etappe 5: Gruppen-Pass (lib/gruppen-pass.ts, Schalter „einladungslinks“) – Plan „gruppen_pass“, wenn eine Gruppe der
 *       Person genug Mitglieder mit bestätigter E-Mail hat; gegen eine Zuweisung gewinnt der höhere Rang
 *   3. Gründer-Vorteil: wer sich bis zum Ende der Startphase registriert hat, hat danach noch n Monate Plus
 *   4. sonst Gratis
 * In der Startphase gilt zusätzlich alles aus Plus (Funktionen frei, Grenzen mindestens wie Plus) – die KI-Limits
 * (Tutor-Fragen pro Tag, Budget, Kostenbremse) gelten trotzdem.
 */

export type PlanZeile = typeof plan.$inferSelect;

/* ------------------------------ Startphase ------------------------------ */

export type StartphaseEinstellung = {
  /** Schalter „Startphase: alles gratis“ */
  an: boolean;
  /** letzter Tag der Startphase (YYYY-MM-DD) */
  bis: string;
  /** so viele Tage vor dem Ende kommen Banner und Mail */
  vorlaufTage: number;
  /** Gründer-Vorteil: so viele Monate Plus nach dem Ende für alle, die bis dahin registriert sind (0 = aus) */
  gruenderMonate: number;
};

const START_SCHLUESSEL = "plaene_startphase";
export const STARTPHASE_VORGABE: StartphaseEinstellung = { an: true, bis: "2027-01-30", vorlaufTage: 30, gruenderMonate: 3 };

export async function startphaseLesen(): Promise<StartphaseEinstellung> {
  try {
    const roh = JSON.parse((await lesen(START_SCHLUESSEL)) ?? "{}") as Partial<StartphaseEinstellung>;
    return {
      an: typeof roh.an === "boolean" ? roh.an : STARTPHASE_VORGABE.an,
      bis: /^\d{4}-\d{2}-\d{2}$/.test(roh.bis ?? "") ? roh.bis! : STARTPHASE_VORGABE.bis,
      vorlaufTage: zahlOder(roh.vorlaufTage, STARTPHASE_VORGABE.vorlaufTage, 0, 365),
      gruenderMonate: zahlOder(roh.gruenderMonate, STARTPHASE_VORGABE.gruenderMonate, 0, 36),
    };
  } catch {
    return { ...STARTPHASE_VORGABE };
  }
}

export async function startphaseSpeichern(e: StartphaseEinstellung) {
  await schreiben(START_SCHLUESSEL, JSON.stringify(e));
  cache = null;
}

export type StartphaseStand = { aktiv: boolean; bis: string; tageRest: number; vorankuendigung: boolean; gruenderMonate: number };

export async function startphaseStand(heute = heuteInWien()): Promise<StartphaseStand> {
  const e = await startphaseLesen();
  const aktiv = e.an && heute <= e.bis;
  const tageRest = aktiv ? tageZwischen(heute, e.bis) : 0;
  return { aktiv, bis: e.bis, tageRest, vorankuendigung: aktiv && tageRest <= e.vorlaufTage, gruenderMonate: e.gruenderMonate };
}

/* ------------------------------ Pläne ------------------------------ */

let cache: { am: number; plaene: PlanZeile[] } | null = null;

export async function plaeneLesen(): Promise<PlanZeile[]> {
  if (cache && Date.now() - cache.am < 30_000) return cache.plaene;
  const plaene = await db.select().from(plan).orderBy(asc(plan.rang), asc(plan.id));
  cache = { am: Date.now(), plaene };
  return plaene;
}

export function plaeneCacheLeeren() {
  cache = null;
}

export async function planNach(schluessel: string) {
  return (await plaeneLesen()).find((p) => p.schluessel === schluessel) ?? null;
}

export async function planSpeichern(id: number, neu: { name: string; beschreibung: string; aktiv: boolean; flags: Record<string, boolean>; limits: Record<string, number>; modelle: Record<string, string> }) {
  await db.update(plan).set(neu).where(eq(plan.id, id));
  cache = null;
}

/* ------------------------------ Wer hat welchen Plan ------------------------------ */

export type PlanStand = {
  plan: { id: number | null; schluessel: string; name: string };
  quelle: PlanQuelle;
  /** bis wann das gilt (YYYY-MM-DD), null = ohne Ende */
  bis: string | null;
  flags: Record<Funktion, boolean>;
  limits: Record<Grenze, number>;
  modelle: Record<string, string>;
  startphase: StartphaseStand;
  gruender: boolean;
  /** Etappe 5: Grund zum Anzeigen, z. B. „Gruppen-Pass (Gruppe 4B Mathe)“ (sonst leer) */
  grund?: string;
};

type Person = { id: string; rolle: string };

/** Gültige Zuweisungen dieser Person (direkt, über Klassen, über bestätigte Schulen), bester Plan zuerst */
export async function zuweisungenVon(userId: string) {
  const jetzt = new Date();
  const klassen = db.select({ id: sql<string>`${klassenMitglied.klasseId}::text` }).from(klassenMitglied).where(eq(klassenMitglied.userId, userId));
  const schulen = db
    .select({ id: sql<string>`${schulMitglied.schuleId}::text` })
    .from(schulMitglied)
    .where(and(eq(schulMitglied.userId, userId), isNotNull(schulMitglied.bestaetigtDurch)));
  return db
    .select({ z: planZuweisung, p: plan })
    .from(planZuweisung)
    .innerJoin(plan, eq(plan.id, planZuweisung.planId))
    .where(
      and(
        eq(plan.aktiv, true),
        sql`${planZuweisung.von} <= ${jetzt}`,
        or(isNull(planZuweisung.bis), gt(planZuweisung.bis, jetzt)),
        or(
          and(eq(planZuweisung.zielArt, "person"), eq(planZuweisung.zielId, userId)),
          and(eq(planZuweisung.zielArt, "klasse"), inArray(planZuweisung.zielId, klassen)),
          and(eq(planZuweisung.zielArt, "schule"), inArray(planZuweisung.zielId, schulen)),
        ),
      ),
    )
    .orderBy(sql`${plan.rang} desc`, sql`${planZuweisung.bis} desc nulls first`);
}

export async function planVon(ich: Person): Promise<PlanStand> {
  return planVonGemerkt(ich.id, ich.rolle);
}

/**
 * Pro Anfrage einmal je Person (Banner, Hinweis, Plus-Anzeige, Grenzen … fragen alle danach) und die Abfragen
 * gleichzeitig statt nacheinander. Server-Funktionen und Routen rechnen weiter jedes Mal frisch.
 */
const planVonGemerkt = proAnfrage(async (id: string, rolle: string): Promise<PlanStand> => {
  const ich: Person = { id, rolle };
  const [plaene, startphase] = await Promise.all([plaeneLesen(), startphaseStand()]);
  const gratis = plaene.find((p) => p.schluessel === "gratis") ?? null;
  const plus = plaene.find((p) => p.schluessel === "plus") ?? null;
  const [gruender, [[beste], pass]] = await Promise.all([
    istGruender(ich.id, startphase),
    ich.rolle === "admin" ? Promise.resolve([[], null] as const) : Promise.all([zuweisungenVon(ich.id), gruppenPassVon(ich.id, ich.rolle)]),
  ]);

  const fertig = (p: PlanZeile | null, quelle: PlanQuelle, bis: string | null, grund?: string): PlanStand => {
    let flags = flagsVon(p);
    let limits = limitsVon(p);
    // Startphase: alles aus Plus ist frei (Grenzen mindestens wie Plus)
    if (startphase.aktiv && plus && quelle !== "admin") {
      const pf = flagsVon(plus);
      const pl = limitsVon(plus);
      flags = Object.fromEntries(FUNKTIONS_LISTE.map((f) => [f, flags[f] || pf[f]])) as Record<Funktion, boolean>;
      limits = Object.fromEntries(GRENZEN_LISTE.map((g) => [g, Math.max(limits[g], pl[g])])) as Record<Grenze, number>;
    }
    return {
      plan: { id: p?.id ?? null, schluessel: p?.schluessel ?? "gratis", name: p?.name ?? "Gratis" },
      quelle,
      bis,
      flags,
      limits,
      modelle: (p?.modelle ?? {}) as Record<string, string>,
      startphase,
      gruender,
      ...(grund ? { grund } : {}),
    };
  };

  if (ich.rolle === "admin") {
    const alles = { id: null, schluessel: "admin", name: "Admin" };
    return {
      plan: alles,
      quelle: "admin",
      bis: null,
      flags: Object.fromEntries(FUNKTIONS_LISTE.map((f) => [f, true])) as Record<Funktion, boolean>,
      limits: Object.fromEntries(GRENZEN_LISTE.map((g) => [g, 100_000])) as Record<Grenze, number>,
      modelle: {},
      startphase,
      gruender,
    };
  }

  const passPlan = pass ? (plaene.find((p) => p.schluessel === "gruppen_pass" && p.aktiv) ?? null) : null;
  const gratisRang = gratis?.rang ?? 0;
  if (beste && beste.p.rang > gratisRang && (!passPlan || beste.p.rang >= passPlan.rang)) return fertig(beste.p, "zuweisung", beste.z.bis ? heuteInWien(beste.z.bis) : null);
  if (pass && passPlan && passPlan.rang > gratisRang) return fertig(passPlan, "gruppen_pass", null, `Gruppen-Pass (Gruppe ${pass.name})`);

  if (gruender && !startphase.aktiv && plus && startphase.gruenderMonate > 0) {
    const bis = monatePlus(startphase.bis, startphase.gruenderMonate);
    if (heuteInWien() <= bis) return fertig(plus, "gruender", bis);
  }
  if (startphase.aktiv) return fertig(gratis, "startphase", startphase.bis);
  return fertig(gratis, "gratis", null);
});

/** Darf diese Person die Funktion nutzen? durchStartphase = nur wegen der Startphase frei (später Plus) */
export async function darf(ich: Person, funktion: Funktion): Promise<{ erlaubt: boolean; durchStartphase: boolean; stand: PlanStand }> {
  const stand = await planVon(ich);
  const erlaubt = stand.flags[funktion] === true;
  let durchStartphase = false;
  if (erlaubt && stand.startphase.aktiv && stand.quelle === "startphase") {
    const gratis = await planNach("gratis");
    durchStartphase = !flagsVon(gratis)[funktion];
  }
  return { erlaubt, durchStartphase, stand };
}

export async function grenze(ich: Person, name: Grenze): Promise<number> {
  return (await planVon(ich)).limits[name];
}

/** Modell für eine KI-Aufgabe laut Plan (null = Vorgabe aus Admin → KI) */
export async function modellFuer(ich: Person, aufgabe: Aufgabe): Promise<string | null> {
  const m = (await planVon(ich)).modelle[aufgabe];
  return typeof m === "string" && m.trim() ? m.trim() : null;
}

/** Für den Browser: was über den eigenen Plan bekannt sein darf */
export async function planInfo(ich: Person): Promise<PlanInfo> {
  const s = await planVon(ich);
  return {
    schluessel: s.plan.schluessel,
    name: s.plan.name,
    quelle: s.quelle,
    bis: s.bis,
    startphase: { aktiv: s.startphase.aktiv, bis: s.startphase.aktiv ? s.startphase.bis : null, vorankuendigung: s.startphase.vorankuendigung },
    gruender: s.gruender,
    funktionen: FUNKTIONS_LISTE.filter((f) => s.flags[f]),
  };
}

/** Gründer: registriert bis zum (eingestellten) Ende der Startphase, und es gibt einen Gründer-Vorteil */
async function istGruender(userId: string, s: StartphaseStand) {
  if (s.gruenderMonate <= 0) return false;
  const [z] = await db.select({ am: user.createdAt }).from(user).where(eq(user.id, userId));
  return !!z && heuteInWien(z.am) <= s.bis;
}

/* ------------------------------ Sperren (Server und Oberfläche) ------------------------------ */

/** null = erlaubt; sonst ein freundlicher Text („… gehört zu Plus. Mehr dazu unter Konto → Mitgliedschaft.“) */
export async function plusGrund(ich: Person, funktion: Funktion): Promise<string | null> {
  return (await darf(ich, funktion)).erlaubt ? null : plusText(funktion);
}

/** Für Seiten: was die Person darf, welche Funktionen Plus sind (Abzeichen) und der Tooltip dazu */
export async function plusAnzeige(ich: Person): Promise<PlusAnzeige> {
  const [stand, gratis] = await Promise.all([planVon(ich), planNach("gratis")]);
  const g = flagsVon(gratis);
  return {
    frei: stand.flags,
    plus: Object.fromEntries(FUNKTIONS_LISTE.map((f) => [f, !g[f]])) as Record<Funktion, boolean>,
    titel: plusTitel(stand.startphase),
  };
}

/** Bis wann der Gründer-Vorteil gilt (YYYY-MM-DD), null = kein Gründer-Vorteil eingestellt */
export function gruenderBis(s: { bis: string; gruenderMonate: number }) {
  return s.gruenderMonate > 0 ? monatePlus(s.bis, s.gruenderMonate) : null;
}

/* ------------------------------ Zuweisen ------------------------------ */

export async function zuweisen(z: { planId: number; zielArt: "person" | "klasse" | "schule"; zielId: string; bis: Date | null; grund?: string; notiz?: string; codeId?: number | null; externId?: string | null; erstelltVon?: string | null }) {
  const [neu] = await db
    .insert(planZuweisung)
    .values({ planId: z.planId, zielArt: z.zielArt, zielId: z.zielId, bis: z.bis, grund: z.grund ?? "manuell", notiz: z.notiz ?? "", codeId: z.codeId ?? null, externId: z.externId ?? null, erstelltVon: z.erstelltVon ?? null })
    .returning();
  return neu;
}

/** Zuweisung beenden (bleibt zur Nachverfolgung stehen, bis = jetzt) */
export async function zuweisungBeenden(id: number) {
  await db.update(planZuweisung).set({ bis: new Date() }).where(eq(planZuweisung.id, id));
}

/* ------------------------------ Einlösecodes ------------------------------ */

// ohne 0/O, 1/I/L – gut abzulesen und vorzulesen
const ZEICHEN = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function codeNormalisieren(roh: string) {
  return roh.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Neuer Code wie „PLUS-7KQ4-M2XH“ (gespeichert ohne Striche) */
export function codeZufall(vorsilbe = "") {
  let s = "";
  for (let i = 0; i < 8; i++) s += ZEICHEN[randomInt(ZEICHEN.length)];
  return codeNormalisieren(vorsilbe) + s;
}

export function codeAnzeigen(code: string) {
  return code.replace(/(.{4})(?=.)/g, "$1-");
}

export async function codesErzeugen(e: { planId: number; laufzeitTage: number; maxEinloesungen: number; gueltigBis: string | null; notiz: string; anzahl: number; vorsilbe?: string; erstelltVon: string }) {
  const codes: string[] = [];
  for (let i = 0; i < e.anzahl; i++) {
    for (let versuch = 0; versuch < 5; versuch++) {
      const code = codeZufall(e.vorsilbe);
      const neu = await db
        .insert(einloeseCode)
        .values({ code, planId: e.planId, laufzeitTage: e.laufzeitTage, maxEinloesungen: e.maxEinloesungen, gueltigBis: e.gueltigBis, notiz: e.notiz, erstelltVon: e.erstelltVon })
        .onConflictDoNothing()
        .returning({ code: einloeseCode.code });
      if (neu.length) {
        codes.push(neu[0].code);
        break;
      }
    }
  }
  return codes;
}

export type EinloeseErgebnis = { ok: true; plan: string; bis: string } | { ok: false; fehler: string };

/**
 * Code einlösen: prüft Gültigkeit, zählt die Einlösung (gesperrt gegen gleichzeitiges Einlösen) und gibt den Plan.
 * Hat die Person den Plan schon (z. B. über einen früheren Code), verlängert sich die Laufzeit ab dessen Ende.
 */
export async function codeEinloesen(userId: string, roh: string): Promise<EinloeseErgebnis> {
  const code = codeNormalisieren(roh);
  if (code.length < 6) return { ok: false, fehler: "Bitte gib den ganzen Code ein." };
  const ergebnis = await db.transaction(async (tx): Promise<EinloeseErgebnis> => {
    const [c] = await tx.select().from(einloeseCode).where(eq(einloeseCode.code, code)).for("update");
    if (!c || !c.aktiv) return { ok: false, fehler: "Diesen Code gibt es nicht. Bitte prüf die Schreibweise." };
    if (c.gueltigBis && c.gueltigBis < heuteInWien()) return { ok: false, fehler: "Dieser Code ist abgelaufen." };
    if (c.eingeloest >= c.maxEinloesungen) return { ok: false, fehler: "Dieser Code wurde schon zu oft eingelöst." };
    const schon = await tx.select().from(einloesung).where(and(eq(einloesung.codeId, c.id), eq(einloesung.userId, userId)));
    if (schon.length) return { ok: false, fehler: "Diesen Code hast du schon eingelöst." };
    const [p] = await tx.select().from(plan).where(eq(plan.id, c.planId));
    if (!p || !p.aktiv) return { ok: false, fehler: "Der Plan zu diesem Code ist gerade nicht verfügbar." };
    // Verlängern: ab dem spätesten Ende eines gleichen Plans der Person
    const [letzte] = await tx
      .select({ bis: sql<Date | null>`max(${planZuweisung.bis})` })
      .from(planZuweisung)
      .where(and(eq(planZuweisung.planId, p.id), eq(planZuweisung.zielArt, "person"), eq(planZuweisung.zielId, userId), gt(planZuweisung.bis, new Date())));
    const ab = letzte?.bis ? new Date(letzte.bis) : new Date();
    const bis = new Date(ab.getTime() + c.laufzeitTage * 86_400_000);
    await tx.insert(einloesung).values({ codeId: c.id, userId });
    await tx.update(einloeseCode).set({ eingeloest: c.eingeloest + 1 }).where(eq(einloeseCode.id, c.id));
    await tx.insert(planZuweisung).values({ planId: p.id, zielArt: "person", zielId: userId, bis, grund: "code", codeId: c.id, notiz: codeAnzeigen(c.code) });
    return { ok: true, plan: p.name, bis: heuteInWien(bis) };
  });
  return ergebnis;
}

/* ------------------------------ Hilfen ------------------------------ */

function flagsVon(p: PlanZeile | null): Record<Funktion, boolean> {
  const f = (p?.flags ?? {}) as Record<string, boolean>;
  return Object.fromEntries(FUNKTIONS_LISTE.map((k) => [k, f[k] === true])) as Record<Funktion, boolean>;
}

function limitsVon(p: PlanZeile | null): Record<Grenze, number> {
  const l = (p?.limits ?? {}) as Record<string, number>;
  return Object.fromEntries(GRENZEN_LISTE.map((k) => [k, Number.isFinite(l[k]) ? Math.max(0, Math.round(l[k])) : 0])) as Record<Grenze, number>;
}

function zahlOder(w: unknown, vorgabe: number, min: number, max: number) {
  const n = Number(w);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : vorgabe;
}

function tageZwischen(von: string, bis: string) {
  return Math.round((Date.parse(bis + "T00:00:00Z") - Date.parse(von + "T00:00:00Z")) / 86_400_000);
}

/** YYYY-MM-DD plus n Monate (Monatsende bleibt im Monat) */
export function monatePlus(iso: string, n: number) {
  const [j, m, t] = iso.split("-").map(Number);
  const ziel = new Date(Date.UTC(j, m - 1 + n, 1));
  const letzter = new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth() + 1, 0)).getUTCDate();
  ziel.setUTCDate(Math.min(t, letzter));
  return ziel.toISOString().slice(0, 10);
}


/** Grenze für jemanden ohne eigene Zuweisung (Gratis, in der Startphase mindestens wie Plus) – für Übersichten */
export async function standardGrenze(name: Grenze): Promise<number> {
  const [gratis, plus, s] = await Promise.all([planNach("gratis"), planNach("plus"), startphaseStand()]);
  const g = limitsVon(gratis)[name];
  return s.aktiv && plus ? Math.max(g, limitsVon(plus)[name]) : g;
}

/** Konto neu (ein Feld für alle Codes): gibt es diesen Plus-Code? Sonst ist es ein Klassen-, Gruppen- oder Zugangscode. */
export async function istPlanCode(roh: string): Promise<boolean> {
  const code = codeNormalisieren(roh);
  if (code.length < 6) return false;
  const [c] = await db.select({ id: einloeseCode.id }).from(einloeseCode).where(eq(einloeseCode.code, code));
  return Boolean(c);
}
