import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiAuftrag, kiNutzung, pruefung, stoffBau, stoffThema } from "@/lib/db/schema";
import { faecherLesen, fachLesen } from "@/lib/inhalte";
import { auftragAnlegen, auftragAusfuehren, kostenMikro, materialTeile, VORLAGEN, type Vorlage } from "@/lib/ki-bau";
import { themaInfoSetzen } from "@/lib/kurse";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { dbThemaAnlegen, dbThemaLesen, dbThemaLoeschen, freierSlug, seiteEinstellungen, seiteLoeschen, slugAus } from "@/lib/stoff";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";
import { DATEN_REGEL } from "@/lib/ki-sicher";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";

/**
 * „Stoff hochladen → mach daraus Stoff“ für den allgemeinen Stoff (Admin):
 * 1. Die KI liest das ganze Material und ordnet es in Themen (bestehende oder neue) und plant pro Thema die Seiten,
 *    die passen: Zusammenfassung, Übungen, Lernkarten, Probetest – was sie für sinnvoll hält.
 * 2. Jede Seite baut der normale KI-Seitenbau (lib/ki-bau.ts), eine nach der anderen, als Entwurf.
 * 3. Der Admin sieht die Vorschau und übernimmt (sichtbar, allgemein, Stufe, wofür, Prüfung) oder verwirft alles.
 */

const SEITEN_ARTEN = ["stoff", "uebungen", "lernkarten", "probetest"] as const satisfies readonly Vorlage[];

const planSchema = z.object({
  themen: z.array(
    z.object({
      titel: z.string(),
      beschreibung: z.string(),
      /** Ordnername eines bestehenden Themas, wenn das Material dazu passt – sonst leer (neues Thema) */
      bestehend: z.string(),
      seiten: z.array(z.object({ art: z.enum(SEITEN_ARTEN), schwerpunkt: z.string() })),
    }),
  ),
  hinweis: z.string(),
});

export type PlanSeite = { vorlage: Vorlage; schwerpunkt: string; auftragId: number | null; seiteId: number | null; status?: string; titel?: string };
export type PlanThema = { themaId: string; titel: string; neu: boolean; seiten: PlanSeite[] };
export type Plan = { hinweis: string; themen: PlanThema[] };

const MAX_THEMEN = 6;
const MAX_SEITEN = 4;

const SYSTEM = `Du ordnest Unterrichtsmaterial für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS).
Aus dem Material sollen Lernseiten werden. Deine Aufgabe ist nur der Plan, die Seiten baut danach ein anderer Schritt.

- Fasse das Material in sinnvolle Themen zusammen (so wie im Unterricht: ein Thema = ein zusammenhängender Stoffbereich, z. B. „Lineare Funktionen“).
  Lieber wenige, gut abgegrenzte Themen als viele kleine. Höchstens ${MAX_THEMEN}.
- Passt Material zu einem bestehenden Thema, nimm dessen Ordnernamen als „bestehend“ (die Seiten kommen dann dazu). Sonst „bestehend“ leer lassen.
- Plane pro Thema die Seiten, die zum Material passen (höchstens ${MAX_SEITEN}): „stoff“ (Zusammenfassung zum Lernen),
  „uebungen“ (Aufgaben mit Lösung), „lernkarten“ (Begriffe, Vokabeln, Formeln), „probetest“ (wie eine Schularbeit).
  Nicht jedes Thema braucht alles: Vokabeln eher Lernkarten, Mathematik eher Übungen und Probetest.
- „schwerpunkt“: ein bis zwei Sätze, was genau auf die Seite soll (welcher Teil des Materials).
- „titel“ kurz, „beschreibung“ ein Satz. Deutsch, österreichische Schulbegriffe.
- „hinweis“ an den Admin: was unklar oder unleserlich war (leer, wenn alles passt).

${DATEN_REGEL}`;

