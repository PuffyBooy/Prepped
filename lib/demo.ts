import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, inArray, isNotNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  abgabe,
  abgabeFrage,
  account,
  aufgabenblatt,
  demoWelt,
  klasse,
  klassenMitglied,
  kurs,
  kursKlasse,
  kursLehrkraft,
  kursMitteilung,
  kursThema,
  lehrerFrage,
  pruefung,
  stoffThema,
  themaInfo,
  user,
  wunsch,
} from "@/lib/db/schema";
import { demoThemaErlaubtAus } from "@/lib/zugang";
import { aufgabenZerlegen } from "@/lib/aufgaben-parser";
import { faecherLesen } from "@/lib/inhalte";
import { neuerCode } from "@/lib/klassen";
import { benutzernameSchluessel, passwortHashen } from "@/lib/passwort";
import { heuteInWien } from "@/lib/zeit";
import { alsSystem } from "@/lib/db/rls";
import { lesbar, verschluesseln } from "@/lib/geheim";

/**
 * Demo zum Ausprobieren: Jeder Besuch von /demo bekommt eine eigene kleine Welt –
 * Lehrkraft, Schüler:in, sechs Mitschüler, eine Klasse, einen Kurs mit Stoff, zwei Prüfungen,
 * eine Hausübung mit Abgaben, eine Mitteilung, eine Frage und einen Wunsch.
 * Alles ist mit demo_welt markiert, für echte Nutzer unsichtbar und wird nach 2 Stunden gelöscht.
 * In der Demo gibt es keine Mails, keine KI, keine Einladungen/Codes und keine Uploads (lib/session.ts → demoSperre).
 */

export const DEMO_STUNDEN = 2;
const MAX_WELTEN = 300;
export const DEMO_MAIL_DOMAIN = "demo.invalid";

export const MITSCHUELER = [
  ["Ben", "Huber"],
  ["Lea", "Gruber"],
  ["Noah", "Wagner"],
  ["Emma", "Bauer"],
  ["Paul", "Steiner"],
  ["Mia", "Hofer"],
] as const;

export function tagPlus(tage: number) {
  return heuteInWien(new Date(Date.now() + tage * 86_400_000));
}

/**
 * Fach und Themen für die Demo: Mathematik, wenn es sie gibt, sonst das erste Fach mit Themen.
 * nurDemo: false (Beispielkurs echter Lehrkräfte) lässt Nur-Demo-Themen weg – die sehen echte Konten nicht.
 */
export async function demoStoff({ nurDemo = true }: { nurDemo?: boolean } = {}) {
  const [infos, dbThemen] = await Promise.all([
    db.select({ themaId: themaInfo.themaId, besitzerId: themaInfo.besitzerId }).from(themaInfo),
    db.select({ fach: stoffThema.fach, slug: stoffThema.slug }).from(stoffThema),
  ]);
  const frei = demoThemaErlaubtAus(infos, dbThemen);
  const faecher = (await faecherLesen({ zugang: frei, demo: nurDemo })).map((f) => ({
    ...f,
    themen: f.themen.filter((t) => t.quelle === "datei" && frei(t.id)),
  }));
  const brauchbar = (t: (typeof faecher)[number]["themen"][number]) => !t.nachschlagen && t.bereiche.length > 0;
  // Eigens für die Demo geschriebener Stoff ("nurDemo" in thema.json) geht vor
  const gibtDemoStoff = faecher.some((f) => f.themen.some((t) => brauchbar(t) && t.nurDemo));
  const passt = (t: (typeof faecher)[number]["themen"][number]) => brauchbar(t) && (!gibtDemoStoff || t.nurDemo);
  const mitThemen = faecher.filter((f) => f.themen.some(passt));
  const anzahl = (f: (typeof mitThemen)[number]) => f.themen.filter(passt).length;
  const mathe = mitThemen.find((f) => f.slug === "mathematik" && anzahl(f) >= 2);
  const fach = mathe ?? [...mitThemen].sort((a, b) => anzahl(b) - anzahl(a))[0] ?? faecher[0];
  const themen = (fach?.themen ?? []).filter(passt).slice(0, 3);
  return { fach: fach?.slug ?? "mathematik", fachName: fach?.name ?? "Mathematik", themen };
}

export type DemoZugang = { welt: number; schueler: string; lehrer: string; passwort: string };

