import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiBudget } from "@/lib/db/schema";
import { alsSystem } from "@/lib/db/rls";
import { lesen, schreiben } from "@/lib/einstellungen";
import { dollar, kostenMikro } from "@/lib/ki-bau";
import { adminBenachrichtigen } from "@/lib/mail";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";

/**
 * Etappe 3: KI-Kostenbremse. Ein Monatsbudget für ganz Prepped (Admin → Nutzung) und optional eins pro Schule
 * (SchulEinstellungen.kiBudgetDollar). Ist eins davon zu 100 % verbraucht, wird gedrosselt:
 *   - Tutor: höchstens drosselFragen Fragen pro Tag (lib/einstellungen.ts → tageslimitFuer)
 *   - KI-Bau, Übungen, Podcasts, Termine einlesen …: budgetStand() meldet „aus“ (lib/ki-bau.ts)
 *   - uploadsPausieren: zusätzlich keine neuen Hochlade-Stapel und kein Abschreiben neuer Mitschriften (uploadSperre)
 * Der Admin wird nie gedrosselt.
 *
 * Kosten des Monats (Wiener Zeit) = Summe ki_nutzung.kosten_mikro + Tutor-Fragen aus tutor_frage (Tokens × Preis des
 * aktuell eingestellten Tutor-Modells – dieselbe Schätzung wie unter Admin → System → KI-Kosten und im Monatsbericht).
 * ki_nutzung und tutor_frage haben RLS: Summen über alle Personen laufen deshalb immer mit alsSystem().
 *
 * Schule einer Person (für das Budget der Schule): nur BESTÄTIGTE Mitgliedschaften zählen (wie bei den Plänen) – sonst
 * könnte sich jemand selbst einer Schule zuordnen und ihr Budget aufbrauchen bzw. dort gedrosselt werden. Ist die
 * Hauptschule (user.haupt_schule_id) bestätigt, gilt sie, sonst die bestätigte Schule mit der kleinsten Nummer.
 * Jede Person zählt so zu höchstens einer Schule (keine doppelten Kosten). Zugeordnet wird nach dem HEUTIGEN Stand
 * (wechselt jemand die Schule, wandern seine Kosten dieses Monats mit).
 *
 * pruefen() läuft im Zeitplan (app/api/zeitplan, alle 5 Minuten): legt die Zeilen in ki_budget an, schickt bei der
 * Warnschwelle und bei 100 % je einmal eine Mail an den Admin (E-Mail-Ereignis „Server-Alarm“). bremseFuer() rechnet
 * unabhängig davon selbst aus den Summen (die nur ca. 60 s zwischengespeichert werden).
 */

/* ------------------------------ Einstellungen ------------------------------ */

export type BremseEinstellung = {
  /** Kostenbremse an/aus (aus: nie drosseln, keine Mails) */
  an: boolean;
  /** Monatsbudget für ganz Prepped in US-Dollar (0 = kein Gesamtbudget) */
  budgetDollar: number;
  /** ab so viel Prozent geht eine Warnung an den Admin */
  warnProzent: number;
  /** Tutor-Fragen pro Tag, solange gedrosselt wird */
  drosselFragen: number;
  /** bei 100 % keine neuen Hochlade-Stapel und Mitschriften mit KI */
  uploadsPausieren: boolean;
};

const SCHLUESSEL = "kostenbremse";
export const BREMSE_VORGABE: BremseEinstellung = { an: true, budgetDollar: 80, warnProzent: 80, drosselFragen: 3, uploadsPausieren: true };
export const BREMSE_GRENZEN = { budgetDollar: [0, 100_000], warnProzent: [1, 99], drosselFragen: [0, 1000] } as const;

export const PAUSE_TEXT = "Prepped ist diesen Monat sehr beliebt – die KI macht kurz Pause. Ab dem 1. geht es wieder weiter.";
export const PAUSE_TEXT_SCHULE = "Das KI-Budget deiner Schule ist für diesen Monat aufgebraucht – die KI macht kurz Pause. Ab dem 1. geht es wieder weiter.";

