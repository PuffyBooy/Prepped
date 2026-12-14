import "server-only";
import { and, eq, gt, inArray, like, sql } from "drizzle-orm";
import { bloeckeZuText, einzelBlock, type Block } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { aufgabeAntwort, klassenMitglied, kursKlasse } from "@/lib/db/schema";
import type { Sprache } from "@/lib/sprache";
import { seiteLesen } from "@/lib/stoff";
import { aufgabenNummern, fehlerName, stellenAuswerten, type AntwortZahl } from "@/lib/stolperstellen-rechnen";

/**
 * Ausbau interaktiv · „Hinweis auf Stolperstellen“ (Schalter „stolperstellen“): für die Lehrkraft eines Kurses die
 * Aufgaben auf den Lernseiten des Kurs-Stoffs, die viele Schüler:innen des Kurses beim ersten Versuch falsch hatten –
 * nur Zahlen, ohne Namen, erst ab 5 Antworten (lib/stolperstellen-rechnen.ts). Die Rechte prüft der Aufrufer
 * (darfKurs bzw. kurseDerLehrkraft); erst danach liest diese Datei mit alsSystem() (aufgabe_antwort hat RLS).
 */

/** Nur Antworten der letzten so vielen Tage */
export const STOLPER_TAGE = 60;

export type Stolperstelle = {
  kursId: number;
  seiteId: number;
  seite: string;
  href: string;
  blockId: string;
  nr: number;
  /** „4“ oder „4b“ */
  aufgabe: string;
  antworten: number;
  falsch: number;
  prozent: number;
  /** Name der häufigsten Fehlerart oder null */
  meistens: string | null;
  /** die Aufgabe als Text (gekürzt, für die Anzeige) */
  vorschau: string;
};

/** Schüler:innen (Kennungen) der Kurse – Lehrkräfte zählen nie mit */
export async function schuelerDerKurse(kursIds: number[]): Promise<Map<number, string[]>> {
  const aus = new Map<number, string[]>();
  if (!kursIds.length) return aus;
  const z = await db
    .selectDistinct({ kursId: kursKlasse.kursId, userId: klassenMitglied.userId })
    .from(kursKlasse)
    .innerJoin(klassenMitglied, and(eq(klassenMitglied.klasseId, kursKlasse.klasseId), eq(klassenMitglied.rolle, "schueler")))
    .where(inArray(kursKlasse.kursId, kursIds));
  for (const r of z) aus.set(r.kursId, [...(aus.get(r.kursId) ?? []), r.userId]);
  return aus;
}

/** Aufgabe als Text (für Anzeige und KI) */
export function aufgabeText(b: Block, nr: number, max = 1200): string {
  const e = einzelBlock(b, nr);
  return bloeckeZuText([e ? e.block : b]).replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

/** Stolperstellen je Kurs (höchstens 3 pro Kurs). kurse: id und zugewiesene Themen ("fach/thema"). */
export async function stolperstellenDerKurse(kurse: { id: number; themen: string[] }[], sprache: Sprache = "de"): Promise<Stolperstelle[]> {
  const mitStoff = kurse.filter((k) => k.themen.length);
  if (process.env.P186_DEBUG_LOG) console.log('[stolper-debug] kurse', JSON.stringify(kurse));
  if (!mitStoff.length) return [];
  const schueler = await schuelerDerKurse(mitStoff.map((k) => k.id));
  const seiten = new Map<number, Awaited<ReturnType<typeof seiteLesen>>>();
  const aus: Stolperstelle[] = [];
  for (const k of mitStoff) {
    const ids = schueler.get(k.id) ?? [];
    if (ids.length < 5) continue;
    const zeilen: AntwortZahl[] = await alsSystem(() =>
      db
        .select({
          quelle: aufgabeAntwort.quelle,
          blockId: aufgabeAntwort.blockId,
          nr: aufgabeAntwort.nr,
          richtig: aufgabeAntwort.richtig,
          fehlerart: aufgabeAntwort.fehlerart,
          anzahl: sql<number>`count(*)::int`,
        })
        .from(aufgabeAntwort)
        .where(
          and(
            inArray(aufgabeAntwort.userId, ids),
            like(aufgabeAntwort.quelle, "seite:%"),
            inArray(aufgabeAntwort.themaId, k.themen),
            gt(aufgabeAntwort.zuletztAm, sql`now() - make_interval(days => ${STOLPER_TAGE})`),
          ),
        )
        .groupBy(aufgabeAntwort.quelle, aufgabeAntwort.blockId, aufgabeAntwort.nr, aufgabeAntwort.richtig, aufgabeAntwort.fehlerart),
    );
    // Lückentexte u. Ä. zählen als Ganzes, melden aber je Lücke eine Nummer → dann mit Buchstaben beschriften
    const mehrteilig = new Set(zeilen.filter((z) => z.nr > 0).map((z) => `${z.quelle}|${z.blockId}`));
    if (process.env.P186_DEBUG_LOG) console.log('[stolper-debug]', k.id, ids.length, JSON.stringify(zeilen), JSON.stringify(stellenAuswerten(zeilen)));
    for (const s of stellenAuswerten(zeilen)) {
      const seiteId = Number(s.quelle.slice(6));
      if (!seiten.has(seiteId)) seiten.set(seiteId, await seiteLesen(seiteId));
      const seite = seiten.get(seiteId);
      if (!seite || !k.themen.includes(seite.themaId)) continue;
      const block = seite.bloecke.find((b) => b.id === s.blockId);
      const mehr = new Set([...mehrteilig].filter((x) => x.startsWith(`${s.quelle}|`)).map((x) => x.split("|")[1]));
      const aufgabe = aufgabenNummern(seite.bloecke, mehr)(s.blockId, s.nr);
      if (!block || !aufgabe) continue;
      aus.push({
        kursId: k.id,
        seiteId,
        seite: seite.titel,
        href: `/${seite.themaId}/${seite.slug}`,
        blockId: s.blockId,
        nr: s.nr,
        aufgabe,
        antworten: s.antworten,
        falsch: s.falsch,
        prozent: s.prozent,
        meistens: fehlerName(s.meistens, sprache),
        vorschau: aufgabeText(block, s.nr, 220),
      });
    }
  }
  return aus;
}
