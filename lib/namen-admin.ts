import "server-only";
import { createHash, randomInt } from "node:crypto";
import { and, eq, isNull, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { benutzernameFrei, vorschlaegeMachen } from "@/lib/benutzername";
import { lesen, schreiben } from "@/lib/einstellungen";
import { NutzerFehler } from "@/lib/fehler";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailBauen, mitEn } from "@/lib/mail-vorlagen";
import { benutzernameUnpassend, klarnameUnpassend, type NamensGrund } from "@/lib/namenspruefung";
import { BENUTZERNAME_MUSTER, benutzernameSchluessel, istPlatzhalterEmail } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";

/**
 * Admin → Personen → Namen prüfen: bestehende Konten mit unpassendem Benutzernamen oder Vor-/Nachnamen finden
 * (Beleidigung, sexuell, Hass, Extremismus, Gewalt, Drogen, „tut so, als wäre es Team/Lehrkraft“) und beheben.
 * Neue Namen prüft schon das Registrieren und Umbenennen (lib/namenspruefung.ts) – das hier ist für den Altbestand.
 *
 * Gelesen wird in einer Abfrage, geprüft in JS (für einige zehntausend Konten kein Problem). Admins sind ausgenommen,
 * „rolle“-Treffer zählen bei Lehrkräften nicht. Was der Admin als „passt“ markiert, steht in einstellung „namen_ok“
 * als `${userId}:${hash}` – der Hash hängt an Benutzername, Vor- und Nachname, ändert sich einer, gilt das OK nicht mehr.
 *
 * Zurücksetzen: Benutzername → neutraler freier Name (Umbenennen sofort wieder möglich, der alte Name kommt NICHT in
 * den Verlauf, wird also nicht reserviert und leitet nicht weiter); Vor-/Nachname → leer (die App fragt beim nächsten
 * Seitenaufruf danach, app/layout.tsx → NameFormular). Die Person bekommt eine Mail, wenn sie eine echte Adresse hat.
 */

const OK_SCHLUESSEL = "namen_ok";

export type NamensFeld = "benutzername" | "vorname" | "nachname";
export const NAMENS_FELD_NAME: Record<NamensFeld, string> = { benutzername: "Benutzername", vorname: "Vorname", nachname: "Nachname" };

export type NamensFundTreffer = { feld: NamensFeld; wert: string; grund: NamensGrund; wort: string };
export type NamensFund = {
  id: string;
  kurzId: string;
  benutzername: string;
  vorname: string;
  nachname: string;
  rolle: string;
  email: string | null;
  gesperrt: boolean;
  erstelltAm: Date;
  treffer: NamensFundTreffer[];
};

/** Fingerabdruck der drei Namen – ändert sich einer, verfällt das OK */
function namensHash(username: string | null, vorname: string, nachname: string) {
  return createHash("sha256").update(`${username ?? ""}|${vorname}|${nachname}`).digest("hex").slice(0, 16);
}

