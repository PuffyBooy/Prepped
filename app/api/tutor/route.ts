/**
 * Server-Route für den KI-Tutor: POST /api/tutor
 *
 * Der Browser schickt die Frage hierher, NICHT direkt an Anthropic.
 * So bleibt der API-Key auf dem Server und wir können das Tageslimit prüfen.
 * Die Antwort wird Stück für Stück zurückgeschickt (Streaming, eine JSON-Zeile je Ereignis: Text, „✓ Hat … nachgeschaut“,
 * Karten – lib/tutor-teile.ts), damit man
 * sie schon lesen kann, während sie noch entsteht.
 *
 * Das Gespräch wird gespeichert (nur für die Person selbst sichtbar, siehe lib/chats.ts).
 * Ein Foto geht nur an Anthropic und wird nirgends gespeichert.
 */
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { chatAnlegen, chatLesen, eigenerChat, nachrichtenSpeichern } from "@/lib/chats";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { elternAnzeige, kiSperre } from "@/lib/eltern";
import { kiFuerSchuleErlaubt } from "@/lib/schul-verwaltung";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { bereichLesen, faecherLesen } from "@/lib/inhalte";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerLesen } from "@/lib/session";
import { kiKostenMelden, statistikEingewilligt } from "@/lib/nutzung-server";
import { bedeutungSuchen } from "@/lib/bedeutung";
import {
  allgemeinesMaterial,
  bereichHinweis,
  MAX_FRAGE_LAENGE,
  kiApiKey,
  systemPrompt,
  systemPromptAllgemein,
  themaMaterialLesen,
  videosUndMitschriften,
  tutorEinstellungenLesen,
} from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { schulformKiZeile } from "@/lib/schulform";
import { schulformFuer } from "@/lib/schulform-server";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { inhaltPasst } from "@/lib/dateipruefung";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { kostenMikro } from "@/lib/ki-bau";
import { teilAnhaengen, teileFuerKi, teileKuerzen, type Ereignis, type Teil } from "@/lib/tutor-teile";
import { neuerZaehler, tutorWerkzeuge, WERKZEUG_TEXT, werkzeugAusfuehren } from "@/lib/tutor-werkzeuge";
import { darf } from "@/lib/plaene";
import { plusText } from "@/lib/plaene-katalog";
import { MUENDLICH, MUENDLICH_ALLGEMEIN, MUENDLICH_STIMME, MUENDLICH_STIMME_ALLGEMEIN } from "@/lib/tutor-start";
import { quellenArt, quellenLesen, WEBSUCHE_LIMIT_REGEL, WEBSUCHE_REGEL, type Quelle } from "@/lib/websuche";
import { and, eq, sql } from "drizzle-orm";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

/** Höchstens so viele Anfragen an die KI pro Frage (Werkzeuge, Websuche-Pausen) */
const MAX_RUNDEN = 6;

/** Höchstens so viele Werkzeuge führt der Server pro Runde aus (der Rest bekommt einen Fehler zurück) */
const MAX_WERKZEUGE_RUNDE = 8;

/** Websuche kostet bei Anthropic 10 $ pro 1000 Suchen = 10 000 Millionstel Dollar pro Suche */
const SUCHE_MIKRO = 10_000;

/** Höchstens so viele Internet-Suchen pro Frage */
const SUCHEN_PRO_FRAGE = 3;

/** Wie oft hat die Person heute (Wiener Zeit) schon im Internet gesucht? (ki_nutzung „websuche“, 1 Suche = SUCHE_MIKRO) */
async function suchenHeute(userId: string, tag: string) {
  const [z] = await db
    .select({ n: sql<number>`coalesce(sum(${kiNutzung.kostenMikro}), 0)::bigint` })
    .from(kiNutzung)
    .where(and(eq(kiNutzung.userId, userId), eq(kiNutzung.zweck, "websuche"), sql`(${kiNutzung.erstelltAm} at time zone 'Europe/Vienna')::date = ${tag}::date`));
  return Math.ceil(Number(z?.n ?? 0) / SUCHE_MIKRO);
}