function zahl(w: unknown, vorgabe: number, [min, max]: readonly [number, number]) {
  const n = Number(w);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : vorgabe;
}

function einstellungAus(roh: string | null): BremseEinstellung {
  let r: Partial<BremseEinstellung> = {};
  try {
    r = roh ? (JSON.parse(roh) as Partial<BremseEinstellung>) : {};
  } catch {}
  const v = BREMSE_VORGABE;
  return {
    an: typeof r.an === "boolean" ? r.an : v.an,
    budgetDollar: Math.round(zahl(r.budgetDollar, v.budgetDollar, BREMSE_GRENZEN.budgetDollar) * 100) / 100,
    warnProzent: Math.round(zahl(r.warnProzent, v.warnProzent, BREMSE_GRENZEN.warnProzent)),
    drosselFragen: Math.round(zahl(r.drosselFragen, v.drosselFragen, BREMSE_GRENZEN.drosselFragen)),
    uploadsPausieren: typeof r.uploadsPausieren === "boolean" ? r.uploadsPausieren : v.uploadsPausieren,
  };
}

async function einstellungRoh() {
  return lesen(SCHLUESSEL);
}

export async function bremseEinstellungLesen(): Promise<BremseEinstellung> {
  return einstellungAus(await einstellungRoh());
}

export async function bremseEinstellungSpeichern(e: BremseEinstellung) {
  await schreiben(SCHLUESSEL, JSON.stringify(e));
  summenCache = null;
}

/* ------------------------------ Summen des Monats ------------------------------ */

/** 'YYYY-MM' in Wiener Zeit */
export function monatJetzt() {
  return heuteInWien().slice(0, 7);
}

const MONATSANFANG = sql.raw(`(date_trunc('month', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna')`);
const MONATSERSTER = sql.raw(`(date_trunc('month', now() at time zone 'Europe/Vienna'))::date`);

/** Schule einer Person (Alias u = "user"): bestätigte Hauptschule, sonst bestätigte Schule mit der kleinsten Nummer */
const SCHULE_VON_U = sql.raw(`coalesce(
  (select m.schule_id from schul_mitglied m where m.user_id = u.id and m.schule_id = u.haupt_schule_id and m.bestaetigt_durch is not null limit 1),
  (select min(m.schule_id) from schul_mitglied m where m.user_id = u.id and m.bestaetigt_durch is not null))`);

type NutzerKosten = { userId: string | null; schuleId: number | null; rolle: string | null; plan: string | null; mikro: number };

/** Kosten des laufenden Monats je Person (ki_nutzung + geschätzter Tutor), als System */
async function kostenJePerson(mitPlan = false): Promise<NutzerKosten[]> {
  const tutorModell = (await tutorEinstellungenLesen()).modell;
  const planSpalte = mitPlan
    ? sql.raw(`(select p.name from plan_zuweisung z join plan p on p.id = z.plan_id
        where p.aktiv and z.von <= now() and (z.bis is null or z.bis > now()) and (
          (z.ziel_art = 'person' and z.ziel_id = u.id)
          or (z.ziel_art = 'klasse' and z.ziel_id in (select km.klasse_id::text from klassen_mitglied km where km.user_id = u.id))
          or (z.ziel_art = 'schule' and z.ziel_id in (select m.schule_id::text from schul_mitglied m where m.user_id = u.id and m.bestaetigt_durch is not null)))
        order by p.rang desc limit 1)`)
    : sql.raw("null::text");
  const zeilen = await alsSystem(async () =>
    (
      await db.execute<{ user_id: string | null; schule_id: number | null; rolle: string | null; plan: string | null; mikro: string; ein: string; aus: string }>(sql`
        with k as (
          select user_id, sum(kosten_mikro)::bigint as mikro from ki_nutzung where erstellt_am >= ${MONATSANFANG} group by user_id
        ), t as (
          select user_id, coalesce(sum(input_tokens), 0)::bigint as ein, coalesce(sum(output_tokens), 0)::bigint as aus
          from tutor_frage where tag >= ${MONATSERSTER} group by user_id
        ), p as (select user_id from k union select user_id from t)
        select p.user_id, ${SCHULE_VON_U} as schule_id, u.role as rolle, ${planSpalte} as plan,
          coalesce(k.mikro, 0)::text as mikro, coalesce(t.ein, 0)::text as ein, coalesce(t.aus, 0)::text as aus
        from p
        left join k on k.user_id is not distinct from p.user_id
        left join t on t.user_id is not distinct from p.user_id
        left join "user" u on u.id = p.user_id`)
    ).rows,
  );
  return zeilen.map((z) => ({
    userId: z.user_id,
    schuleId: z.schule_id === null ? null : Number(z.schule_id),
    rolle: z.rolle,
    plan: z.plan,
    mikro: Number(z.mikro) + kostenMikro(tutorModell, { input_tokens: Number(z.ein), output_tokens: Number(z.aus) }),
  }));
}

