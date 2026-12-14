import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einladung, klasse, klassenMitglied, user } from "@/lib/db/schema";
import { lesbar, tokenHash, verschluesseln } from "@/lib/geheim";

/**
 * Einladungslinks: /einladung/<token> – und dazu ein Zugangscode zum Eintippen (beim Registrieren oder unter
 * „Code einlösen“). Ein Code kann z. B. sofort in die 8a bringen oder sofort zur Lehrkraft machen.
 * Wer den Link hat, kann sich OHNE Klassen-Code registrieren und bekommt die Rolle (z. B. Lehrkraft)
 * und – falls gesetzt – gleich die Klasse. Links laufen ab, lassen sich widerrufen und
 * haben eine Höchstzahl an Nutzungen (0 = beliebig oft bis zum Ablauf).
 */

export const EINLADUNG_ROLLEN = { lehrkraft: "Lehrkraft", mitglied: "Schüler" } as const;
export type EinladungRolle = keyof typeof EINLADUNG_ROLLEN;
export type Einladung = typeof einladung.$inferSelect;
export type EinladungStatus = "gueltig" | "abgelaufen" | "aufgebraucht" | "widerrufen";

export const STATUS_TEXT: Record<EinladungStatus, string> = {
  gueltig: "gültig",
  abgelaufen: "abgelaufen",
  aufgebraucht: "aufgebraucht",
  widerrufen: "widerrufen",
};

export function einladungStatus(e: Pick<Einladung, "widerrufen" | "gueltigBis" | "maxNutzungen" | "nutzungen">, jetzt = new Date()): EinladungStatus {
  if (e.widerrufen) return "widerrufen";
  if (e.gueltigBis <= jetzt) return "abgelaufen";
  if (e.maxNutzungen > 0 && e.nutzungen >= e.maxNutzungen) return "aufgebraucht";
  return "gueltig";
}

/**
 * Die Rolle Lehrkraft vergibt nur der Admin (Audit K3/SEC-02). Früher konnten auch Lehrkräfte Lehrkraft-Einladungen
 * erstellen; solche Links und Codes gelten nicht mehr: eine Lehrkraft-Einladung zählt nur, wenn ein Admin sie erstellt hat.
 * Als SQL-Bedingung für nutzungReservieren, einladungZuToken und codeEinloesen.
 */
const rolleErlaubtSql = sql<boolean>`(${einladung.rolle} <> 'lehrkraft' or exists (select 1 from "user" a where a.id = ${einladung.erstelltVon} and a.role = 'admin'))`;

/** Link zur Einladung. Nimmt den gespeicherten (verschlüsselten) Token oder einen Klartext-Token. */
export function einladungPfad(token: string) {
  return `/einladung/${lesbar(token) ?? ""}`;
}

/* ------------------------------ Zugangscodes ------------------------------ */

const CODE_ZEICHEN = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_MIN = 6;

/** „k7pq-4xz9“ → „K7PQ4XZ9“ (so wird gespeichert und verglichen) */
export function zugangscodeNormalisieren(c: string) {
  return c.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
}