export async function stoffBauStarten(
  ich: AktuellerNutzer,
  d: { fach: string; stufe: number | null; wofuer: string; pruefungId: number | null; hinweis: string; materialIds: number[] },
) {
  const [neu] = await db
    .insert(stoffBau)
    .values({ userId: ich.id, fach: d.fach, stufe: d.stufe, wofuer: d.wofuer, pruefungId: d.pruefungId, hinweis: d.hinweis, materialIds: d.materialIds })
    .returning({ id: stoffBau.id });
  await jobEinreihen("stoff_bau", { id: neu.id, ich }, { schluessel: `stoff_bau:${neu.id}`, userId: ich.id });
  return neu.id;
}

async function planSpeichern(id: number, plan: Plan, status?: string) {
  await db
    .update(stoffBau)
    .set({ plan, ...(status ? { status } : {}), ...(status === "fertig" ? { fertigAm: new Date() } : {}) })
    .where(eq(stoffBau.id, id));
}

export async function bauAusfuehren(id: number, ich: AktuellerNutzer, k?: JobKontext) {
  const [b] = await db.select().from(stoffBau).where(eq(stoffBau.id, id));
  if (!b || (b.status !== "plant" && b.status !== "baut")) return;
  try {
    // nach einem Neustart des Servers: der Plan steht schon – nur die fehlenden Seiten weiterbauen
    if (b.status === "baut" && b.plan && typeof b.plan === "object") return await seitenBauen(id, b.plan as Plan, ich, b.fach);
    const e = await tutorEinstellungenLesen();
    const fach = await fachLesen(b.fach);
    const themen = (await faecherLesen({ auchUnsichtbare: true })).find((f) => f.slug === b.fach)?.themen ?? [];
    const ids = (Array.isArray(b.materialIds) ? b.materialIds : []).filter((x): x is number => typeof x === "number");
    const hinweise: string[] = [];
    const teile = await materialTeile(ids, hinweise);
    if (!teile.length) throw new NutzerFehler(hinweise.join(" ") || "Kein lesbares Material.");

    // 1. Plan
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 10 * 60_000 });
    const antwort = await client.beta.messages
      .stream({
        model: e.modellSeiten,
        max_tokens: 8000,
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: [
                  `Fach: ${fach?.name ?? b.fach}`,
                  b.stufe ? `Für die ${b.stufe}. Klasse Gymnasium (AHS)` : "",
                  b.wofuer ? `Wofür: ${b.wofuer}` : "",
                  themen.length ? `Bestehende Themen (Ordnername: Titel):\n${themen.map((t) => `- ${t.slug}: ${t.titel}`).join("\n")}` : "Es gibt noch keine Themen in diesem Fach.",
                  b.hinweis ? `Hinweis des Admins: ${b.hinweis}` : "",
                ]
                  .filter(Boolean)
                  .join("\n"),
              },
              ...teile,
              { type: "text", text: "Ordne das Material in Themen und plane die Seiten." },
            ],
          },
        ],
        output_config: { effort: e.effortSeiten, format: zodOutputFormat(planSchema) },
      })
      .finalMessage();
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: "stoff_plan",
      modell: antwort.model,
      eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
      ausgabeTokens: antwort.usage.output_tokens,
      kostenMikro: kostenMikro(antwort.model, antwort.usage),
    });
    if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das Material abgelehnt.");
    const g = planSchema.safeParse(JSON.parse(antwort.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success || !g.data.themen.length) throw new NutzerFehler("Die KI hat keinen brauchbaren Plan geliefert. Bitte nochmal versuchen.");

    // 2. Themen anlegen (neue als Entwurf, gehören vorerst dem Admin – also für Schüler unsichtbar)
    const vorhanden = new Map(themen.map((t) => [t.slug, t]));
    const belegt = new Set(themen.map((t) => t.slug));
    const plan: Plan = { hinweis: [g.data.hinweis.trim(), ...hinweise].filter(Boolean).join(" "), themen: [] };
    for (const t of g.data.themen.slice(0, MAX_THEMEN)) {
      const alt = t.bestehend ? vorhanden.get(t.bestehend.trim()) : undefined;
      let themaId: string;
      if (alt) {
        themaId = alt.id;
      } else {
        const slug = freierSlug(slugAus(t.titel) || "thema", belegt);
        belegt.add(slug);
        const neu = await dbThemaAnlegen(ich, b.fach, slug, { titel: t.titel.trim().slice(0, 120) || "Neues Thema", datum: heuteInWien(), beschreibung: t.beschreibung.trim().slice(0, 300) });
        await db.update(stoffThema).set({ sichtbar: false }).where(eq(stoffThema.id, neu.id));
        themaId = `${b.fach}/${slug}`;
      }
      const seiten: PlanSeite[] = [];
      for (const s of t.seiten.slice(0, MAX_SEITEN)) {
        const auftrag = [s.schwerpunkt, b.wofuer ? `Der Stoff ist für: ${b.wofuer}.` : "", b.hinweis ? `Hinweis des Admins: ${b.hinweis}` : ""].filter(Boolean).join("\n");
        const auftragId = await auftragAnlegen(ich, { art: "neu", themaId, vorlage: s.art, auftrag, materialIds: ids });
        seiten.push({ vorlage: s.art, schwerpunkt: s.schwerpunkt, auftragId, seiteId: null });
      }
      plan.themen.push({ themaId, titel: alt?.titel ?? t.titel, neu: !alt, seiten });
    }
    await planSpeichern(id, plan, "baut");
    await seitenBauen(id, plan, ich, b.fach);
  } catch (err) {
    // KI überlastet, Netz weg …: später nochmal (Status bleibt, die Warteschlange wiederholt)
    if (k && !k.letzterVersuch && istVoruebergehend(err)) throw err;
    // Lehrkraft/Admin sehen nur NutzerFehler-Texte; alles andere steht mit Fehler-Nummer im Server-Log
    const text = err instanceof Anthropic.APIError ? fehlerText(err, "stoff-bau", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "stoff-bau");
    await db.update(stoffBau).set({ status: "fehler", fehler: text, fertigAm: new Date() }).where(eq(stoffBau.id, id));
    await protokollieren("warnung", "ki", `Stoff-Bau #${id} fehlgeschlagen: ${text}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
  }
}

/** 3. Seiten bauen, eine nach der anderen (schon fertige überspringen – wichtig nach einem Neustart) */
async function seitenBauen(id: number, plan: Plan, ich: AktuellerNutzer, fach: string) {
  for (const t of plan.themen) {
    for (const s of t.seiten) {
      if (!s.auftragId || s.seiteId || s.status === "uebernommen" || s.status === "fertig" || s.status === "fehler") continue;
      await auftragAusfuehren(s.auftragId, ich);
      const [a] = await db.select({ seiteId: kiAuftrag.seiteId, status: kiAuftrag.status }).from(kiAuftrag).where(eq(kiAuftrag.id, s.auftragId));
      s.seiteId = a?.seiteId ?? null;
      s.status = a?.status;
      await planSpeichern(id, plan);
    }
  }
  await planSpeichern(id, plan, "fertig");
  await protokollieren("info", "ki", `Stoff-Bau #${id} (${fach}): ${plan.themen.length} Themen, ${plan.themen.reduce((n, t) => n + t.seiten.length, 0)} Seiten`, { id: ich.id, name: ich.benutzername });
}

/** Die letzten Stoff-Baus mit dem Stand jeder Seite */
export async function stoffBauListe(userId: string) {
  const liste = await db.select().from(stoffBau).where(eq(stoffBau.userId, userId)).orderBy(desc(stoffBau.erstelltAm)).limit(10);
  const auftragIds = liste.flatMap((b) => ((b.plan as Plan | null)?.themen ?? []).flatMap((t) => t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x))));
  const auftraege = auftragIds.length
    ? await db.select({ id: kiAuftrag.id, status: kiAuftrag.status, seiteId: kiAuftrag.seiteId, ergebnis: kiAuftrag.ergebnis, fehler: kiAuftrag.fehler }).from(kiAuftrag).where(inArray(kiAuftrag.id, auftragIds))
    : [];
  const nachId = new Map(auftraege.map((a) => [a.id, a]));
  return liste.map((b) => {
    const plan = b.plan as Plan | null;
    return {
      ...b,
      plan: plan
        ? {
            ...plan,
            themen: plan.themen.map((t) => ({
              ...t,
              seiten: t.seiten.map((s) => {
                const a = s.auftragId ? nachId.get(s.auftragId) : undefined;
                const erg = a?.ergebnis as { titel?: string; hinweis?: string } | null | undefined;
                return { ...s, status: a?.status ?? s.status ?? "wartet", seiteId: a?.seiteId ?? s.seiteId, titel: erg?.titel ?? VORLAGEN[s.vorlage]?.name ?? s.vorlage, hinweis: erg?.hinweis ?? a?.fehler ?? "" };
              }),
            })),
          }
        : null,
    };
  });
}

