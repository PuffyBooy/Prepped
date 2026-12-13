import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { and, asc, count, desc, eq, gte, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { feedback, user } from "@/lib/db/schema";
import { inhaltPasst } from "@/lib/dateipruefung";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mitKennzeichen } from "@/lib/kennzeichen";
import { mailFeedbackAntwort, mailKontaktAntwort } from "@/lib/mail-vorlagen";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { anzeigeNameSql } from "@/lib/nutzer-suche";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { personInSchule, schulNameSql, type SchulWahlWert } from "@/lib/schul-filter";

/**
 * Feedback (Etappe 3c): Knopf „Feedback“ unten rechts (components/FeedbackKnopf.tsx, hinter dem Schalter feedback_knopf).
 * Mitgeschickt werden Seite (Pfad ohne Abfrage), daraus die Funktion (erstes Stück des Pfads) und grob Gerät · Browser ·
 * Bildschirmbreite. Optional ein Bild (PNG/JPEG/WebP, höchstens 5 MB, Inhalt geprüft) unter UPLOAD_ORDNER/feedback/.
 * Das Bild bekommt nur der Admin zu sehen (/api/admin/feedback/<id>/bild).
 * Postfach: Admin → Postfach → Feedback. Die Antwort geht per Mail (wenn echte Adresse) und ins Postfach der Person.
 */

export const FEEDBACK_STATUS = ["neu", "arbeit", "erledigt"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUS)[number];
export const STATUS_TEXT: Record<FeedbackStatus, string> = { neu: "Neu", arbeit: "In Arbeit", erledigt: "Erledigt" };

export const TEXT_MAX = 2000;
/** Etappe 6.3: Art im Feedback-Dialog (Idee / Fehler / Lob) – steht als „[Idee] …“ vorne im Text, ohne eigene Spalte */
export const FEEDBACK_ARTEN: Record<string, string> = { idee: "Idee", fehler: "Fehler", lob: "Lob" };
export function feedbackMitArt(art: string, text: string) {
  const name = FEEDBACK_ARTEN[art];
  return name ? `[${name}] ${text}` : text;
}
export const ANTWORT_MAX = 2000;
export const BILD_MAX_MB = 5;
export const BILD_TYPEN: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
const ENDUNG_AUS_TYP: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export const FEEDBACK_ORDNER = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, "feedback");

/** Lesbare Namen für das erste Stück des Pfads (sonst steht das Stück selbst da, z. B. ein Fach) */
export const FUNKTION_NAMEN: Record<string, string> = {
  start: "Startseite",
  admin: "Admin",
  uebungen: "Übungen",
  faecher: "Fächer",
  tutor: "Tutor",
  postfach: "Postfach",
  konto: "Konto",
  kurse: "Kurse",
  klassen: "Klassen",
  gruppen: "Gruppen",
  abgaben: "Abgaben",
  pruefungen: "Prüfungen",
  unterricht: "Unterricht",
  mitschriften: "Mitschriften",
  wuensche: "Wünsche",
  fragen: "Fragen",
  hilfe: "Hilfe",
  kontakt: "Kontaktformular",
  schule: "Schulseite",
  lernkarten: "Lernkarten",
  kalender: "Kalender",
  hochladen: "Hochladen",
  suche: "Suche",
};

export function funktionName(f: string) {
  return FUNKTION_NAMEN[f] ?? (f || "–");
}