/** Neue Demo-Welt anlegen. null = gerade zu viele Demos gleichzeitig. */
/** Systemarbeit: läuft ohne RLS-Einschränkung (siehe lib/db/rls.ts), egal wer sie anstößt. */
export function demoAnlegen(): Promise<DemoZugang | null> {
  return alsSystem(() => demoAnlegenIntern());
}

async function demoAnlegenIntern(): Promise<DemoZugang | null> {
  await demoAufraeumen();
  // Beispielkurse von Lehrkräften zählen nicht mit
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(demoWelt).where(eq(demoWelt.beispiel, false));
  if (n >= MAX_WELTEN) return null;

  const kennung = randomBytes(4).toString("hex");
  const passwort = randomBytes(18).toString("base64url");
  const hash = await passwortHashen(passwort);
  const { fach, fachName, themen } = await demoStoff();
  const lehrerId = randomUUID();
  const schuelerId = randomUUID();
  const lehrer = `demo-${kennung}-lehrerin`;
  const schueler = `demo-${kennung}-anna`;

  return db.transaction(async (tx) => {
    const [w] = await tx
      .insert(demoWelt)
      .values({ lehrerId, schuelerId, passwort: verschluesseln(passwort), bis: new Date(Date.now() + DEMO_STUNDEN * 3_600_000) })
      .returning({ id: demoWelt.id });
    const welt = w.id;
    const person = (id: string, benutzername: string, vorname: string, nachname: string, role: string) => ({
      id,
      name: benutzername,
      email: `${benutzername}@${DEMO_MAIL_DOMAIN}`,
      emailVerified: true,
      username: benutzername,
      displayUsername: benutzername,
      benutzernameSchluessel: benutzernameSchluessel(benutzername),
      role,
      vorname,
      nachname,
      demoWelt: welt,
    });
    const mitschueler = MITSCHUELER.map(([v, n]) => person(randomUUID(), `demo-${kennung}-${v.toLowerCase()}`, v, n, "mitglied"));
    await tx.insert(user).values([person(lehrerId, lehrer, "Laura", "Lehner", "lehrkraft"), person(schuelerId, schueler, "Anna", "Beispiel", "mitglied"), ...mitschueler]);
    await tx.insert(account).values([
      { id: randomUUID(), accountId: lehrerId, providerId: "credential", userId: lehrerId, password: hash },
      { id: randomUUID(), accountId: schuelerId, providerId: "credential", userId: schuelerId, password: hash },
    ]);

    const [k] = await tx.insert(klasse).values({ name: "7b", schuljahr: "Demo", stufe: 7, code: `${neuerCode()}`, demoWelt: welt }).returning({ id: klasse.id });
    await tx.insert(klassenMitglied).values([
      { klasseId: k.id, userId: lehrerId, rolle: "lehrkraft" },
      { klasseId: k.id, userId: schuelerId, rolle: "schueler" },
      ...mitschueler.map((m) => ({ klasseId: k.id, userId: m.id, rolle: "schueler" })),
    ]);
    const [ku] = await tx.insert(kurs).values({ fach, name: "", erstelltVon: lehrerId, demoWelt: welt }).returning({ id: kurs.id });
    await tx.insert(kursKlasse).values({ kursId: ku.id, klasseId: k.id });
    await tx.insert(kursLehrkraft).values({ kursId: ku.id, userId: lehrerId });
    if (themen.length) await tx.insert(kursThema).values(themen.map((t) => ({ kursId: ku.id, themaId: t.id })));

    await tx.insert(pruefung).values([
      { fach, art: "Schularbeit", titel: "1. Schularbeit", datum: tagPlus(6), themen: themen.slice(0, 2).map((t) => t.slug), kursId: ku.id, erstelltVon: lehrerId },
      { fach, art: "Test", titel: `Test ${fachName}`, datum: tagPlus(20), themen: themen.slice(1, 3).map((t) => t.slug), kursId: ku.id, erstelltVon: lehrerId },
    ]);

    const eingabe = "2.14a b 2.15 2.16a-c 2.17";
    const beispiele = aufgabenZerlegen(eingabe).beispiele;
    const [blatt] = await tx
      .insert(aufgabenblatt)
      .values({ klasseId: k.id, kursId: ku.id, titel: "Hausübung 12", eingabe, beispiele, frist: new Date(Date.now() + 2 * 86_400_000), erstelltVon: lehrerId })
      .returning({ id: aufgabenblatt.id });
    // Mitschüler haben unterschiedlich viel erledigt, Anna erst 3
    const abgaben: { blattId: number; userId: string; beispiel: string }[] = [];
    mitschueler.forEach((m, i) => beispiele.slice(0, Math.max(2, beispiele.length - i)).forEach((b) => abgaben.push({ blattId: blatt.id, userId: m.id, beispiel: b.id })));
    beispiele.slice(0, 3).forEach((b) => abgaben.push({ blattId: blatt.id, userId: schuelerId, beispiel: b.id }));
    await tx.insert(abgabe).values(abgaben);
    if (beispiele[4]) await tx.insert(abgabeFrage).values({ blattId: blatt.id, userId: mitschueler[0].id, beispiel: beispiele[4].id, text: "Wie kommt man bei b auf das x?" });

    await tx.insert(kursMitteilung).values({ kursId: ku.id, text: "Willkommen! Am Dienstag ist die Schularbeit – Taschenrechner nicht vergessen.", vonId: lehrerId });
    await tx.insert(lehrerFrage).values({ userId: mitschueler[1].id, fach, text: "Woran erkenne ich die Steigung am Graphen?", kursId: ku.id });
    await tx.insert(wunsch).values({ userId: mitschueler[2].id, fach, text: "Mehr Übungen mit Lösungsweg, bitte!", kursId: ku.id });

    return { welt, schueler, lehrer, passwort };
  });
}