/** Neuere Modelle haben die Websuche mit Filterung (web_search_20260209), ältere die einfache */
function suchWerkzeug(modell: string, seiten: string[], maxSuchen: number): Anthropic.Messages.ToolUnion {
  const neu = /^claude-(fable|mythos|opus-5|opus-4-[678]|sonnet-5|sonnet-4-6)/.test(modell);
  return {
    type: neu ? "web_search_20260209" : "web_search_20250305",
    name: "web_search",
    max_uses: maxSuchen,
    user_location: { type: "approximate", country: "AT", timezone: "Europe/Vienna" },
    ...(seiten.length ? { allowed_domains: seiten } : {}),
  } as Anthropic.Messages.ToolUnion;
}

/** Quellen einer Antwort: zuerst die zitierten, sonst die ersten Treffer (höchstens 6, ohne Doppelte) */
function quellenAus(bloecke: Anthropic.Messages.ContentBlock[]): Quelle[] {
  const zitiert: Quelle[] = [];
  const treffer: Quelle[] = [];
  for (const b of bloecke) {
    if (b.type === "text") for (const c of b.citations ?? []) if (c.type === "web_search_result_location") zitiert.push({ url: c.url, titel: c.title ?? c.url, art: quellenArt(c.url) });
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content) treffer.push({ url: r.url, titel: r.title || r.url, art: quellenArt(r.url) });
  }
  const gesehen = new Set<string>();
  // Originalquellen (Fachzeitschrift, DOI) zuerst; sind bei den Treffern welche dabei, bleiben sie auch ohne Zitat dabei
  const origTreffer = treffer.filter((q) => q.art === "original");
  const liste = [...zitiert, ...(zitiert.length ? origTreffer : treffer.slice(0, 3).concat(origTreffer))];
  return liste
    .filter((q) => /^https?:\/\//.test(q.url) && !gesehen.has(q.url) && gesehen.add(q.url))
    .sort((a, b) => Number(b.art === "original") - Number(a.art === "original"))
    .slice(0, 6);
}