/** Pfad säubern: nur eigener Pfad, ohne Abfrage und Anker, kurz */
export function seiteSaeubern(roh: string): string {
  const p = String(roh ?? "").split(/[?#]/)[0].trim();
  if (!p.startsWith("/") || p.startsWith("//")) return "/";
  return p.replace(/[^\w\-./~%äöüÄÖÜß]/g, "").slice(0, 300) || "/";
}

/** /uebungen/matura → „uebungen“, / → „start“ */
export function funktionAusPfad(seite: string): string {
  const erstes = seite.split("/").filter(Boolean)[0] ?? "";
  return (erstes ? erstes.toLowerCase().replace(/[^a-z0-9äöüß_-]/g, "").slice(0, 40) : "start") || "start";
}

/** Grob aus dem User-Agent: „Handy · Safari · 390 px“ */
export function geraetAus(ua: string, breite: number | null): string {
  const u = ua.toLowerCase();
  const art = /ipad|tablet|(android(?!.*mobile))|kindle|silk/.test(u) ? "Tablet" : /mobi|iphone|ipod|android.*mobile|windows phone/.test(u) ? "Handy" : "Computer";
  const browser = /edg\//.test(u)
    ? "Edge"
    : /opr\/|opera/.test(u)
      ? "Opera"
      : /samsungbrowser/.test(u)
        ? "Samsung Internet"
        : /firefox|fxios/.test(u)
          ? "Firefox"
          : /chrome|crios|chromium/.test(u)
            ? "Chrome"
            : /safari/.test(u)
              ? "Safari"
              : "anderer Browser";
  const system = /iphone|ipad|ipod/.test(u) ? "iOS" : /android/.test(u) ? "Android" : /windows/.test(u) ? "Windows" : /mac os/.test(u) ? "macOS" : /linux|cros/.test(u) ? "Linux" : "";
  return [art, [browser, system && `(${system})`].filter(Boolean).join(" "), breite && breite > 0 && breite < 20000 ? `${Math.round(breite)} px` : ""].filter(Boolean).join(" · ");
}

/** Bild prüfen und ablegen; gibt den Dateinamen im Feedback-Ordner zurück */
export async function feedbackBildSpeichern(datei: File): Promise<{ ok: true; name: string } | { ok: false; fehler: string }> {
  if (datei.size > BILD_MAX_MB * 1024 * 1024) return { ok: false, fehler: `Das Bild ist zu groß (höchstens ${BILD_MAX_MB} MB).` };
  const ausName = /\.([a-z0-9]+)$/i.exec(datei.name)?.[1]?.toLowerCase();
  const endung = ausName === "jpeg" ? "jpg" : (ausName ?? ENDUNG_AUS_TYP[datei.type]);
  if (!endung || !BILD_TYPEN[endung]) return { ok: false, fehler: "Nur Bilder als PNG, JPEG oder WebP." };
  const inhalt = Buffer.from(await datei.arrayBuffer());
  if (!inhaltPasst(endung, inhalt)) return { ok: false, fehler: "Der Inhalt passt nicht zur Dateiendung. Bitte die Originaldatei wählen." };
  await fs.mkdir(FEEDBACK_ORDNER, { recursive: true });
  const name = `${randomUUID()}.${endung}`;
  await fs.writeFile(path.join(FEEDBACK_ORDNER, name), inhalt);
  return { ok: true, name };
}

/** Pfad zur Bilddatei (nur Namen, die wir selbst vergeben haben) */
export function feedbackBildPfad(name: string): { pfad: string; typ: string } | null {
  const m = /^[0-9a-f-]{36}\.(png|jpg|webp)$/.exec(name);
  if (!m) return null;
  return { pfad: path.join(FEEDBACK_ORDNER, name), typ: BILD_TYPEN[m[1]] };
}

export async function feedbackAnlegen(d: { userId: string; text: string; seite: string; geraet: string; bild: string }) {
  const seite = seiteSaeubern(d.seite);
  const [z] = await db
    .insert(feedback)
    .values({ userId: d.userId, text: d.text.slice(0, TEXT_MAX), seite, funktion: funktionAusPfad(seite), geraet: d.geraet.slice(0, 200), bild: d.bild })
    .returning({ id: feedback.id, funktion: feedback.funktion });
  return z;
}

/** Etappe 6: Nachricht über das Kontaktformular der öffentlichen Seite /kontakt (ohne Konto) – landet im Feedback-Postfach */
export async function kontaktAnlegen(d: { name: string; email: string; text: string; userId?: string | null }) {
  const [z] = await db
    .insert(feedback)
    .values({ userId: d.userId ?? null, text: d.text.slice(0, TEXT_MAX), seite: "/kontakt", funktion: "kontakt", kontaktName: d.name.slice(0, 120), kontaktEmail: d.email.slice(0, 200) })
    .returning({ id: feedback.id });
  return z;
}

export async function feedbackNeuAnzahl() {
  const [z] = await db.select({ n: count() }).from(feedback).where(eq(feedback.status, "neu"));
  return z?.n ?? 0;
}

export const PRO_SEITE = 50;

/** Liste für den Admin, neueste zuerst; dazu Zähler je Status und je Funktion (für den gewählten Status) */
/** Etappe 8: Sortierung der Feedback-Liste */
export const FEEDBACK_SORTIERUNG = { neu: "Neueste", alt: "Älteste", person: "Person", schule: "Schule", funktion: "Funktion" } as const;
export type FeedbackSortierung = keyof typeof FEEDBACK_SORTIERUNG;

export async function feedbackLesen({
  status,
  funktion,
  seite = 0,
  schule = null,
  sortierung = "neu",
  id,
}: {
  status?: string;
  funktion?: string;
  seite?: number;
  /** Etappe 8: nur Feedback von Personen dieser Schule (lib/schul-filter.ts); Kontaktformular ohne Konto zählt als „ohne Schule“ */
  schule?: SchulWahlWert;
  sortierung?: FeedbackSortierung;
  /** nur dieses eine Feedback (Link aus Admin → Postfach → Umfragen) */
  id?: number;
}) {
  const st = (FEEDBACK_STATUS as readonly string[]).includes(status ?? "") ? (status as FeedbackStatus) : null;
  const schulBed: SQL | undefined =
    schule === null ? undefined : schule === "ohne" ? sql`(${feedback.userId} is null or ${personInSchule(feedback.userId, "ohne")})` : personInSchule(feedback.userId, schule);
  const statusBed: SQL | undefined = and(st ? eq(feedback.status, st) : undefined, schulBed);
  const bed = and(statusBed, funktion ? eq(feedback.funktion, funktion) : undefined, id ? eq(feedback.id, id) : undefined);
  const schulName = schulNameSql(feedback.userId);
  const reihenfolge: SQL[] =
    sortierung === "alt"
      ? [asc(feedback.erstelltAm), asc(feedback.id)]
      : sortierung === "person"
        ? [sql`lower(coalesce(${anzeigeNameSql}, ${feedback.kontaktName})) asc nulls last`, desc(feedback.erstelltAm)]
        : sortierung === "schule"
          ? [sql`${schulName} asc nulls last`, desc(feedback.erstelltAm)]
          : sortierung === "funktion"
            ? [asc(feedback.funktion), desc(feedback.erstelltAm)]
            : [desc(feedback.erstelltAm), desc(feedback.id)];
  const [zeilen, jeStatus, jeFunktion] = await Promise.all([
    db
      .select({
        id: feedback.id,
        userId: feedback.userId,
        text: feedback.text,
        seite: feedback.seite,
        funktion: feedback.funktion,
        geraet: feedback.geraet,
        bild: feedback.bild,
        kontaktName: feedback.kontaktName,
        kontaktEmail: feedback.kontaktEmail,
        status: feedback.status,
        antwort: feedback.antwort,
        beantwortetAm: feedback.beantwortetAm,
        erstelltAm: feedback.erstelltAm,
        name: anzeigeNameSql,
        benutzername: user.username,
        nummer: user.nummer,
        rolle: user.role,
        email: user.email,
        kurzId: user.kurzId,
        schule: schulName,
      })
      .from(feedback)
      .leftJoin(user, eq(user.id, feedback.userId))
      .where(bed)
      .orderBy(...reihenfolge)
      .limit(PRO_SEITE + 1)
      .offset(Math.max(0, seite) * PRO_SEITE),
    db.select({ status: feedback.status, n: count() }).from(feedback).where(schulBed).groupBy(feedback.status),
    db.select({ funktion: feedback.funktion, n: count() }).from(feedback).where(statusBed).groupBy(feedback.funktion).orderBy(desc(count())),
  ]);
  const zahlen: Record<FeedbackStatus | "alle", number> = { neu: 0, arbeit: 0, erledigt: 0, alle: 0 };
  for (const s of jeStatus) {
    if ((FEEDBACK_STATUS as readonly string[]).includes(s.status)) zahlen[s.status as FeedbackStatus] = s.n;
    zahlen.alle += s.n;
  }
  return {
    eintraege: zeilen.slice(0, PRO_SEITE).map((z) => ({ ...z, email: z.email && !istPlatzhalterEmail(z.email) ? z.email : z.kontaktEmail || null })),
    mehr: zeilen.length > PRO_SEITE,
    zahlen,
    funktionen: jeFunktion,
  };
}

export async function feedbackZuId(id: number) {
  const [z] = await db.select().from(feedback).where(eq(feedback.id, id));
  return z ?? null;
}

export async function feedbackStatusSetzen(id: number, status: FeedbackStatus) {
  await db.update(feedback).set({ status }).where(eq(feedback.id, id));
}

/** Antwort speichern, Status „erledigt“, Mail an die Person (wenn echte Adresse). Gibt zurück, ob eine Mail rausging. */
export async function feedbackAntworten(id: number, antwort: string, vonId: string): Promise<{ mail: boolean; userId: string | null } | null> {
  const f = await feedbackZuId(id);
  if (!f) return null;
  const text = antwort.trim().slice(0, ANTWORT_MAX);
  await db.update(feedback).set({ antwort: text, status: "erledigt", beantwortetAm: new Date(), beantwortetVon: vonId }).where(eq(feedback.id, id));
  let mail = false;
  if (!f.userId && f.kontaktEmail) {
    // Kontaktformular ohne Konto: Antwort an die angegebene Adresse (ohne Link ins Postfach)
    mail = await mailEinreihen(f.kontaktEmail, mailKontaktAntwort({ name: f.kontaktName, text: f.text, antwort: text }), "feedback");
  } else if (f.userId) {
    const [u] = await db
      .select({ email: user.email, demo: user.demoWelt, vorname: user.vorname, benutzername: user.displayUsername, username: user.username })
      .from(user)
      .where(eq(user.id, f.userId));
    if (u && !u.demo && u.email && !istPlatzhalterEmail(u.email)) {
      mail = await mailEinreihen(
        u.email,
        mailFeedbackAntwort({ name: u.vorname || u.benutzername || u.username || "", text: f.text, antwort: text, url: mitKennzeichen(await seitenUrl("/postfach"), { quelle: "email", medium: "benachrichtigung", kampagne: "feedback_antwort" }) }),
        "feedback",
      );
    }
  }
  return { mail, userId: f.userId };
}

/** Feedback samt Bild löschen */
export async function feedbackLoeschen(id: number) {
  const f = await feedbackZuId(id);
  if (!f) return null;
  if (f.bild) {
    const b = feedbackBildPfad(f.bild);
    if (b) await fs.rm(b.pfad, { force: true });
  }
  await db.delete(feedback).where(eq(feedback.id, id));
  return f;
}

/** Für das Postfach der Person: beantwortetes Feedback der letzten Tage */
export async function feedbackAntwortenFuer(userId: string, seit: Date) {
  return db
    .select({ id: feedback.id, text: feedback.text, antwort: feedback.antwort, am: feedback.beantwortetAm })
    .from(feedback)
    .where(and(eq(feedback.userId, userId), ne(feedback.antwort, ""), gte(feedback.beantwortetAm, seit)))
    .orderBy(desc(feedback.beantwortetAm))
    .limit(20);
}
