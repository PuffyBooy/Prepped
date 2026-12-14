import "server-only";
import { spracheAusName } from "@/lib/sprachen";
/**
 * Podcast zu einem Thema: Die KI schreibt aus dem Lernstoff ein kurzes Gespräch (Lehrerin erklärt, Schüler fragt),
 * ElevenLabs spricht es (lib/stimme.ts). Einmal pro Thema für alle, die das Thema sehen; die Kosten trägt, wer ihn
 * erzeugt (KI-Budget). Die MP3-Datei liegt in uploads/podcasts und wird nur über /api/podcast/[id] ausgeliefert.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, podcast } from "@/lib/db/schema";
import { bloeckeZuText } from "@/lib/bloecke";
import { seiteLesen } from "@/lib/stoff";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";
import { themaLesen, type Thema } from "@/lib/inhalte";
import { kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import type { AktuellerNutzer } from "@/lib/session";
import { mp3HatKopf, mp3Saeubern } from "@/lib/mp3";
import { DIALOG_MAX_ZEICHEN, dialogSprechen, istDialogModell, sprechen, stimmEinstellungenLesen } from "@/lib/stimme";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { inhaltOptionen } from "@/lib/zugang";

export const PODCAST_ORDNER = path.join(UPLOAD_ORDNER, "podcasts");
/** Höchstens so viele Zeichen werden gesprochen (≈ 6–7 Minuten) – begrenzt die Kosten */
const MAX_ZEICHEN = 7000;
const MAX_MATERIAL = 50_000;

export type SkriptZeile = { kapitel: string; sprecher: "A" | "B"; text: string; start: number };

const skriptSchema = z.object({
  titel: z.string(),
  kapitel: z.array(z.object({ titel: z.string(), zeilen: z.array(z.object({ sprecher: z.enum(["A", "B"]), text: z.string() })) })),
});
const gespeichertSchema = z.array(z.object({ kapitel: z.string(), sprecher: z.enum(["A", "B"]), text: z.string(), start: z.number() }));

/** seiteId 0 = Podcast zum Thema, sonst die Hörfassung dieser Lernseite */
const wo = (themaId: string, seiteId: number) => and(eq(podcast.themaId, themaId), eq(podcast.seiteId, seiteId));

export async function podcastLesen(themaId: string, seiteId = 0) {
  const [p] = await db.select().from(podcast).where(wo(themaId, seiteId));
  if (!p) return null;
  const g = gespeichertSchema.safeParse(p.skript);
  return { ...p, skript: g.success ? g.data : ([] as SkriptZeile[]) };
}

export async function podcastNachId(id: number) {
  const [p] = await db.select().from(podcast).where(eq(podcast.id, id));
  return p ?? null;
}

/** Darf die Person das Thema sehen? Liefert das Thema oder null. */
export async function themaFuer(ich: AktuellerNutzer, themaId: string): Promise<Thema | null> {
  const m = /^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(themaId);
  if (!m) return null;
  return themaLesen(m[1], m[2], await inhaltOptionen(ich));
}

export function podcastPfad(datei: string) {
  if (!/^[0-9a-f-]{36}\.mp3$/.test(datei)) throw new Error("Ungültiger Dateiname");
  return path.join(/*turbopackIgnore: true*/ PODCAST_ORDNER, datei);
}

/** Podcast anlegen bzw. für einen neuen Durchlauf zurücksetzen (bauen: podcastStarten oder podcastBauen) */
export async function podcastVormerken(ich: AktuellerNutzer, themaId: string, seiteId = 0) {
  await db
    .insert(podcast)
    .values({ themaId, seiteId, status: "wartet", erstelltVon: ich.id })
    .onConflictDoUpdate({ target: [podcast.themaId, podcast.seiteId], set: { status: "wartet", fehler: null, erstelltVon: ich.id, aktualisiertAm: new Date() } });
}

