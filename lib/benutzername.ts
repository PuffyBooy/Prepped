import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { benutzernameVerlauf, user } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import { BENUTZERNAME_MUSTER, benutzernameSchluessel } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";

export { benutzernameSchluessel } from "@/lib/passwort";

/**
 * Etappe 8 · Benutzernamen gegen Verwechsler.
 *
 * Jeder Name wird „plattgedrückt“: klein, ohne Punkt, Unterstrich und Bindestrich (lena.maier = lena_maier = lenamaier).
 * Dieser Schlüssel steht in user.benutzername_schluessel (eindeutig) und darf nur einmal vergeben sein. Frühere Namen
 * (benutzername_verlauf) bleiben 90 Tage für die Person reserviert und leiten /@alt auf das Profil weiter.
 *
 * Geprüft wird beim Registrieren und beim Umbenennen (Konto → Profil, höchstens einmal in 30 Tagen). Beim Speichern
 * setzt lib/auth.ts (databaseHooks) den Schlüssel für alles, was über Better Auth angelegt wird; wer direkt in die
 * Tabelle schreibt (lib/klassen.ts, lib/demo.ts, lib/beispielkurs.ts, scripts/create-admin.ts), setzt ihn selbst.
 *
 * Ältere Konten aus der Zeit vor dem Schlüssel (und Testdaten) haben ihn evtl. nicht – darum vergleicht die Prüfung
 * zusätzlich den plattgedrückten username (regexp_replace), damit auch die nicht doppelt vergeben werden.
 */

/** Wie lange ein abgelegter Name reserviert bleibt und wie oft man umbenennen darf */
export const RESERVIERT_TAGE = 90;
export const UMBENENNEN_TAGE = 30;

export const AEHNLICH_TEXT = (anderer: string) =>
  `Zu ähnlich zu ${anderer}, der ist schon vergeben. Punkt, Unterstrich und Bindestrich zählen gleich.`;
export const VERGEBEN_TEXT = "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.";
export const RESERVIERT_TEXT = "Dieser Benutzername ist gerade reserviert (jemand hat ihn vor Kurzem abgelegt). Nimm bitte einen anderen.";
export const UNGUELTIG_TEXT = "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.";

/** Namen, die nach Personal, Prepped oder Technik klingen – als Teilwort gesperrt (lehrer.max, prepped_team …) */
const ROLLEN_TEILE = [
  "admin",
  "lehrer",
  "lehrkraft",
  "prepped",
  "support",
  "moderator",
  "direktor",
  "direktion",
  "schulleit",
  "sekretariat",
  "offiziell",
  "official",
  "teacher",
  "sacrecoeur",
];
/** nur als ganzer Name gesperrt (als Teilwort zu häufig in echten Namen) */
const ROLLEN_GANZ = ["mod", "root", "system", "hilfe", "help", "login", "konto", "profil", "preise", "matura", "gruppen", "schule", "team", "null", "undefined", "anonym"];
/** Kurze Liste grober Schimpfwörter (Teilwort, auch mit 0→o, 1→i, 3→e, 4→a, 5→s geschrieben) */
const SCHIMPF_TEILE = [
  "arsch",
  "fick",
  "fotze",
  "hure",
  "nutte",
  "wichs",
  "schlampe",
  "missgeburt",
  "spast",
  "behindert",
  "schwuchtel",
  "kanake",
  "hitler",
  "heilhitl",
  "scheiss",
  "scheis",
  "pisser",
  "bastard",
  "idiot",
  "porno",
  "penis",
  "vagina",
  "kacke",
  "opfer",
  "fuck",
  "bitch",
];
const SCHIMPF_GANZ = ["nazi", "nazis", "sau", "depp", "sex"];
/** harmlose Wörter, in denen ein Teilwort steckt (Marschall, Dopfer …) – werden vor der Prüfung entfernt */
const HARMLOS = ["marsch", "barsch", "darsch", "kopfer", "topfer", "dopfer", "stopfer", "sopfer", "hopfer"];

function entleeten(s: string) {
  return s.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
}

/**
 * Gesperrter Name (Schimpfwort oder Rolle)? Gibt den Grund als Text zurück, sonst null. Reine Funktion.
 * Gilt nur für neue Namen (Registrieren, Umbenennen) – bestehende Konten wie „admin“ bleiben, wie sie sind.
 */
