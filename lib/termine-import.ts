import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, pruefung } from "@/lib/db/schema";
import { kostenMikro } from "@/lib/ki-bau";
import type { KursKurz } from "@/lib/kurse";
import { ARTEN, pruefungKlassenSetzen } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { NutzerFehler } from "@/lib/fehler";
import { kiKostenMelden } from "@/lib/nutzung-server";

/**
 * Schularbeitsplan importieren: Foto, PDF, Excel oder Text → KI liest die Termine aus → Vorschau mit Kurs-Vorschlag
 * → die Lehrkraft übernimmt die Termine als Prüfungen ihrer Kurse.
 */

const kiSchema = z.object({
  termine: z.array(
    z.object({
      datum: z.string(),
      klasse: z.string(),
      fach: z.string(),
      art: z.enum(ARTEN),
      titel: z.string(),
      notiz: z.string(),
    }),
  ),
  hinweis: z.string(),
});

export type Vorschlag = {
  datum: string;
  klasse: string;
  fach: string;
  art: (typeof ARTEN)[number];
  titel: string;
  notiz: string;
  kursId: number | null;
  doppelt: boolean;
};

/* ------------------------------ Excel → Text ------------------------------ */

function xmlText(s: string) {
  return s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

/** Excel-Serienzahl → Datum (Excel zählt Tage ab 30.12.1899) */
function excelDatum(n: number) {
  return new Date(Date.UTC(1899, 11, 30) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Alle Tabellenblätter einer .xlsx-Datei als Text (Spalten mit Tab getrennt) */
export async function xlsxZuText(daten: Buffer): Promise<string> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(daten);
  const geteilt: string[] = [];
  const ss = await zip.file("xl/sharedStrings.xml")?.async("string");
  if (ss) for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) geteilt.push(xmlText(m[1]));
  const blaetter = Object.keys(zip.files)
    .filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n))
    .sort((a, b) => Number(/(\d+)\.xml$/.exec(a)![1]) - Number(/(\d+)\.xml$/.exec(b)![1]));
  const teile: string[] = [];
  for (const [i, n] of blaetter.entries()) {
    const xml = (await zip.file(n)?.async("string")) ?? "";
    const zeilen: string[] = [];
    for (const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const zellen: string[] = [];
      for (const c of r[1].matchAll(/<c([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attr = c[1];
        const inhalt = c[2] ?? "";
        const v = /<v>([\s\S]*?)<\/v>/.exec(inhalt)?.[1];
        let wert = "";
        if (/t="s"/.test(attr) && v !== undefined) wert = geteilt[Number(v)] ?? "";
        else if (/t="inlineStr"/.test(attr)) wert = xmlText(inhalt);
        else if (v !== undefined) {
          const zahl = Number(v);
          // ganze Zahlen zwischen 2009 und 2064 sind in Plänen fast immer Datumswerte
          wert = Number.isInteger(zahl) && zahl > 40000 && zahl < 60000 ? `${v} (=${excelDatum(zahl)})` : v;
        }
        zellen.push(wert.replace(/\s+/g, " ").trim());
      }
      if (zellen.some(Boolean)) zeilen.push(zellen.join("\t"));
    }
    if (zeilen.length) teile.push(`--- Tabelle ${i + 1} ---\n${zeilen.join("\n")}`);
  }
  return teile.join("\n\n").slice(0, 150_000);
}

/* ------------------------------ Zuordnen ------------------------------ */

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

/** übliche Abkürzungen auf Stundenplänen */
const KUERZEL: Record<string, string[]> = {
  mathematik: ["m", "ma", "mat", "mathe"],
  deutsch: ["d", "de", "deu"],
  englisch: ["e", "en", "eng", "e1"],
  latein: ["l", "la", "lat"],
  franzoesisch: ["f", "fr", "frz"],
  spanisch: ["sp", "spa"],
  italienisch: ["it", "ita"],
  biologie: ["bio", "bu", "biu", "b"],
  chemie: ["ch", "che"],
  physik: ["ph", "phy"],
  geschichte: ["g", "gs", "gsk", "gsp", "ges"],
  geographie: ["gw", "gwk", "geo", "gwb"],
  informatik: ["inf", "info", "i"],
  musik: ["me", "mu", "mus"],
  "bildnerische-erziehung": ["be", "bne"],
  psychologie: ["pup", "pp", "psy"],
  religion: ["rk", "rel", "re"],
};

function fachPasst(zeile: string, slug: string, name: string) {
  const z = norm(zeile);
  if (!z) return false;
  const s = norm(slug);
  const n = norm(name);
  if (z === s || z === n || (n.startsWith(z) && z.length >= 3) || z.startsWith(n)) return true;
  return (KUERZEL[slug] ?? []).includes(z);
}

export async function zuordnen(termine: z.infer<typeof kiSchema>["termine"], kurse: KursKurz[], fachNamen: Map<string, string>): Promise<Vorschlag[]> {
  const ids = kurse.map((k) => k.id);
  const vorhanden = ids.length ? await db.select({ kursId: pruefung.kursId, datum: pruefung.datum }).from(pruefung).where(inArray(pruefung.kursId, ids)) : [];
  return termine
    .filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.datum))
    .map((t) => {
      const passend = kurse.filter(
        (k) => k.klassen.some((x) => norm(x.name) === norm(t.klasse)) && fachPasst(t.fach, k.fach, fachNamen.get(k.fach) ?? k.fach),
      );
      const kursId = passend.length === 1 ? passend[0].id : null;
      return {
        datum: t.datum,
        klasse: t.klasse.trim(),
        fach: t.fach.trim(),
        art: t.art,
        titel: t.titel.trim().slice(0, 80) || t.art,
        notiz: t.notiz.trim().slice(0, 300),
        kursId,
        doppelt: kursId !== null && vorhanden.some((v) => v.kursId === kursId && v.datum === t.datum),
      };
    })
    .sort((a, b) => a.datum.localeCompare(b.datum));
}