type Summen = { monat: string; gesamt: number; proSchule: Map<number, number>; am: number; schluessel: string | null };
let summenCache: Summen | null = null;
const CACHE_MS = 60_000;

/**
 * Summen des Monats, ca. 60 s zwischengespeichert. Ändert sich die Einstellung (Admin oder Test per SQL), wird neu
 * gerechnet – so wirkt ein neues Budget sofort.
 */
async function summenLesen(opt: { frisch?: boolean; schluessel?: string | null } = {}): Promise<Summen> {
  const monat = monatJetzt();
  const schluessel = opt.schluessel === undefined ? await einstellungRoh() : opt.schluessel;
  const c = summenCache;
  if (!opt.frisch && c && c.monat === monat && c.schluessel === schluessel && Date.now() - c.am < CACHE_MS) return c;
  const proSchule = new Map<number, number>();
  let gesamt = 0;
  for (const z of await kostenJePerson()) {
    gesamt += z.mikro;
    if (z.schuleId !== null) proSchule.set(z.schuleId, (proSchule.get(z.schuleId) ?? 0) + z.mikro);
  }
  summenCache = { monat, gesamt, proSchule, am: Date.now(), schluessel };
  return summenCache;
}

export function kostenCacheLeeren() {
  summenCache = null;
}

const prozentVon = (verbraucht: number, budget: number) => (budget > 0 ? Math.floor((verbraucht / budget) * 100) : 0);
const budgetMikro = (dollarBetrag: number | null | undefined) => (typeof dollarBetrag === "number" && Number.isFinite(dollarBetrag) && dollarBetrag > 0 ? Math.round(dollarBetrag * 1_000_000) : 0);

/* ------------------------------ Für eine Person ------------------------------ */

export type Bremse = { gedrosselt: boolean; grund: string; prozent: number; drosselFragen: number; uploadsPausieren: boolean };

/**
 * Wird diese Person gerade gedrosselt? Ja, wenn das Gesamtbudget ODER das Budget ihrer Schule zu 100 % verbraucht ist.
 * prozent = der höhere der beiden Stände. Admin: nie (rolle mitgeben, wenn bekannt; sonst aus der Tabelle user).
 */
export async function bremseFuer(userId: string, rolle?: string): Promise<Bremse> {
  const roh = await einstellungRoh();
  const e = einstellungAus(roh);
  const frei: Bremse = { gedrosselt: false, grund: "", prozent: 0, drosselFragen: e.drosselFragen, uploadsPausieren: e.uploadsPausieren };
  if (!e.an) return frei;
  const [p] = await alsSystem(async () =>
    (
      await db.execute<{ rolle: string | null; schule_id: number | null; budget: string | null }>(sql`
        select u.role as rolle, s.id as schule_id, (s.einstellungen->>'kiBudgetDollar') as budget
        from "user" u
        left join schule s on s.id = ${SCHULE_VON_U}
        where u.id = ${userId}`)
    ).rows,
  );
  if ((rolle ?? p?.rolle) === "admin") return frei;
  const s = await summenLesen({ schluessel: roh });
  const gesamtBudget = budgetMikro(e.budgetDollar);
  const schulBudget = p?.schule_id != null ? budgetMikro(Number(p.budget)) : 0;
  const schulVerbrauch = p?.schule_id != null ? (s.proSchule.get(Number(p.schule_id)) ?? 0) : 0;
  const pGesamt = prozentVon(s.gesamt, gesamtBudget);
  const pSchule = prozentVon(schulVerbrauch, schulBudget);
  const prozent = Math.max(pGesamt, pSchule);
  if (gesamtBudget > 0 && s.gesamt >= gesamtBudget) return { ...frei, gedrosselt: true, grund: PAUSE_TEXT, prozent };
  if (schulBudget > 0 && schulVerbrauch >= schulBudget) return { ...frei, gedrosselt: true, grund: PAUSE_TEXT_SCHULE, prozent };
  return { ...frei, prozent };
}