async function okListeLesen(): Promise<string[]> {
  try {
    const roh = JSON.parse((await lesen(OK_SCHLUESSEL)) ?? "[]") as unknown;
    return Array.isArray(roh) ? roh.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Treffer eines Kontos (ohne OK-Liste). Lehrkräfte und Admins dürfen „rollig“ heißen. */
function trefferFuer(z: { username: string | null; displayUsername: string | null; vorname: string; nachname: string; role: string }): NamensFundTreffer[] {
  const rolleErlaubt = z.role === "admin" || z.role === "lehrkraft";
  const liste: NamensFundTreffer[] = [];
  const name = z.displayUsername || z.username || "";
  const teile: [NamensFeld, string, (s: string) => ReturnType<typeof benutzernameUnpassend>][] = [
    ["benutzername", name, benutzernameUnpassend],
    ["vorname", z.vorname, klarnameUnpassend],
    ["nachname", z.nachname, klarnameUnpassend],
  ];
  for (const [feld, wert, pruefen] of teile) {
    if (!wert.trim()) continue;
    const t = pruefen(wert);
    if (!t || (t.grund === "rolle" && rolleErlaubt)) continue;
    liste.push({ feld, wert, grund: t.grund, wort: t.wort });
  }
  return liste;
}

/** Alle Konten (außer Admins und Demo-Konten) mit unpassendem Namen, die noch niemand als OK markiert hat – neueste zuerst */
export async function unpassendeNamenFinden(): Promise<NamensFund[]> {
  const [zeilen, ok] = await Promise.all([
    db
      .select({
        id: user.id,
        kurzId: user.kurzId,
        username: user.username,
        displayUsername: user.displayUsername,
        vorname: user.vorname,
        nachname: user.nachname,
        role: user.role,
        email: user.email,
        banned: user.banned,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(and(ne(user.role, "admin"), isNull(user.demoWelt))),
    okListeLesen(),
  ]);
  const okSet = new Set(ok);
  const funde: NamensFund[] = [];
  for (const z of zeilen) {
    const treffer = trefferFuer(z);
    if (!treffer.length) continue;
    if (okSet.has(`${z.id}:${namensHash(z.username, z.vorname, z.nachname)}`)) continue;
    funde.push({
      id: z.id,
      kurzId: z.kurzId,
      benutzername: z.displayUsername || z.username || "",
      vorname: z.vorname,
      nachname: z.nachname,
      rolle: z.role,
      email: z.email && !istPlatzhalterEmail(z.email) ? z.email : null,
      gesperrt: Boolean(z.banned),
      erstelltAm: z.createdAt,
      treffer,
    });
  }
  return funde.sort((a, b) => b.erstelltAm.getTime() - a.erstelltAm.getTime());
}

/** Zahl der offenen Funde (gleiche Arbeit wie die Liste – eine Abfrage) */
export async function unpassendeNamenZahl(): Promise<number> {
  return (await unpassendeNamenFinden()).length;
}

async function kontoLesen(userId: string) {
  const [z] = await db
    .select({
      id: user.id,
      username: user.username,
      displayUsername: user.displayUsername,
      name: user.name,
      vorname: user.vorname,
      nachname: user.nachname,
      role: user.role,
      email: user.email,
      demo: user.demoWelt,
    })
    .from(user)
    .where(eq(user.id, userId));
  if (!z) throw new NutzerFehler("Dieses Konto gibt es nicht mehr.");
  if (z.role === "admin") throw new NutzerFehler("Admin-Konten werden hier nicht geprüft.");
  return z;
}

/** Name so lassen: kommt aus der Liste, bis sich Benutzername, Vor- oder Nachname ändern */
export async function nameAlsOkMarkieren(userId: string, admin: { id: string; name: string }): Promise<void> {
  const z = await kontoLesen(userId);
  const eintrag = `${z.id}:${namensHash(z.username, z.vorname, z.nachname)}`;
  const liste = (await okListeLesen()).filter((e) => !e.startsWith(`${z.id}:`));
  liste.push(eintrag);
  await schreiben(OK_SCHLUESSEL, JSON.stringify(liste));
  await protokollieren("info", "konten", `Name von ${z.displayUsername || z.username || z.id} als passend markiert`, admin, { zielId: z.id });
}

/** Neutraler, freier, unbedenklicher Benutzername – aus dem Vornamen (wenn der passt) oder „lerner“ + Zahl */
async function neutralerName(z: { id: string; vorname: string }): Promise<string> {
  const vorname = z.vorname.trim() && !klarnameUnpassend(z.vorname) ? z.vorname.split(/\s+/)[0] : null;
  const vorschlaege = vorname ? await vorschlaegeMachen({ vorname }, z.id) : [];
  const passend = vorschlaege.find((v) => !benutzernameUnpassend(v));
  if (passend) return passend;
  for (let i = 0; i < 20; i++) {
    const k = `lerner${randomInt(1000, 99_999)}`;
    if (BENUTZERNAME_MUSTER.test(k) && (await benutzernameFrei(k, z.id))) return k;
  }
  throw new NutzerFehler("Kein freier Ersatzname gefunden. Bitte nochmal versuchen.");
}

/** Vorname zur Anrede, wenn er passt – sonst der Ersatz */
function anrede(z: { vorname: string }, ersatz = "du") {
  const v = z.vorname.trim();
  return v && !klarnameUnpassend(v) ? v : ersatz;
}

/** Mail an die Person (nur echte Adresse, keine Demo-Konten). Gibt zurück, ob eine Mail rausging. */
async function personBenachrichtigen(
  email: string | null,
  demo: number | null,
  betreff: string,
  titel: string,
  absaetze: string[],
  knopf: string,
  en: { betreff: string; titel: string; absaetze: string[]; knopf: string },
): Promise<boolean> {
  if (!email || demo || istPlatzhalterEmail(email)) return false;
  const url = await seitenUrl("/konto/profil");
  return mailEinreihen(
    email,
    mitEn(
      mailBauen({
        betreff,
        vorschau: absaetze[0],
        ueberzeile: "Konto",
        titel,
        absaetze,
        knopf: [knopf, url],
      }),
      { sprache: "en", betreff: en.betreff, vorschau: en.absaetze[0], ueberzeile: "Account", titel: en.titel, absaetze: en.absaetze, knopf: [en.knopf, url] },
    ),
    "namen",
  );
}

/**
 * Unpassenden Benutzernamen ersetzen. Der alte Name kommt nicht in den Verlauf (nicht reserviert, keine Weiterleitung);
 * benutzernameGeaendertAm = null, damit die Person sich sofort selbst einen neuen aussuchen kann.
 */
export async function benutzernameZuruecksetzen(userId: string, admin: { id: string; name: string }): Promise<{ alt: string; neu: string; mail: boolean }> {
  const z = await kontoLesen(userId);
  const alt = z.displayUsername || z.username || "";
  let neu = "";
  for (let versuch = 0; ; versuch++) {
    neu = await neutralerName(z);
    try {
      await db
        .update(user)
        .set({
          username: neu,
          displayUsername: neu,
          // „name“ ist bei uns der Benutzername (Better Auth braucht das Feld) – nur mitziehen, wenn er es war
          ...(z.name === z.username || z.name === z.displayUsername ? { name: neu } : {}),
          benutzernameSchluessel: benutzernameSchluessel(neu),
          benutzernameGeaendertAm: null,
          updatedAt: new Date(),
        })
        .where(eq(user.id, z.id));
      break;
    } catch (e) {
      // gleichzeitig vergeben (eindeutiger Index auf username bzw. benutzername_schluessel): neuer Versuch
      if (versuch < 2 && /unique|duplicate/i.test(String((e as { cause?: unknown })?.cause ?? e))) continue;
      throw e;
    }
  }
  const mail = await personBenachrichtigen(
    z.email,
    z.demo,
    "Dein Benutzername wurde geändert",
    `Du heißt jetzt @${neu}.`,
    [
      `Hallo ${anrede(z, neu)}, dein Benutzername passte nicht zu unseren Regeln und heißt jetzt **${neu}**.`,
      "Du kannst dir im Konto gleich einen neuen aussuchen – die übliche Wartezeit von 30 Tagen gilt diesmal nicht.",
    ],
    "Neuen Namen aussuchen",
    {
      betreff: "Your username has been changed",
      titel: `You're now called @${neu}.`,
      absaetze: [
        `Hi ${anrede(z, neu)}, your username didn't fit our rules and is now **${neu}**.`,
        "You can choose a new one in your account straight away. The usual 30-day wait doesn't apply this time.",
      ],
      knopf: "Choose a new name",
    },
  );
  await protokollieren("warnung", "konten", `Unpassender Benutzername ${alt} zurückgesetzt, heißt jetzt ${neu}${mail ? " (Mail verschickt)" : ""}`, admin, { zielId: z.id });
  return { alt, neu, mail };
}

/** Unpassenden Vor- und/oder Nachnamen leeren – die App fragt beim nächsten Besuch danach. Gibt die geleerten Felder zurück. */
export async function klarnameZuruecksetzen(userId: string, admin: { id: string; name: string }): Promise<{ felder: ("vorname" | "nachname")[]; mail: boolean }> {
  const z = await kontoLesen(userId);
  const felder = (["vorname", "nachname"] as const).filter((f) => z[f].trim() && klarnameUnpassend(z[f]));
  if (!felder.length) throw new NutzerFehler("Vor- und Nachname sind unauffällig – nichts zu leeren.");
  await db
    .update(user)
    .set({ ...(felder.includes("vorname") ? { vorname: "" } : {}), ...(felder.includes("nachname") ? { nachname: "" } : {}), updatedAt: new Date() })
    .where(eq(user.id, z.id));
  const was = felder.length === 2 ? "Vor- und Nachname" : felder[0] === "vorname" ? "Vorname" : "Nachname";
  const wasEn = felder.length === 2 ? "first and last name" : felder[0] === "vorname" ? "first name" : "last name";
  const mail = await personBenachrichtigen(
    z.email,
    z.demo,
    `Bitte trag deinen ${was} neu ein`,
    `Dein ${was} fehlt jetzt.`,
    [
      `Hallo ${felder.includes("vorname") ? (z.displayUsername || z.username || "du") : anrede(z)}, dein ${was} passte nicht zu unseren Regeln und wurde gelöscht.`,
      "Beim nächsten Besuch fragen wir dich danach – trag bitte deinen echten Namen ein.",
    ],
    "Zu Prepped",
    {
      betreff: `Please enter your ${wasEn} again`,
      titel: `Your ${wasEn} is now missing.`,
      absaetze: [
        `Hi ${felder.includes("vorname") ? (z.displayUsername || z.username || "there") : anrede(z, "there")}, your ${wasEn} didn't fit our rules and has been deleted.`,
        "We'll ask you for it next time you visit. Please enter your real name.",
      ],
      knopf: "Go to Prepped",
    },
  );
  const benutzer = z.displayUsername || z.username || z.id;
  await protokollieren("warnung", "konten", `Unpassender ${was} von ${benutzer} geleert${mail ? " (Mail verschickt)" : ""}`, admin, { zielId: z.id });
  return { felder: [...felder], mail };
}