/**
 * Gemeinsame Regel für Podcast und Hörfassung: fürs Ohr erklären statt die Seite vorlesen.
 * Formeln, Tabellen, Code und Zeichenketten klingen gesprochen nach nichts – stattdessen Zusammenhänge in Worten
 * („die Kraft wächst mit der Masse“), Details stehen auf der Lernseite bzw. in der Formelsammlung. Gilt für alle Fächer.
 */
const OHR_REGEL = `- Fürs Ohr erklären, nicht vorlesen: Formeln, Gleichungen, Rechenwege, Tabellen, Code, chemische Reaktionsgleichungen und Aufzählungen von Zeichen, Symbolen oder Einheiten NICHT vorlesen oder buchstabieren. Erklär stattdessen in Worten, was dahintersteckt und wie die Dinge zusammenhängen, z. B. „Je mehr Masse ein Körper hat, desto mehr Kraft braucht man, um ihn gleich stark zu beschleunigen“ statt „F gleich m mal a“; „Die Fläche wächst viel schneller als die Seitenlänge“ statt einer Flächenformel; „Die Säure gibt dabei Wasserstoff ab“ statt einer Reaktionsgleichung.
- Höchstens EINE sehr einfache Formel pro Kapitel darf in Worten vorkommen, wenn sie wirklich der Kern ist und gesprochen sofort verständlich bleibt (z. B. „Geschwindigkeit ist Weg durch Zeit“). Keine Brüche, Potenzen, Indizes oder Variablennamen aneinanderreihen.
- Zahlen nur, wenn sie zum Verstehen nötig sind (z. B. eine Jahreszahl oder eine typische Größenordnung), keine Zahlenkolonnen und keine Tabellenwerte.
- Wenn es auf die genaue Formel, die Tabelle oder den Rechenweg ankommt, sag das kurz und verweis darauf, z. B. „Die genaue Formel findest du auf der Lernseite“ oder „… in der Formelsammlung“. Nicht nach jedem Satz, eher ein-, zweimal insgesamt.
- Das gilt für alle Fächer: in Mathe die Idee hinter dem Verfahren, in Physik und Chemie die Zusammenhänge, in Sprachen die Regel mit einem gesprochenen Beispielsatz, in Informatik was der Code tut, nicht der Code selbst.`;

const SYSTEM = `Du schreibst das Skript für einen kurzen Lern-Podcast (Österreich, AHS/BHS) zu einem Thema aus dem Unterricht.
Zwei Stimmen sprechen miteinander:
- A ist eine freundliche Lehrerin: erklärt klar, mit Beispielen aus dem Alltag, fasst zusammen.
- B ist ein Schüler: fragt nach, wo es typischerweise hakt, macht auch mal einen typischen Fehler, den A aufklärt.

Regeln:
- Länge: etwa 4–6 Minuten gesprochen (insgesamt höchstens ca. 6000 Zeichen), aufgeteilt in 3–5 Kapitel mit kurzem Titel.
- Inhalt NUR aus dem Lernmaterial: das Wichtigste für die Prüfung, Begriffe, Regeln, ein, zwei Beispiele. Am Ende ein kurzes „Das Wichtigste in drei Sätzen“.
- Geschrieben zum ANHÖREN: kurze Sätze, gesprochene Sprache, Deutsch (österreichische Schulbegriffe). Kein Markdown, keine Aufzählungszeichen, keine Links, keine Emojis.
${OHR_REGEL}
- Kein LaTeX, keine Sonderzeichen; Fachbegriffe so schreiben, wie man sie ausspricht („C O zwei“ statt „CO2“).
- Jede Zeile höchstens 3–4 Sätze; abwechselnd sprechen, A mehr als B.
- Klingt wie ein echtes Gespräch, nicht wie vorgelesen: kurze Reaktionen („Mhm.“, „Ah, okay!“, „Moment –“), B unterbricht auch mal mit einer Frage, A greift B's Gedanken auf. Keine Begrüßung wie im Radio, kein „Liebe Hörerinnen und Hörer“.
- „titel“: kurzer Titel des Podcasts.

${DATEN_REGEL}`;

