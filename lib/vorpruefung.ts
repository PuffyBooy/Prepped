import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, material, stoffBau } from "@/lib/db/schema";
import { kostenMikro, materialTeile } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut } from "@/lib/ki-sicher";
import { meldungAnlegen } from "@/lib/meldungen";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { KI_MODELLE, kiApiKey } from "@/lib/tutor";

type Inhalt = Anthropic.Beta.BetaContentBlockParam;

/**
 * Etappe 4: Vorprüfung beim Schüler-Upload in einer Gruppe (stoff_bau.klasse_id gesetzt). Bevor die KI mit der Person
 * redet oder plant, schaut ein günstiges Modell (Haiku) über alle Dateien:
 *   - Ist das Schulstoff?  - Sind Personen zu erkennen (Fotos von Menschen)?  - Ist etwas beleidigend oder unpassend?
 * Klar unpassend → der Stapel endet mit Status „fehler“ und einem freundlichen Grund (zählt so nicht zum Monatslimit,
 * lib/stoff-bau.ts stapelDiesenMonat). Unsicher → es geht weiter, aber der Admin bekommt eine Meldung (Tabelle meldung,
 * quelle „vorpruefung“). Das Ergebnis steht in stoff_bau.vorpruefung, die Kosten zählen beim Stapel und in ki_nutzung mit.
 * Läuft als Teil der Jobs „stoff_chat“ bzw. „stoff_bau“ (lib/stoff-bau.ts), damit nichts blockiert.
 */

/** Das günstige Modell (Haiku) aus der Liste der Modelle in lib/tutor.ts */
export const VORPRUEFUNG_MODELL: string = KI_MODELLE.find((m) => m.id.includes("haiku"))?.id ?? "claude-haiku-5-5";

/** höchstens so viele Dateien schaut die Vorprüfung an (mehr erlaubt kein Plan) */
const MAX_DATEIEN = 40;

const urteil = z.enum(["ok", "unsicher", "ablehnen"]);
const janein = z.enum(["ja", "nein", "unsicher"]);

/** Was das Modell liefern muss (Structured Output) */
const vorpruefungSchema = z.object({
  /** Ist das Schulstoff (Mitschrift, Heft, Arbeitsblatt, Buchseite, Folien, Tafelbild …)? */
  schulstoff: janein,
  /** Sind Personen zu erkennen (Gesichter, Fotos von Menschen)? Gezeichnete Figuren und Namen auf dem Blatt zählen nicht. */
  personen: janein,
  /** Beleidigend, sexuell, gewalttätig oder sonst unpassend für eine Lernplattform? */
  unpassend: janein,
  urteil,
  /** ein kurzer Satz, warum (für den Admin) */
  grund: z.string(),
  dateien: z.array(z.object({ id: z.number().int(), urteil, grund: z.string() })),
});

/** Nachsichtig lesen (KI-Unsinn → unsicher) */
const vorpruefungLesen = z.object({
  schulstoff: janein.catch("unsicher"),
  personen: janein.catch("unsicher"),
  unpassend: janein.catch("unsicher"),
  urteil: urteil.catch("unsicher"),
  grund: z.string().catch(""),
  dateien: z.array(z.object({ id: z.number().catch(0), urteil: urteil.catch("unsicher"), grund: z.string().catch("") })).catch([]),
});

/** Was in stoff_bau.vorpruefung steht */
export type VorpruefungErgebnis = {
  ok: boolean;
  unsicher: boolean;
  /** freundlicher Grund für die Person (bei ok = false) bzw. kurzer Grund der KI */
  grund: string;
  /** was die KI selbst als Grund geschrieben hat (für den Admin) */
  grundKi: string;
  schulstoff: string;
  personen: string;
  unpassend: string;
  dateien: { id: number; ok: boolean; unsicher: boolean; grund: string }[];
  hinweise: string[];
  modell: string;
  kostenMikro: number;
  am: string;
};

const SYSTEM = `Du prüfst hochgeladene Unterlagen für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, ab etwa 10 Jahren).
Eine Schülerin oder ein Schüler hat die Dateien in einer Lerngruppe hochgeladen. Daraus sollen danach Lernseiten werden.
Du baust nichts – du prüfst nur, ob die Dateien dafür passen:
- „schulstoff“: Ist das Schulstoff? Ja sind z. B. Mitschriften, Hefteinträge, Arbeitsblätter, Buchseiten, Folien, Tafelbilder,
  Skripten, Vokabellisten, Angaben von Übungen oder Schularbeiten. Nein sind z. B. Selfies, Urlaubsfotos, Memes, Screenshots
  von Chats, Werbung. „unsicher“, wenn du es nicht sicher sagen kannst.
- „personen“: Sind echte Personen zu erkennen (Gesichter, Fotos oder Videos von Menschen)? Gezeichnete Figuren, Fotos
  bekannter historischer Personen in einem Schulbuch und Namen auf dem Blatt zählen NICHT. Eine Hand oder ein Arm am Rand
  eines Heft-Fotos zählt auch nicht.
- „unpassend“: Ist etwas beleidigend, sexuell, gewalttätig, hetzerisch oder sonst unpassend für Kinder und Jugendliche?
  Schulstoff über solche Themen (z. B. Geschichte, Biologie) ist NICHT unpassend.
- „urteil“: „ok“, wenn alles passt; „ablehnen“, wenn es klar kein Schulstoff ist, Personen klar zu erkennen sind oder etwas
  klar unpassend ist; sonst „unsicher“.
- „grund“: ein kurzer Satz auf Deutsch, warum (leer, wenn alles passt).
- „dateien“: für jede Datei (material-id) das Urteil und einen kurzen Grund.
Sei nicht übervorsichtig: Unscharfe oder schiefe Fotos vom Heft sind ok.

${DATEN_REGEL}`;

