"use server";
/**
 * Wissenslandkarte bearbeiten (Schalter „wissenslandkarte“): Voraussetzungen setzen und entfernen, KI-Vorschlag.
 * Dürfen: Admin und Lehrkräfte – je Kante gilt dieselbe Rechteprüfung wie im Baukasten (darfThemaBearbeiten für das
 * Thema, das etwas braucht). Kreise werden abgelehnt (lib/wissenslandkarte-netz.ts). Jede Änderung kommt ins Protokoll
 * (Bereich „Stoff“, wie Änderungen an Themen). Die KI schlägt nur vor; übernommen wird erst auf Knopfdruck (herkunft „ki“).
 * KI nur für Lehrkräfte/Admin, Kosten in ki_nutzung wie beim Seitenbau (lib/ki-bau.ts, Monatsbudget).
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, themaVoraussetzung } from "@/lib/db/schema";
import { kiSperreStreng } from "@/lib/eltern";
import { ABGESCHALTET_TEXT } from "@/lib/funktion-pflicht";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { budgetStand, kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { kiKostenMelden } from "@/lib/nutzung-server";
import { protokollieren } from "@/lib/protokoll";
import { schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerLesen, type AktuellerNutzer } from "@/lib/session";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { kantenLesen } from "@/lib/wissenslandkarte";
import { machtKreis, type Kante } from "@/lib/wissenslandkarte-netz";
import { inhaltOptionen } from "@/lib/zugang";

const THEMA_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
const FACH = /^[a-z0-9][a-z0-9-]*$/;

export type Ergebnis = { ok: true; text?: string } | { ok: false; text: string };
export type Vorschlag = { themaId: string; brauchtId: string; grund: string };

const wer = (ich: AktuellerNutzer) => ({ id: ich.id, name: ich.benutzername });

/** Darf diese Person überhaupt bearbeiten? Gibt die Person oder einen freundlichen Satz zurück. */
async function bearbeiterPruefen(): Promise<AktuellerNutzer | string> {
  const ich = await nutzerLesen();
  if (!ich) return "Bitte melde dich zuerst an.";
  if (!(await schalterAn("wissenslandkarte", ich))) return ABGESCHALTET_TEXT;
  if (ich.rolle !== "admin" && ich.rolle !== "lehrkraft") return "Voraussetzungen legen Lehrkräfte fest.";
  if (ich.ansichtVon) return "Du siehst die Seite nur an (als andere Person). Ändern geht hier nicht.";
  const demo = demoSperre(ich);
  if (demo) return demo;
  return ich;
}

/** Themen des Fachs, die diese Person sieht (ohne Nachschlage-Seiten) – dieselbe Auswahl wie auf der Karte */
async function sichtbareThemen(ich: AktuellerNutzer, fach: string) {
  return (await themenLesen(fach, await inhaltOptionen(ich))).filter((t) => !t.nachschlagen);
}

async function titelVon(ich: AktuellerNutzer, fach: string) {
  return new Map((await sichtbareThemen(ich, fach)).map((t) => [t.id, t.titel]));
}

/** Prüft eine einzelne neue Kante: Format, gleiches Fach, sichtbar, Recht, schon da, Kreis */
async function kantePruefen(ich: AktuellerNutzer, k: Kante, titel: Map<string, string>, alle: Kante[]): Promise<string | null> {
  if (!THEMA_ID.test(k.themaId) || !THEMA_ID.test(k.brauchtId)) return "Dieses Thema gibt es nicht.";
  if (k.themaId.split("/")[0] !== k.brauchtId.split("/")[0]) return "Voraussetzungen gehen nur innerhalb eines Fachs.";
  if (!titel.has(k.themaId) || !titel.has(k.brauchtId)) return "Dieses Thema gibt es nicht.";
  if (k.themaId === k.brauchtId) return "Ein Thema kann nicht sich selbst voraussetzen.";
  if (!(await darfThemaBearbeiten(ich, k.themaId))) return `„${titel.get(k.themaId)}“ gehört nicht dir – Voraussetzungen setzt, wer das Thema bearbeiten darf.`;
  if (alle.some((x) => x.themaId === k.themaId && x.brauchtId === k.brauchtId)) return "Diese Voraussetzung gibt es schon.";
  if (machtKreis(alle, k))
    return `Das geht nicht: „${titel.get(k.brauchtId)}“ baut schon auf „${titel.get(k.themaId)}“ auf. Sonst entstünde ein Kreis.`;
  return null;
}