/**
 * Darf diese Person gerade einen neuen Hochlade-Stapel / eine Mitschrift mit KI starten? null = ja, sonst freundlicher
 * Text. Gesperrt nur, wenn gedrosselt wird UND „Uploads bei 100 % pausieren“ an ist. Admin nie.
 */
export async function uploadSperre(ich: { id: string; rolle: string }): Promise<string | null> {
  if (ich.rolle === "admin") return null;
  const b = await bremseFuer(ich.id, ich.rolle);
  return b.gedrosselt && b.uploadsPausieren ? b.grund : null;
}

/* ------------------------------ Stand für den Admin ------------------------------ */

export type BudgetZeile = { art: "gesamt" | "schule"; id: string; name: string; verbraucht: number; budget: number; prozent: number; gedrosselt: boolean; gewarnt: boolean };
export type BremseStand = { einstellung: BremseEinstellung; monat: string; gesamt: BudgetZeile; schulen: BudgetZeile[] };

/** Schulen mit eigenem Budget (SchulEinstellungen.kiBudgetDollar > 0) */
async function schulenMitBudget() {
  const zeilen = (
    await db.execute<{ id: number; name: string; budget: string | null }>(sql`
      select id, name, (einstellungen->>'kiBudgetDollar') as budget from schule
      where jsonb_typeof(einstellungen->'kiBudgetDollar') = 'number' and (einstellungen->>'kiBudgetDollar')::numeric > 0
      order by name`)
  ).rows;
  return zeilen.map((z) => ({ id: Number(z.id), name: z.name, budget: budgetMikro(Number(z.budget)) }));
}

export async function bremseStand(opt: { frisch?: boolean } = {}): Promise<BremseStand> {
  const roh = await einstellungRoh();
  const e = einstellungAus(roh);
  const monat = monatJetzt();
  const [s, schulen, merker] = await Promise.all([
    summenLesen({ frisch: opt.frisch, schluessel: roh }),
    schulenMitBudget(),
    db.select().from(kiBudget).where(eq(kiBudget.monat, monat)),
  ]);
  const gewarnt = (art: string, id: string) => merker.some((m) => m.zielArt === art && m.zielId === id && m.gewarnt80);
  const zeile = (art: "gesamt" | "schule", id: string, name: string, verbraucht: number, budget: number): BudgetZeile => ({
    art,
    id,
    name,
    verbraucht,
    budget,
    prozent: prozentVon(verbraucht, budget),
    gedrosselt: e.an && budget > 0 && verbraucht >= budget,
    gewarnt: gewarnt(art, id),
  });
  return {
    einstellung: e,
    monat,
    gesamt: zeile("gesamt", "", "Prepped gesamt", s.gesamt, budgetMikro(e.budgetDollar)),
    schulen: schulen.map((x) => zeile("schule", String(x.id), x.name, s.proSchule.get(x.id) ?? 0, x.budget)),
  };
}

/* ------------------------------ Zeitplan ------------------------------ */

/**
 * Zeitplan: ki_budget-Zeilen des Monats anlegen/aktualisieren (gesamt und je Schule mit Budget). Bei ≥ Warnschwelle
 * einmal im Monat eine Mail (gewarnt_80), beim Erreichen von 100 % (gedrosselt false → true) ebenfalls.
 * Hebt der Admin das Budget an, endet die Drosselung; wird es dann wieder erreicht, kommt erneut eine Mail.
 */