async function bauLesen(id: number, userId: string) {
  const [b] = await db.select().from(stoffBau).where(and(eq(stoffBau.id, id), eq(stoffBau.userId, userId)));
  return b ?? null;
}

/** Übernehmen: Seiten und neue Themen sichtbar, als allgemeiner Stoff der Stufe, mit „wofür“ und Prüfung */
export async function stoffBauUebernehmen(ich: AktuellerNutzer, id: number) {
  const b = await bauLesen(id, ich.id);
  const plan = b?.plan as Plan | null;
  if (!b || !plan || b.status !== "fertig") return { ok: false as const, text: "Das ist noch nicht fertig (oder schon erledigt)." };
  const seitenIds = plan.themen.flatMap((t) => t.seiten.map((s) => s.seiteId).filter((x): x is number => Boolean(x)));
  for (const sid of seitenIds) await seiteEinstellungen(sid, { sichtbar: true });
  for (const t of plan.themen) {
    if (t.neu) {
      const [fach, slug] = t.themaId.split("/");
      const th = await dbThemaLesen(fach, slug);
      if (th) await db.update(stoffThema).set({ sichtbar: true }).where(eq(stoffThema.id, th.id));
      await themaInfoSetzen(t.themaId, { besitzerId: null, stufe: b.stufe, wofuer: b.wofuer });
    } else if (b.wofuer) {
      await themaInfoSetzen(t.themaId, { wofuer: b.wofuer });
    }
  }
  if (b.pruefungId) {
    const [p] = await db.select().from(pruefung).where(eq(pruefung.id, b.pruefungId));
    if (p && p.fach === b.fach) {
      const slugs = plan.themen.map((t) => t.themaId.split("/")[1]);
      await db.update(pruefung).set({ themen: [...new Set([...p.themen, ...slugs])] }).where(eq(pruefung.id, p.id));
    }
  }
  await db.update(stoffBau).set({ status: "uebernommen" }).where(eq(stoffBau.id, id));
  await db.update(kiAuftrag).set({ status: "uebernommen" }).where(inArray(kiAuftrag.id, plan.themen.flatMap((t) => t.seiten.map((s) => s.auftragId ?? 0))));
  await protokollieren("info", "stoff", `Stoff-Bau #${id} übernommen: ${seitenIds.length} Seiten in ${b.fach}${b.stufe ? `, Stufe ${b.stufe}` : ""}`, { id: ich.id, name: ich.benutzername });
  return { ok: true as const, text: `Übernommen – ${seitenIds.length} ${seitenIds.length === 1 ? "Seite ist" : "Seiten sind"} jetzt für die Schüler da.` };
}

/** Verwerfen: gebaute Seiten und neue Themen wieder löschen */
export async function stoffBauVerwerfen(ich: AktuellerNutzer, id: number) {
  const b = await bauLesen(id, ich.id);
  const plan = b?.plan as Plan | null;
  if (!b || b.status === "uebernommen" || b.status === "verworfen") return { ok: false as const, text: "Schon erledigt." };
  if (b.status === "plant" || b.status === "baut") return { ok: false as const, text: "Läuft noch – bitte warten, bis es fertig ist." };
  for (const t of plan?.themen ?? []) {
    for (const s of t.seiten) if (s.seiteId) await seiteLoeschen(s.seiteId);
    if (t.neu) {
      const [fach, slug] = t.themaId.split("/");
      const th = await dbThemaLesen(fach, slug);
      if (th) await dbThemaLoeschen(th);
    }
  }
  await db.update(stoffBau).set({ status: "verworfen" }).where(eq(stoffBau.id, id));
  return { ok: true as const, text: "Verworfen." };
}
