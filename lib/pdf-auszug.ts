import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiNutzung, material, user } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";
import { kostenMikro, verbrauchDiesenMonat } from "@/lib/ki-bau";
import { DATEN_REGEL } from "@/lib/ki-sicher";
import { materialPfad } from "@/lib/material";
import { materialEinstellungenLesen } from "@/lib/material-einstellungen";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { pdfSeiten, pdfSeitenSchreiben } from "@/lib/qpdf";
import { protokollieren } from "@/lib/protokoll";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { brauchtAuszug } from "@/lib/pdf-grenzen";
import { kiBildLesen } from "@/lib/heic";
export { auszugStand, brauchtAuszug, PDF_DIREKT_MB, PDF_DIREKT_SEITEN, type AuszugStatus } from "@/lib/pdf-grenzen";
export { pdfSeiten } from "@/lib/qpdf";

/**
 * Große PDFs für die KI: Eine KI-Anfrage verträgt nur etwa 32 MB (PDF als Base64) und begrenzt viele Seiten. Größere
 * PDFs (z. B. ein eingescanntes Buch) werden deshalb einmal in Teile zerlegt; die KI schreibt jeden Teil ab (Text,
 * Formeln in LaTeX, Abbildungen beschrieben). Beim Seitenbau bekommt sie dann diesen Auszug statt der Datei –
 * so fällt nichts mehr weg. Läuft im Hintergrund, eins nach dem anderen; Kosten zählen zum KI-Budget.
 * Zerlegt wird mit qpdf (lib/qpdf.ts) Teil für Teil in einen Temp-Ordner – das PDF kommt nie ganz in den Speicher, und
 * nach jedem Teil wird der Zwischenstand gespeichert (die Materialliste zeigt „25 von 300 Seiten“; nach einem Abbruch
 * geht es dort weiter).
 */

/** Teile: höchstens so groß und so viele Seiten */
const TEIL_MB = 15;
const TEIL_SEITEN = 25;
/** Temp-Ordner für die Teile – im Upload-Volume (dort ist Platz), nicht im Material-Ordner */
const TEILE_ORDNER = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".pdf-teile");

const NICHT_LESBAR = "Das PDF lässt sich nicht öffnen (beschädigt oder mit Passwort geschützt).";

/** Zu viele Seiten für die KI? Dann diese Meldung (das PDF bleibt gespeichert) */
export function zuVieleSeitenText(seiten: number, max: number) {
  return `Dieses PDF hat ${seiten} Seiten – die KI liest höchstens ${max}. Teile es auf oder frag den Admin.`;
}

/* ------------------------------ Warteschlange ------------------------------ */

export async function auszugVormerken(id: number) {
  // auszugBis bleibt: war ein Lauf mittendrin abgebrochen, macht der nächste dort weiter (auszugErstellen)
  await db.update(material).set({ auszugStatus: "wartet", auszugFehler: null, auszugAm: new Date() }).where(eq(material.id, id));
}

/** In die Warteschlange (lib/jobs.ts): eins nach dem anderen, übersteht Neustarts */
export async function auszugAusfuehren(id: number) {
  await jobEinreihen("pdf_auszug", { id }, { schluessel: `pdf_auszug:${id}` });
}

/**
 * Nach dem Hochladen eines PDFs: Seiten zählen; ist es zu groß für eine KI-Anfrage und die KI eingerichtet, vormerken.
 * Liefert true, wenn aufbereitet werden soll (dann auszugAusfuehren aufrufen).
 */
export async function pdfNachUpload(id: number): Promise<boolean> {
  const [m] = await db.select().from(material).where(eq(material.id, id));
  if (!m || m.typ !== "application/pdf" || !m.datei) return false;
  const seiten = await pdfSeiten(materialPfad(m));
  if (seiten !== null) await db.update(material).set({ seiten }).where(eq(material.id, id));
  if (!brauchtAuszug(m.groesse, seiten) || !(await tutorEinstellungenLesen()).apiKeyVorhanden) return false;
  // zu viele Seiten: gespeichert ist es, an die KI geht es nicht – die Materialliste zeigt warum
  const { maxSeiten } = await materialEinstellungenLesen();
  if (seiten !== null && seiten > maxSeiten) {
    await db.update(material).set({ auszugStatus: "fehler", auszugFehler: zuVieleSeitenText(seiten, maxSeiten), auszugAm: new Date() }).where(eq(material.id, id));
    return false;
  }
  await auszugVormerken(id);
  return true;
}

