import "server-only";
import { randomUUID } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { fehlerheft, kiNutzung, verbTabelle, vokabelListe, vokabelStand, type VerbZeit, type VokabelEintrag } from "@/lib/db/schema";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import { NutzerFehler } from "@/lib/fehler";
import { fehlerartErkennen } from "@/lib/fehlerarten";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { antwortPruefen, leitnerSchritt, normal, spracheAusName, MAX_VOKABELN, type Richtung, type SprachInfo } from "@/lib/sprachen";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { fehlerEintragen } from "@/lib/uebungen";
import { inhaltOptionen } from "@/lib/zugang";
import { kiKostenMelden } from "@/lib/nutzung-server";

/**
 * Etappe 11: Vokabellisten, Lernstand (Leitner) und Verb-Tabellen speichern, dazu die KI für beides.
 * Sichtbar: eigene Listen und geteilte Listen des Themas (geteilt = von Lehrkraft/Admin, die das Thema bearbeiten dürfen).
 * Wer das Thema nicht sieht (lib/zugang.ts), sieht auch die Listen nicht.
 */

/* ------------------------------ Thema ------------------------------ */

/** Thema eines Sprach-Fachs, das die Person sieht – sonst null (anderer Fach-Typ, kein Zugang) */
export async function sprachThema(ich: AktuellerNutzer, fachSlug: string, themaSlug: string) {
  const fach = await fachLesen(fachSlug);
  if (!fach) return null;
  const thema = await themaLesen(fach.slug, themaSlug, await inhaltOptionen(ich));
  if (!thema) return null;
  const { typ } = await fachTypLesen(fach);
  if (typ !== "sprache") return null;
  const sprache = spracheAusName(fach.name) ?? spracheAusName(fach.slug);
  // geteilte Listen anlegen: wer das Thema bearbeiten darf (nicht in der Demo und nicht beim „Ansehen als“)
  const darfTeilen = !ich.demo && !ich.ansichtVon && (await darfThemaBearbeiten(ich, thema.id));
  return { fach, thema, sprache, darfTeilen };
}

/** Thema über die id "fach/thema" (für Server-Funktionen) */
export async function sprachThemaAusId(ich: AktuellerNutzer, themaId: string) {
  const [f, t] = themaId.split("/");
  if (!f || !t) return null;
  return sprachThema(ich, f, t);
}

/* ------------------------------ Vokabellisten ------------------------------ */

export type ListeZeile = typeof vokabelListe.$inferSelect;

function sichtbar(userId: string) {
  return or(eq(vokabelListe.geteilt, true), eq(vokabelListe.userId, userId));
}

export async function listenLesen(userId: string, themaId: string) {
  return db
    .select()
    .from(vokabelListe)
    .where(and(eq(vokabelListe.themaId, themaId), sichtbar(userId)))
    .orderBy(sql`${vokabelListe.geteilt} desc`, vokabelListe.erstelltAm);
}

/** Eine Liste, die die Person sieht (und deren Thema sie sieht) */
export async function listeLesen(ich: AktuellerNutzer, id: number) {
  const [l] = await db.select().from(vokabelListe).where(and(eq(vokabelListe.id, id), sichtbar(ich.id)));
  if (!l) return null;
  const t = await sprachThemaAusId(ich, l.themaId);
  return t ? { liste: l, ...t } : null;
}

/** Lernstand der Person zu diesen Listen */
export async function standLesen(userId: string, listeIds: number[]) {
  if (!listeIds.length) return [];
  return db
    .select({ listeId: vokabelStand.listeId, eintragId: vokabelStand.eintragId, richtung: vokabelStand.richtung, fach: vokabelStand.fach, faelligAm: vokabelStand.faelligAm })
    .from(vokabelStand)
    .where(and(eq(vokabelStand.userId, userId), inArray(vokabelStand.listeId, listeIds)));
}

/** Einträge mit festen ids: gleiche Wörter behalten ihre alte id (und damit den Lernstand) */
function eintraegeMitId(paare: { wort: string; uebersetzung: string }[], alt: VokabelEintrag[] = []): VokabelEintrag[] {
  const frei = new Map(alt.map((e) => [normal(e.wort), e.id]));
  const vergeben = new Set<string>();
  return paare.slice(0, MAX_VOKABELN).map((p) => {
    const altId = frei.get(normal(p.wort));
    const id = altId && !vergeben.has(altId) ? altId : randomUUID().slice(0, 8);
    vergeben.add(id);
    return { id, wort: p.wort.trim().slice(0, 200), uebersetzung: p.uebersetzung.trim().slice(0, 300) };
  });
}

