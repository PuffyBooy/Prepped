import "server-only";
import fs from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db";
import { kiNutzung, material, user } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";
import { kostenMikro, verbrauchDiesenMonat } from "@/lib/ki-bau";
import { DATEN_REGEL } from "@/lib/ki-sicher";
import { materialPfad } from "@/lib/material";
import { protokollieren } from "@/lib/protokoll";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { brauchtAuszug } from "@/lib/pdf-grenzen";
export { auszugStand, brauchtAuszug, PDF_DIREKT_MB, PDF_DIREKT_SEITEN, type AuszugStatus } from "@/lib/pdf-grenzen";

/**
 * Große PDFs für die KI: Eine KI-Anfrage verträgt nur etwa 32 MB (PDF als Base64) und begrenzt viele Seiten. Größere
 * PDFs (z. B. ein eingescanntes Buch) werden deshalb einmal in Teile zerlegt; die KI schreibt jeden Teil ab (Text,
 * Formeln in LaTeX, Abbildungen beschrieben). Beim Seitenbau bekommt sie dann diesen Auszug statt der Datei –
 * so fällt nichts mehr weg. Läuft im Hintergrund, eins nach dem anderen; Kosten zählen zum KI-Budget.
 */

/** Teile: höchstens so groß und so viele Seiten */
const TEIL_MB = 15;
const TEIL_SEITEN = 25;

/** Seiten eines PDFs zählen (null = nicht lesbar) */
export async function pdfSeiten(pfad: string): Promise<number | null> {
  try {
    const doc = await PDFDocument.load(await fs.readFile(pfad), { ignoreEncryption: true, updateMetadata: false });
    return doc.getPageCount();
  } catch {
    return null;
  }
}

/* ------------------------------ Warteschlange ------------------------------ */

export async function auszugVormerken(id: number) {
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
  await auszugVormerken(id);
  return true;
}

/* ------------------------------ Zerlegen ------------------------------ */

type Teil = { von: number; bis: number; daten: Uint8Array };

/** PDF in Teile mit höchstens TEIL_SEITEN Seiten und TEIL_MB zerlegen (zu große Teile werden weiter halbiert) */
export async function pdfZerlegen(daten: Uint8Array): Promise<{ seiten: number; teile: Teil[] }> {
  const quelle = await PDFDocument.load(daten, { ignoreEncryption: true, updateMetadata: false });
  const seiten = quelle.getPageCount();
  const teile: Teil[] = [];
  const bauen = async (von: number, bis: number) => {
    const doc = await PDFDocument.create();
    const kopien = await doc.copyPages(quelle, Array.from({ length: bis - von + 1 }, (_, i) => von - 1 + i));
    for (const k of kopien) doc.addPage(k);
    const bytes = await doc.save();
    if (bytes.length > TEIL_MB * 1024 * 1024 && bis > von) {
      const mitte = Math.floor((von + bis) / 2);
      await bauen(von, mitte);
      await bauen(mitte + 1, bis);
    } else teile.push({ von, bis, daten: bytes });
  };
  for (let von = 1; von <= seiten; von += TEIL_SEITEN) await bauen(von, Math.min(seiten, von + TEIL_SEITEN - 1));
  return { seiten, teile };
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

const BILD_TYPEN = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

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
  try {
    const e = await tutorEinstellungenLesen();
    if (!e.apiKeyVorhanden) throw new NutzerFehler("Die KI ist noch nicht eingerichtet (Admin → KI).");
    if (m.typ !== "application/pdf") {
      await bildAbschreiben(m, e.modellSeiten);
      return;
    }
    let zerlegt: Awaited<ReturnType<typeof pdfZerlegen>>;
    try {
      zerlegt = await pdfZerlegen(new Uint8Array(await fs.readFile(materialPfad(m))));
    } catch {
      throw new NutzerFehler("Das PDF lässt sich nicht öffnen (beschädigt oder mit Passwort geschützt).");
    }
    await db.update(material).set({ seiten: zerlegt.seiten }).where(eq(material.id, id));
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 15 * 60_000 });
    const stuecke: string[] = [];
    for (const t of zerlegt.teile) {
      const grund = await budgetGrund(m.besitzerId);
      if (grund) throw new NutzerFehler(grund);
      const antwort = await client.messages
        .stream({
          model: e.modellSeiten,
          max_tokens: 32_000,
          system: SYSTEM,
          messages: [
            {
              role: "user",
              content: [
                { type: "document", source: { type: "base64", media_type: "application/pdf", data: Buffer.from(t.daten).toString("base64") }, title: `${m.titel} (Seiten ${t.von}–${t.bis})` },
                { type: "text", text: `Das sind die Seiten ${t.von} bis ${t.bis} von ${zerlegt.seiten}. Schreib sie ab – die erste Seite hier ist Seite ${t.von}.` },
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
      if (antwort.stop_reason === "refusal") throw new NutzerFehler(`Die KI hat die Seiten ${t.von}–${t.bis} nicht abgeschrieben.`);
      const text = antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      stuecke.push(`## Seiten ${t.von}–${t.bis}${antwort.stop_reason === "max_tokens" ? " (gekürzt)" : ""}\n\n${text}`);
    }
    await db
      .update(material)
      .set({ auszug: stuecke.join("\n\n").slice(0, 2_000_000), auszugStatus: "fertig", auszugFehler: null, auszugAm: new Date() })
      .where(eq(material.id, id));
    await protokollieren("info", "ki", `Großes PDF für die KI aufbereitet: Material ${id} (${zerlegt.seiten} Seiten, ${zerlegt.teile.length} Teile)`);
  } catch (err) {
    // KI überlastet, Netz weg …: später nochmal
    if (k && !k.letzterVersuch && istVoruebergehend(err)) {
      await db.update(material).set({ auszugStatus: "wartet" }).where(eq(material.id, id));
      throw err;
    }
    const text = err instanceof NutzerFehler ? err.message : fehlerText(err, "pdf-auszug", "Das Aufbereiten hat nicht geklappt. Bitte nochmal versuchen.");
    await db.update(material).set({ auszugStatus: "fehler", auszugFehler: text.slice(0, 500), auszugAm: new Date() }).where(eq(material.id, id));
    await protokollieren("warnung", "ki", `Großes PDF aufbereiten fehlgeschlagen (Material ${id}): ${text}`.slice(0, 900));
  }
}

/** Ein Bild (Foto einer Heftseite, Bildschirmfoto …) abschreiben */
async function bildAbschreiben(m: typeof material.$inferSelect, modell: string) {
  const grund = await budgetGrund(m.besitzerId);
  if (grund) throw new NutzerFehler(grund);
  const daten = await fs.readFile(materialPfad(m));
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
            { type: "image", source: { type: "base64", media_type: m.typ as "image/jpeg" | "image/png" | "image/webp" | "image/gif", data: daten.toString("base64") } },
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
