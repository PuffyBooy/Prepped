import "server-only";
import { fork, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import { count, eq, max, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einbettung } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { bereichTextLesen } from "@/lib/inhalt-text";
import { faecherLesen } from "@/lib/inhalte";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";

/**
 * Bedeutungssuche: findet Lernstoff nach dem Sinn, nicht nur nach gleichen Wörtern
 * („Wie steil ist eine Gerade?“ findet die Seite über die Steigung).
 *
 * - Ein kleines mehrsprachiges Modell (multilingual-e5-small, ca. 130 MB) rechnet AM SERVER zu jedem Abschnitt einen
 *   Vektor aus 384 Zahlen. Es geht kein Text an einen fremden Dienst. Das Modell wird beim ersten Einschalten einmal von
 *   huggingface.co geladen und im Upload-Ordner gespeichert (übersteht Updates).
 * - Die Vektoren liegen in der Tabelle „einbettung“. Gesucht wird, indem die Frage ebenfalls einen Vektor bekommt und
 *   mit allen Abschnitten verglichen wird (Kosinus). Für eine Schule (einige tausend Abschnitte) reicht das ohne
 *   Spezial-Index (pgvector bräuchte eine eigene Datenbank-Erweiterung im Container – nicht nötig).
 * - Gerechnet wird in einem eigenen Prozess (scripts/bedeutung-rechner.mjs), der sich nach 10 Minuten ohne Arbeit beendet.
 * - Aus: Admin → KI → „Suche nach Bedeutung“. Dann gibt es nur die normale Wortsuche.
 */

export const MODELL = "Xenova/multilingual-e5-small";
const MODELL_ORDNER = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".modelle");
const SCHLUESSEL = "bedeutungssuche";
const ABSCHNITT = 700;
const FREIGEBEN_NACH_MS = 10 * 60_000;

let kind: ChildProcess | null = null;
/** Unterschiedlich lange Texte zersplittern den Speicher der Rechenbibliothek: ohne Neustart wächst der Rechner bis über
 * 1 GB (gemessen). Darum nach so vielen Abschnitten einen frischen Rechner nehmen (Laden dauert ~1,5 s). */
const NEUSTART_NACH = 128;
let gerechnet = 0;
let naechste = 0;
const wartend = new Map<number, { fertig: (v: number[][]) => void; fehler: (e: Error) => void; kind: ChildProcess }>();

export type BedeutungsStand = { an: boolean; zeit?: string; abschnitte?: number; fehler?: string };

export async function bedeutungStandLesen(): Promise<BedeutungsStand> {
  try {
    return { an: false, ...(JSON.parse((await lesen(SCHLUESSEL)) ?? "{}") as Partial<BedeutungsStand>) };
  } catch {
    return { an: false };
  }
}
export async function bedeutungStandSchreiben(s: BedeutungsStand) {
  await schreiben(SCHLUESSEL, JSON.stringify(s));
}

/**
 * Das Rechnen läuft in einem eigenen Prozess (scripts/bedeutung-rechner.mjs): Er startet bei Bedarf, lädt das Modell und
 * beendet sich nach 10 Minuten ohne Arbeit. So belegt die Webseite selbst keine ~650 MB für das Modell.
 */