export async function listeAnlegen(
  ich: AktuellerNutzer,
  themaId: string,
  d: { titel: string; paare: { wort: string; uebersetzung: string }[]; artikelOptional: boolean; geteilt: boolean; quelle: "eingabe" | "ki" },
) {
  const [neu] = await db
    .insert(vokabelListe)
    .values({ themaId, userId: ich.id, titel: d.titel.slice(0, 120), geteilt: d.geteilt, artikelOptional: d.artikelOptional, quelle: d.quelle, eintraege: eintraegeMitId(d.paare) })
    .returning({ id: vokabelListe.id });
  return neu.id;
}

/** Eigene Liste ändern (Titel, Wörter, Artikel optional). Geteilte Listen ändert nur, wer sie angelegt hat. */
export async function listeAendern(ich: AktuellerNutzer, id: number, d: { titel: string; paare: { wort: string; uebersetzung: string }[]; artikelOptional: boolean }) {
  const [l] = await db.select().from(vokabelListe).where(and(eq(vokabelListe.id, id), eq(vokabelListe.userId, ich.id)));
  if (!l) throw new NutzerFehler("Diese Liste kannst du nicht ändern.");
  await db
    .update(vokabelListe)
    .set({ titel: d.titel.slice(0, 120), artikelOptional: d.artikelOptional, eintraege: eintraegeMitId(d.paare, l.eintraege), aktualisiertAm: new Date() })
    .where(eq(vokabelListe.id, id));
}

export async function listeLoeschen(ich: AktuellerNutzer, id: number) {
  await db.delete(vokabelListe).where(and(eq(vokabelListe.id, id), eq(vokabelListe.userId, ich.id)));
}

/**
 * Eine getippte Antwort: am Server prüfen (nicht dem Browser glauben), Leitner-Fach weiterschieben, Falsches ins
 * Fehlerheft (Schalter fehlerheft, nur Schüler:innen), Richtiges hakt einen offenen Eintrag desselben Worts ab.
 */
export async function antwortSpeichern(ich: AktuellerNutzer, listeId: number, eintragId: string, richtung: Richtung, eingabe: string) {
  const g = await listeLesen(ich, listeId);
  if (!g) throw new NutzerFehler("Diese Liste gibt es nicht mehr.");
  const e = g.liste.eintraege.find((x) => x.id === eintragId);
  if (!e) throw new NutzerFehler("Dieses Wort gibt es nicht mehr in der Liste.");
  // hin: Fremdsprache → Deutsch (getippt wird Deutsch), zurueck: Deutsch → Fremdsprache
  const frage = richtung === "hin" ? e.wort : e.uebersetzung;
  const loesung = richtung === "hin" ? e.uebersetzung : e.wort;
  const p = antwortPruefen(eingabe, loesung, { artikelOptional: g.liste.artikelOptional, sprache: g.sprache, deutsch: richtung === "hin" });
  // „Ansehen als“: prüfen ja, aber nichts speichern
  if (ich.ansichtVon) return { ...p, fach: 1, tage: 1 };
  const [alt] = await db
    .select({ fach: vokabelStand.fach })
    .from(vokabelStand)
    .where(and(eq(vokabelStand.userId, ich.id), eq(vokabelStand.listeId, listeId), eq(vokabelStand.eintragId, eintragId), eq(vokabelStand.richtung, richtung)));
  const schritt = leitnerSchritt(alt?.fach ?? 1, p.urteil);
  const faellig = new Date(Date.now() + schritt.tage * 86_400_000);
  const zaehler = p.urteil === "falsch" ? { falsch: 1, richtig: 0 } : { falsch: 0, richtig: 1 };
  await db
    .insert(vokabelStand)
    .values({ userId: ich.id, listeId, eintragId, richtung, fach: schritt.fach, faelligAm: faellig, ...zaehler })
    .onConflictDoUpdate({
      target: [vokabelStand.userId, vokabelStand.listeId, vokabelStand.eintragId, vokabelStand.richtung],
      set: { fach: schritt.fach, faelligAm: faellig, geuebtAm: new Date(), richtig: sql`${vokabelStand.richtig} + ${zaehler.richtig}`, falsch: sql`${vokabelStand.falsch} + ${zaehler.falsch}` },
    });
  // Fehlerheft: ein Wort = ein Eintrag (Baustein „vokabeln“ mit genau diesem Paar, damit man es dort wiederholen kann)
  if (ich.rolle === "mitglied" && !ich.demo && (await schalterAn("fehlerheft", ich)) && (await schalterAn("uebungen", ich))) {
    const schluessel = `vokabel:${listeId}:${eintragId}:${richtung}`;
    if (p.urteil === "falsch") {
      const sprachName = g.sprache?.name ?? g.fach.name;
      await fehlerEintragen(ich, {
        schluessel,
        quelle: `vokabeln:${listeId}`,
        themaId: g.thema.id,
        titel: `Vokabeln: ${g.liste.titel}`,
        frage,
        deine: eingabe.trim() || "(nichts eingegeben)",
        loesung,
        block: {
          id: `vok-${listeId}-${eintragId}`,
          typ: "vokabeln",
          titel: "",
          links: richtung === "hin" ? sprachName : "Deutsch",
          rechts: richtung === "hin" ? "Deutsch" : sprachName,
          paare: [{ wort: frage, bedeutung: loesung }],
        },
        fehlerart: fehlerartErkennen("vokabeln", eingabe, loesung),
      });
    } else {
      await db.update(fehlerheft).set({ erledigt: true, aktualisiertAm: new Date() }).where(and(eq(fehlerheft.userId, ich.id), eq(fehlerheft.schluessel, schluessel)));
    }
  }
  return { ...p, fach: schritt.fach, tage: schritt.tage };
}