export function verbotenerName(name: string): string | null {
  const k = benutzernameSchluessel(name);
  const formen = [...new Set([k, entleeten(k), k.replace(/\d+/g, ""), entleeten(k).replace(/\d+/g, "")])];
  const rolle = "Namen wie „admin“, „lehrer“ oder „prepped“ sind für das Team und Lehrkräfte reserviert. Nimm bitte einen anderen.";
  const grob = "Diesen Benutzernamen können wir nicht annehmen. Nimm bitte einen anderen.";
  for (const f of formen) {
    if (ROLLEN_GANZ.includes(f)) return rolle;
    if (ROLLEN_TEILE.some((w) => f.includes(w))) return rolle;
    if (SCHIMPF_GANZ.includes(f)) return grob;
    let rest = f;
    for (const h of HARMLOS) rest = rest.split(h).join("_");
    if (SCHIMPF_TEILE.some((w) => rest.includes(w))) return grob;
  }
  return null;
}

/** SQL: der plattgedrückte username (für Konten ohne gespeicherten Schlüssel) */
const plattSql = sql<string>`regexp_replace(lower(${user.username}), '[._-]', '', 'g')`;

/** Wem gehört dieser Schlüssel (außer mir)? Treffer mit dem Namen des anderen Kontos bzw. „reserviert“. */
async function schluesselBelegt(schluessel: string, eigeneId?: string | null): Promise<{ art: "konto"; name: string } | { art: "reserviert" } | null> {
  const nichtIch = eigeneId ? ne(user.id, eigeneId) : undefined;
  const [konto] = await db
    .select({ name: sql<string>`coalesce(${user.displayUsername}, ${user.username})` })
    .from(user)
    .where(and(or(eq(user.benutzernameSchluessel, schluessel), and(isNull(user.benutzernameSchluessel), sql`${plattSql} = ${schluessel}`)), nichtIch))
    .limit(1);
  if (konto) return { art: "konto", name: konto.name };
  const [alt] = await db
    .select({ id: benutzernameVerlauf.id })
    .from(benutzernameVerlauf)
    .where(
      and(
        eq(benutzernameVerlauf.schluessel, schluessel),
        gt(benutzernameVerlauf.reserviertBis, new Date()),
        eigeneId ? ne(benutzernameVerlauf.userId, eigeneId) : undefined,
      ),
    )
    .limit(1);
  return alt ? { art: "reserviert" } : null;
}

/** Ist der Name frei (kein Konto mit gleichem Schlüssel, nicht reserviert)? Ohne Prüfung auf gesperrte Wörter. */
export async function benutzernameFrei(name: string, eigeneId?: string | null): Promise<boolean> {
  const k = benutzernameSchluessel(name);
  return k.length >= 3 && !(await schluesselBelegt(k, eigeneId));
}

/** Welche dieser Schlüssel sind belegt (Konto oder reserviert)? Für die Vorschläge in einem Rutsch. */
async function belegteSchluessel(schluessel: string[], eigeneId?: string | null): Promise<Set<string>> {
  if (!schluessel.length) return new Set();
  const liste = sql.join(
    schluessel.map((s) => sql`${s}`),
    sql`, `,
  );
  const [konten, alt] = await Promise.all([
    db
      .select({ k: sql<string>`coalesce(${user.benutzernameSchluessel}, ${plattSql})` })
      .from(user)
      .where(and(or(inArray(user.benutzernameSchluessel, schluessel), and(isNull(user.benutzernameSchluessel), sql`${plattSql} in (${liste})`)), eigeneId ? ne(user.id, eigeneId) : undefined)),
    db
      .select({ k: benutzernameVerlauf.schluessel })
      .from(benutzernameVerlauf)
      .where(
        and(inArray(benutzernameVerlauf.schluessel, schluessel), gt(benutzernameVerlauf.reserviertBis, new Date()), eigeneId ? ne(benutzernameVerlauf.userId, eigeneId) : undefined),
      ),
  ]);
  return new Set([...konten.map((z) => z.k), ...alt.map((z) => z.k)]);
}