/** „themaId braucht brauchtId vorher“ eintragen */
export async function voraussetzungSetzen(themaId: string, brauchtId: string, herkunft: "hand" | "ki" = "hand"): Promise<Ergebnis> {
  const ich = await bearbeiterPruefen();
  if (typeof ich === "string") return { ok: false, text: ich };
  const k = { themaId: String(themaId ?? ""), brauchtId: String(brauchtId ?? "") };
  const fach = k.themaId.split("/")[0];
  if (!FACH.test(fach)) return { ok: false, text: "Dieses Thema gibt es nicht." };
  const [titel, alle] = await Promise.all([titelVon(ich, fach), kantenLesen(fach)]);
  const fehler = await kantePruefen(ich, k, titel, alle);
  if (fehler) return { ok: false, text: fehler };
  await db
    .insert(themaVoraussetzung)
    .values({ ...k, herkunft: herkunft === "ki" ? "ki" : "hand", erstelltVon: ich.id })
    .onConflictDoNothing();
  await protokollieren("info", "stoff", `Wissenslandkarte: „${titel.get(k.themaId)}“ braucht jetzt „${titel.get(k.brauchtId)}“ (${herkunft === "ki" ? "KI-Vorschlag" : "von Hand"})`, wer(ich));
  revalidatePath(`/wissenslandkarte/${fach}`);
  return { ok: true };
}

/** Voraussetzung entfernen */
export async function voraussetzungEntfernen(themaId: string, brauchtId: string): Promise<Ergebnis> {
  const ich = await bearbeiterPruefen();
  if (typeof ich === "string") return { ok: false, text: ich };
  themaId = String(themaId ?? "");
  brauchtId = String(brauchtId ?? "");
  if (!THEMA_ID.test(themaId) || !THEMA_ID.test(brauchtId)) return { ok: false, text: "Dieses Thema gibt es nicht." };
  if (!(await darfThemaBearbeiten(ich, themaId))) return { ok: false, text: "Dieses Thema gehört nicht dir." };
  const weg = await db
    .delete(themaVoraussetzung)
    .where(and(eq(themaVoraussetzung.themaId, themaId), eq(themaVoraussetzung.brauchtId, brauchtId)))
    .returning({ t: themaVoraussetzung.themaId });
  if (weg.length) {
    const fach = themaId.split("/")[0];
    const titel = await titelVon(ich, fach);
    await protokollieren("info", "stoff", `Wissenslandkarte: „${titel.get(themaId) ?? themaId}“ braucht „${titel.get(brauchtId) ?? brauchtId}“ nicht mehr`, wer(ich));
    revalidatePath(`/wissenslandkarte/${fach}`);
  }
  return { ok: true };
}

/** Mehrere KI-Vorschläge auf einmal übernehmen („Alle übernehmen“). Kreise und Doppelte fallen einzeln weg. */
export async function vorschlaegeUebernehmen(liste: Kante[]): Promise<Ergebnis> {
  const ich = await bearbeiterPruefen();
  if (typeof ich === "string") return { ok: false, text: ich };
  if (!Array.isArray(liste) || !liste.length || liste.length > 60) return { ok: false, text: "Keine Vorschläge zum Übernehmen." };
  const fach = String(liste[0]?.themaId ?? "").split("/")[0];
  if (!FACH.test(fach)) return { ok: false, text: "Dieses Thema gibt es nicht." };
  const [titel, alle] = await Promise.all([titelVon(ich, fach), kantenLesen(fach)]);
  let neu = 0;
  const weg: string[] = [];
  for (const roh of liste) {
    const k = { themaId: String(roh?.themaId ?? ""), brauchtId: String(roh?.brauchtId ?? "") };
    const fehler = await kantePruefen(ich, k, titel, alle);
    if (fehler) {
      weg.push(fehler);
      continue;
    }
    await db.insert(themaVoraussetzung).values({ ...k, herkunft: "ki", erstelltVon: ich.id }).onConflictDoNothing();
    alle.push({ ...k, herkunft: "ki" });
    neu++;
  }
  if (neu) {
    await protokollieren("info", "stoff", `Wissenslandkarte ${fach}: ${neu} KI-Vorschläge als Voraussetzungen übernommen`, wer(ich));
    revalidatePath(`/wissenslandkarte/${fach}`);
  }
  return neu ? { ok: true, text: `${neu} übernommen${weg.length ? `, ${weg.length} ausgelassen` : ""}.` } : { ok: false, text: weg[0] ?? "Nichts übernommen." };
}

/* ------------------------------ KI-Vorschlag ------------------------------ */

const vorschlagSchema = z.object({
  kanten: z.array(z.object({ thema: z.string(), braucht: z.string(), grund: z.string() })),
});

const SYSTEM = `Du ordnest die Themen eines Schulfachs nach Voraussetzungen (Wissenslandkarte für Prepped, eine Lernplattform für Schüler:innen in Österreich, AHS/BHS).
Du bekommst die Themen eines Fachs mit id, Titel und Beschreibung. Sag, welches Thema welches andere Thema VORHER braucht – also was man verstanden haben muss, um das Thema gut zu lernen.

Regeln:
- Nur direkte, fachlich klare Voraussetzungen. Lieber wenige richtige Pfeile als viele. Keine Umwege: braucht C das Thema B und B das Thema A, dann nicht zusätzlich C → A.
- Keine Kreise. Ein Thema braucht nie sich selbst.
- „thema“ und „braucht“ sind genau die ids aus der Liste (z. B. "mathematik/lineare-funktionen"), nichts anderes.
- Nur Themen, bei denen bearbeiten="ja" steht, dürfen als „thema“ vorkommen; als „braucht“ geht jedes Thema der Liste.
- „grund“: ein kurzer Satz auf Deutsch (höchstens 15 Wörter), warum.
- Passt nichts, gib eine leere Liste zurück.

${DATEN_REGEL}`;