/* ------------------------------ Verb-Tabellen ------------------------------ */

export type VerbZeile = typeof verbTabelle.$inferSelect;

export async function verbenLesen(userId: string, themaId: string) {
  return db
    .select()
    .from(verbTabelle)
    .where(and(eq(verbTabelle.themaId, themaId), or(eq(verbTabelle.geteilt, true), eq(verbTabelle.userId, userId))))
    .orderBy(sql`${verbTabelle.geteilt} desc`, verbTabelle.erstelltAm);
}

/** Zeiten säubern: Namen kürzen, genau so viele Formen wie Personen, leere Zeiten weg */
export function zeitenSaeubern(zeiten: VerbZeit[], personen: number): VerbZeit[] {
  return zeiten
    .map((z) => ({
      name: z.name.trim().slice(0, 40),
      formen: Array.from({ length: personen }, (_, i) => String(z.formen[i] ?? "").trim().slice(0, 80)),
      ...(z.regel?.trim() ? { regel: z.regel.trim().slice(0, 300) } : {}),
    }))
    .filter((z) => z.name && z.formen.some(Boolean))
    .slice(0, 6);
}

export async function verbAnlegen(ich: AktuellerNutzer, themaId: string, d: { verb: string; bedeutung: string; personen: string[]; zeiten: VerbZeit[]; geteilt: boolean; quelle: "eingabe" | "ki" }) {
  const zeiten = zeitenSaeubern(d.zeiten, d.personen.length);
  if (!zeiten.length) throw new NutzerFehler("Bitte mindestens eine Zeit mit Formen ausfüllen.");
  const [neu] = await db
    .insert(verbTabelle)
    .values({ themaId, userId: ich.id, geteilt: d.geteilt, verb: d.verb.trim().slice(0, 60), bedeutung: d.bedeutung.trim().slice(0, 120), personen: d.personen, zeiten, quelle: d.quelle })
    .returning({ id: verbTabelle.id });
  return neu.id;
}

export async function verbLoeschen(ich: AktuellerNutzer, id: number) {
  await db.delete(verbTabelle).where(and(eq(verbTabelle.id, id), eq(verbTabelle.userId, ich.id)));
}

/* ------------------------------ KI ------------------------------ */

async function kiFragen<T extends z.ZodType>(ich: AktuellerNutzer, zweck: string, system: string, text: string, schema: T): Promise<z.infer<T>> {
  const e = await tutorEinstellungenLesen();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 3 * 60_000 });
  const antwort = await client.messages
    .stream({
      model: e.modell,
      max_tokens: 8000,
      system,
      messages: [{ role: "user", content: text }],
      output_config: { effort: "low", format: zodOutputFormat(schema) },
    })
    .finalMessage();
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck,
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  void kiKostenMelden(ich, zweck, kostenMikro(antwort.model, antwort.usage));
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das abgelehnt.");
  let roh: unknown = null;
  try {
    roh = JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join(""));
  } catch {}
  const g = schema.safeParse(roh);
  if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
  return g.data;
}