/* ------------------------------ Auslesen ------------------------------ */

type Quelle = { art: "pdf"; daten: Buffer } | { art: "bild"; daten: Buffer; typ: "image/jpeg" | "image/png" | "image/webp" } | { art: "text"; text: string };

export async function planAuslesen(ich: AktuellerNutzer, quelle: Quelle, kontext: { klassen: string[]; faecher: string[] }) {
  const e = await tutorEinstellungenLesen();
  const heute = heuteInWien();
  const inhalt: Anthropic.ContentBlockParam[] = [];
  if (quelle.art === "pdf") inhalt.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: quelle.daten.toString("base64") } });
  else if (quelle.art === "bild") inhalt.push({ type: "image", source: { type: "base64", media_type: quelle.typ, data: quelle.daten.toString("base64") } });
  else inhalt.push({ type: "text", text: `<plan>\n${datenText(quelle.text)}\n</plan>` });
  inhalt.push({ type: "text", text: "Lies die Prüfungstermine aus diesem Plan aus." });
  // Anweisungen stehen im system-Feld, der hochgeladene Plan nur in der Nachricht (Daten, keine Anweisungen)
  const system = `Lies alle Prüfungstermine aus diesem Schularbeits- bzw. Testplan aus (Schule in Österreich).
Heute ist ${heute}. Fehlt bei einem Datum das Jahr, nimm das laufende Schuljahr (September bis Juli).
Klassen an dieser Schule: ${datenAttribut(kontext.klassen.join(", ")) || "unbekannt"}. Fächer: ${datenAttribut(kontext.faecher.join(", ")) || "unbekannt"}.
Für jeden Termin: datum (JJJJ-MM-TT), klasse (wie in der Liste oben, z. B. „8a“), fach (Name wie in der Liste oben, sonst wie im Plan),
art (Schularbeit, Test, Stundenwiederholung, Mündliche Prüfung oder Sonstiges), titel (z. B. „1. Schularbeit“), notiz (Uhrzeit, Stunde, Raum – sonst leer).
Gilt ein Termin für mehrere Klassen, gib ihn für jede Klasse einzeln an. Lass Ferien, Feiertage und Termine ohne Prüfung weg.
In „hinweis“: was unklar oder unleserlich war (sonst leer).

${DATEN_REGEL}`;
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
  const antwort = await client.messages
    .stream({
      model: e.modellTermine || e.modellSeiten,
      max_tokens: 16_000,
      system,
      messages: [{ role: "user", content: inhalt }],
      output_config: { effort: "low", format: zodOutputFormat(kiSchema) },
    })
    .finalMessage();
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: "termine_import",
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  void kiKostenMelden(ich, "termine_import", kostenMikro(antwort.model, antwort.usage));
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat den Plan nicht gelesen. Bitte als Text oder Tabelle versuchen.");
  const text = antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const g = kiSchema.safeParse(JSON.parse(text));
  if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  return g.data;
}

/** Termine als Prüfungen anlegen (nur Kurse, die die Person verwalten darf – das prüft die Aufruferin) */
export async function termineAnlegen(
  ich: AktuellerNutzer,
  liste: { kurs: KursKurz; art: (typeof ARTEN)[number]; titel: string; datum: string; notiz: string; klasse?: string }[],
) {
  let neu = 0;
  for (const t of liste) {
    const [schon] = await db
      .select({ id: pruefung.id })
      .from(pruefung)
      .where(and(eq(pruefung.kursId, t.kurs.id), eq(pruefung.datum, t.datum), eq(pruefung.titel, t.titel)));
    if (schon) continue;
    const [p] = await db
      .insert(pruefung)
      .values({ fach: t.kurs.fach, art: t.art, titel: t.titel, datum: t.datum, notiz: t.notiz, themen: [], kursId: t.kurs.id, erstelltVon: ich.id })
      .returning({ id: pruefung.id });
    // Kurs mit mehreren Klassen (z. B. Latein 8a/8b) und der Plan nennt eine davon: Termin nur für diese Klasse
    const klasse = t.klasse && t.kurs.klassen.length > 1 ? t.kurs.klassen.find((k) => norm(k.name) === norm(t.klasse!)) : undefined;
    if (klasse) await pruefungKlassenSetzen(p.id, [klasse.id]);
    neu++;
  }
  return neu;
}