/** Demo-Welt löschen (Nutzer, Klassen, Kurse samt allem daran). */
export async function weltLoeschen(ids: number[]) {
  if (!ids.length) return;
  const nutzer = (await db.select({ id: user.id }).from(user).where(inArray(user.demoWelt, ids))).map((u) => u.id);
  if (nutzer.length) {
    // Fragen und Wünsche hängen nur lose an Nutzer/Kurs – ausdrücklich löschen
    await db.delete(wunsch).where(inArray(wunsch.userId, nutzer));
    await db.delete(lehrerFrage).where(inArray(lehrerFrage.userId, nutzer));
  }
  await db.delete(kurs).where(or(inArray(kurs.demoWelt, ids), nutzer.length ? inArray(kurs.erstelltVon, nutzer) : sql`false`));
  await db.delete(klasse).where(inArray(klasse.demoWelt, ids));
  if (nutzer.length) await db.delete(user).where(inArray(user.id, nutzer));
  await db.delete(demoWelt).where(inArray(demoWelt.id, ids));
}

/** Abgelaufene Demos löschen (beim Start einer neuen Demo und stündlich in lib/aufraeumen.ts). */
export async function demoAufraeumen() {
  const alt = await db.select({ id: demoWelt.id }).from(demoWelt).where(lt(demoWelt.bis, new Date()));
  await weltLoeschen(alt.map((w) => w.id));
  // Reste ohne Welt (z. B. nach einem Absturz)
  const waisen = await db
    .select({ w: user.demoWelt })
    .from(user)
    .where(and(isNotNull(user.demoWelt), sql`not exists (select 1 from ${demoWelt} where ${demoWelt.id} = ${user.demoWelt})`));
  await weltLoeschen([...new Set(waisen.map((x) => x.w!))]);
}

/** Systemarbeit: läuft ohne RLS-Einschränkung (siehe lib/db/rls.ts), egal wer sie anstößt. */
export function demoBeenden(welt: number) {
  return alsSystem(() => demoBeendenIntern(welt));
}

async function demoBeendenIntern(welt: number) {
  await weltLoeschen([welt]);
}

export async function demoWeltLesen(welt: number) {
  const [w] = await db.select().from(demoWelt).where(eq(demoWelt.id, welt));
  if (!w) return null;
  const [[l], [s]] = await Promise.all([
    db.select({ username: user.username }).from(user).where(eq(user.id, w.lehrerId)),
    db.select({ username: user.username }).from(user).where(eq(user.id, w.schuelerId)),
  ]);
  return { ...w, passwort: lesbar(w.passwort) ?? "", lehrer: l?.username ?? "", schueler: s?.username ?? "" };
}

/** Wie viele Demos gerade laufen (für Admin → Übersicht) */
export async function laufendeDemos() {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(demoWelt).where(eq(demoWelt.beispiel, false));
  return n;
}

/** Minuten bis zum Löschen (mindestens 0) */
export function restMinuten(bis: Date) {
  return Math.max(0, Math.round((bis.getTime() - Date.now()) / 60_000));
}
