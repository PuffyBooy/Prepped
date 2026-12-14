import "server-only";
import { and, eq, gte, inArray, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { aufgabeAntwort, klasse, klassenMitglied, seitenaufruf, uebungsset, uebungsVersuch, user } from "@/lib/db/schema";
import { schalterAn } from "@/lib/schalter";
import { pulsWaehlen } from "@/lib/stolperstellen-rechnen";

/**
 * Ausbau interaktiv · „Klassen-Puls“ (Schalter „klassen_puls“): „12 aus deiner Klasse haben heute schon für Mathe
 * geübt.“ – nur eine Zahl, nie Namen, keine Rangliste.
 *
 * Gezählt wird, wer HEUTE (Wiener Datum) eine Lernseite des Fachs geöffnet (seitenaufruf), eine Aufgabe beantwortet
 * (aufgabe_antwort) oder ein Übungsset im Prüfungsmodus abgegeben hat (uebungs_versuch). Schon vorhandene Daten, keine neuen.
 *
 * Datenschutz:
 * - Wer den Puls im Konto ausschaltet (user.klassen_puls_aus), sieht ihn nicht UND wird nicht mitgezählt.
 * - Gezählt werden nur Schüler:innen (Lehrkräfte nie). Die Klasse/Gruppe braucht mindestens 5 mitgezählte Personen und
 *   mindestens 3 müssen geübt haben (lib/stolperstellen-rechnen.ts pulsWaehlen) – sonst wird nichts gezeigt.
 * - Unter 14: sehen den Puls und werden mitgezählt wie alle anderen – aus der Abfrage kommt nur eine Zahl je Fach heraus,
 *   keine Person; es wird nichts Neues gespeichert und nichts an eine KI gegeben.
 * - Die Rechte prüft der Aufrufer (Mitglied der Klasse/Gruppe); erst danach liest diese Datei mit alsSystem().
 */

export type Puls = { klasseId: number; klasse: string; art: string; fach: string; anzahl: number };

/** Hat die Person den Puls im Konto ausgeschaltet? */
export async function pulsAusLesen(userId: string): Promise<boolean> {
  const [z] = await db.select({ aus: user.klassenPulsAus }).from(user).where(eq(user.id, userId));
  return z?.aus ?? false;
}

/** Puls einer Klasse/Gruppe (oder null). faecher: Slugs, die die ansehende Person sehen darf. */
export async function klassenPuls(klasseId: number, faecher: Set<string>): Promise<Puls | null> {
  const [k] = await db.select({ name: klasse.name, art: klasse.art }).from(klasse).where(eq(klasse.id, klasseId));
  if (!k) return null;
  const mitglieder = await db
    .select({ id: user.id })
    .from(klassenMitglied)
    .innerJoin(user, eq(user.id, klassenMitglied.userId))
    .where(and(eq(klassenMitglied.klasseId, klasseId), ne(klassenMitglied.rolle, "lehrkraft"), eq(user.role, "mitglied"), eq(user.klassenPulsAus, false)));
  const ids = mitglieder.map((m) => m.id);
  if (ids.length < 5) return null;
  const heute = sql`(date_trunc('day', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna')`;
  const fachAusSeite = sql<string>`split_part(${seitenaufruf.themaId}, '/', 1)`;
  const [a, b, c] = await alsSystem(() =>
    Promise.all([
      db.selectDistinct({ userId: seitenaufruf.userId, fach: fachAusSeite }).from(seitenaufruf).where(and(inArray(seitenaufruf.userId, ids), gte(seitenaufruf.erstelltAm, heute))),
      db
        .selectDistinct({ userId: aufgabeAntwort.userId, fach: aufgabeAntwort.fach })
        .from(aufgabeAntwort)
        .where(and(inArray(aufgabeAntwort.userId, ids), gte(aufgabeAntwort.zuletztAm, heute))),
      db
        .selectDistinct({ userId: uebungsVersuch.userId, fach: uebungsset.fach })
        .from(uebungsVersuch)
        .innerJoin(uebungsset, eq(uebungsset.id, uebungsVersuch.setId))
        .where(and(inArray(uebungsVersuch.userId, ids), gte(uebungsVersuch.erstelltAm, heute))),
    ]),
  );
  const jeFach = new Map<string, Set<string>>();
  for (const z of [...a, ...b, ...c]) {
    if (!z.userId || !z.fach || !faecher.has(z.fach)) continue;
    jeFach.set(z.fach, (jeFach.get(z.fach) ?? new Set()).add(z.userId));
  }
  const p = pulsWaehlen(
    ids.length,
    [...jeFach.entries()].map(([fach, s]) => ({ fach, anzahl: s.size })),
  );
  return p ? { klasseId, klasse: k.name, art: k.art, ...p } : null;
}

/** Für „Heute“: der Puls der offiziellen Klassen der Person (ohne Klasse: ihrer Gruppen) – der mit der größten Zahl */
export async function pulsFuerHeute(userId: string, faecher: Set<string>): Promise<Puls | null> {
  const meine = await db
    .select({ id: klasse.id, art: klasse.art })
    .from(klassenMitglied)
    .innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId))
    .where(and(eq(klassenMitglied.userId, userId), ne(klassenMitglied.rolle, "lehrkraft"), isNull(klasse.demoWelt)));
  const klassen = meine.filter((k) => k.art === "klasse");
  const auswahl = (klassen.length ? klassen : meine).slice(0, 6);
  const alle = (await Promise.all(auswahl.map((k) => klassenPuls(k.id, faecher)))).filter((p): p is Puls => p !== null);
  return alle.sort((x, y) => y.anzahl - x.anzahl)[0] ?? null;
}

/**
 * Was die Seite zeigt (oder null): prüft Schalter, Rolle und die Konto-Einstellung der ansehenden Person.
 * klasseId: Gruppen-/Klassenansicht (die Seite hat die Mitgliedschaft schon geprüft); ohne = „Heute“.
 */
export async function pulsAnzeige(
  ich: { id: string; rolle: string; demo?: number | null; ansichtVon?: string | null },
  faecher: { slug: string; name: string }[],
  klasseId?: number,
): Promise<{ anzahl: number; fach: string; gruppe: boolean } | null> {
  if (ich.rolle !== "mitglied" || ich.demo || ich.ansichtVon) return null;
  if (!(await schalterAn("klassen_puls", ich)) || (await pulsAusLesen(ich.id))) return null;
  const sichtbar = new Set(faecher.map((f) => f.slug));
  const p = klasseId === undefined ? await pulsFuerHeute(ich.id, sichtbar) : await klassenPuls(klasseId, sichtbar);
  if (!p) return null;
  return { anzahl: p.anzahl, fach: faecher.find((f) => f.slug === p.fach)?.name ?? p.fach, gruppe: p.art === "gruppe" };
}
