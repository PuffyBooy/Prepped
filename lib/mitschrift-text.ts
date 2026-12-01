import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiNutzung, material } from "@/lib/db/schema";
import { fehlerText } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, SpaeterNachsehen, type JobKontext } from "@/lib/jobs";
import { kostenMikro, materialTeile, verbrauchDiesenMonat } from "@/lib/ki-bau";
import { DATEN_REGEL } from "@/lib/ki-sicher";
import { stapelOderDirekt } from "@/lib/ki-stapel";
import { MATERIAL_TYPEN } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";

/**
 * Mitschrift aus dem Unterricht (PDF, Foto, GoodNotes – oft Handschrift): einmal von der KI abschreiben lassen und als
 * Text speichern, damit auch der Tutor sie kennt. Beim Seitenbau bekommt die KI weiter das Original (lib/ki-bau.ts).
 * Word/Text-Dateien haben schon Text – da ist nichts zu tun.
 */

const SYSTEM = `Du schreibst eine Mitschrift aus dem Unterricht ab (Heft, Tafelbild, Notizen – oft Handschrift), damit ein Lern-Tutor sie lesen kann.
- Gib nur den abgeschriebenen Inhalt zurück, in Markdown: Überschriften als **fett**, Aufzählungen, Rechenwege Zeile für Zeile.
- Formeln in LaTeX mit $…$. Behalte die Schreibweise und die Rechenwege der Mitschrift genau bei, auch Abkürzungen.
- Zeichnungen und Graphen beschreibst du kurz in eckigen Klammern, z. B. [Skizze: Fläche zwischen f und der x-Achse von 0 bis 2].
- Unleserliche Stellen markierst du mit [unleserlich]. Erfinde nichts dazu und lass nichts weg.
- Namen von Personen lässt du weg.

${DATEN_REGEL}`;

/** Nach dem Markieren als Mitschrift: im Hintergrund abschreiben (nur PDF/Fotos/GoodNotes ohne Text) */
export async function mitschriftTextVormerken(id: number, ich: AktuellerNutzer) {
  const [m] = await db.select({ text: material.text, dateiname: material.dateiname, art: material.art }).from(material).where(eq(material.id, id));
  if (!m || m.art !== "datei" || m.text) return;
  const ki = MATERIAL_TYPEN[endung(m.dateiname)]?.ki;
  if (ki !== "pdf" && ki !== "bild" && ki !== "goodnotes") return;
  // Kostenbremse: bei 100 % und „Uploads pausieren“ nicht abschreiben (die Mitschrift selbst bleibt gespeichert)
  if (await (await import("@/lib/kostenbremse")).uploadSperre(ich)) return;
  await jobEinreihen("mitschrift_text", { id, ich }, { schluessel: `mitschrift_text:${id}`, userId: ich.id });
}

/** daten: die Daten des Jobs (für den Stapel: dort merkt er sich die Nummer bei Anthropic) */
export async function mitschriftAbschreiben(id: number, ich: AktuellerNutzer, k?: JobKontext, daten?: Record<string, unknown>) {
  const e = await tutorEinstellungenLesen();
  if (!e.apiKeyVorhanden) return;
  if (ich.rolle !== "admin") {
    const budget = Math.round(e.budgetLehrkraft * 1_000_000);
    if (budget <= 0 || (await verbrauchDiesenMonat(ich.id)) >= budget) return;
  }
  try {
    const hinweise: string[] = [];
    const teile = await materialTeile([id], hinweise, { original: true });
    if (!teile.length) return;
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 10 * 60_000 });
    // eilt nicht: über den Stapel zum halben Preis (Admin → KI, „Nicht eilige Arbeit günstiger“)
    const { antwort, stapel } = await stapelOderDirekt(
      client,
      {
        model: e.modellSeiten,
        max_tokens: 16_000,
        system: SYSTEM,
        messages: [{ role: "user", content: [...(teile as Anthropic.ContentBlockParam[]), { type: "text", text: "Schreib diese Mitschrift ab." }] }],
        output_config: { effort: "low" },
      },
      { aktiv: e.stapel, k, daten },
    );
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: stapel ? "mitschrift_stapel" : "mitschrift",
      modell: antwort.model,
      eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
      ausgabeTokens: antwort.usage.output_tokens,
      kostenMikro: kostenMikro(antwort.model, antwort.usage, { stapel }),
    });
    const text = antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    if (!text || antwort.stop_reason === "refusal") return;
    await db.update(material).set({ text: text.slice(0, 200_000) }).where(eq(material.id, id));
    await protokollieren("info", "ki", `Mitschrift für den Tutor abgeschrieben: Material ${id}`, { id: ich.id, name: ich.benutzername });
  } catch (err) {
    if (err instanceof SpaeterNachsehen) throw err;
    // KI überlastet, Netz weg …: später nochmal
    if (k && !k.letzterVersuch && istVoruebergehend(err)) throw err;
    fehlerText(err, "mitschrift-text");
  }
}