/* ------------------------------ Zerlegen ------------------------------ */

export type Teil = { von: number; bis: number; pfad: string; bytes: number };

/**
 * PDF in Teile mit höchstens TEIL_SEITEN Seiten und TEIL_MB zerlegen (zu große Teile werden weiter halbiert). Liefert
 * einen Teil nach dem anderen als Datei in `ordner` – erst wenn der nächste gebraucht wird, schreibt qpdf ihn. Wer den
 * Teil verarbeitet hat, löscht die Datei (sonst räumt auszugErstellen den Ordner am Ende ganz weg).
 * `ab`: Seiten bis hierher überspringen (schon fertig).
 */
export async function* pdfZerlegen(
  pfad: string,
  ordner: string,
  seiten: number,
  opt: { ab?: number; signal?: AbortSignal } = {},
): AsyncGenerator<Teil> {
  async function* bauen(von: number, bis: number): AsyncGenerator<Teil> {
    const ziel = path.join(/*turbopackIgnore: true*/ ordner, `seiten-${von}-${bis}.pdf`);
    await pdfSeitenSchreiben(pfad, von, bis, ziel, { signal: opt.signal });
    const bytes = (await fs.stat(ziel)).size;
    if (bytes > TEIL_MB * 1024 * 1024 && bis > von) {
      await fs.rm(ziel, { force: true });
      const mitte = Math.floor((von + bis) / 2);
      yield* bauen(von, mitte);
      yield* bauen(mitte + 1, bis);
    } else yield { von, bis, pfad: ziel, bytes };
  }
  const ab = opt.ab ?? 0;
  for (let von = 1; von <= seiten; von += TEIL_SEITEN) {
    const bis = Math.min(seiten, von + TEIL_SEITEN - 1);
    if (bis <= ab) continue;
    yield* bauen(Math.max(von, ab + 1), bis);
  }
}

/** Übrig gebliebene Temp-Ordner (Absturz mitten im Aufbereiten) nach einem Tag wegräumen */
async function alteTeileWegraeumen() {
  const namen = await fs.readdir(TEILE_ORDNER).catch(() => [] as string[]);
  for (const n of namen) {
    const p = path.join(/*turbopackIgnore: true*/ TEILE_ORDNER, path.basename(n));
    const info = await fs.stat(p).catch(() => null);
    if (info && Date.now() - info.mtimeMs > 24 * 60 * 60_000) await fs.rm(p, { recursive: true, force: true }).catch(() => {});
  }
}

/* ------------------------------ Abschreiben ------------------------------ */

const SYSTEM = `Du schreibst einen Teil eines Dokuments ab (Schulbuch, Skriptum, Arbeitsblätter, Klausuren – oft eingescannt), damit später eine KI daraus Lernseiten bauen kann.
- Gib nur den Inhalt zurück, vollständig und in der Reihenfolge der Seiten, in Markdown. Jede Seite beginnt mit einer Zeile „### Seite N“ (N = Seitenzahl im PDF).
- Überschriften, Merksätze, Definitionen, Beispiele und Aufgaben mit ihren Nummern (z. B. „2.05“) genau übernehmen; Aufgaben mit allen Teilaufgaben a), b) …
- Formeln in LaTeX mit $…$ bzw. $$…$$. Tabellen als Markdown-Tabellen.
- Abbildungen und Graphen beschreibst du kurz in eckigen Klammern, z. B. [Graph: Parabel f mit Fläche zwischen 0 und 2 markiert].
- Unleserliche Stellen markierst du mit [unleserlich]. Erfinde nichts dazu und lass nichts weg. Werbung, Kopf- und Fußzeilen, Navigationsleisten und Browser-Ränder (bei Bildschirmfotos) weglassen.

${DATEN_REGEL}`;