export type VorschlagErgebnis = { ok: true; vorschlaege: Vorschlag[] } | { ok: false; text: string };

/** Die KI schlägt aus Titeln und Beschreibungen Voraussetzungen vor (nur Vorschlag, nichts wird gespeichert) */
export async function kiVorschlagAktion(fach: string): Promise<VorschlagErgebnis> {
  const ich = await bearbeiterPruefen();
  if (typeof ich === "string") return { ok: false, text: ich };
  fach = String(fach ?? "");
  if (!FACH.test(fach)) return { ok: false, text: "Dieses Fach gibt es nicht." };
  const sperre = await kiSperreStreng(ich);
  if (sperre) return { ok: false, text: sperre.text };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("kiSeiten", `karte:${ich.id}`);
  if (warten) return { ok: false, text: warteText(warten) };
  const [f, themen, alle] = await Promise.all([fachLesen(fach), sichtbareThemen(ich, fach), kantenLesen(fach)]);
  if (themen.length < 2) return { ok: false, text: "Für Voraussetzungen braucht das Fach mindestens zwei Themen." };
  const liste = themen.slice(0, 80);
  const darf = new Map(await Promise.all(liste.map(async (t) => [t.id, await darfThemaBearbeiten(ich, t.id)] as const)));
  if (![...darf.values()].some(Boolean)) return { ok: false, text: "Keines dieser Themen gehört dir – Vorschläge gibt es nur für eigene Themen." };
  const titel = new Map(liste.map((t) => [t.id, t.titel]));
  const schon = alle.filter((k) => titel.has(k.themaId) && titel.has(k.brauchtId));
  const text = [
    `Fach: ${datenText(f?.name ?? fach)}`,
    `<themen>\n${liste
      .map((t) => `<thema id="${datenAttribut(t.id)}" bearbeiten="${darf.get(t.id) ? "ja" : "nein"}" titel="${datenAttribut(t.titel)}">${datenText(t.beschreibung.slice(0, 300))}</thema>`)
      .join("\n")}\n</themen>`,
    schon.length
      ? `Schon festgelegt (nicht nochmal vorschlagen):\n${schon.map((k) => `- ${k.themaId} braucht ${k.brauchtId}`).join("\n")}`
      : "Es gibt noch keine Voraussetzungen.",
  ].join("\n\n");

  const e = await tutorEinstellungenLesen();
  let antwort: Anthropic.Message;
  try {
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 60_000 });
    antwort = await client.messages.create({
      model: e.modellSeiten,
      max_tokens: 3000,
      system: SYSTEM,
      messages: [{ role: "user", content: text }],
      output_config: { effort: "low", format: zodOutputFormat(vorschlagSchema) },
    });
  } catch (err) {
    await protokollieren("warnung", "ki", `Wissenslandkarte: KI-Vorschlag fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`.slice(0, 900), wer(ich));
    return { ok: false, text: "Die KI ist gerade nicht erreichbar. Bitte versuch es gleich nochmal." };
  }
  const kosten = kostenMikro(antwort.model, antwort.usage);
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: "wissenslandkarte",
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kosten,
  });
  void kiKostenMelden(ich, "wissenslandkarte", kosten);
  if (antwort.stop_reason === "refusal") return { ok: false, text: "Die KI hat diesen Auftrag abgelehnt." };
  let roh: unknown;
  try {
    roh = JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join(""));
  } catch {
    return { ok: false, text: "Die Antwort der KI war unvollständig. Bitte nochmal versuchen." };
  }
  const g = vorschlagSchema.safeParse(roh);
  if (!g.success) return { ok: false, text: "Die Antwort der KI passt nicht zum Format. Bitte nochmal versuchen." };

  // nur gültige Vorschläge: bekannte ids, eigenes Thema, nicht doppelt, kein Kreis (auch nicht mit den anderen Vorschlägen)
  const geplant: Kante[] = [...alle];
  const vorschlaege: Vorschlag[] = [];
  for (const k of g.data.kanten.slice(0, 60)) {
    const kante = { themaId: k.thema.trim(), brauchtId: k.braucht.trim() };
    if (!titel.has(kante.themaId) || !titel.has(kante.brauchtId) || !darf.get(kante.themaId)) continue;
    if (geplant.some((x) => x.themaId === kante.themaId && x.brauchtId === kante.brauchtId) || machtKreis(geplant, kante)) continue;
    geplant.push(kante);
    vorschlaege.push({ ...kante, grund: k.grund.trim().slice(0, 200) });
  }
  return { ok: true, vorschlaege };
}