/** zum Anzeigen: automatische Codes mit Bindestrich in der Mitte */
export function zugangscodeAnzeige(c: string | null) {
  if (!c) return "";
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

/** Ist der Code noch frei? (auch nicht als Klassen-Code vergeben) */
async function codeFrei(c: string) {
  const [e] = await db.select({ id: einladung.id }).from(einladung).where(eq(einladung.code, c));
  if (e) return false;
  const [k] = await db.select({ id: klasse.id }).from(klasse).where(sql`replace(${klasse.code}, '-', '') = ${c}`);
  return !k;
}

/** Neuen Code festlegen: eigener Wunsch (geprüft) oder automatisch. */
export async function zugangscodeWaehlen(wunsch: string): Promise<{ code: string } | { fehler: string }> {
  const w = zugangscodeNormalisieren(wunsch);
  if (w) {
    if (w.length < CODE_MIN) return { fehler: `Der Code braucht mindestens ${CODE_MIN} Buchstaben oder Ziffern.` };
    if (!(await codeFrei(w))) return { fehler: `Den Code ${w} gibt es schon. Nimm einen anderen.` };
    return { code: w };
  }
  for (let i = 0; i < 20; i++) {
    const c = Array.from({ length: 8 }, () => CODE_ZEICHEN[randomInt(CODE_ZEICHEN.length)]).join("");
    if (await codeFrei(c)) return { code: c };
  }
  return { fehler: "Kein freier Code gefunden. Bitte nochmal versuchen." };
}

export async function einladungAnlegen(d: {
  code?: string | null;
  rolle: EinladungRolle;
  klasseId: number | null;
  email: string | null;
  notiz: string;
  maxNutzungen: number;
  tage: number;
  von: string;
}): Promise<Einladung> {
  // Token nur verschlüsselt speichern, nachgeschlagen wird über den Fingerabdruck
  const token = randomBytes(18).toString("base64url");
  const [neu] = await db
    .insert(einladung)
    .values({
      token: verschluesseln(token),
      tokenHash: tokenHash(token),
      code: d.code ?? null,
      rolle: d.rolle,
      klasseId: d.klasseId,
      email: d.email,
      notiz: d.notiz,
      maxNutzungen: d.maxNutzungen,
      gueltigBis: new Date(Date.now() + d.tage * 24 * 60 * 60 * 1000),
      erstelltVon: d.von,
    })
    .returning();
  return neu;
}

export async function einladungenLesen() {
  return db
    .select({ e: einladung, klasseName: klasse.name })
    .from(einladung)
    .leftJoin(klasse, eq(klasse.id, einladung.klasseId))
    .orderBy(desc(einladung.erstelltAm));
}

/** Zum Anzeigen der Einladungsseite: Einladung + Klassenname, oder null wenn der Token unbekannt ist. */
export async function einladungZuToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const [z] = await db
    .select({ e: einladung, klasseName: klasse.name, rolleErlaubt: rolleErlaubtSql })
    .from(einladung)
    .leftJoin(klasse, eq(klasse.id, einladung.klasseId))
    .where(eq(einladung.tokenHash, tokenHash(token)));
  if (!z) return null;
  // Lehrkraft-Einladung, die keine Admin erstellt hat: gilt als widerrufen
  const status: EinladungStatus = z.rolleErlaubt ? einladungStatus(z.e) : "widerrufen";
  return { e: z.e, klasseName: z.klasseName, status };
}

/**
 * Eine Nutzung reservieren (in EINEM Schritt in der Datenbank, damit ein Link mit 1 Nutzung
 * nicht von zwei Leuten gleichzeitig eingelöst werden kann). null = nicht (mehr) gültig.
 */
export async function nutzungReservieren(token: string, perCode = false): Promise<Einladung | null> {
  const c = perCode ? zugangscodeNormalisieren(token) : "";
  if (perCode && c.length < CODE_MIN) return null;
  const [e] = await db
    .update(einladung)
    .set({ nutzungen: sql`${einladung.nutzungen} + 1`, zuletztGenutzt: new Date() })
    .where(
      and(
        perCode ? eq(einladung.code, c) : eq(einladung.tokenHash, tokenHash(token)),
        eq(einladung.widerrufen, false),
        sql`${einladung.gueltigBis} > now()`,
        sql`(${einladung.maxNutzungen} = 0 or ${einladung.nutzungen} < ${einladung.maxNutzungen})`,
        rolleErlaubtSql,
      ),
    )
    .returning();
  return e ?? null;
}

/** Falls das Registrieren danach scheitert: die Nutzung zurückgeben. */
export async function nutzungZurueckgeben(id: number) {
  await db
    .update(einladung)
    .set({ nutzungen: sql`greatest(${einladung.nutzungen} - 1, 0)` })
    .where(eq(einladung.id, id));
}

/**
 * Rolle und Klasse aus der Einladung vergeben. Die Rolle wird nur ERHÖHT (Schüler → Lehrkraft),
 * nie verringert – ein Admin bleibt Admin.
 */
export async function einladungAnwenden(userId: string, e: Pick<Einladung, "rolle" | "klasseId">) {
  if (e.rolle === "lehrkraft") {
    await db.update(user).set({ role: "lehrkraft", updatedAt: new Date() }).where(and(eq(user.id, userId), eq(user.role, "mitglied")));
  }
  if (e.klasseId) {
    const rolleInKlasse = e.rolle === "lehrkraft" ? "lehrkraft" : "schueler";
    await db
      .insert(klassenMitglied)
      .values({ klasseId: e.klasseId, userId, rolle: rolleInKlasse })
      .onConflictDoUpdate({ target: [klassenMitglied.klasseId, klassenMitglied.userId], set: { rolle: rolleInKlasse } });
  }
}