async function budgetGrund(userId: string | null) {
  if (!userId) return null;
  const [u] = await db.select({ rolle: user.role }).from(user).where(eq(user.id, userId));
  if (!u || u.rolle === "admin") return null;
  const e = await tutorEinstellungenLesen();
  const budget = Math.round(e.budgetLehrkraft * 1_000_000);
  if (budget <= 0) return "Der Seitenbau mit KI ist ausgeschaltet.";
  if ((await verbrauchDiesenMonat(userId)) >= budget) return "Das KI-Budget für diesen Monat ist aufgebraucht. Ab dem 1. geht es wieder.";
  return null;
}

const BILD_TYPEN = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"] as const;

/** Kann dieses Material abgeschrieben werden? (PDF oder Bild) */
export function abschreibbar(m: { typ: string; datei: string }) {
  return Boolean(m.datei) && (m.typ === "application/pdf" || (BILD_TYPEN as readonly string[]).includes(m.typ));
}

/**
 * Material von der KI abschreiben lassen und als Auszug speichern: PDFs in Teilen (siehe oben), Bilder in einem Schritt.
 * Wird auch direkt beim Seitenbau aufgerufen, wenn das Material zusammen zu viel für eine KI-Anfrage ist.
 */
export async function auszugErstellen(id: number, k?: JobKontext) {
  const [m] = await db.select().from(material).where(eq(material.id, id));
  if (!m || !abschreibbar(m)) return;
  await db.update(material).set({ auszugStatus: "laeuft", auszugAm: new Date() }).where(eq(material.id, id));
  // Zeitlimit des Jobs (lib/jobs.ts): bricht qpdf und die KI-Anfrage ab
  const signal = (k as { signal?: AbortSignal } | undefined)?.signal;
  let ordner = "";
  try {
    const e = await tutorEinstellungenLesen();
    if (!e.apiKeyVorhanden) throw new NutzerFehler("Die KI ist noch nicht eingerichtet (Admin → KI).");
    if (m.typ !== "application/pdf") {
      await bildAbschreiben(m, e.modellSeiten);
      return;
    }
    const pfad = materialPfad(m);
    const seiten = await pdfSeiten(pfad, { signal });
    if (!seiten) throw new NutzerFehler(NICHT_LESBAR);
    await db.update(material).set({ seiten }).where(eq(material.id, id));
    const { maxSeiten } = await materialEinstellungenLesen();
    if (seiten > maxSeiten) throw new NutzerFehler(zuVieleSeitenText(seiten, maxSeiten));
    // Zwischenstand von einem abgebrochenen Lauf (gleiche Datei, gleiche Seiten): dort weitermachen statt nochmal zahlen
    const ab = m.auszugStatus !== "fertig" && m.auszug && m.auszugBis && m.auszugBis < seiten ? m.auszugBis : 0;
    const stuecke: string[] = ab && m.auszug ? [m.auszug] : [];
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 15 * 60_000 });
    await alteTeileWegraeumen();
    ordner = path.join(/*turbopackIgnore: true*/ TEILE_ORDNER, `${id}-${randomUUID()}`);
    await fs.mkdir(ordner, { recursive: true });
    let teile = 0;
    const zerlegt = pdfZerlegen(pfad, ordner, seiten, { ab, signal });
    while (true) {
      let t: Teil;
      try {
        const n = await zerlegt.next();
        if (n.done) break;
        t = n.value;
      } catch (err) {
        if (signal?.aborted) throw err;
        throw new NutzerFehler(NICHT_LESBAR);
      }
      const grund = await budgetGrund(m.besitzerId);
      if (grund) throw new NutzerFehler(grund);
      // erst jetzt in den Speicher – immer nur dieser eine Teil (höchstens TEIL_MB)
      const daten = (await fs.readFile(t.pfad)).toString("base64");
      await fs.rm(t.pfad, { force: true });
      const antwort = await client.messages
        .stream({
          model: e.modellSeiten,
          max_tokens: 32_000,
          system: SYSTEM,
          messages: [
            {
              role: "user",
              content: [
                { type: "document", source: { type: "base64", media_type: "application/pdf", data: daten }, title: `${m.titel} (Seiten ${t.von}–${t.bis})` },
                { type: "text", text: `Das sind die Seiten ${t.von} bis ${t.bis} von ${seiten}. Schreib sie ab – die erste Seite hier ist Seite ${t.von}.` },
              ],
            },
          ],
          output_config: { effort: "low" },
        }, { signal })
        .finalMessage();
      await db.insert(kiNutzung).values({
        userId: m.besitzerId,
        zweck: "pdf_auszug",
        modell: antwort.model,
        eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
        ausgabeTokens: antwort.usage.output_tokens,
        kostenMikro: kostenMikro(antwort.model, antwort.usage),
      });
      if (antwort.stop_reason === "refusal") throw new NutzerFehler(`Die KI hat die Seiten ${t.von}–${t.bis} nicht abgeschrieben.`);
      const text = antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      stuecke.push(`## Seiten ${t.von}–${t.bis}${antwort.stop_reason === "max_tokens" ? " (gekürzt)" : ""}\n\n${text}`);
      teile++;
      // Zwischenstand: die ersten Seiten sind sichtbar fertig, der Rest folgt (Status bleibt „laeuft“, der Seitenbau
      // nimmt erst den fertigen Auszug); auszugAm frisch halten, damit lange PDFs nicht als abgebrochen gelten
      if (t.bis < seiten) {
        await db.update(material).set({ auszug: stuecke.join("\n\n").slice(0, 2_000_000), auszugBis: t.bis, auszugAm: new Date() }).where(eq(material.id, id));
      }
    }
    await db
      .update(material)
      .set({ auszug: stuecke.join("\n\n").slice(0, 2_000_000), auszugStatus: "fertig", auszugFehler: null, auszugAm: new Date(), auszugBis: seiten })
      .where(eq(material.id, id));
    await protokollieren("info", "ki", `Großes PDF für die KI aufbereitet: Material ${id} (${seiten} Seiten, ${teile} Teile${ab ? `, ab Seite ${ab + 1} fortgesetzt` : ""})`);
  } catch (err) {
    // KI überlastet, Netz weg …: später nochmal
    if (k && !k.letzterVersuch && istVoruebergehend(err)) {
      await db.update(material).set({ auszugStatus: "wartet" }).where(eq(material.id, id));
      throw err;
    }
    const text = err instanceof NutzerFehler ? err.message : fehlerText(err, "pdf-auszug", "Das Aufbereiten hat nicht geklappt. Bitte nochmal versuchen.");
    await db.update(material).set({ auszugStatus: "fehler", auszugFehler: text.slice(0, 500), auszugAm: new Date() }).where(eq(material.id, id));
    await protokollieren("warnung", "ki", `Großes PDF aufbereiten fehlgeschlagen (Material ${id}): ${text}`.slice(0, 900));
  } finally {
    // Temp-Teile immer wegräumen – auch bei Fehler und Abbruch
    if (ordner) await fs.rm(ordner, { recursive: true, force: true }).catch(() => {});
  }
}