function rechner(): ChildProcess {
  if (kind?.connected && gerechnet < NEUSTART_NACH) return kind;
  if (kind?.connected) kind.disconnect(); // der alte beendet sich (scripts/bedeutung-rechner.mjs), wartet auf nichts mehr
  gerechnet = 0;
  const k = fork(path.join(/*turbopackIgnore: true*/ process.cwd(), "scripts", "bedeutung-rechner.mjs"), [], {
    env: { ...process.env, MODELL, MODELL_ORDNER, FREIGEBEN_MS: String(FREIGEBEN_NACH_MS) },
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  k.on("message", (m: { id: number; vektoren?: number[][]; fehler?: string }) => {
    const w = wartend.get(m.id);
    if (!w) return;
    wartend.delete(m.id);
    if (m.vektoren) w.fertig(m.vektoren);
    else w.fehler(new Error(m.fehler ?? "Rechner: unbekannter Fehler"));
  });
  k.on("exit", () => {
    if (kind === k) kind = null;
    // nur die Aufträge DIESES Rechners (ein abgelöster alter Rechner hat keine offenen mehr)
    for (const [id, w] of wartend) {
      if (w.kind !== k) continue;
      wartend.delete(id);
      w.fehler(new Error("Der Rechner für die Bedeutungssuche wurde beendet."));
    }
  });
  kind = k;
  return k;
}

/** Vektoren (normalisiert) – e5 braucht „query: “ für Fragen und „passage: “ für Text */
async function vektoren(texte: string[], art: "query" | "passage"): Promise<Float32Array[]> {
  const aus: Float32Array[] = [];
  for (let i = 0; i < texte.length; i += 64) {
    const teil = texte.slice(i, i + 64).map((t) => `${art}: ${t}`);
    const id = ++naechste;
    const v = await new Promise<number[][]>((fertig, fehler) => {
      const k = rechner();
      wartend.set(id, { fertig, fehler, kind: k });
      gerechnet += teil.length;
      k.send({ id, texte: teil });
    });
    for (const x of v) aus.push(Float32Array.from(x));
  }
  return aus;
}

/** Text in Abschnitte von etwa 700 Zeichen, an Absätzen bzw. Sätzen getrennt */
export function abschnitte(text: string): string[] {
  const saetze = text
    .replace(/\s*\n\s*/g, "\n")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const aus: string[] = [];
  let jetzt = "";
  for (const s of saetze) {
    if (jetzt && jetzt.length + s.length > ABSCHNITT) {
      aus.push(jetzt);
      jetzt = "";
    }
    // höchstens ABSCHNITT Zeichen: lange Abschnitte kosten beim Rechnen viel Speicher (wächst mit dem Quadrat der Länge)
    jetzt = (jetzt ? `${jetzt} ${s}` : s).slice(0, ABSCHNITT);
  }
  if (jetzt.trim().length > 20) aus.push(jetzt);
  return aus.slice(0, 200);
}

const hash = (t: string) => createHash("sha256").update(t).digest("hex").slice(0, 24);

/** Index aktualisieren (Job „bedeutung“, nachts und auf Knopfdruck): nur neue/geänderte Abschnitte rechnen */
export async function bedeutungAufbauen(): Promise<{ neu: number; geloescht: number; gesamt: number }> {
  const stand = await bedeutungStandLesen();
  if (!stand.an) return { neu: 0, geloescht: 0, gesamt: 0 };
  try {
    const vorhanden = new Map((await db.select({ href: einbettung.href, teil: einbettung.teil, hash: einbettung.hash, modell: einbettung.modell }).from(einbettung)).map((z) => [`${z.href}#${z.teil}`, z]));
    const gesehen = new Set<string>();
    const offen: { href: string; teil: number; titel: string; unter: string; text: string; hash: string }[] = [];
    for (const f of await faecherLesen({ auchUnsichtbare: true })) {
      for (const t of f.themen) {
        for (const b of t.bereiche) {
          const href = `/${f.slug}/${t.slug}/${b.slug}`;
          const text = await bereichTextLesen(b).catch(() => "");
          abschnitte(`${b.titel}. ${text}`).forEach((a, teil) => {
            const k = `${href}#${teil}`;
            gesehen.add(k);
            const h = hash(a);
            const alt = vorhanden.get(k);
            if (!alt || alt.hash !== h || alt.modell !== MODELL) offen.push({ href, teil, titel: b.titel, unter: `${f.name} · ${t.titel}`, text: a, hash: h });
          });
        }
      }
    }
    for (let i = 0; i < offen.length; i += 32) {
      const teil = offen.slice(i, i + 32);
      const v = await vektoren(
        teil.map((x) => x.text),
        "passage",
      );
      for (const [k, x] of teil.entries()) {
        const werte = { ...x, modell: MODELL, vektor: Buffer.from(v[k].buffer), aktualisiert: new Date() };
        await db.insert(einbettung).values(werte).onConflictDoUpdate({ target: [einbettung.href, einbettung.teil], set: werte });
      }
    }
    let geloescht = 0;
    for (const k of vorhanden.keys()) {
      if (gesehen.has(k)) continue;
      const [href, teil] = [k.slice(0, k.lastIndexOf("#")), Number(k.slice(k.lastIndexOf("#") + 1))];
      await db.delete(einbettung).where(sql`${einbettung.href} = ${href} and ${einbettung.teil} = ${teil}`);
      geloescht++;
    }
    const [{ n }] = await db.select({ n: count() }).from(einbettung);
    await bedeutungStandSchreiben({ an: true, zeit: new Date().toISOString(), abschnitte: n });
    speicher = null;
    return { neu: offen.length, geloescht, gesamt: n };
  } catch (e) {
    await bedeutungStandSchreiben({ ...stand, fehler: (e instanceof Error ? e.message : String(e)).slice(0, 300) });
    throw e;
  }
}

/** alle Vektoren im Speicher (neu geladen, wenn sich die Tabelle geändert hat) */
let speicher: { marke: string; zeilen: { href: string; titel: string; unter: string; text: string; v: Float32Array }[] } | null = null;
async function alleVektoren() {
  const [m] = await db.select({ n: count(), z: max(einbettung.aktualisiert) }).from(einbettung).where(eq(einbettung.modell, MODELL));
  const marke = `${m?.n ?? 0}|${m?.z?.toISOString() ?? ""}`;
  if (speicher?.marke === marke) return speicher.zeilen;
  const zeilen = (await db.select().from(einbettung).where(eq(einbettung.modell, MODELL))).map((z) => ({
    href: z.href,
    titel: z.titel,
    unter: z.unter,
    text: z.text,
    v: new Float32Array(z.vektor.buffer.slice(z.vektor.byteOffset, z.vektor.byteOffset + z.vektor.byteLength)),
  }));
  speicher = { marke, zeilen };
  return zeilen;
}

export type BedeutungsTreffer = { href: string; titel: string; unter: string; ausschnitt: string; /** z-Wert, siehe unten */ naehe: number };

/**
 * Suchen. darf: welche Bereiche (href) die Person sehen darf – geprüft wird hier, nicht im Browser.
 * Pro Bereich der beste Abschnitt; nur Treffer, die deutlich herausstechen (naehe = Abstand zum Durchschnitt in
 * Standardabweichungen).
 */
export async function bedeutungSuchen(q: string, darf: (href: string) => boolean, anzahl = 8): Promise<BedeutungsTreffer[]> {
  if (q.trim().length < 3 || !(await bedeutungStandLesen()).an) return [];
  const zeilen = (await alleVektoren()).filter((z) => darf(z.href));
  if (!zeilen.length) return [];
  const [f] = await vektoren([q.slice(0, 300)], "query");
  const werte = zeilen.map((z) => {
    let s = 0;
    for (let i = 0; i < f.length; i++) s += f[i] * z.v[i];
    return s;
  });
  // e5 gibt eng beieinander liegende Werte (meist 0,75–0,90). Entscheidend ist, wie weit ein Abschnitt über dem Durchschnitt
  // für DIESE Frage liegt (in Standardabweichungen, z). Gemessen an den Testdaten: passende Themen z ≥ 2, fremde darunter.
  const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
  const sd = Math.sqrt(werte.reduce((a, b) => a + (b - mittel) ** 2, 0) / werte.length) || 1;
  const bester = new Map<string, BedeutungsTreffer>();
  zeilen.forEach((z, i) => {
    const naehe = (werte[i] - mittel) / sd;
    const alt = bester.get(z.href);
    if (!alt || naehe > alt.naehe) bester.set(z.href, { href: z.href, titel: z.titel, unter: z.unter, ausschnitt: z.text.slice(0, 220), naehe });
  });
  const liste = [...bester.values()].sort((a, b) => b.naehe - a.naehe);
  const spitze = liste[0]?.naehe ?? 0;
  // nichts sticht heraus → lieber nichts zeigen; sonst nur, was nah am besten liegt
  if (spitze < 2.5) return [];
  return liste.filter((t) => t.naehe >= Math.max(2, spitze - 0.8)).slice(0, anzahl);
}
