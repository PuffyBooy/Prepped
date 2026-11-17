import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { meineBlaetter } from "@/lib/abgaben";
import { db } from "@/lib/db";
import { lesbar, tokenHash, verschluesseln } from "@/lib/geheim";
import { kalenderToken, user } from "@/lib/db/schema";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { seitenUrl } from "@/lib/mail";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { pruefungenLesen } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

/**
 * Kalender-Abo: ein geheimer Link pro Person (webcal://…/api/kalender/<token>.ics). Handy- und Computer-Kalender
 * holen ihn regelmäßig ab und zeigen Prüfungen (ganztägig, mit Erinnerung am Vortag) und Abgabefristen.
 * Der Link braucht kein Login – deshalb ist er lang und zufällig und lässt sich jederzeit neu erstellen.
 */

export async function kalenderTokenLesen(userId: string) {
  const [z] = await db.select().from(kalenderToken).where(eq(kalenderToken.userId, userId));
  // nicht mehr lesbar (z. B. nach neuem BETTER_AUTH_SECRET)? Dann wie „kein Link“ – im Konto einfach neu erstellen
  const token = z ? lesbar(z.token) : null;
  return z && token ? { ...z, token } : null;
}

export async function kalenderTokenNeu(userId: string) {
  const token = randomBytes(24).toString("base64url");
  // in der Datenbank: Token verschlüsselt (nur zum Anzeigen im Konto) und als Fingerabdruck (zum Nachschlagen)
  const werte = { token: verschluesseln(token), tokenHash: tokenHash(token) };
  await db
    .insert(kalenderToken)
    .values({ userId, ...werte })
    .onConflictDoUpdate({ target: kalenderToken.userId, set: { ...werte, erstelltAm: new Date(), zuletztAbgerufen: null } });
  return token;
}

export async function kalenderTokenLoeschen(userId: string) {
  await db.delete(kalenderToken).where(eq(kalenderToken.userId, userId));
}

/** Die Person zu einem Token (oder null). Gesperrte Accounts bekommen nichts. */
export async function nutzerZuToken(token: string): Promise<AktuellerNutzer | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [z] = await db
    .select({
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      email: user.email,
      banned: user.banned,
      verified: user.emailVerified,
      vorname: user.vorname,
      nachname: user.nachname,
      nummer: user.nummer,
      demoWelt: user.demoWelt,
    })
    .from(kalenderToken)
    .innerJoin(user, eq(user.id, kalenderToken.userId))
    .where(eq(kalenderToken.tokenHash, tokenHash(token)));
  if (!z || z.banned) return null;
  await db.update(kalenderToken).set({ zuletztAbgerufen: new Date() }).where(eq(kalenderToken.tokenHash, tokenHash(token)));
  return {
    id: z.id,
    benutzername: z.username ?? z.name,
    rolle: z.role === "admin" || z.role === "lehrkraft" ? z.role : "mitglied",
    email: istPlatzhalterEmail(z.email) ? null : z.email,
    emailBestaetigt: Boolean(z.verified),
    vorname: z.vorname,
    nachname: z.nachname,
    nummer: z.nummer,
    demo: z.demoWelt,
    ansichtVon: null,
  };
}

/* ------------------------------ iCalendar ------------------------------ */

function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Zeilen über 75 Bytes umbrechen (RFC 5545) */
function falten(zeile: string) {
  const teile: string[] = [];
  let rest = zeile;
  while (Buffer.byteLength(rest, "utf8") > 75) {
    let n = 75;
    while (Buffer.byteLength(rest.slice(0, n), "utf8") > 75) n--;
    teile.push(rest.slice(0, n));
    rest = " " + rest.slice(n);
  }
  teile.push(rest);
  return teile.join("\r\n");
}

const tag = (d: string) => d.replace(/-/g, "");
const zeitUtc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export async function kalenderBauen(nutzer: AktuellerNutzer): Promise<string> {
  const jetzt = zeitUtc(new Date());
  const ab = new Date(Date.parse(`${heuteInWien()}T00:00:00Z`) - 60 * 86_400_000).toISOString().slice(0, 10);
  const basis = await seitenUrl("");
  const host = new URL(basis || "https://prepped.invalid").hostname;
  const ereignisse: string[][] = [];

  // Prüfungen (Schüler: ihre Kurse und allgemeine; Lehrkräfte: ihre Kurse und allgemeine; Admin: alle)
  let pruefungen = (await pruefungenLesen(await inhaltOptionen(nutzer))).filter((p) => p.datum >= ab);
  if (nutzer.rolle === "lehrkraft") {
    const meine = new Set((await kurseDerLehrkraft(nutzer)).map((k) => k.id));
    pruefungen = pruefungen.filter((p) => p.kursId === null || meine.has(p.kursId));
  }
  for (const p of pruefungen) {
    const ende = new Date(Date.parse(`${p.datum}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const themen = p.themen.map((t) => t.titel).join(", ");
    ereignisse.push([
      "BEGIN:VEVENT",
      `UID:pruefung-${p.id}@${host}`,
      `DTSTAMP:${jetzt}`,
      `DTSTART;VALUE=DATE:${tag(p.datum)}`,
      `DTEND;VALUE=DATE:${tag(ende)}`,
      `SUMMARY:${esc(`${p.art}: ${p.titel} (${p.fachName})`)}`,
      `DESCRIPTION:${esc([themen && `Stoff: ${themen}`, p.notiz].filter(Boolean).join("\n"))}`,
      `URL:${basis}/pruefungen/${p.id}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(`Morgen: ${p.titel}`)}`,
      "TRIGGER:-PT15H",
      "END:VALARM",
      "END:VEVENT",
    ]);
  }

  // Abgabefristen der eigenen Aufgabenblätter (nur Schüler)
  if (nutzer.rolle === "mitglied") {
    for (const { blatt, klasseName, stand } of await meineBlaetter(nutzer.id)) {
      if (!blatt.frist) continue;
      const ende = new Date(blatt.frist.getTime() + 15 * 60_000);
      ereignisse.push([
        "BEGIN:VEVENT",
        `UID:abgabe-${blatt.id}@${host}`,
        `DTSTAMP:${jetzt}`,
        `DTSTART:${zeitUtc(blatt.frist)}`,
        `DTEND:${zeitUtc(ende)}`,
        `SUMMARY:${esc(`Abgabe: ${blatt.titel}${klasseName ? ` (${klasseName})` : ""}`)}`,
        `DESCRIPTION:${esc(`Stand: ${stand.erledigt} von ${stand.noetig} nötigen Beispielen`)}`,
        `URL:${basis}/abgaben/${blatt.id}`,
        "END:VEVENT",
      ]);
    }
  }

  const zeilen = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Prepped//Kalender//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Prepped",
    "X-WR-TIMEZONE:Europe/Vienna",
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
    ...ereignisse.flat(),
    "END:VCALENDAR",
  ];
  return zeilen.map(falten).join("\r\n") + "\r\n";
}
