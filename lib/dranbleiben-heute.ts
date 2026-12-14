import "server-only";
/**
 * „Dranbleiben“ auf „Heute“ (Server-Teil): Daten für den Zeit-Plan (Schalter „zeit_plan“, Regeln lib/zeit-plan.ts) und
 * das Wochenziel (Schalter „wochenziel“, Regeln lib/wochenziel.ts). Die Bereitschaft für Tests: lib/bereit-tests.ts.
 * Alles nur lesen (außer dem Wochenziel im Konto), alles aus Tabellen mit RLS – nur die eigenen Zeilen.
 */
import { and, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { dranbleiben, seitenaufruf, vokabelListe, vokabelStand } from "@/lib/db/schema";
import { faelligeLesen } from "@/lib/fehler-training";
import type { Fach, Thema } from "@/lib/inhalte";
import type { Pruefung } from "@/lib/pruefungen";
import { seitenArt } from "@/lib/stile/seite";
import type { Baustein, Bausteine } from "@/lib/zeit-plan";
import { heuteInWien } from "@/lib/zeit";
import { istWochenZiel, montagVon, WOCHEN_ZIEL_VORGABE, wochenStand, type WochenStand, type WochenZiel } from "@/lib/wochenziel";

/* ------------------------------ Wochenziel ------------------------------ */

export async function wochenZielLesen(userId: string): Promise<WochenZiel> {
  const [z] = await db.select({ w: dranbleiben.wochenZiel }).from(dranbleiben).where(eq(dranbleiben.userId, userId));
  return z && istWochenZiel(z.w) ? (z.w as WochenZiel) : WOCHEN_ZIEL_VORGABE;
}

export async function wochenZielSpeichern(userId: string, ziel: WochenZiel) {
  await db
    .insert(dranbleiben)
    .values({ userId, wochenZiel: ziel })
    .onConflictDoUpdate({ target: dranbleiben.userId, set: { wochenZiel: ziel, aktualisiertAm: new Date() } });
}

/**
 * Lerntage (JJJJ-MM-TT, Wiener Zeit) von–bis. Ein Lerntag ist ein Tag, an dem etwas Echtes passiert ist:
 *   - ein Übungsset ausgewertet (uebungs_versuch) oder eine Aufgabe beantwortet (aufgabe_antwort, erstes und letztes Mal)
 *   - gezählte Lernzeit/Aufgaben (lern_tag: mindestens 1 Aufgabe oder 2 Minuten)
 *   - im Fehlerheft geübt (fehlerheft.geuebt_am), Vokabeln geübt (vokabel_stand.geuebt_am), erklärt (erklaer_versuch)
 *   - Lernseiten: mindestens zwei Aufrufe an dem Tag, zwischen erstem und letztem mindestens 2 Minuten (die App misst die
 *     Lesezeit nicht – das ist die Näherung für „eine Lernseite mindestens 2 Minuten“). Ein einzelnes Öffnen zählt nicht.
 */
export async function lerntageLesen(userId: string, von: string, bis: string): Promise<Set<string>> {
  const tag = (spalte: string) => sql.raw(`to_char(${spalte} at time zone 'Europe/Vienna', 'YYYY-MM-DD')`);
  const ab = sql`(${von}::date::timestamp at time zone 'Europe/Vienna')`;
  const r = await db.execute<{ t: string }>(sql`
    select ${tag("erstellt_am")} as t from uebungs_versuch where user_id = ${userId} and erstellt_am >= ${ab}
    union select ${tag("erstellt_am")} from aufgabe_antwort where user_id = ${userId} and erstellt_am >= ${ab}
    union select ${tag("zuletzt_am")} from aufgabe_antwort where user_id = ${userId} and zuletzt_am >= ${ab}
    union select ${tag("geuebt_am")} from fehlerheft where user_id = ${userId} and geuebt_am >= ${ab}
    union select ${tag("geuebt_am")} from vokabel_stand where user_id = ${userId} and geuebt_am >= ${ab}
    union select ${tag("erstellt_am")} from erklaer_versuch where user_id = ${userId} and erstellt_am >= ${ab}
    union select to_char(tag, 'YYYY-MM-DD') from lern_tag where user_id = ${userId} and tag >= ${von}::date and (aufgaben > 0 or sekunden >= 120)
    union select ${tag("erstellt_am")} from seitenaufruf where user_id = ${userId} and erstellt_am >= ${ab}
      group by 1 having count(*) >= 2 and max(erstellt_am) - min(erstellt_am) >= interval '2 minutes'
  `);
  return new Set(r.rows.map((z) => z.t).filter((t) => t >= von && t <= bis));
}

export async function wochenStandLesen(userId: string): Promise<WochenStand> {
  const heute = heuteInWien();
  const [ziel, tage] = await Promise.all([wochenZielLesen(userId), lerntageLesen(userId, montagVon(heute), heute)]);
  return wochenStand(tage, heute, ziel);
}

/* ------------------------------ Zeit-Plan ------------------------------ */

type Zuletzt = { thema: Thema; fach: Fach; bereich: Thema["bereiche"][number] | null }[];
type Bereich = Thema["bereiche"][number];

export type PlanEingabe = {
  kommend: Pruefung[];
  zuletzt: Zuletzt;
  faecher: (Fach & { themen: Thema[] })[];
  sets: { id: number; titel: string; fach: string | null; status: string }[];
  /** Fehlerheft an (sonst kein Fehler-Schritt), Fehler-Training an (sonst Link ins Fehlerheft) */
  fehlerheft: boolean;
  training: boolean;
  /** die Kurz-Revanche steht schon auf der Seite – der Fehler-Schritt springt dorthin */
  revanche: boolean;
  /** Schalter sprachen_trainer (Vokabeln) */
  vokabeln: boolean;
};

const href = (b: Bereich) => `/${b.fach}/${b.thema}/${b.slug}`;
const istLesen = (b: Bereich) => ["stoff", "andere"].includes(seitenArt(b.slug));
const istUeben = (b: Bereich) => ["uebungen", "probetest"].includes(seitenArt(b.slug));

/** Die Bausteine des Plans (lib/zeit-plan.ts) aus Prüfungen, Fehlerheft, Vokabeln, letzter Aktivität */
export async function planBausteineLesen(userId: string, e: PlanEingabe): Promise<Bausteine> {
  const fachName = new Map(e.faecher.map((f) => [f.slug, f.name]));
  const themen = new Map(e.faecher.flatMap((f) => f.themen.map((t) => [t.id, t] as const)));
  const [besucht, fehler, vokabeln] = await Promise.all([
    db
      .selectDistinct({ id: seitenaufruf.themaId })
      .from(seitenaufruf)
      .where(eq(seitenaufruf.userId, userId))
      .limit(3000)
      .then((z) => new Set(z.map((x) => x.id))),
    e.fehlerheft ? faelligeLesen(userId) : Promise.resolve([]),
    e.vokabeln
      ? db
          .select({ themaId: vokabelListe.themaId, n: sql<number>`count(*)::int` })
          .from(vokabelStand)
          .innerJoin(vokabelListe, eq(vokabelListe.id, vokabelStand.listeId))
          .where(and(eq(vokabelStand.userId, userId), lte(vokabelStand.faelligAm, new Date())))
          .groupBy(vokabelListe.themaId)
          .orderBy(desc(sql`count(*)`))
          .limit(5)
      : Promise.resolve([]),
  ]);

  // Lesen: je Prüfung die erste Lernseite, die noch nie offen war (sonst die erste) – zwei Prüfungen, möglichst zwei Fächer
  const lesenFuer = (p: Pruefung): { b: Baustein; p: Pruefung } | null => {
    const seiten = p.themen.filter((t) => !t.nachschlagen).flatMap((t) => t.bereiche.filter(istLesen).map((b) => ({ b, t })));
    const wahl = seiten.find((x) => !besucht.has(x.b.id)) ?? seiten[0];
    return wahl ? { p, b: { art: "lesen", fach: p.fachName, titel: wahl.b.titel === wahl.t.titel ? wahl.t.titel : `${wahl.t.titel}: ${wahl.b.titel}`, href: href(wahl.b), neu: !besucht.has(wahl.b.id) } } : null;
  };
  const kandidaten = e.kommend.map(lesenFuer).filter((x): x is { b: Baustein; p: Pruefung } => Boolean(x));
  let lesen = kandidaten[0] ?? null;
  if (!lesen) {
    // ohne Prüfung: die nächste ungelesene Seite des zuletzt gelernten Themas
    for (const z of e.zuletzt) {
      const b = z.thema.bereiche.filter(istLesen).find((x) => !besucht.has(x.id));
      if (b) {
        lesen = { p: null as unknown as Pruefung, b: { art: "lesen", fach: z.fach.name, titel: z.thema.titel, href: href(b), neu: true } };
        break;
      }
    }
  }
  const lesen2 = lesen?.p ? (kandidaten.find((x) => x.p.fach !== lesen!.p.fach) ?? kandidaten.find((x) => x !== lesen && x.b.href !== lesen!.b.href)) : undefined;

  // Fehler: der erste fällige (Fach des Eintrags), Link ins Training, ins Fehlerheft oder zur Kurz-Revanche oben
  const f = fehler[0];
  const fehlerB: Baustein | null = f
    ? {
        art: "fehler",
        fach: fachName.get(f.fach) ?? "",
        titel: f.titel,
        anzahl: fehler.length,
        href: e.revanche ? "#heute-revanche" : e.training ? `/uebungen/fehlerheft/training${f.fach ? `?fach=${encodeURIComponent(f.fach)}` : ""}` : "/uebungen/fehlerheft",
      }
    : null;

  // Wiederholen: fällige Vokabeln, sonst Lernkarten/Seite eines zuletzt gelernten Themas (lieber ein anderes Fach als „Lesen“)
  let wiederholen: Baustein | null = null;
  const vok = vokabeln.find((v) => themen.has(v.themaId));
  if (vok) {
    const t = themen.get(vok.themaId)!;
    wiederholen = { art: "vokabeln", fach: fachName.get(t.fach) ?? "", titel: t.titel, href: `/sprachen/${t.fach}/${t.slug}`, anzahl: Number(vok.n) };
  } else {
    const liste = [...e.zuletzt].sort((a, b) => Number(a.fach.name === lesen?.b.fach) - Number(b.fach.name === lesen?.b.fach));
    for (const z of liste) {
      const karten = z.thema.bereiche.find((b) => seitenArt(b.slug) === "lernkarten");
      const ziel = karten ?? z.bereich ?? z.thema.bereiche[0];
      if (!ziel || href(ziel) === lesen?.b.href) continue;
      wiederholen = { art: "wiederholen", fach: z.fach.name, titel: karten ? z.thema.titel : ziel.titel === z.thema.titel ? z.thema.titel : `${z.thema.titel}: ${ziel.titel}`, href: href(ziel), neu: Boolean(karten) };
      break;
    }
  }

  // Abschluss: Übungen/Probetest eines Prüfungsthemas, sonst das letzte fertige Übungsset
  let quiz: Baustein | null = null;
  for (const k of [lesen?.p, ...e.kommend].filter((x): x is Pruefung => Boolean(x))) {
    const t = k.themen.find((x) => !x.nachschlagen && x.bereiche.some(istUeben));
    const b = t?.bereiche.find(istUeben);
    if (t && b) {
      quiz = { art: "quiz", fach: k.fachName, titel: t.titel, href: href(b) };
      break;
    }
  }
  const set = e.sets.find((s) => s.status === "fertig");
  if (!quiz && set) quiz = { art: "quiz", fach: set.fach ? (fachName.get(set.fach) ?? "") : "", titel: set.titel, href: `/uebungen/${set.id}` };

  return { fehler: fehlerB, wiederholen, lesen: lesen?.b ?? null, lesen2: lesen2?.b ?? null, quiz };
}
