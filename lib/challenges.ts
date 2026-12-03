import "server-only";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { challenge, challengeErgebnis, klasse, stoffSeite, user } from "@/lib/db/schema";
import { antwortStimmt, bloeckeFlach, lueckenTeilen, type Block } from "@/lib/bloecke";
import { NutzerFehler } from "@/lib/fehler";
import { gruppeMitRechten } from "@/lib/gruppen";
import { faecherLesen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { anzeigeNameSql } from "@/lib/nutzer-suche";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { seitenArt } from "@/lib/stile/seite";
import { seiteRohLesen } from "@/lib/stoff";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { gruppenPfad } from "@/lib/kurz-id";

/**
 * Etappe 5 (Schalter „challenges“): Challenge = ein Probetest, den eine Gruppe bis zu einem Datum gemeinsam macht.
 *   - Starten: Mitglieder der Gruppe (Recht „beitragen“), höchstens MAX_LAUFEND laufende Challenges pro Gruppe.
 *   - Mitmachen: Probetest-Seite mit ?challenge=ID öffnen, Übungen „Prüfen“, dann „Ergebnis abgeben“.
 *     Die Punkte rechnet der Server aus den Antworten nach (probetestWerten). Bestes Ergebnis zählt, Versuche zählen hoch.
 *   - Rangliste: nur wer mitgemacht hat (Name, Prozent, Versuche). Keine Preise.
 *   - Löschen: wer sie gestartet hat oder der Gruppen-Admin.
 * Wer was in der Gruppe darf, kommt aus lib/gruppen.ts (gruppeMitRechten) – hier keine eigene Rechte-Logik.
 */

export const MAX_LAUFEND = 3;
export const MAX_TAGE = 60;
export const VORGABE_TAGE = 7;
export const TITEL_MAX = 80;

/** Datum JJJJ-MM-TT plus n Tage (ohne Zeitzonen-Probleme: gerechnet in UTC) */
export function tagePlus(datum: string, n: number): string {
  const d = new Date(datum + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Tage von heute (Wien) bis zum Datum: 0 = heute, negativ = vorbei */
export function tageBis(datum: string, heute = heuteInWien()): number {
  return Math.round((new Date(datum + "T00:00:00Z").getTime() - new Date(heute + "T00:00:00Z").getTime()) / 86_400_000);
}

export async function challengesAn(ich: AktuellerNutzer) {
  return schalterAn("challenges", ich);
}

/* ------------------------------ Probetests zur Auswahl ------------------------------ */

export type ProbetestWahl = { seiteId: number; themaId: string; titel: string; fachName: string; href: string };

/**
 * Probetest-Seiten, aus denen eine Challenge gewählt werden kann: Seiten (Bausteine) der Art „probetest“ in Themen,
 * die die Gruppe sehen darf – der Lernstoff der Gruppe (thema_info.klasse_id) und der allgemeine Stoff (gehört niemandem).
 * Dazu nur, was die Person selbst sieht (lib/zugang.ts). Eigene Themen von Lehrkräften und Stoff anderer Gruppen nicht:
 * den sehen die anderen Mitglieder nicht.
 */
export async function probetestAuswahl(ich: AktuellerNutzer, klasseId: number): Promise<ProbetestWahl[]> {
  const [faecher, infos] = await Promise.all([faecherLesen(await inhaltOptionen(ich)), themaInfosLesen()]);
  const aus: ProbetestWahl[] = [];
  for (const f of faecher) {
    for (const t of f.themen) {
      if (!t.sichtbar) continue;
      const info = infos.get(t.id);
      const fuerGruppe = info ? info.klasseId === klasseId || (info.klasseId === null && info.besitzerId === null) : true;
      if (!fuerGruppe) continue;
      for (const b of t.bereiche) {
        if (b.quelle !== "seite" || !b.seiteId || !b.sichtbar || seitenArt(b.slug) !== "probetest") continue;
        aus.push({ seiteId: b.seiteId, themaId: t.id, titel: `${t.titel}${b.titel && b.titel !== "Probetest" ? ` · ${b.titel}` : ""}`, fachName: f.name, href: `/${f.slug}/${t.slug}/${b.slug}` });
      }
    }
  }
  return aus.sort((a, b) => a.fachName.localeCompare(b.fachName, "de") || a.titel.localeCompare(b.titel, "de"));
}

/* ------------------------------ Lesen ------------------------------ */

export type RanglistenZeile = { userId: string; name: string; prozent: number; versuche: number };

export type Challenge = {
  id: number;
  titel: string;
  bis: string;
  laeuft: boolean;
  /** Tage bis zum Ende (0 = heute letzter Tag) */
  tage: number;
  seiteId: number | null;
  /** Link zur Probetest-Seite mit Bezug auf die Challenge (null, wenn die Seite fehlt) */
  href: string | null;
  erstelltVon: string | null;
  vonName: string | null;
  rangliste: RanglistenZeile[];
};

function prozentVon(punkte: number, max: number) {
  return max > 0 ? Math.round((punkte / max) * 100) : 0;
}

/** Rangliste: bestes Prozent zuerst, bei Gleichstand weniger Versuche, dann wer früher fertig war */
async function ranglisteLesen(challengeId: number): Promise<RanglistenZeile[]> {
  const z = await db
    .select({ userId: challengeErgebnis.userId, name: anzeigeNameSql, punkte: challengeErgebnis.punkte, max: challengeErgebnis.maxPunkte, versuche: challengeErgebnis.versuche, am: challengeErgebnis.erledigtAm })
    .from(challengeErgebnis)
    .innerJoin(user, eq(user.id, challengeErgebnis.userId))
    .where(eq(challengeErgebnis.challengeId, challengeId));
  return z
    .map((r) => ({ userId: r.userId, name: r.name ?? "?", prozent: prozentVon(r.punkte, r.max), versuche: r.versuche, am: r.am.getTime() }))
    .sort((a, b) => b.prozent - a.prozent || a.versuche - b.versuche || a.am - b.am)
    .map(({ userId, name, prozent, versuche }) => ({ userId, name, prozent, versuche }));
}

/** Link zur Probetest-Seite einer Challenge (aus der Seite selbst, nicht aus dem Browser) */
async function seitenLink(themaId: string, seiteId: number | null, challengeId: number): Promise<string | null> {
  if (!seiteId) return null;
  const [s] = await db.select({ slug: stoffSeite.slug }).from(stoffSeite).where(and(eq(stoffSeite.id, seiteId), eq(stoffSeite.themaId, themaId)));
  return s ? `/${themaId}/${s.slug}?challenge=${challengeId}` : null;
}

/** Alle Challenges einer Gruppe: laufende (bald endende zuerst) und die letzten beendeten */
export async function challengesDerGruppe(klasseId: number): Promise<{ laufend: Challenge[]; beendet: Challenge[] }> {
  const heute = heuteInWien();
  const zeilen = await db
    .select({ c: challenge, vonName: anzeigeNameSql })
    .from(challenge)
    .leftJoin(user, eq(user.id, challenge.erstelltVon))
    .where(eq(challenge.klasseId, klasseId))
    .orderBy(desc(challenge.bis), desc(challenge.id))
    .limit(30);
  const liste = await Promise.all(
    zeilen.map(async ({ c, vonName }): Promise<Challenge> => {
      const tage = tageBis(c.bis, heute);
      return {
        id: c.id,
        titel: c.titel,
        bis: c.bis,
        laeuft: tage >= 0,
        tage,
        seiteId: c.seiteId,
        href: await seitenLink(c.themaId, c.seiteId, c.id),
        erstelltVon: c.erstelltVon,
        vonName: c.erstelltVon ? vonName : null,
        rangliste: await ranglisteLesen(c.id),
      };
    }),
  );
  return {
    laufend: liste.filter((c) => c.laeuft).sort((a, b) => a.bis.localeCompare(b.bis)),
    beendet: liste.filter((c) => !c.laeuft).slice(0, 10),
  };
}

async function laufendeZaehlen(klasseId: number) {
  const [z] = await db
    .select({ n: count() })
    .from(challenge)
    .where(and(eq(challenge.klasseId, klasseId), gte(challenge.bis, heuteInWien())));
  return z?.n ?? 0;
}

/* ------------------------------ Anlegen und Löschen ------------------------------ */

/** Gruppe holen und prüfen: Schalter an, echte Gruppe (nicht Klasse), Recht vorhanden */
async function gruppeFuerChallenge(ich: AktuellerNutzer, klasseId: number, recht: "sehen" | "beitragen") {
  if (!(await challengesAn(ich))) throw new NutzerFehler("Challenges gibt es hier (noch) nicht.");
  const z = await gruppeMitRechten(ich, klasseId);
  if (!z || z.g.art !== "gruppe") throw new NutzerFehler("Diese Gruppe gibt es nicht (mehr).");
  if (!z.rechte[recht]) throw new NutzerFehler("Challenges starten und mitmachen können nur Mitglieder der Gruppe.");
  return z;
}

export async function challengeAnlegen(ich: AktuellerNutzer, klasseId: number, d: { seiteId: number; titel: string; bis: string }): Promise<number> {
  const { g } = await gruppeFuerChallenge(ich, klasseId, "beitragen");
  const heute = heuteInWien();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.bis) || Number.isNaN(Date.parse(d.bis + "T00:00:00Z"))) throw new NutzerFehler("Bitte ein Enddatum wählen.");
  if (d.bis < heute) throw new NutzerFehler("Das Enddatum liegt in der Vergangenheit.");
  if (d.bis > tagePlus(heute, MAX_TAGE)) throw new NutzerFehler(`Eine Challenge läuft höchstens ${MAX_TAGE} Tage.`);
  // nur eine Seite aus der Auswahl (am Server berechnet) – nicht irgendeine id aus dem Browser
  const wahl = (await probetestAuswahl(ich, g.id)).find((p) => p.seiteId === d.seiteId);
  if (!wahl) throw new NutzerFehler("Bitte einen Probetest aus der Liste wählen.");
  const titel = (d.titel.replace(/\s+/g, " ").trim() || `Challenge: ${wahl.titel}`).slice(0, TITEL_MAX);
  if ((await laufendeZaehlen(g.id)) >= MAX_LAUFEND) throw new NutzerFehler(`In einer Gruppe laufen höchstens ${MAX_LAUFEND} Challenges gleichzeitig.`);
  const [neu] = await db
    .insert(challenge)
    .values({ klasseId: g.id, themaId: wahl.themaId, seiteId: wahl.seiteId, titel, bis: d.bis, erstelltVon: ich.id })
    .returning({ id: challenge.id });
  return neu.id;
}

/** Löschen: wer sie gestartet hat (solange Mitglied) oder wer die Gruppe verwaltet (Gruppen-Admin, Plattform-Admin) */
export async function challengeLoeschen(ich: AktuellerNutzer, challengeId: number): Promise<number> {
  const [c] = await db.select({ klasseId: challenge.klasseId, von: challenge.erstelltVon }).from(challenge).where(eq(challenge.id, challengeId));
  if (!c) throw new NutzerFehler("Diese Challenge gibt es nicht (mehr).");
  const { rechte } = await gruppeFuerChallenge(ich, c.klasseId, "sehen");
  if (!rechte.mitgliederVerwalten && !(rechte.beitragen && c.von === ich.id)) throw new NutzerFehler("Löschen kann nur, wer die Challenge gestartet hat, oder der Gruppen-Admin.");
  await db.delete(challenge).where(eq(challenge.id, challengeId));
  return c.klasseId;
}

/* ------------------------------ Mitmachen ------------------------------ */

export type ChallengeAufSeite = { id: number; titel: string; bis: string; tage: number; laeuft: boolean; klasseId: number; gruppe: string; /** Etappe 8: Link zur Gruppe */ gruppenLink: string; mein: { prozent: number; versuche: number } | null };

/**
 * Für die Probetest-Seite (?challenge=ID): die Challenge, wenn der Schalter an ist, die Person Mitglied der Gruppe ist
 * und die Challenge zu genau dieser Seite gehört – sonst null (dann ist es eine normale Probetest-Seite).
 */
export async function challengeFuerSeite(ich: AktuellerNutzer, challengeId: number, seiteId: number): Promise<ChallengeAufSeite | null> {
  if (!Number.isInteger(challengeId) || challengeId <= 0) return null;
  if (!(await challengesAn(ich))) return null;
  const [c] = await db
    .select({ c: challenge, gruppe: klasse.name })
    .from(challenge)
    .innerJoin(klasse, eq(klasse.id, challenge.klasseId))
    .where(eq(challenge.id, challengeId));
  if (!c || c.c.seiteId !== seiteId) return null;
  const z = await gruppeMitRechten(ich, c.c.klasseId);
  if (!z || z.g.art !== "gruppe" || !z.rechte.beitragen) return null;
  const [m] = await db
    .select({ punkte: challengeErgebnis.punkte, max: challengeErgebnis.maxPunkte, versuche: challengeErgebnis.versuche })
    .from(challengeErgebnis)
    .where(and(eq(challengeErgebnis.challengeId, challengeId), eq(challengeErgebnis.userId, ich.id)));
  const tage = tageBis(c.c.bis);
  return {
    id: c.c.id,
    titel: c.c.titel,
    bis: c.c.bis,
    tage,
    laeuft: tage >= 0,
    klasseId: c.c.klasseId,
    gruppe: c.gruppe,
    gruppenLink: gruppenPfad(z.g),
    mein: m ? { prozent: prozentVon(m.punkte, m.max), versuche: m.versuche } : null,
  };
}

/** Was der Browser pro Aufgabe meldet (wie ErgebnisSammler / UebungsErgebnis) */
export type Antwort = { blockId: string; nr: number; deine: string; richtig: boolean };

/**
 * Punkte eines Probetests am Server ausrechnen. Gesamt = alle bewertbaren Aufgaben der Seite (nicht nur die
 * beantworteten) – Unbeantwortetes zählt 0. Wo die Antwort am Server prüfbar ist, wird sie nachgeprüft:
 * Quiz, Richtig/Falsch, Fehlersuche, Zuordnen, Lückentext, Reihenfolge.
 * Dem Browser geglaubt wird nur, wo es nicht anders geht:
 *   - „aufgaben“: Selbsteinschätzung („✓ Richtig“ nach dem Aufklappen der Lösung) – so ist der Probetest gebaut,
 *     das ist für eine Challenge ohne Preise in Ordnung;
 *   - „rechnen“: Zufallszahlen pro Runde (der Server kennt die Runde nicht);
 *   - „vokabeln“: Richtung zufällig – geprüft wird nur, dass die Antwort zu einer Seite des Paares passt.
 * Nicht gezählt: „erklaeren“ und „schreiben“ (KI-Rückmeldung, keine festen Punkte).
 */
export function probetestWerten(bloecke: Block[], antworten: Antwort[]): { punkte: number; max: number } {
  const zuNr = new Map<string, Antwort>();
  for (const a of antworten) zuNr.set(`${a.blockId}:${a.nr}`, a);
  let punkte = 0;
  let max = 0;
  const zaehle = (blockId: string, anzahl: number, pruefe: (nr: number, a: Antwort) => boolean) => {
    max += anzahl;
    for (let nr = 0; nr < anzahl; nr++) {
      const a = zuNr.get(`${blockId}:${nr}`);
      if (a && pruefe(nr, a)) punkte++;
    }
  };
  for (const b of bloecke) {
    switch (b.typ) {
      case "quiz": {
        const fragen = b.fragen.filter((f) => f.frage.trim() && f.antworten.length >= 2);
        zaehle(b.id, fragen.length, (nr, a) => a.deine !== "" && a.deine === fragen[nr].antworten[fragen[nr].richtig]);
        break;
      }
      case "richtigfalsch": {
        const aussagen = b.aussagen.filter((x) => x.aussage.trim());
        zaehle(b.id, aussagen.length, (nr, a) => a.deine === (aussagen[nr].richtig ? "richtig" : "falsch"));
        break;
      }
      case "fehlersuche":
        zaehle(b.id, b.aufgaben.length, (nr, a) => a.deine !== "" && a.deine === b.aufgaben[nr].schritte[b.aufgaben[nr].fehler]);
        break;
      case "zuordnen": {
        const paare = b.paare.filter((p) => p.links.trim() && p.rechts.trim());
        if (paare.length >= 2) zaehle(b.id, paare.length, (nr, a) => a.deine === paare[nr].rechts);
        break;
      }
      case "lueckentext": {
        const luecken = lueckenTeilen(b.text).flatMap((t) => (t.art === "luecke" ? [t] : []));
        const nachNr = new Map(luecken.map((l) => [l.nr, l]));
        max += luecken.length;
        for (const [nr, l] of nachNr) {
          const a = zuNr.get(`${b.id}:${nr}`);
          if (a && antwortStimmt(a.deine, l.antworten)) punkte++;
        }
        break;
      }
      case "reihenfolge": {
        const schritte = b.schritte.filter((x) => x.trim());
        if (schritte.length >= 2) zaehle(b.id, 1, (_nr, a) => a.deine === schritte.join(" → "));
        break;
      }
      case "aufgaben":
        // Selbsteinschätzung (siehe oben)
        zaehle(b.id, b.aufgaben.length, (_nr, a) => a.richtig === true);
        break;
      case "rechnen":
        zaehle(b.id, b.aufgaben.length, (_nr, a) => a.richtig === true && a.deine.trim() !== "");
        break;
      case "vokabeln": {
        const paare = b.paare.filter((p) => p.wort.trim() && p.bedeutung.trim());
        zaehle(b.id, paare.length, (nr, a) => a.richtig === true && (antwortStimmt(a.deine, paare[nr].wort) || antwortStimmt(a.deine, paare[nr].bedeutung)));
        break;
      }
      default:
        break;
    }
  }
  return { punkte, max };
}

/**
 * Ergebnis abgeben: nur Mitglieder (Recht „beitragen“), nur solange die Challenge läuft (bis >= heute in Wien),
 * nur für die Seite der Challenge. Die Punkte rechnet der Server (probetestWerten). Bestes Ergebnis zählt,
 * jede Abgabe zählt als Versuch.
 */
export async function challengeErgebnisSpeichern(ich: AktuellerNutzer, challengeId: number, antworten: Antwort[]) {
  const [c] = await db.select().from(challenge).where(eq(challenge.id, challengeId));
  if (!c) throw new NutzerFehler("Diese Challenge gibt es nicht (mehr).");
  await gruppeFuerChallenge(ich, c.klasseId, "beitragen");
  if (c.bis < heuteInWien()) throw new NutzerFehler("Diese Challenge ist schon vorbei.");
  if (!c.seiteId) throw new NutzerFehler("Der Probetest dieser Challenge ist nicht mehr da.");
  const seite = await seiteRohLesen(c.seiteId);
  if (!seite || seite.themaId !== c.themaId) throw new NutzerFehler("Der Probetest dieser Challenge ist nicht mehr da.");
  const { punkte, max } = probetestWerten(bloeckeFlach(seite.bloecke), antworten);
  if (max === 0) throw new NutzerFehler("Dieser Probetest hat keine Aufgaben, die sich auswerten lassen.");
  // besser = höherer Anteil (über Kreuz multipliziert, damit sich auch ein geänderter Probetest vergleichen lässt)
  const besser = sql`(${challengeErgebnis.maxPunkte} = 0 or excluded."punkte" * ${challengeErgebnis.maxPunkte} > ${challengeErgebnis.punkte} * excluded."max_punkte")`;
  await db
    .insert(challengeErgebnis)
    .values({ challengeId, userId: ich.id, punkte, maxPunkte: max, versuche: 1 })
    .onConflictDoUpdate({
      target: [challengeErgebnis.challengeId, challengeErgebnis.userId],
      set: {
        versuche: sql`${challengeErgebnis.versuche} + 1`,
        punkte: sql`case when ${besser} then excluded."punkte" else ${challengeErgebnis.punkte} end`,
        maxPunkte: sql`case when ${besser} then excluded."max_punkte" else ${challengeErgebnis.maxPunkte} end`,
        erledigtAm: sql`case when ${besser} then now() else ${challengeErgebnis.erledigtAm} end`,
      },
    });
  const [m] = await db
    .select({ punkte: challengeErgebnis.punkte, max: challengeErgebnis.maxPunkte, versuche: challengeErgebnis.versuche })
    .from(challengeErgebnis)
    .where(and(eq(challengeErgebnis.challengeId, challengeId), eq(challengeErgebnis.userId, ich.id)));
  return { klasseId: c.klasseId, punkte, max, prozent: prozentVon(punkte, max), bestes: m ? prozentVon(m.punkte, m.max) : prozentVon(punkte, max), versuche: m?.versuche ?? 1 };
}