/** Zusatz für Eleven v4/v3: Audio-Tags (englisch, in eckigen Klammern) für Betonung und Gefühl */
const TAG_REGEL = `
Audio-Tags: Die Stimmen verstehen kurze Regieanweisungen auf Englisch in eckigen Klammern am Anfang oder in der Mitte einer Zeile, z. B. [curious], [laughs], [thoughtful], [excited], [surprised], [sighs], [whispers], [warmly]. Setz sie sparsam ein – etwa in jeder dritten Zeile eine, nie mitten in einem Fachbegriff. Sonst keine eckigen Klammern.`;

/**
 * Mehrsprachig (lib/sprache.ts): Themen aus dem Fach Englisch bekommen den Podcast bzw. die Hörfassung auf Englisch –
 * als Hörübung. Die Stimmen (Eleven v4/v3, Multilingual) sprechen Englisch mit denselben Stimmen; nichts einzustellen.
 */
const ENGLISCH_REGEL = `

Sprache: Dieses Thema ist aus dem Fach Englisch. Schreib das GANZE Skript auf Englisch (diese Regel ersetzt „Deutsch“ oben): einfaches, klares Englisch passend zur Schulstufe, damit es als Hörübung funktioniert. Nur wenn ein Grammatikbegriff sonst unverständlich wäre, den deutschen Begriff kurz in Klammern nennen. Auch „titel“ und die Kapiteltitel auf Englisch.`;

/** Spricht der Podcast zu diesem Fach Englisch? (Fach Englisch, erkannt am Namen wie beim Vokabeltrainer) */
export function podcastAufEnglisch(fach: string) {
  return spracheAusName(fach)?.code === "en";
}

/** Audio-Tags wie [laughs] – werden gesprochen (bzw. gespielt), aber nicht beim Mitlesen gezeigt */
const AUDIO_TAG = /\[[a-zA-Z][a-zA-Z ]{1,28}\]/g;

/** Hörfassung einer Lernseite: eine Stimme erklärt die Seite zum Anhören */
const HOER_SYSTEM = `Du machst aus einer Lernseite eine Hörfassung zum Anhören (Österreich, AHS/BHS). Eine Stimme (A, eine freundliche Lehrerin) erklärt den Inhalt der Seite so, dass man ihn ohne Bildschirm versteht.

Regeln:
- Alle Zeilen haben sprecher „A“. Gliedere in Kapitel nach den Abschnitten der Seite (kurzer Titel).
- Inhalt NUR aus der Seite. Nichts erfinden, nichts Wichtiges für die Prüfung weglassen – aber erklären statt vorlesen (siehe unten).
- Zum ANHÖREN schreiben: kurze Sätze, gesprochene Sprache, ab und zu eine Frage zum Mitdenken („Was glaubst du …?“ – kurze Pause – dann die Antwort).
${OHR_REGEL}
- Kein Markdown, kein LaTeX, keine Emojis.
- Bilder, Videos und Knöpfe nicht beschreiben; Übungen und Quiz nicht vorlesen, sondern am Ende 2–3 Fragen zum Mitdenken mit kurzer Lösung.
- Insgesamt höchstens ca. 5000 Zeichen; jede Zeile höchstens 3–4 Sätze.
- „titel“: kurzer Titel der Hörfassung.

${DATEN_REGEL}`;

/** Vormerken und in die Warteschlange (lib/jobs.ts) – läuft im Hintergrund, übersteht Neustarts */
export async function podcastStarten(ich: AktuellerNutzer, themaId: string, seiteId = 0) {
  await podcastVormerken(ich, themaId, seiteId);
  await jobEinreihen("podcast", { ich, themaId, seiteId }, { schluessel: `podcast:${themaId}:${seiteId}`, userId: ich.id });
}

