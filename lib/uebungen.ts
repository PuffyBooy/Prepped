import "server-only";
/**
 * Eigene Übungen der Schüler:innen: Übungssets (KI baut aus dem Stoff), Versuche (Prüfungsmodus) und das Fehlerheft.
 * Alle drei Tabellen gehören nur der Person selbst (Row-Level-Security, drizzle/0026_uebungen.sql).
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { bloeckeSchema, bloeckeZuText, einzelBlock, kiBloeckeUebernehmen, kiSeiteSchema, UEBUNGS_TYPEN, type Block, type BlockTyp } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { alsNutzer } from "@/lib/db/rls";
import { fehlerheft, kiNutzung, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { bereichLesen, themaLesen } from "@/lib/inhalte";
import { BAUSTEINE_TEXT, kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import type { AktuellerNutzer } from "@/lib/session";
import { seiteLesen } from "@/lib/stoff";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { inhaltOptionen } from "@/lib/zugang";

/** Was man sich bauen lassen kann (Reihenfolge = Anzeige im Formular) */
export const SET_ARTEN: { typ: BlockTyp; name: string }[] = [
  { typ: "quiz", name: "Quiz (Auswahl)" },
  { typ: "richtigfalsch", name: "Richtig oder falsch" },
  { typ: "lueckentext", name: "Lückentext" },
  { typ: "zuordnen", name: "Zuordnen" },
  { typ: "reihenfolge", name: "Reihenfolge" },
  { typ: "rechnen", name: "Rechnen" },
  { typ: "fehlersuche", name: "Fehler finden" },
  { typ: "erklaeren", name: "In eigenen Worten" },
  { typ: "vokabeln", name: "Vokabeln" },
  { typ: "lernkarten", name: "Lernkarten" },
  { typ: "aufgaben", name: "Aufgaben mit Lösung" },
];
export const SCHWIERIGKEITEN = { leicht: "leicht", mittel: "mittel", schwer: "schwer (wie bei der Schularbeit)", gemischt: "gemischt, von leicht nach schwer" } as const;
export type Schwierigkeit = keyof typeof SCHWIERIGKEITEN;
export const ANZAHLEN = [10, 20, 30] as const;
const MAX_MATERIAL = 60_000;

export type SetZeile = typeof uebungsset.$inferSelect;

/* ------------------------------ Lesen ------------------------------ */

export async function setsLesen(userId: string) {
  return db
    .select({ id: uebungsset.id, titel: uebungsset.titel, fach: uebungsset.fach, themen: uebungsset.themen, status: uebungsset.status, anzahl: uebungsset.anzahl, aktualisiertAm: uebungsset.aktualisiertAm, pruefungId: uebungsset.pruefungId })
    .from(uebungsset)
    .where(eq(uebungsset.userId, userId))
    .orderBy(desc(uebungsset.aktualisiertAm));
}

/** Ein eigenes Set (oder null). Die Bausteine werden geprüft – nur Gültiges kommt zurück. */
export async function setLesen(userId: string, id: number) {
  const [s] = await db.select().from(uebungsset).where(and(eq(uebungsset.id, id), eq(uebungsset.userId, userId)));
  if (!s) return null;
  const g = bloeckeSchema.safeParse(s.bloecke);
  return { ...s, bloecke: g.success ? g.data : ([] as Block[]) };
}

export async function versucheLesen(userId: string, setId: number) {
  return db
    .select()
    .from(uebungsVersuch)
    .where(and(eq(uebungsVersuch.setId, setId), eq(uebungsVersuch.userId, userId)))
    .orderBy(desc(uebungsVersuch.erstelltAm))
    .limit(10);
}

/* ------------------------------ Anlegen und bauen ------------------------------ */

export type SetDaten = { fach: string; themen: string[]; arten: BlockTyp[]; schwierigkeit: Schwierigkeit; anzahl: number; pruefungId: number | null; pruefungTitel: string | null };