/** „Müller-Lüdenscheidt“ → „muellerluedenscheidt“ (nur a–z, 0–9) */
function teil(s: string | null | undefined, max = 14): string {
  return (s ?? "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, max);
}

export type VorschlagBasis = { vorname?: string | null; nachname?: string | null; ort?: string | null; wunsch?: string | null };

/**
 * Bis zu 3 freie Vorschläge aus Vor-/Nachname, Ort der Schule und Zahlen (lena.maier.graz, lena.m, lenamaier07).
 * Nur Namen, die frei, erlaubt und untereinander nicht verwechselbar sind.
 */
export async function vorschlaegeMachen(basis: VorschlagBasis, eigeneId?: string | null): Promise<string[]> {
  const v = teil(basis.vorname);
  const n = teil(basis.nachname);
  const o = teil(basis.ort, 12);
  const w = (basis.wunsch ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 24);
  const zahl = () => String(randomInt(2, 99)).padStart(2, "0");
  const kandidaten: string[] = [];
  if (v && n) kandidaten.push(`${v}.${n}`, ...(o ? [`${v}.${n}.${o}`] : []), `${v}.${n[0]}`, `${v}${n}${zahl()}`, `${v}.${n.slice(0, 2)}`, `${v}_${n}${zahl()}`);
  if (w) kandidaten.push(...(o ? [`${w}.${o}`] : []), `${w}${zahl()}`, `${w}.${zahl()}`);
  if (v && !n) kandidaten.push(`${v}${zahl()}`, ...(o ? [`${v}.${o}`] : []));
  kandidaten.push(`${w || v || "lerner"}${randomInt(100, 999)}`);
  // gültig, erlaubt, pro Schlüssel nur einmal
  const gesehen = new Set<string>();
  const gueltig = kandidaten
    .map((k) => k.slice(0, 30).replace(/[._-]+$/g, ""))
    .filter((k) => {
      const s = benutzernameSchluessel(k);
      if (!BENUTZERNAME_MUSTER.test(k) || s.length < 3 || gesehen.has(s) || verbotenerName(k)) return false;
      gesehen.add(s);
      return true;
    });
  const belegt = await belegteSchluessel(
    gueltig.map((k) => benutzernameSchluessel(k)),
    eigeneId,
  );
  return gueltig.filter((k) => !belegt.has(benutzernameSchluessel(k))).slice(0, 3);
}

export type NamePruefung =
  | { ok: true; name: string; schluessel: string }
  | { ok: false; art: "ungueltig" | "verboten" | "vergeben" | "aehnlich" | "reserviert"; fehler: string; vorschlaege: string[] };

/**
 * Darf dieser Name (neu) vergeben werden? Für Registrieren und Umbenennen. eigeneId: das eigene Konto zählt nicht
 * (zurück zum eigenen alten Namen geht also). Vorschläge nur, wenn der Name vergeben oder gesperrt ist.
 */
export async function benutzernamePruefen(roh: string, opt: VorschlagBasis & { eigeneId?: string | null; vorschlaege?: boolean } = {}): Promise<NamePruefung> {
  const name = String(roh ?? "")
    .trim()
    .toLowerCase();
  const mitVorschlaegen = async () => (opt.vorschlaege === false ? [] : vorschlaegeMachen({ ...opt, wunsch: name }, opt.eigeneId));
  if (!BENUTZERNAME_MUSTER.test(name) || benutzernameSchluessel(name).length < 3) {
    return { ok: false, art: "ungueltig", fehler: UNGUELTIG_TEXT, vorschlaege: [] };
  }
  const verboten = verbotenerName(name);
  if (verboten) return { ok: false, art: "verboten", fehler: verboten, vorschlaege: await vorschlaegeMachen({ ...opt, wunsch: null }, opt.eigeneId) };
  const schluessel = benutzernameSchluessel(name);
  const belegt = await schluesselBelegt(schluessel, opt.eigeneId);
  if (!belegt) return { ok: true, name, schluessel };
  if (belegt.art === "reserviert") return { ok: false, art: "reserviert", fehler: RESERVIERT_TEXT, vorschlaege: await mitVorschlaegen() };
  if (belegt.name.toLowerCase() === name) return { ok: false, art: "vergeben", fehler: VERGEBEN_TEXT, vorschlaege: await mitVorschlaegen() };
  return { ok: false, art: "aehnlich", fehler: AEHNLICH_TEXT(belegt.name), vorschlaege: await mitVorschlaegen() };
}

/** Wann darf diese Person wieder umbenennen? null = jetzt */
export function umbenennenAb(geaendertAm: Date | null | undefined): Date | null {
  if (!geaendertAm) return null;
  const ab = new Date(geaendertAm.getTime() + UMBENENNEN_TAGE * 86_400_000);
  return ab > new Date() ? ab : null;
}

/**
 * Konto → Profil: Benutzernamen ändern. Höchstens einmal in 30 Tagen; der alte Name kommt für 90 Tage in den Verlauf
 * (reserviert, /@alt leitet weiter). Wirft NutzerFehler mit dem Text für die Person; bei vergebenen Namen mit Vorschlägen.
 */
export async function benutzernameAendern(
  ich: { id: string; benutzername: string; vorname?: string; nachname?: string },
  neuRoh: string,
  ort?: string | null,
): Promise<{ ok: true; name: string } | { ok: false; text: string; vorschlaege: string[] }> {
  const [u] = await db
    .select({ username: user.username, displayUsername: user.displayUsername, name: user.name, geaendert: user.benutzernameGeaendertAm, schluessel: user.benutzernameSchluessel })
    .from(user)
    .where(eq(user.id, ich.id));
  if (!u) throw new NutzerFehler("Dieses Konto gibt es nicht.");
  const ab = umbenennenAb(u.geaendert);
  if (ab) {
    return { ok: false, text: `Du kannst deinen Benutzernamen nur einmal in ${UMBENENNEN_TAGE} Tagen ändern. Wieder ab ${ab.toLocaleDateString("de-AT", { timeZone: "Europe/Vienna" })}.`, vorschlaege: [] };
  }
  const alt = u.username ?? "";
  const p = await benutzernamePruefen(neuRoh, { eigeneId: ich.id, vorname: ich.vorname, nachname: ich.nachname, ort });
  if (!p.ok) return { ok: false, text: p.fehler, vorschlaege: p.vorschlaege };
  if (p.name === alt) return { ok: false, text: "Das ist schon dein Benutzername.", vorschlaege: [] };
  const altSchluessel = u.schluessel ?? benutzernameSchluessel(alt);
  const jetzt = new Date();
  try {
    await db.transaction(async (tx) => {
      // alter Name bleibt 90 Tage für mich reserviert (nur nötig, wenn er anders plattgedrückt wird als der neue)
      if (alt && altSchluessel !== p.schluessel) {
        await tx.insert(benutzernameVerlauf).values({ userId: ich.id, name: u.displayUsername || alt, schluessel: altSchluessel, reserviertBis: new Date(jetzt.getTime() + RESERVIERT_TAGE * 86_400_000) });
      }
      // ein früherer eigener Name, den ich zurücknehme, ist nicht mehr „alt“
      await tx.delete(benutzernameVerlauf).where(and(eq(benutzernameVerlauf.userId, ich.id), eq(benutzernameVerlauf.schluessel, p.schluessel)));
      await tx
        .update(user)
        .set({
          username: p.name,
          displayUsername: p.name,
          // „name“ ist bei uns der Benutzername (Better Auth braucht das Feld) – nur mitziehen, wenn er es war
          ...(u.name === alt || u.name === u.displayUsername ? { name: p.name } : {}),
          benutzernameSchluessel: p.schluessel,
          benutzernameGeaendertAm: jetzt,
          updatedAt: jetzt,
        })
        .where(eq(user.id, ich.id));
    });
  } catch (e) {
    // gleichzeitig vergeben (eindeutiger Index auf username bzw. benutzername_schluessel)
    if (/unique|duplicate/i.test(String((e as { cause?: unknown })?.cause ?? e))) return { ok: false, text: VERGEBEN_TEXT, vorschlaege: [] };
    throw e;
  }
  await protokollieren("info", "konten", `${alt} heißt jetzt ${p.name}`, { id: ich.id, name: p.name });
  return { ok: true, name: p.name };
}

/**
 * Person zu einem Benutzernamen (genau, nur . _ - und Groß/klein egal) – für /@name und „In die Gruppe einladen“.
 * Frühere Namen (noch reserviert) liefern { weiter } mit dem heutigen Namen. Gibt es nichts: null.
 */
export async function personZuBenutzername(roh: string): Promise<{ id: string; benutzername: string } | { weiter: string } | null> {
  const name = String(roh ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
  if (!BENUTZERNAME_MUSTER.test(name)) return null;
  const schluessel = benutzernameSchluessel(name);
  const treffer = await db
    .select({ id: user.id, username: user.username, display: user.displayUsername, schluessel: user.benutzernameSchluessel })
    .from(user)
    .where(or(eq(user.benutzernameSchluessel, schluessel), and(isNull(user.benutzernameSchluessel), sql`${plattSql} = ${schluessel}`)))
    .limit(5);
  // genaue Schreibweise zuerst, dann das Konto mit dem Schlüssel (alte Doppelte haben keinen)
  const t = treffer.find((z) => z.username === name) ?? treffer.find((z) => z.schluessel === schluessel) ?? treffer[0];
  if (t) return { id: t.id, benutzername: t.display || t.username || name };
  const [alt] = await db
    .select({ name: sql<string>`coalesce(${user.displayUsername}, ${user.username})` })
    .from(benutzernameVerlauf)
    .innerJoin(user, eq(user.id, benutzernameVerlauf.userId))
    .where(and(eq(benutzernameVerlauf.schluessel, schluessel), gt(benutzernameVerlauf.reserviertBis, new Date())))
    .orderBy(sql`${benutzernameVerlauf.erstelltAm} desc`)
    .limit(1);
  return alt?.name ? { weiter: alt.name } : null;
}