/** Skript schreiben lassen, sprechen lassen, speichern. Läuft im Hintergrund (Warteschlange). seiteId > 0 = Hörfassung dieser Seite. */
export async function podcastBauen(ich: AktuellerNutzer, themaId: string, seiteId = 0, k?: JobKontext) {
  await db.update(podcast).set({ status: "laeuft", aktualisiertAm: new Date() }).where(wo(themaId, seiteId));
  const alt = await podcastLesen(themaId, seiteId);
  const hoer = seiteId > 0;
  try {
    const thema = await themaFuer(ich, themaId);
    if (!thema) throw new NutzerFehler("Dieses Thema gibt es für dich nicht.");
    const stimmen = await stimmEinstellungenLesen();
    if (!stimmen.stimmeA || (!hoer && !stimmen.stimmeB)) throw new NutzerFehler("Für Podcasts sind noch keine Stimmen eingestellt (Admin → KI).");
    let material: string;
    if (hoer) {
      const seite = await seiteLesen(seiteId);
      if (!seite || seite.themaId !== themaId) throw new NutzerFehler("Diese Seite gibt es nicht.");
      material = `<seite titel="${datenAttribut(seite.titel)}">\n${datenText(bloeckeZuText(seite.bloecke))}\n</seite>`.slice(0, MAX_MATERIAL);
    } else material = (await themaMaterialLesen(thema)).slice(0, MAX_MATERIAL);
    if (material.replace(/<[^>]+>/g, "").trim().length < 200) throw new NutzerFehler(hoer ? "Auf dieser Seite steht noch zu wenig für eine Hörfassung." : "Zu diesem Thema gibt es noch zu wenig Stoff für einen Podcast.");
    const stoffHash = createHash("sha256").update(material).digest("hex");

    // 1) Skript
    const e = await tutorEinstellungenLesen();
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
    const antwort = await client.messages
      .stream({
        model: e.modellSeiten,
        max_tokens: 8000,
        system: (hoer ? HOER_SYSTEM : SYSTEM) + (istDialogModell(stimmen.modell) ? TAG_REGEL : "") + (podcastAufEnglisch(thema.fach) ? ENGLISCH_REGEL : ""),
        messages: [
          {
            role: "user",
            content: hoer
              ? `<lernmaterial thema="${datenAttribut(thema.titel)}">\n${material}\n</lernmaterial>\n\nMach daraus die Hörfassung dieser Seite.`
              : `<lernmaterial thema="${datenAttribut(thema.titel)}">\n${material}\n</lernmaterial>\n\nSchreib das Podcast-Skript zu diesem Thema.`,
          },
        ],
        output_config: { effort: "low", format: zodOutputFormat(skriptSchema) },
      })
      .finalMessage();
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: hoer ? "hoerfassung_skript" : "podcast_skript",
      modell: antwort.model,
      eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
      ausgabeTokens: antwort.usage.output_tokens,
      kostenMikro: kostenMikro(antwort.model, antwort.usage),
    });
    const g = skriptSchema.safeParse(JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
    if (!g.success) throw new NutzerFehler("Die KI hat kein brauchbares Skript geliefert. Bitte nochmal versuchen.");

    // nur Text zum Sprechen: Markdown-Reste und Steuerzeichen weg, Länge begrenzen. Audio-Tags bleiben fürs Sprechen,
    // beim Mitlesen werden sie nicht gezeigt.
    const mitTags = istDialogModell(stimmen.modell);
    const zeilen: (Omit<SkriptZeile, "start"> & { gesprochen: string })[] = [];
    let zeichen = 0;
    for (const k of g.data.kapitel) {
      for (const z of k.zeilen) {
        const tags: string[] = [];
        const ohneTags = z.text.replace(AUDIO_TAG, (t) => (tags.push(t), `\u0000${tags.length - 1}\u0000`));
        const sauber = ohneTags.replace(/[*_#`$\\<>[\]{}|~]/g, "").replace(/\s+/g, " ").trim().slice(0, 800);
        const text = sauber.replace(/\u0000\d+\u0000/g, "").replace(/\s+/g, " ").trim();
        const gesprochen = mitTags ? sauber.replace(/\u0000(\d+)\u0000/g, (_, i) => tags[Number(i)] ?? "").replace(/\s+/g, " ").trim() : text;
        if (!text) continue;
        if (zeichen + gesprochen.length > MAX_ZEICHEN) break;
        zeilen.push({ kapitel: k.titel.trim().slice(0, 80) || "Teil", sprecher: hoer ? "A" : z.sprecher, text, gesprochen });
        zeichen += gesprochen.length;
      }
    }
    if (zeilen.length < 2) throw new NutzerFehler("Das Skript war zu kurz. Bitte nochmal versuchen.");

    // 2) Sprechen – mit Startzeit jeder Zeile (Kapitel springen, Mitlesen)
    const teile: Buffer[] = [];
    const skript: SkriptZeile[] = [];
    let zeit = 0;
    const stimmeVon = (z: { sprecher: "A" | "B" }) => (z.sprecher === "A" ? stimmen.stimmeA : stimmen.stimmeB);
    if (mitTags) {
      // Eleven v4/v3: als Dialog in Stücken (≤ 1900 Zeichen) – natürliche Übergänge, request-ids halten den Zusammenhang
      const ids: string[] = [];
      for (let von = 0; von < zeilen.length; ) {
        let bis = von;
        let laenge = 0;
        while (bis < zeilen.length && (bis === von || laenge + zeilen[bis].gesprochen.length <= DIALOG_MAX_ZEICHEN)) laenge += zeilen[bis++].gesprochen.length;
        const stueck = zeilen.slice(von, bis);
        const d = await dialogSprechen(stueck.map((z) => ({ text: z.gesprochen, stimme: stimmeVon(z) })), ids);
        if (d.requestId) ids.push(d.requestId);
        const { daten, sekunden } = mp3Saeubern(d.mp3);
        if (!daten.length) throw new NutzerFehler("ElevenLabs hat keinen Ton geliefert. Bitte nochmal versuchen.");
        // Startzeiten aus ElevenLabs; fehlt eine, nach Textlänge schätzen
        const gesamt = stueck.reduce((n, z) => n + z.gesprochen.length, 0) || 1;
        let geschaetzt = 0;
        stueck.forEach((z, i) => {
          const start = d.starts[i] ?? (geschaetzt / gesamt) * sekunden;
          skript.push({ kapitel: z.kapitel, sprecher: z.sprecher, text: z.text, start: Math.round((zeit + Math.min(start, sekunden)) * 10) / 10 });
          geschaetzt += z.gesprochen.length;
        });
        teile.push(daten);
        zeit += sekunden;
        von = bis;
      }
    }
    for (let i = 0; !mitTags && i < zeilen.length; i++) {
      const z = zeilen[i];
      const stimme = z.sprecher === "A" ? stimmen.stimmeA : stimmen.stimmeB;
      const vorher = zeilen.slice(Math.max(0, i - 2), i).filter((x) => x.sprecher === z.sprecher).map((x) => x.text).join(" ");
      const nachher = zeilen[i + 1]?.sprecher === z.sprecher ? zeilen[i + 1].text : "";
      // nur die Audio-Rahmen behalten, Dauer genau zählen (lib/mp3.ts – sonst stimmen Zeit und Kapitel in Safari/Firefox nicht)
      const { daten, sekunden } = mp3Saeubern(await sprechen(z.text, stimme, vorher, nachher, { sprache: podcastAufEnglisch(thema.fach) ? "en" : "de" }));
      if (!daten.length) throw new NutzerFehler("ElevenLabs hat für eine Zeile keinen Ton geliefert. Bitte nochmal versuchen.");
      skript.push({ kapitel: z.kapitel, sprecher: z.sprecher, text: z.text, start: Math.round(zeit * 10) / 10 });
      teile.push(daten);
      zeit += sekunden;
    }
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: hoer ? "hoerfassung_stimme" : "podcast_stimme",
      modell: stimmen.modell,
      eingabeTokens: zeichen,
      ausgabeTokens: 0,
      kostenMikro: Math.round((zeichen / 1000) * stimmen.preisProTausend * 1_000_000),
    });

    // 3) Speichern (alte Datei weg)
    await fs.mkdir(PODCAST_ORDNER, { recursive: true });
    const datei = `${randomUUID()}.mp3`;
    await fs.writeFile(podcastPfad(datei), Buffer.concat(teile), { mode: 0o600 });
    if (alt?.datei) await fs.rm(podcastPfad(alt.datei), { force: true }).catch(() => {});
    await db
      .update(podcast)
      .set({ status: "fertig", titel: g.data.titel.trim().slice(0, 120) || thema.titel, skript, datei, dauerSek: Math.round(zeit), stoffHash, fehler: null, aktualisiertAm: new Date() })
      .where(wo(themaId, seiteId));
  } catch (err) {
    // KI oder ElevenLabs überlastet, Netz weg …: später nochmal
    if (k && !k.letzterVersuch && istVoruebergehend(err)) {
      await db.update(podcast).set({ status: "wartet", aktualisiertAm: new Date() }).where(wo(themaId, seiteId));
      throw err;
    }
    const text = err instanceof Anthropic.APIError ? fehlerText(err, "podcast", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "podcast");
    // gab es schon einen fertigen Podcast, bleibt er abspielbar
    await db
      .update(podcast)
      .set({ status: alt?.datei ? "fertig" : "fehler", fehler: text, aktualisiertAm: new Date() })
      .where(wo(themaId, seiteId));
  }
}