/** Themen, die die Person sehen darf (null, wenn eines nicht passt) */
async function themenPruefen(ich: AktuellerNutzer, fach: string, themen: string[]) {
  const optionen = await inhaltOptionen(ich);
  const liste = [];
  for (const id of themen) {
    const [f, slug] = id.split("/");
    if (f !== fach) return null;
    const t = await themaLesen(f, slug, optionen);
    if (!t) return null;
    liste.push(t);
  }
  return liste;
}

export async function setAnlegen(ich: AktuellerNutzer, d: SetDaten) {
  const themen = await themenPruefen(ich, d.fach, d.themen);
  if (!themen?.length) throw new NutzerFehler("Bitte mindestens ein Thema wählen, das du sehen kannst.");
  const titel = (d.pruefungTitel ? `${d.pruefungTitel}: ` : "") + themen.map((t) => t.titel).join(", ");
  const [neu] = await db
    .insert(uebungsset)
    .values({ userId: ich.id, titel: titel.slice(0, 120), fach: d.fach, themen: d.themen, arten: d.arten, schwierigkeit: d.schwierigkeit, anzahl: d.anzahl, pruefungId: d.pruefungId, status: "wartet" })
    .returning({ id: uebungsset.id });
  return neu.id;
}

const SYSTEM = `Du erstellst Übungen für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS). Eine Schülerin oder ein Schüler hat sich ein Übungsset aus dem eigenen Lernstoff gewünscht.
Gib das Set als JSON nach dem vorgegebenen Schema zurück (titel, beschreibung, bloecke, hinweis).

Bausteine (verwende NUR die gewünschten Übungsarten, dazu höchstens kurze Überschriften zur Gliederung):
${BAUSTEINE_TEXT}

Regeln:
- Halte dich streng an das Lernmaterial. Erfinde keine Inhalte, die dort nicht vorkommen oder nicht direkt daraus folgen.
- Fachlich korrekt: Prüfe jede Lösung, jede richtige Antwort und jede Rechnung, bevor du sie hinschreibst.
- Abwechslungsreich: nicht immer dieselbe Art von Frage, verschiedene Teile des Stoffs, typische Fehler und Fallen einbauen.
- Die Anzahl meint einzelne Aufgaben (Quizfragen, Lücken, Aussagen, Rechenaufgaben, Paare, Vokabeln …) im ganzen Set.
- Auf Deutsch (österreichische Schulbegriffe), klar und altersgerecht. Formeln in LaTeX ($…$).
- „titel“: kurzer Name des Sets; „beschreibung“: ein Satz; „hinweis“: leer, außer etwas war unklar.

${DATEN_REGEL}`;