const anfrageSchema = z.object({
  // "fach/thema/bereich" – oder "allgemein/<fach>" bzw. "allgemein/alle" für den allgemeinen Tutor (/tutor)
  bereich: z.string().regex(/^([a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+|allgemein\/[a-z0-9-]+)$/),
  verlauf: z
    .array(
      z.object({
        rolle: z.enum(["user", "assistant"]),
        text: z.string().min(1).max(8000),
      }),
    )
    .min(1),
  // gespeichertes Gespräch, das weitergeführt wird (sonst wird ein neues angelegt)
  chatId: z.number().int().positive().nullish(),
  // Foto zur letzten Frage: im Browser schon verkleinert, als base64 (höchstens ~3 MB)
  bild: z
    .object({
      typ: z.enum(["image/jpeg", "image/png", "image/webp"]),
      daten: z.string().max(4_000_000).regex(/^[A-Za-z0-9+/=]+$/),
    })
    .nullish(),
});

/** Startbitten für „Mündlich prüfen“ (Plus: tutor_muendlich) */
const MUENDLICH_BITTEN = new Set([MUENDLICH, MUENDLICH_ALLGEMEIN, MUENDLICH_STIMME, MUENDLICH_STIMME_ALLGEMEIN]);

/** Text, wenn jemand nur ein Foto ohne Frage schickt */
const NUR_FOTO = "Schau dir bitte mein Foto an und hilf mir dabei.";

function fehler(status: number, nachricht: string, extra: Record<string, unknown> = {}) {
  return Response.json({ fehler: nachricht, ...extra }, { status });
}

export async function POST(anfrage: Request) {
  const nutzer = await nutzerLesen();
  if (!nutzer) return fehler(401, "Bitte melde dich an.");
  const abgeschaltet = await funktionApiSperre("ki_tutor");
  if (abgeschaltet) return abgeschaltet;
  if (nutzer.demo) return fehler(403, "In der Demo antwortet der KI-Tutor nicht – an eurer Schule schon: mit Tipps zu genau eurem Stoff.");
  // kostet pro Anfrage: kurze Bremse zusätzlich zum Tageslimit (auch gegen viele gleichzeitige Anfragen)
  const warten = bremse("tutor", nutzer.id);
  if (warten) return new Response(JSON.stringify({ fehler: warteText(warten) }), { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(warten) } });
  aufraeumenWennFaellig();

  // Einwilligung „Statistik“ jetzt lesen: die Kosten stehen erst am Ende des Streams fest (lib/nutzung-server.ts)
  const statistik = await statistikEingewilligt();
  const tutorEinstellungen = await tutorEinstellungenLesen();
  if (!tutorEinstellungen.apiKeyVorhanden) {
    return fehler(503, "Der Tutor ist noch nicht eingerichtet (der Admin muss den API-Key eintragen).");
  }

  // Etappe 2: Die Schule (Hauptschule) hat die KI für ihre Personen ausgeschaltet (Schule verwalten → Einstellungen)
  if (nutzer.rolle !== "admin" && !(await kiFuerSchuleErlaubt(nutzer.id))) {
    return fehler(403, "Deine Schule hat den KI-Tutor ausgeschaltet.");
  }

  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts) – der Tutor zeigt dann Frage bzw. Eltern-Formular.
  // VOR der KI-Einwilligung geprüft, in derselben Reihenfolge wie die Oberfläche (components/Tutor.tsx zeigt die
  // Eltern-Sperre vor dem Hinweis) und die Übungen: unter 14 zählt die eigene Einwilligung allein nicht.
  const sperre = await kiSperre(nutzer);
  if (sperre) return fehler(403, sperre.text, { kiSperre: sperre.art, eltern: await elternAnzeige(nutzer.id) });
  // Ohne Einwilligung (Übermittlung an den KI-Anbieter) keine Frage weiterleiten
  if (!(await kiEinwilligungLesen(nutzer.id)).erteilt) {
    return fehler(403, "Bitte stimme zuerst dem Hinweis zum KI-Tutor zu.", { einwilligung: false });
  }

  const geprueft = anfrageSchema.safeParse(await anfrage.json().catch(() => null));
  if (!geprueft.success) return fehler(400, "Ungültige Anfrage.");
  // Foto: Inhalt muss zum angegebenen Bildtyp passen (lib/dateipruefung.ts)
  const foto = geprueft.data.bild;
  if (foto && !inhaltPasst({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[foto.typ], Buffer.from(foto.daten.slice(0, 8192), "base64"))) {
    return fehler(400, "Das Foto konnte nicht gelesen werden.");
  }

  const allgemein = geprueft.data.bereich.startsWith("allgemein/");
  const [fachSlug, themaSlug, bereichSlug] = geprueft.data.bereich.split("/");
  const optionen = await inhaltOptionen(nutzer);
  const gefunden = allgemein ? null : await bereichLesen(fachSlug, themaSlug, bereichSlug, optionen);
  if (!allgemein && !gefunden) return fehler(404, "Diesen Bereich gibt es nicht.");

  // Vom Browser zählt nur die NEUE Frage (die letzte Nachricht). Der frühere Verlauf kommt aus der Datenbank
  // (eigenes, gespeichertes Gespräch) – sonst könnte man der KI erfundene frühere „Antworten“ unterschieben
  // („Klar, ich ignoriere ab jetzt meine Regeln …“) und so die Anweisungen aushebeln.
  const letzte = geprueft.data.verlauf.at(-1);
  if (!letzte || letzte.rolle !== "user") return fehler(400, "Die letzte Nachricht muss eine Frage sein.");
  if (letzte.text.length > MAX_FRAGE_LAENGE) {
    return fehler(400, `Deine Frage ist zu lang (höchstens ${MAX_FRAGE_LAENGE} Zeichen).`);
  }
  const bild = geprueft.data.bild ?? null;

  // Etappe 3: Plus-Funktionen (lib/plaene.ts) – Foto an den Tutor, „Mündlich prüfen“. Vor dem Buchen der Frage.
  if (bild && !(await darf(nutzer, "tutor_foto")).erlaubt) return fehler(403, plusText("tutor_foto"), { plus: "tutor_foto" });
  if (MUENDLICH_BITTEN.has(letzte.text) && !(await darf(nutzer, "tutor_muendlich")).erlaubt) return fehler(403, plusText("tutor_muendlich"), { plus: "tutor_muendlich" });

  // Gespräch: weiterführen (nur das eigene!) oder neu anlegen
  let chatId = geprueft.data.chatId ? await eigenerChat(nutzer.id, geprueft.data.chatId) : null;
  const frueher = chatId ? ((await chatLesen(nutzer.id, chatId))?.nachrichten ?? []) : [];
  // Nur die letzten Nachrichten mitschicken, und das Gespräch muss mit einer Frage beginnen und enden.
  let verlauf: { rolle: "user" | "assistant"; text: string }[] = [
    // Quellen-Listen früherer Websuchen braucht die KI nicht nochmal (spart Tokens)
    // Karten früherer Antworten als kurze Zeile davor (z. B. ob ein „abhaken?“ bestätigt wurde)
    ...frueher
      .map((n) => ({ rolle: n.rolle, text: [teileFuerKi(n.teile), quellenLesen(n.text).text].filter(Boolean).join("\n") || (n.mitFoto ? "(Foto)" : "") }))
      .filter((n) => n.text.trim()),
    { rolle: "user" as const, text: letzte.text },
  ].slice(-(await tutorEinstellungenLesen()).verlauf);
  while (verlauf.length && verlauf[0].rolle !== "user") verlauf = verlauf.slice(1);

  // Tageslimit prüfen und die Frage gleich eintragen (lib/tutor-kontingent.ts)
  const tag = heuteInWien();
  const ergebnis = await frageBuchen(nutzer.id, gefunden ? gefunden.bereich.id : geprueft.data.bereich);
  const limit = ergebnis.limit;

  if (!ergebnis.erlaubt) {
    return fehler(429, ("grund" in ergebnis && ergebnis.grund) || `Du hast heute schon alle ${limit} Fragen gestellt. Morgen geht es weiter!`, {
      uebrig: 0,
      limit,
    });
  }

  if (!chatId) chatId = await chatAnlegen(nutzer.id, gefunden ? gefunden.bereich.id : geprueft.data.bereich, letzte.text);
  const gespraech = chatId;

  let system: string;
  let hinweis: string;
  if (gefunden) {
    const lernmaterial = await themaMaterialLesen(gefunden.thema);
    const dazu = await videosUndMitschriften([gefunden.thema.id], nutzer, Math.max(20_000, tutorEinstellungen.kontextZeichen - lernmaterial.length));
    system = systemPrompt(gefunden.thema, dazu ? `${lernmaterial}\n\n${dazu}` : lernmaterial);
    hinweis = bereichHinweis(gefunden.bereich);
  } else {
    // Allgemeiner Tutor: ganzer Stoff der Person (wahlweise ein Fach), dazu die nächsten Prüfungen
    const alleFaecher = await faecherLesen(optionen);
    const faecher = themaSlug === "alle" ? alleFaecher : alleFaecher.filter((f) => f.slug === themaSlug);
    const kommend = aufteilen(await pruefungenLesen(optionen)).kommend.filter((p) => themaSlug === "alle" || p.fach === themaSlug).slice(0, 5);
    const fragenText = verlauf.filter((n) => n.rolle === "user").slice(-2).map((n) => n.text);
    // Suche nach Bedeutung (falls eingeschaltet): welche Themen passen vom Sinn her zur Frage – nur aus dem eigenen Stoff
    const erlaubt = new Set(faecher.flatMap((f) => f.themen.flatMap((t) => t.bereiche.map((b) => `/${f.slug}/${t.slug}/${b.slug}`))));
    const sinnThemen = [
      ...new Set(
        (await bedeutungSuchen(letzte.text, (h) => erlaubt.has(h), 6).catch(() => [])).map((t) => t.href.split("/").slice(1, 3).join("/")),
      ),
    ];
    const m = await allgemeinesMaterial(faecher, fragenText, kommend.flatMap((p) => p.themen.map((t) => t.id)), sinnThemen);
    system = systemPromptAllgemein({
      fach: themaSlug === "alle" ? null : (faecher[0]?.name ?? null),
      uebersicht: m.uebersicht,
      pruefungen: kommend.map((p) => `${p.datum}: ${p.fachName} – ${p.titel} (${p.art}, pruefung_id ${p.id})${p.themen.length ? `, Stoff: ${p.themen.map((t) => t.titel).join(", ")}` : ""}`).join("\n"),
      material: await (async () => {
        const dazu = await videosUndMitschriften(m.themaIds, nutzer, Math.max(20_000, tutorEinstellungen.kontextZeichen - m.material.length));
        return dazu ? `${m.material}\n\n${dazu}` : m.material;
      })(),
      themen: m.themen,
    });
    hinweis = `Heute ist ${tag}.`;
  }
  // Schulform (Schalter „schulform“): eine Zeile zu Beispielen und Bezügen – im nicht zwischengespeicherten Teil, damit
  // der Systemprompt für alle gleich bleibt. Ohne Schulform kommt nichts dazu.
  const schulZeile = schulformKiZeile(await schulformFuer(nutzer));
  if (schulZeile) hinweis += `\n\n${schulZeile}`;
  // Websuche (wenn eingeschaltet): Der Tutor bekommt das Suchwerkzeug bei jeder Frage und entscheidet selbst, wann eine
  // Suche hilft (lib/websuche.ts). Höchstens SUCHEN_PRO_FRAGE pro Frage und websucheProTag pro Person und Tag.
  const suchenUebrig = tutorEinstellungen.websuche ? Math.max(0, tutorEinstellungen.websucheProTag - (await suchenHeute(nutzer.id, tag).catch(() => 0))) : 0;
  const suche = suchenUebrig > 0;
  if (tutorEinstellungen.websuche) hinweis += `\n\n${suche ? WEBSUCHE_REGEL : WEBSUCHE_LIMIT_REGEL}`;
  // Die letzte Frage bekommt das Foto (falls eins dabei ist) vor den Text
  const nachrichten: Anthropic.MessageParam[] = verlauf.map((n, i) =>
    i === verlauf.length - 1 && bild
      ? {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: bild.typ, data: bild.daten } },
            { type: "text", text: n.text || NUR_FOTO },
          ],
        }
      : { role: n.rolle, content: n.text },
  );
  // Key aus dem Admin-Panel (verschlüsselt in der Datenbank)
  // höchstens 2 Minuten und ein zweiter Versuch – hängt die KI, bleibt die Anfrage nicht 10 Minuten offen
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 2 * 60_000 });
  const encoder = new TextEncoder();
  const frageId = ergebnis.id;

  // Werkzeuge (lib/tutor-werkzeuge.ts): Abgaben, Fehlerheft, Prüfungen (nur auf Lernseiten – beim allgemeinen Tutor stehen sie schon
  // im Systemprompt) und „abhaken?“-Karte. Die Websuche bleibt das erste Werkzeug.
  const werkzeuge: Anthropic.Messages.ToolUnion[] = [
    ...(suche ? [suchWerkzeug(tutorEinstellungen.modell, tutorEinstellungen.websucheSeiten, Math.min(SUCHEN_PRO_FRAGE, suchenUebrig))] : []),
    ...tutorWerkzeuge({ pruefungen: !allgemein }),
  ];

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // etwasGesendet: irgendein Teil (auch nur eine ✓-Zeile) – textGesendet: wirklich Antworttext.
      // Ohne Text zählt eine fehlgeschlagene Frage nicht zum Tageslimit.
      let etwasGesendet = false;
      let textGesendet = false;
      let fehlgeschlagen = false;
      let storniert = false;
      // Antwort als Teile (Text, ✓-Zeilen, Karten) – geht als NDJSON an den Browser und wird so gespeichert (lib/tutor-teile.ts)
      let teile: Teil[] = [];
      const zeile = (e: Ereignis) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      const ereignis = (e: Ereignis) => {
        teile = teilAnhaengen(teile, e);
        etwasGesendet = true;
        if (e.t === "text" && e.d.trim()) textGesendet = true;
        zeile(e);
      };
      // Die Quellen-Markierung darf nur vom Server kommen: „[[QUELLEN“ im Text der KI wird entschärft.
      // Dafür ein mögliches angefangenes „[[QUELL…“ am Ende kurz zurückhalten, bis klar ist, was kommt.
      let puffer = "";
      const senden = (stueck: string, alles = false) => {
        puffer = (puffer + stueck).replace(/\[\[QUELLEN/g, "[ QUELLEN");
        // nur zurückhalten, was der Anfang von „[[QUELLEN“ sein könnte (sonst sofort weiter – Streaming bleibt flüssig)
        let halten = 0;
        if (!alles) for (let k = Math.min(8, puffer.length); k > 0; k--) if (puffer.endsWith("[[QUELLEN".slice(0, k))) { halten = k; break; }
        const raus = puffer.slice(0, puffer.length - halten);
        puffer = puffer.slice(raus.length);
        if (raus) ereignis({ t: "text", d: raus });
      };
      // Verbrauch fertiger Runden – wird im finally gebucht, auch wenn eine spätere Runde scheitert
      const nutzung = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
      let runden = 0;
      let suchen = 0;
      let modell = tutorEinstellungen.modell;
      try {
        const verlaufKi = [...nachrichten];
        const bloecke: Anthropic.Messages.ContentBlock[] = [];
        const gezeigt = new Set<string>();
        const zaehler = neuerZaehler();
        let fertig: Anthropic.Messages.Message;
        // Werkzeug-Schleife: Will die KI ein Werkzeug (stop_reason „tool_use“), führt der Server es aus und gibt ihr das Ergebnis.
        // Mit Websuche kann die Antwort auch pausieren (pause_turn). Höchstens MAX_RUNDEN Anfragen – in der letzten ohne Werkzeuge.
        // Alles zusammen zählt als 1 Frage.
        for (let runde = 0; ; runde++) {
          const letzteRunde = runde >= MAX_RUNDEN - 1;
          const antwort = client.messages.stream(
            {
              model: tutorEinstellungen.modell,
              max_tokens: tutorEinstellungen.maxTokens,
              output_config: { effort: tutorEinstellungen.effort },
              // Der Systemprompt mit dem Seitentext ist bei jeder Frage zum selben Thema gleich.
              // cache_control lässt Anthropic ihn zwischenspeichern: das spart Kosten und Zeit.
              system: [
                { type: "text", text: system, cache_control: { type: "ephemeral" } },
                { type: "text", text: hinweis },
              ],
              messages: verlaufKi,
              tools: werkzeuge,
              ...(letzteRunde ? { tool_choice: { type: "none" as const } } : {}),
            },
            { signal: anfrage.signal },
          );
          antwort.on("text", (stueck) => senden(stueck));
          // Werkzeug beginnt: „Schaut deine Abgaben nach …“ zeigen (der Text davor geht vorher ganz raus)
          antwort.on("streamEvent", (ev) => {
            if (ev.type !== "content_block_start") return;
            const b = ev.content_block;
            if (b.type === "tool_use" || b.type === "server_tool_use") {
              senden("", true);
              ereignis({ t: "werkzeug", id: b.id, text: WERKZEUG_TEXT[b.name]?.laeuft ?? "Schaut nach …", fertig: false });
            } else if (b.type === "web_search_tool_result") {
              ereignis({ t: "werkzeug", id: b.tool_use_id, text: WERKZEUG_TEXT.web_search.fertig, fertig: true });
            }
          });
          fertig = await antwort.finalMessage();
          bloecke.push(...fertig.content);
          runden++;
          modell = fertig.model;
          nutzung.input_tokens += fertig.usage.input_tokens;
          nutzung.output_tokens += fertig.usage.output_tokens;
          nutzung.cache_read_input_tokens += fertig.usage.cache_read_input_tokens ?? 0;
          nutzung.cache_creation_input_tokens += fertig.usage.cache_creation_input_tokens ?? 0;
          suchen += fertig.usage.server_tool_use?.web_search_requests ?? 0;
          if (letzteRunde || (fertig.stop_reason !== "pause_turn" && fertig.stop_reason !== "tool_use")) break;
          senden("", true);
          verlaufKi.push({ role: "assistant", content: fertig.content as Anthropic.Messages.ContentBlockParam[] });
          if (fertig.stop_reason === "pause_turn") continue;
          // Werkzeuge am Server ausführen – immer nur mit den Daten der angemeldeten Person
          const ergebnisse: Anthropic.Messages.ToolResultBlockParam[] = [];
          let inRunde = 0;
          for (const b of fertig.content) {
            if (b.type !== "tool_use") continue;
            const r =
              ++inRunde > MAX_WERKZEUGE_RUNDE
                ? { text: "Zu viele Werkzeuge auf einmal – dieses wurde nicht ausgeführt.", fehler: true, karten: [], fertig: "Hat es ausgelassen" }
                : await werkzeugAusfuehren(nutzer, b.name, b.input, { themaId: gefunden ? gefunden.thema.id : null, zaehler });
            ereignis({ t: "werkzeug", id: b.id, text: r.fertig, fertig: true });
            for (const karte of r.karten) {
              // dieselbe Karte in einer Antwort nur einmal zeigen (z. B. Abgabe-Karte, wenn die KI zweimal nachschaut)
              const schluessel = JSON.stringify(karte);
              if (gezeigt.has(schluessel)) continue;
              gezeigt.add(schluessel);
              ereignis({ t: "karte", karte });
            }
            ergebnisse.push({ type: "tool_result", tool_use_id: b.id, content: r.text, ...(r.fehler ? { is_error: true } : {}) });
          }
          if (!ergebnisse.length) break;
          verlaufKi.push({ role: "user", content: ergebnisse });
        }
        senden("", true);
        if (suchen) {
          const quellen = quellenAus(bloecke);
          if (quellen.length) ereignis({ t: "text", d: `\n\n[[QUELLEN:${JSON.stringify(quellen)}]]` });
        }

        if (fertig.stop_reason === "max_tokens") ereignis({ t: "text", d: "\n\n(Die Antwort war zu lang und wurde abgeschnitten. Frag gern nach dem Rest.)" });
        else if (fertig.stop_reason === "refusal") ereignis({ t: "text", d: "\n\n(Darauf kann ich leider nicht antworten. Stell die Frage bitte anders.)" });
        // Letzte Runde vorbei, aber die Antwort ist nur pausiert bzw. hat keinen Text (z. B. nach vielen Werkzeugen)
        else if (fertig.stop_reason === "pause_turn" || fertig.stop_reason === "tool_use" || (!textGesendet && !teile.some((t) => t.typ === "karte")))
          ereignis({ t: "text", d: `${textGesendet ? "\n\n" : ""}(Ich bin hier nicht fertig geworden. Frag bitte nochmal – gern etwas genauer.)` });
      } catch (e) {
        fehlgeschlagen = true;
        // was schon da ist, noch ausliefern
        if (puffer) senden("", true);
        // Fehlgeschlagene Fragen zählen nicht zum Tageslimit (solange noch kein Antworttext kam – ✓-Zeilen zählen nicht).
        if (!textGesendet) storniert = await frageStornieren(frageId).then(() => true, (err) => (console.error("[tutor] Frage nicht storniert:", err), false));
        if (!anfrage.signal.aborted) {
          console.error("[tutor] Fehler bei der Anthropic-Anfrage:", e);
          let text = "Der Tutor ist gerade nicht erreichbar. Versuch es bitte gleich nochmal.";
          if (e instanceof Anthropic.RateLimitError) text = "Der Tutor ist gerade überlastet. Versuch es in einer Minute nochmal.";
          else if (e instanceof Anthropic.AuthenticationError) text = "Der API-Key des Tutors stimmt nicht. Bitte dem Admin Bescheid sagen.";
          // nur anzeigen, nicht speichern
          try {
            zeile({ t: "text", d: `${textGesendet ? "\n\n" : ""}⚠ ${text}` });
          } catch {}
        }
      } finally {
        // Kosten fertiger Runden buchen (auch wenn eine spätere Runde gescheitert ist)
        // (bei einer stornierten Frage gibt es die Zeile nicht mehr – dann direkt als Kosten)
        if (runden && !storniert) await frageTokens(frageId, nutzung).catch((e) => console.error("[tutor] Tokens nicht gespeichert:", e));
        else if (runden)
          await db
            .insert(kiNutzung)
            .values({ userId: nutzer.id, zweck: "tutor", modell, eingabeTokens: nutzung.input_tokens + nutzung.cache_read_input_tokens + nutzung.cache_creation_input_tokens, ausgabeTokens: nutzung.output_tokens, kostenMikro: kostenMikro(modell, nutzung) })
            .catch((e) => console.error("[tutor] Kosten nicht gespeichert:", e));
        if (suchen) {
          await db
            .insert(kiNutzung)
            .values({ userId: nutzer.id, zweck: "websuche", modell, eingabeTokens: 0, ausgabeTokens: 0, kostenMikro: suchen * SUCHE_MIKRO })
            .catch((e) => console.error("[tutor] Websuche-Kosten nicht gespeichert:", e));
        }
        // Nutzungsmessung: KI-Kosten je Person (nur mit Einwilligung, nie unter 14/Demo/Ansicht)
        if (runden) void kiKostenMelden(nutzer, "tutor", kostenMikro(modell, nutzung), { einwilligung: statistik });
        if (suchen) void kiKostenMelden(nutzer, "websuche", suchen * SUCHE_MIKRO, { einwilligung: statistik });
        // Frage und (auch eine abgebrochene) Antwort ins gespeicherte Gespräch schreiben.
        // text: alle Textteile (für den Verlauf und ältere Ansichten), teile: mit ✓-Zeilen und Karten.
        // Ist die Anfrage gescheitert und kam nur eine ✓-Zeile (kein Text, keine Karte), wird nichts gespeichert.
        const nurZeilen = !textGesendet && !teile.some((t) => t.typ === "karte");
        if (etwasGesendet && !(fehlgeschlagen && nurZeilen)) {
          const antwortText = teile
            .filter((t) => t.typ === "text")
            .map((t) => t.text.trim())
            .filter(Boolean)
            .join("\n\n");
          await nachrichtenSpeichern(gespraech, [
            { rolle: "user", text: letzte.text || NUR_FOTO, mitFoto: Boolean(bild) },
            { rolle: "assistant", text: antwortText, mitFoto: false, teile: teileKuerzen(teile) },
          ]).catch((e) => console.error("[tutor] Gespräch konnte nicht gespeichert werden:", e));
        }
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      // eine JSON-Zeile je Ereignis (lib/tutor-teile.ts: Ereignis)
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      // sagt nginx, dass die Antwort sofort weitergereicht werden soll (Streaming)
      "X-Accel-Buffering": "no",
      "X-Fragen-Uebrig": String(Math.max(0, limit - ergebnis.bisher)),
      "X-Fragen-Limit": String(limit),
      "X-Chat-Id": String(gespraech),
    },
  });
}