/** Ein Bild (Foto einer Heftseite, Bildschirmfoto …) abschreiben */
async function bildAbschreiben(m: typeof material.$inferSelect, modell: string) {
  const grund = await budgetGrund(m.besitzerId);
  if (grund) throw new NutzerFehler(grund);
  // HEIC (iPhone) wird dabei zu JPEG (lib/heic.ts)
  const bild = await kiBildLesen(materialPfad(m), m.typ);
  if (!bild) throw new NutzerFehler("Dieses Foto (HEIC) konnte die KI nicht öffnen. Tipp: als JPG hochladen.");
  const daten = bild.daten;
  if (daten.length > 4.8 * 1024 * 1024) throw new NutzerFehler("Das Bild ist zu groß für die KI (über 5 MB).");
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 10 * 60_000 });
  const antwort = await client.messages
    .stream({
      model: modell,
      max_tokens: 16_000,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: bild.typ, data: daten.toString("base64") } },
            { type: "text", text: `Das ist ein Bild („${m.titel.replace(/["<>]/g, "")}“), z. B. ein Foto einer Buch- oder Heftseite. Schreib es ab; statt „### Seite N“ beginnst du mit „### Bild“.` },
          ],
        },
      ],
      output_config: { effort: "low" },
    })
    .finalMessage();
  await db.insert(kiNutzung).values({
    userId: m.besitzerId,
    zweck: "pdf_auszug",
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das Bild nicht abgeschrieben.");
  const text = antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  await db.update(material).set({ auszug: text.slice(0, 200_000), auszugStatus: "fertig", auszugFehler: null, auszugAm: new Date() }).where(eq(material.id, m.id));
}