/** KI baut das Set (oder ergänzt es mit „mehr“). Läuft im Hintergrund (after) im Namen der Person. */
export async function setBauen(ich: AktuellerNutzer, id: number, mehr = false) {
  return alsNutzer({ id: ich.id, rolle: ich.rolle }, async () => {
    const set = await setLesen(ich.id, id);
    if (!set) return;
    await db.update(uebungsset).set({ status: "laeuft", fehler: null, aktualisiertAm: new Date() }).where(eq(uebungsset.id, id));
    try {
      const themen = await themenPruefen(ich, set.fach, set.themen);
      if (!themen?.length) throw new NutzerFehler("Diese Themen gibt es für dich nicht mehr.");
      let material = "";
      for (const t of themen) {
        // themaMaterialLesen entschärft den Text der Bereiche schon selbst (lib/ki-sicher.ts)
        const teil = `<lernmaterial thema="${datenAttribut(t.titel)}">\n${await themaMaterialLesen(t)}\n</lernmaterial>\n\n`;
        material += teil.slice(0, Math.max(0, MAX_MATERIAL - material.length));
        if (material.length >= MAX_MATERIAL) break;
      }
      if (material.replace(/<[^>]+>/g, "").trim().length < 50) throw new NutzerFehler("Zu diesen Themen gibt es noch zu wenig Lernstoff.");
      const arten = (set.arten as string[]).filter((a): a is BlockTyp => SET_ARTEN.some((x) => x.typ === a));
      const auftrag = [
        `Gewünschte Übungsarten: ${arten.join(", ")}.`,
        `Schwierigkeit: ${SCHWIERIGKEITEN[set.schwierigkeit as Schwierigkeit] ?? "gemischt"}.`,
        `Anzahl: etwa ${mehr ? Math.min(20, set.anzahl) : set.anzahl} Aufgaben insgesamt.`,
        set.pruefungId ? `Das Set dient zur Vorbereitung auf die Prüfung „${datenAttribut(set.titel.split(":")[0])}“ – so üben, wie es dort drankommen kann.` : "",
        mehr ? `Das Set gibt es schon. Erstelle NEUE Aufgaben, die sich nicht wiederholen. Bisherige Aufgaben:\n<bisher>\n${datenText(bloeckeZuText(set.bloecke)).slice(0, 15_000)}\n</bisher>` : "",
      ]
        .filter(Boolean)
        .join("\n");
      const e = await tutorEinstellungenLesen();
      const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
      const antwort = await client.messages
        .stream({
          model: e.modellSeiten,
          max_tokens: 16_000,
          system: SYSTEM,
          messages: [{ role: "user", content: [{ type: "text", text: material }, { type: "text", text: auftrag }] }],
          output_config: { effort: "low", format: zodOutputFormat(kiSeiteSchema) },
        })
        .finalMessage();
      await db.insert(kiNutzung).values({
        userId: ich.id,
        zweck: mehr ? "uebungsset_mehr" : "uebungsset",
        modell: antwort.model,
        eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
        ausgabeTokens: antwort.usage.output_tokens,
        kostenMikro: kostenMikro(antwort.model, antwort.usage),
      });
      if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das Set abgelehnt. Bitte andere Themen wählen.");
      const g = kiSeiteSchema.safeParse(JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
      if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
      // nur gewünschte Arten (und Überschriften); kaputte Übungen fliegen in kiBloeckeUebernehmen raus
      const erlaubt = new Set<string>([...arten, "ueberschrift"]);
      const neu = kiBloeckeUebernehmen(
        g.data.bloecke.filter((b) => erlaubt.has(b.typ)),
        [],
      );
      if (!neu.some((b) => UEBUNGS_TYPEN.includes(b.typ) || b.typ === "lernkarten" || b.typ === "aufgaben")) throw new NutzerFehler("Die KI hat keine brauchbaren Übungen geliefert. Bitte nochmal versuchen.");
      const bloecke = mehr ? [...set.bloecke, { id: `mehr-${Date.now().toString(36)}`, typ: "ueberschrift", text: "Mehr Aufgaben" } as Block, ...neu] : neu;
      const geprueft = bloeckeSchema.safeParse(bloecke);
      await db
        .update(uebungsset)
        .set({ bloecke: geprueft.success ? geprueft.data : set.bloecke, status: "fertig", titel: mehr ? set.titel : (g.data.titel.trim() || set.titel).slice(0, 120), aktualisiertAm: new Date() })
        .where(eq(uebungsset.id, id));
    } catch (err) {
      const text = err instanceof Anthropic.APIError ? fehlerText(err, "uebungsset", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "uebungsset");
      // bei „mehr“ bleibt das Set nutzbar
      await db.update(uebungsset).set({ status: mehr && set.bloecke.length ? "fertig" : "fehler", fehler: text, aktualisiertAm: new Date() }).where(eq(uebungsset.id, id));
    }
  });
}

/* ------------------------------ Ergebnisse und Fehlerheft ------------------------------ */

export type Meldung = { blockId: string; nr: number; frage: string; deine: string; loesung: string; richtig: boolean };

/** Woher kommt eine Übung? Liefert die Bausteine nur, wenn die Person sie sehen darf. */
async function quelleLesen(ich: AktuellerNutzer, quelle: string): Promise<{ bloecke: Block[]; themaId: string | null; titel: string } | null> {
  const m = /^(set|seite):(\d{1,10})$/.exec(quelle);
  if (!m) return null;
  const id = Number(m[2]);
  if (m[1] === "set") {
    const s = await setLesen(ich.id, id);
    return s ? { bloecke: s.bloecke, themaId: (s.themen as string[])[0] ?? null, titel: s.titel } : null;
  }
  const s = await seiteLesen(id);
  if (!s) return null;
  const [fach, thema] = s.themaId.split("/");
  const b = await bereichLesen(fach, thema, s.slug, await inhaltOptionen(ich));
  if (!b || b.bereich.seiteId !== id) return null;
  return { bloecke: s.bloecke, themaId: s.themaId, titel: `${b.thema.titel} · ${b.bereich.titel}` };
}

/**
 * Ergebnisse einer Übung: Falsches kommt ins Fehlerheft (oder wird wieder geöffnet), Richtiges hakt einen offenen
 * Eintrag derselben Aufgabe ab. Die Aufgabe selbst nimmt der Server aus der Quelle, nicht vom Browser.
 */
export async function ergebnisseSpeichern(ich: AktuellerNutzer, quelle: string, liste: Meldung[]) {
  const q = await quelleLesen(ich, quelle);
  if (!q) return 0;
  const nachId = new Map(q.bloecke.map((b) => [b.id, b]));
  let neu = 0;
  for (const m of liste) {
    const b = nachId.get(m.blockId);
    if (!b) continue;
    const einzeln = einzelBlock(b, m.nr);
    if (!einzeln) continue;
    const schluessel = einzeln.ganz ? `${quelle}:${b.id}` : `${quelle}:${b.id}:${m.nr}`;
    if (m.richtig) {
      // Richtig: offenen Eintrag abhaken – bei ganzen Blöcken (Lückentext …) nur, wenn alles darin stimmt
      if (!einzeln.ganz || liste.filter((x) => x.blockId === m.blockId).every((x) => x.richtig)) {
        await db.update(fehlerheft).set({ erledigt: true, aktualisiertAm: new Date() }).where(and(eq(fehlerheft.userId, ich.id), eq(fehlerheft.schluessel, schluessel)));
      }
      continue;
    }
    await db
      .insert(fehlerheft)
      .values({ userId: ich.id, schluessel, quelle, themaId: q.themaId, titel: q.titel.slice(0, 200), frage: m.frage.slice(0, 2000), deine: m.deine.slice(0, 1000), loesung: m.loesung.slice(0, 2000), block: einzeln.block })
      .onConflictDoUpdate({
        target: [fehlerheft.userId, fehlerheft.schluessel],
        set: { deine: m.deine.slice(0, 1000), frage: m.frage.slice(0, 2000), loesung: m.loesung.slice(0, 2000), block: einzeln.block, erledigt: false, wieOft: sql`${fehlerheft.wieOft} + 1`, aktualisiertAm: new Date() },
      });
    neu++;
  }
  return neu;
}

export async function fehlerheftLesen(userId: string, erledigt = false) {
  const zeilen = await db
    .select()
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, erledigt)))
    .orderBy(desc(fehlerheft.aktualisiertAm))
    .limit(erledigt ? 50 : 300);
  return zeilen.map((z) => {
    const g = bloeckeSchema.element.safeParse(z.block);
    return { ...z, block: g.success ? g.data : null };
  });
}

/** Üben im Fehlerheft: richtig → erledigt, falsch → bleibt offen und zählt mit */
export async function fehlerGeuebt(userId: string, id: number, richtig: boolean) {
  await db
    .update(fehlerheft)
    .set(richtig ? { erledigt: true, aktualisiertAm: new Date() } : { wieOft: sql`${fehlerheft.wieOft} + 1`, aktualisiertAm: new Date() })
    .where(and(eq(fehlerheft.id, id), eq(fehlerheft.userId, userId)));
}

/** Österreichische Note aus dem Anteil richtiger Antworten */
export function noteAus(richtig: number, gesamt: number) {
  if (!gesamt) return null;
  const p = richtig / gesamt;
  return p >= 0.875 ? 1 : p >= 0.75 ? 2 : p >= 0.625 ? 3 : p >= 0.5 ? 4 : 5;
}