export async function einladungWiderrufen(id: number) {
  await db.update(einladung).set({ widerrufen: true }).where(eq(einladung.id, id));
}

export async function einladungLoeschen(id: number) {
  await db.delete(einladung).where(eq(einladung.id, id));
}

/** Wie viele Einladungen gerade gültig sind (für die Admin-Übersicht). */
export async function gueltigeEinladungen() {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(einladung)
    .where(
      and(
        eq(einladung.widerrufen, false),
        sql`${einladung.gueltigBis} > now()`,
        sql`(${einladung.maxNutzungen} = 0 or ${einladung.nutzungen} < ${einladung.maxNutzungen})`,
      ),
    );
  return z?.n ?? 0;
}

/**
 * Zugangscode mit einem bestehenden Account einlösen (Konto → „Code einlösen“ oder „Klasse beitreten“).
 * Hat die Person schon alles, was der Code bringt, wird keine Nutzung verbraucht.
 */
export async function codeEinloesen(u: { id: string; rolle: string }, code: string): Promise<{ ok: boolean; text: string; rolleNeu?: boolean } | null> {
  const c = zugangscodeNormalisieren(code);
  if (c.length < CODE_MIN) return null;
  const [z] = await db
    .select({ e: einladung, klasseName: klasse.name, rolleErlaubt: rolleErlaubtSql })
    .from(einladung)
    .leftJoin(klasse, eq(klasse.id, einladung.klasseId))
    .where(eq(einladung.code, c));
  if (!z) return null;
  const st: EinladungStatus = z.rolleErlaubt ? einladungStatus(z.e) : "widerrufen";
  if (st !== "gueltig") return { ok: false, text: `Dieser Code ist ${STATUS_TEXT[st]}. Frag nach einem neuen.` };
  const wirdLehrkraft = z.e.rolle === "lehrkraft" && u.rolle === "mitglied";
  let schonInKlasse = !z.e.klasseId;
  if (z.e.klasseId) {
    const [m] = await db
      .select({ r: klassenMitglied.rolle })
      .from(klassenMitglied)
      .where(and(eq(klassenMitglied.klasseId, z.e.klasseId), eq(klassenMitglied.userId, u.id)));
    schonInKlasse = Boolean(m) && (z.e.rolle !== "lehrkraft" || m.r === "lehrkraft");
  }
  if (!wirdLehrkraft && schonInKlasse) return { ok: true, text: z.klasseName ? `Du bist schon in der Klasse ${z.klasseName}.` : "Das hast du schon." };
  const e = await nutzungReservieren(c, true);
  if (!e) return { ok: false, text: "Dieser Code ist gerade aufgebraucht. Frag nach einem neuen." };
  await einladungAnwenden(u.id, e);
  const teile = [wirdLehrkraft ? "Du bist jetzt Lehrkraft" : "", z.klasseName ? `${wirdLehrkraft ? "und" : "Du bist jetzt"} in der Klasse ${z.klasseName}` : ""].filter(Boolean);
  return { ok: true, text: `${teile.join(" ")}.`, rolleNeu: wirdLehrkraft };
}

/** Gültige Schüler-Einladungen dieser Klassen (für „Schüler einladen“ auf der Klassen- und Kursseite) */
export async function klassenEinladungen(klasseIds: number[]) {
  if (!klasseIds.length) return [];
  const zeilen = await db
    .select()
    .from(einladung)
    .where(and(inArray(einladung.klasseId, klasseIds), eq(einladung.rolle, "mitglied"), eq(einladung.widerrufen, false), sql`${einladung.gueltigBis} > now()`))
    .orderBy(desc(einladung.erstelltAm));
  return zeilen.filter((e) => einladungStatus(e) === "gueltig");
}

/** QR-Code als SVG (zum Herzeigen am Beamer oder Abfotografieren) */
export async function qrSvg(text: string) {
  const QRCode = (await import("qrcode")).default;
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
}