export async function pruefen() {
  return alsSystem(async () => {
    const stand = await bremseStand({ frisch: true });
    const e = stand.einstellung;
    const monat = stand.monat;
    const meldungen: { betreff: string; text: string }[] = [];
    for (const z of [stand.gesamt, ...stand.schulen]) {
      const [alt] = await db
        .select()
        .from(kiBudget)
        .where(and(eq(kiBudget.zielArt, z.art), eq(kiBudget.zielId, z.id), eq(kiBudget.monat, monat)));
      const wer = z.art === "gesamt" ? "Prepped gesamt" : `Schule „${z.name}“`;
      const warnen = e.an && z.budget > 0 && z.prozent >= e.warnProzent && !alt?.gewarnt80;
      const neuGedrosselt = z.gedrosselt && !alt?.gedrosselt;
      if (warnen && !z.gedrosselt)
        meldungen.push({
          betreff: `KI-Kosten: ${z.prozent} % des Monatsbudgets (${wer})`,
          text: `${wer} hat diesen Monat schon ${dollar(z.verbraucht)} von ${dollar(z.budget)} für KI verbraucht (${z.prozent} %).\n\nBei 100 % drosselt Prepped: höchstens ${e.drosselFragen} Tutor-Fragen pro Tag, kein KI-Bau${e.uploadsPausieren ? ", keine neuen Hochlade-Stapel" : ""}. Budget und Schwellen änderst du unter Admin → Nutzung.`,
        });
      if (neuGedrosselt)
        meldungen.push({
          betreff: `KI-Budget aufgebraucht – gedrosselt (${wer})`,
          text: `${wer} hat das KI-Budget für diesen Monat aufgebraucht: ${dollar(z.verbraucht)} von ${dollar(z.budget)}.\n\nAb jetzt gilt bis zum Monatsende: höchstens ${e.drosselFragen} Tutor-Fragen pro Tag, kein KI-Bau${e.uploadsPausieren ? ", keine neuen Hochlade-Stapel" : ""}. Der Admin ist ausgenommen. Zum Aufheben das Budget unter Admin → Nutzung erhöhen.`,
        });
      const werte = { gewarnt80: Boolean(alt?.gewarnt80) || warnen || neuGedrosselt, gedrosselt: z.gedrosselt, aktualisiertAm: new Date() };
      await db
        .insert(kiBudget)
        .values({ zielArt: z.art, zielId: z.id, monat, ...werte })
        .onConflictDoUpdate({ target: [kiBudget.zielArt, kiBudget.zielId, kiBudget.monat], set: werte });
    }
    for (const m of meldungen) await adminBenachrichtigen("alarm", m.betreff, m.text, { text: "Zur Kostenübersicht", pfad: "/admin/nutzung" });
    return { gesamt: stand.gesamt.prozent, gemeldet: meldungen.length };
  });
}

/* ------------------------------ Aufschlüsselung (Admin → Nutzung) ------------------------------ */

export type Posten = { name: string; kosten: number; anfragen: number };
export type Aufschluesselung = { tage: Posten[]; schulen: Posten[]; plaene: Posten[]; aufgaben: Posten[]; modelle: Posten[]; tutorModell: string };

/**
 * Kosten des laufenden Monats nach Tag, Schule, Plan, Aufgabe und Modell (Tutor jeweils geschätzt).
 * Plan grob: bester gültiger Plan aus plan_zuweisung (Person, Klasse, bestätigte Schule) – sonst „Gratis“
 * (in der Startphase „Gratis (Startphase)“), Admin extra. Den Gründer-Vorteil berücksichtigt das nicht.
 */