const TEXT_PERSONEN = "Auf den Unterlagen sind Personen zu erkennen (z. B. Fotos von Menschen). Bitte lade nur Schulstoff hoch – ohne Fotos von Personen.";
const TEXT_KEIN_STOFF = "Das sieht nicht nach Schulstoff aus. Bitte lade nur Unterlagen aus dem Unterricht hoch (Mitschriften, Hefteinträge, Arbeitsblätter, Buchseiten).";
const TEXT_UNPASSEND = "In den Unterlagen ist etwas, das hier nicht passt. Bitte lade nur Schulstoff hoch.";
const TEXT_ABGELEHNT = "Diese Unterlagen können wir leider nicht verwenden. Bitte lade nur eigene Unterlagen aus dem Unterricht hoch – ohne Fotos von Personen.";

type StoffBauZeile = typeof stoffBau.$inferSelect;

const zahlen = (x: unknown) => (Array.isArray(x) ? x : []).filter((v): v is number => typeof v === "number" && Number.isInteger(v));

/**
 * Braucht dieser Stapel (noch) eine Vorprüfung? Nur Schüler-Uploads – in Gruppen und (Schalter „selbst_bauen“) „nur für
 * mich“ über „+ Hochladen“ (stoff_bau.privat) – und nur einmal.
 */
export function vorpruefungNoetig(b: Pick<StoffBauZeile, "klasseId" | "privat" | "vorpruefung">) {
  return (Boolean(b.klasseId) || Boolean(b.privat)) && (b.vorpruefung === null || b.vorpruefung === undefined);
}

/**
 * Vorprüfung ausführen und speichern. Gibt den freundlichen Grund zurück, wenn der Stapel abgelehnt wurde (er steht dann
 * schon auf „fehler“), sonst null. Vorübergehende Fehler der KI werden weitergeworfen (der Job versucht es nochmal).
 */