const inArbeit = new Set<number>();

/**
 * Podcasts, die vor der Säuberung gebaut wurden, haben in der Datei mehrere Kopf-Rahmen (einen pro Zeile). Safari und
 * Firefox nehmen dann die Länge der ersten Zeile als Gesamtlänge. Einmal beim Anzeigen reparieren: Datei säubern, Dauer
 * und Startzeiten der Zeilen neu berechnen. Neue Podcasts sind schon sauber – dann passiert hier nichts.
 */
export async function podcastReparieren<T extends { id: number; datei: string | null; skript: SkriptZeile[]; dauerSek: number | null }>(p: T): Promise<T> {
  if (!p.datei || inArbeit.has(p.id)) return p;
  const pfad = podcastPfad(p.datei);
  try {
    const h = await fs.open(pfad, "r");
    const anfang = Buffer.alloc(4096);
    const { bytesRead } = await h.read(anfang, 0, anfang.length, 0).finally(() => h.close());
    if (!mp3HatKopf(anfang.subarray(0, bytesRead))) return p;
    inArbeit.add(p.id);
    const { daten, sekunden, teile } = mp3Saeubern(await fs.readFile(pfad));
    if (!daten.length) return p;
    // ein Stück pro Zeile: Startzeiten genau neu berechnen
    let skript = p.skript;
    if (teile.length === p.skript.length) {
      let t = 0;
      skript = p.skript.map((z, i) => {
        const start = Math.round(t * 10) / 10;
        t += teile[i];
        return { ...z, start };
      });
    }
    const datei = `${randomUUID()}.mp3`;
    await fs.writeFile(podcastPfad(datei), daten, { mode: 0o600 });
    const dauerSek = Math.round(sekunden);
    await db.update(podcast).set({ datei, skript, dauerSek, aktualisiertAm: new Date() }).where(eq(podcast.id, p.id));
    await fs.rm(pfad, { force: true }).catch(() => {});
    return { ...p, datei, skript, dauerSek };
  } catch (e) {
    console.error("[podcast] Reparatur fehlgeschlagen:", e);
    return p;
  } finally {
    inArbeit.delete(p.id);
  }
}

export async function podcastLoeschen(themaId: string, seiteId = 0) {
  const p = await podcastLesen(themaId, seiteId);
  if (!p) return;
  await db.delete(podcast).where(wo(themaId, seiteId));
  if (p.datei) await fs.rm(podcastPfad(p.datei), { force: true }).catch(() => {});
}