export async function aufschluesselung(): Promise<Aufschluesselung> {
  const tutorModell = (await tutorEinstellungenLesen()).modell;
  const tutorKosten = (ein: string | number, aus: string | number) => kostenMikro(tutorModell, { input_tokens: Number(ein), output_tokens: Number(aus) });
  const { startphaseStand } = await import("@/lib/plaene");
  const [personen, kiTage, tutorTage, zwecke, modelle, tutorSumme, schulNamen, startphase] = await alsSystem(() =>
    Promise.all([
      kostenJePerson(true),
      db.execute<{ name: string; kosten: string; anfragen: number }>(sql`
        select to_char(erstellt_am at time zone 'Europe/Vienna', 'YYYY-MM-DD') as name, sum(kosten_mikro)::text as kosten, count(*)::int as anfragen
        from ki_nutzung where erstellt_am >= ${MONATSANFANG} group by 1`),
      db.execute<{ name: string; ein: string; aus: string; anfragen: number }>(sql`
        select tag::text as name, coalesce(sum(input_tokens), 0)::text as ein, coalesce(sum(output_tokens), 0)::text as aus, count(*)::int as anfragen
        from tutor_frage where tag >= ${MONATSERSTER} group by 1`),
      db.execute<{ name: string; kosten: string; anfragen: number }>(sql`
        select zweck as name, sum(kosten_mikro)::text as kosten, count(*)::int as anfragen from ki_nutzung where erstellt_am >= ${MONATSANFANG} group by 1`),
      db.execute<{ name: string; kosten: string; anfragen: number }>(sql`
        select modell as name, sum(kosten_mikro)::text as kosten, count(*)::int as anfragen from ki_nutzung where erstellt_am >= ${MONATSANFANG} group by 1`),
      db.execute<{ ein: string; aus: string; anfragen: number }>(sql`
        select coalesce(sum(input_tokens), 0)::text as ein, coalesce(sum(output_tokens), 0)::text as aus, count(*)::int as anfragen
        from tutor_frage where tag >= ${MONATSERSTER}`),
      db.execute<{ id: number; name: string }>(sql`select id, name from schule where id in (
        select m.schule_id from schul_mitglied m where m.bestaetigt_durch is not null)`),
      startphaseStand(),
    ]),
  );

  const sammeln = () => {
    const m = new Map<string, Posten>();
    return {
      dazu(name: string, kosten: number, anfragen = 0) {
        const alt = m.get(name) ?? { name, kosten: 0, anfragen: 0 };
        m.set(name, { name, kosten: alt.kosten + kosten, anfragen: alt.anfragen + anfragen });
      },
      liste: () => [...m.values()].sort((a, b) => b.kosten - a.kosten),
      nachName: () => [...m.values()].sort((a, b) => a.name.localeCompare(b.name)),
    };
  };

  const tage = sammeln();
  for (const z of kiTage.rows) tage.dazu(z.name, Number(z.kosten), z.anfragen);
  for (const z of tutorTage.rows) tage.dazu(z.name, tutorKosten(z.ein, z.aus), z.anfragen);

  const { ZWECK_NAME } = await import("@/lib/system");
  const aufgaben = sammeln();
  for (const z of zwecke.rows) aufgaben.dazu(ZWECK_NAME[z.name] ?? z.name, Number(z.kosten), z.anfragen);
  const t = tutorSumme.rows[0];
  if (t && t.anfragen) aufgaben.dazu("Tutor (geschätzt)", tutorKosten(t.ein, t.aus), t.anfragen);

  const mod = sammeln();
  for (const z of modelle.rows) mod.dazu(z.name, Number(z.kosten), z.anfragen);
  if (t && t.anfragen) mod.dazu(tutorModell, tutorKosten(t.ein, t.aus), t.anfragen);

  const namen = new Map(schulNamen.rows.map((s) => [Number(s.id), s.name]));
  const schulen = sammeln();
  const plaene = sammeln();
  const gratis = startphase.aktiv ? "Gratis (Startphase)" : "Gratis";
  for (const p of personen) {
    schulen.dazu(p.schuleId === null ? "ohne (bestätigte) Schule" : (namen.get(p.schuleId) ?? `Schule ${p.schuleId}`), p.mikro);
    plaene.dazu(p.rolle === "admin" ? "Admin" : p.userId === null ? "gelöschte Personen" : (p.plan ?? gratis), p.mikro);
  }

  return { tage: tage.nachName().reverse(), schulen: schulen.liste(), plaene: plaene.liste(), aufgaben: aufgaben.liste(), modelle: mod.liste(), tutorModell };
}