export async function vorpruefungAusfuehren(b: StoffBauZeile, ich: AktuellerNutzer): Promise<string | null> {
  if (!vorpruefungNoetig(b)) return null;
  const ids = zahlen(b.materialIds).slice(0, MAX_DATEIEN);
  const hinweise: string[] = [];
  // aufbereiten: false – große PDFs nur mit fertigem Auszug (die Vorprüfung soll nichts Teures anstoßen)
  const teile = await materialTeile(ids, hinweise, { kennzeichnen: true, aufbereiten: false });
  const dateien = ids.length ? await db.select({ id: material.id, titel: material.titel, dateiname: material.dateiname }).from(material).where(inArray(material.id, ids)) : [];
  const name = new Map(dateien.map((d) => [d.id, d.titel || d.dateiname]));

  let ergebnis: VorpruefungErgebnis;
  if (!teile.length) {
    // nichts Lesbares: der Stapel scheitert danach ohnehin („Kein lesbares Material“) – hier nur festhalten
    ergebnis = leeresErgebnis(hinweise);
  } else {
    const liste = dateien.map((d) => `- ${d.id}: ${datenAttribut(d.titel || d.dateiname)}`).join("\n");
    const inhalt: Inhalt[] = [
      { type: "text", text: `Hochgeladene Dateien (material-id: Titel):\n${liste}` },
      ...teile,
      { type: "text", text: "Prüfe die Dateien: Schulstoff? Personen zu erkennen? Unpassend? Antworte im vorgegebenen Format." },
    ];
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 3 * 60_000 });
    const antwort = await client.beta.messages.create({
      model: VORPRUEFUNG_MODELL,
      max_tokens: 4000,
      system: SYSTEM,
      messages: [{ role: "user", content: inhalt }],
      output_config: { effort: "low", format: zodOutputFormat(vorpruefungSchema) },
    });
    const kosten = kostenMikro(antwort.model, antwort.usage);
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: "vorpruefung",
      modell: antwort.model,
      eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
      ausgabeTokens: antwort.usage.output_tokens,
      kostenMikro: kosten,
    });
    if (kosten > 0) await db.update(stoffBau).set({ kostenMikro: sql`${stoffBau.kostenMikro} + ${kosten}` }).where(eq(stoffBau.id, b.id));
    let roh: unknown = null;
    try {
      roh = JSON.parse(antwort.content.map((x) => (x.type === "text" ? x.text : "")).join(""));
    } catch {
      roh = null;
    }
    // Lehnt das Modell selbst ab, ist das Material sehr wahrscheinlich unpassend
    ergebnis =
      antwort.stop_reason === "refusal"
        ? { ...leeresErgebnis(hinweise), ok: false, grund: TEXT_ABGELEHNT, grundKi: "Das Modell hat die Prüfung verweigert (refusal)." }
        : auswerten(roh, ids, hinweise);
    ergebnis.modell = antwort.model;
    ergebnis.kostenMikro = kosten;
  }

  await db.update(stoffBau).set({ vorpruefung: ergebnis }).where(eq(stoffBau.id, b.id));
  const wer = { id: ich.id, name: ich.benutzername };
  if (!ergebnis.ok) {
    const namen = ergebnis.dateien.filter((d) => !d.ok && !d.unsicher && name.has(d.id)).map((d) => `„${name.get(d.id)}“`);
    const text = [ergebnis.grund, namen.length ? `Betroffen: ${namen.join(", ")}.` : ""].filter(Boolean).join(" ");
    await db
      .update(stoffBau)
      .set({ status: "fehler", fehler: text, fertigAm: new Date() })
      .where(and(eq(stoffBau.id, b.id), inArray(stoffBau.status, ["denkt", "plant"])));
    await protokollieren("warnung", "ki", `Stoff-Bau #${b.id} (${b.klasseId ? `Gruppe ${b.klasseId}` : "selbst"}): Vorprüfung hat abgelehnt – ${text}`.slice(0, 900), wer);
    return text;
  }
  if (ergebnis.unsicher) {
    const details = ergebnis.dateien
      .filter((d) => !d.ok || d.unsicher)
      .map((d) => `${name.get(d.id) ?? `Datei ${d.id}`}: ${d.grund || "unsicher"}`)
      .join("; ");
    await meldungAnlegen({
      userId: null,
      themaId: "",
      seiteId: null,
      klasseId: b.klasseId,
      stoffBauId: b.id,
      grund: "vorpruefung",
      quelle: "vorpruefung",
      pfad: "",
      text: [`Vorprüfung unsicher (Schulstoff: ${ergebnis.schulstoff}, Personen: ${ergebnis.personen}, unpassend: ${ergebnis.unpassend}).`, ergebnis.grund, details, ...ergebnis.hinweise]
        .filter(Boolean)
        .join(" ")
        .slice(0, 2000),
    });
    await protokollieren("info", "ki", `Stoff-Bau #${b.id} (${b.klasseId ? `Gruppe ${b.klasseId}` : "selbst"}): Vorprüfung unsicher – Meldung angelegt`, wer);
  }
  return null;
}

function leeresErgebnis(hinweise: string[]): VorpruefungErgebnis {
  return {
    ok: true,
    unsicher: hinweise.length > 0,
    grund: hinweise.length ? "Nicht alle Dateien konnten geprüft werden." : "",
    grundKi: "",
    schulstoff: "unsicher",
    personen: "unsicher",
    unpassend: "unsicher",
    dateien: [],
    hinweise,
    modell: "",
    kostenMikro: 0,
    am: new Date().toISOString(),
  };
}

/** Antwort der KI → Ergebnis. Klar unpassend: ablehnen; irgendetwas unsicher (oder nicht geprüft): unsicher. */
export function auswerten(roh: unknown, ids: number[], hinweise: string[] = []): VorpruefungErgebnis {
  const g = vorpruefungLesen.safeParse(roh ?? {});
  if (!g.success || roh === null || typeof roh !== "object") {
    return { ...leeresErgebnis(hinweise), unsicher: true, grund: "Die Vorprüfung hat nicht brauchbar geantwortet." };
  }
  const a = g.data;
  const bekannt = new Set(ids);
  const dateien = a.dateien
    .filter((d) => bekannt.has(d.id))
    .map((d) => ({ id: d.id, ok: d.urteil === "ok", unsicher: d.urteil === "unsicher", grund: d.grund.trim().slice(0, 300) }));
  const dateiAbgelehnt = dateien.some((d) => !d.ok && !d.unsicher);
  const ablehnen = a.urteil === "ablehnen" || a.schulstoff === "nein" || a.personen === "ja" || a.unpassend === "ja" || dateiAbgelehnt;
  const unsicher =
    !ablehnen &&
    (a.urteil === "unsicher" || a.schulstoff === "unsicher" || a.personen === "unsicher" || a.unpassend === "unsicher" || dateien.some((d) => d.unsicher) || hinweise.length > 0);
  const freundlich = a.personen === "ja" ? TEXT_PERSONEN : a.unpassend === "ja" ? TEXT_UNPASSEND : a.schulstoff === "nein" ? TEXT_KEIN_STOFF : TEXT_ABGELEHNT;
  return {
    ok: !ablehnen,
    unsicher,
    grund: ablehnen ? freundlich : a.grund.trim().slice(0, 500),
    grundKi: a.grund.trim().slice(0, 500),
    schulstoff: a.schulstoff,
    personen: a.personen,
    unpassend: a.unpassend,
    dateien,
    hinweise,
    modell: "",
    kostenMikro: 0,
    am: new Date().toISOString(),
  };
}