const vokabelSchema = z.object({
  titel: z.string(),
  eintraege: z.array(z.object({ wort: z.string(), uebersetzung: z.string() })),
});

/** Vokabelliste aus den Lernseiten des Themas (höchstens 40 Wörter); wunsch = z. B. „nur Verben“ */
export async function vokabelnMitKi(ich: AktuellerNutzer, t: NonNullable<Awaited<ReturnType<typeof sprachThema>>>, wunsch: string) {
  const material = (await themaMaterialLesen(t.thema)).slice(0, 40_000);
  if (material.replace(/<[^>]+>/g, "").trim().length < 30) throw new NutzerFehler("Zu diesem Thema gibt es noch zu wenig Lernstoff. Füg die Liste lieber selbst ein.");
  const sprache = t.sprache?.name ?? t.fach.name;
  const system = `Du erstellst eine Vokabelliste für Schüler:innen (Schule in Österreich), Fach ${datenAttribut(t.fach.name)}.
Nimm die wichtigsten Wörter und Wendungen aus dem Lernmaterial (höchstens 40), in der Reihenfolge, in der sie dort vorkommen.
wort = auf ${datenAttribut(sprache)} (Nomen mit Artikel, Verben im Infinitiv, Akzente richtig), uebersetzung = auf Deutsch (Nomen mit Artikel).
Mehrere richtige Übersetzungen trennst du mit „/“. Keine Erklärungen, keine Beispielsätze. titel = kurzer Name der Liste (z. B. „Lektion 4: Schule“).

${DATEN_REGEL}`;
  const text = `<lernmaterial thema="${datenAttribut(t.thema.titel)}">\n${material}\n</lernmaterial>\n\n${wunsch ? `Wunsch der Person: ${datenText(wunsch.slice(0, 200))}\n` : ""}Erstelle die Vokabelliste.`;
  const d = await kiFragen(ich, "sprachen_vokabeln", system, text, vokabelSchema);
  const paare = d.eintraege.map((x) => ({ wort: x.wort.trim(), uebersetzung: x.uebersetzung.trim() })).filter((x) => x.wort && x.uebersetzung).slice(0, 40);
  if (!paare.length) throw new NutzerFehler("Die KI hat keine Vokabeln gefunden. Füg die Liste lieber selbst ein.");
  return { titel: d.titel.trim().slice(0, 120) || `Vokabeln: ${t.thema.titel}`, paare };
}

const verbSchema = z.object({
  verb: z.string(),
  bedeutung: z.string(),
  zeiten: z.array(z.object({ name: z.string(), formen: z.array(z.string()), regel: z.string() })),
});

/** Konjugationstabelle eines Verbs in den gewählten Zeiten */
export async function verbMitKi(ich: AktuellerNutzer, sprache: SprachInfo, verb: string, zeiten: string[]) {
  const system = `Du konjugierst ein Verb für Schüler:innen (Schule in Österreich), Sprache: ${sprache.name}.
Personen in genau dieser Reihenfolge (${sprache.personen.length} Formen je Zeit): ${sprache.personen.join(" | ")}.
Gib nur die Verbform an, ohne Personalpronomen (bei zusammengesetzten Zeiten mit Hilfsverb, z. B. „he tenido“, „ai eu“). Akzente richtig.
Gib bei mehreren üblichen Formen die häufigste an. bedeutung = deutsche Grundbedeutung (z. B. „haben“).
regel = EIN kurzer Satz auf Deutsch, wie die Formen dieser Zeit gebildet werden bzw. was unregelmäßig ist.
Die Zeiten heißen genau so wie in der Anfrage. Ist das Wort kein Verb der Sprache, gib zeiten leer zurück.

${DATEN_REGEL}`;
  const text = `<verb>${datenText(verb.slice(0, 60))}</verb>\nZeiten: ${zeiten.map((z) => datenAttribut(z)).join(", ")}`;
  const d = await kiFragen(ich, "sprachen_verb", system, text, verbSchema);
  const geordnet = zeiten.map((name) => d.zeiten.find((z) => z.name.trim().toLowerCase() === name.toLowerCase())).filter((z): z is NonNullable<typeof z> => Boolean(z));
  const saubere = zeitenSaeubern(geordnet.length ? geordnet : d.zeiten, sprache.personen.length);
  if (!saubere.length) throw new NutzerFehler("Dazu hat die KI keine Formen gefunden. Ist das ein Verb?");
  return { verb: d.verb.trim() || verb, bedeutung: d.bedeutung.trim(), zeiten: saubere };
}
