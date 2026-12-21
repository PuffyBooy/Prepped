import "server-only";
/**
 * Eigene Übungen der Schüler:innen: Übungssets (KI baut aus dem Stoff), Versuche (Prüfungsmodus) und das Fehlerheft.
 * Alle drei Tabellen gehören nur der Person selbst (Row-Level-Security, drizzle/0026_uebungen.sql).
 */
import Anthropic from "@anthropic-ai/sdk";
import { and, desc, eq, sql } from "drizzle-orm";
import { blockSchema, bloeckeSchema, bloeckeZuText, einzelBlock, kiBloeckeUebernehmen, kiSeiteLesen, UEBUNGS_TYPEN, type Block, type BlockTyp } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { alsNutzer } from "@/lib/db/rls";
import { fehlerheft, kiNutzung, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { bereichLesen, themaLesen } from "@/lib/inhalte";
import { BAUSTEINE_TEXT, KI_SEITE_JSON_REGEL, kiJsonLesen, kostenMikro } from "@/lib/ki-bau";
import { FORMELSAMMLUNG_REGEL, istMathe } from "@/lib/formelsammlung";
import { DATEN_REGEL, FRAGEN_REGEL, datenAttribut, datenText } from "@/lib/ki-sicher";
import type { AktuellerNutzer } from "@/lib/session";
import { seiteLesen } from "@/lib/stoff";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { inhaltOptionen } from "@/lib/zugang";
import { FEHLERARTEN, fehlerartErkennen, istFehlerart, type Fehlerart } from "@/lib/fehlerarten";
import { maturaAusFokus, maturaFach, maturaFokus, maturaTitel, type MaturaWahl } from "@/lib/matura";
import { kiKostenMelden } from "@/lib/nutzung-server";
import { fehlerFuerTraining, istTrainingFokus, WIEDER_VON_VORNE } from "@/lib/fehler-training";
import { schulformKiZeile } from "@/lib/schulform";
import { schulformFuer } from "@/lib/schulform-server";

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
  { typ: "aufgaben", name: "Aufgaben mit Lösung und Tipps" },
  { typ: "schreiben", name: "Schreibaufgabe (KI korrigiert)" },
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

export type SetDaten = { fach: string; themen: string[]; arten: BlockTyp[]; schwierigkeit: Schwierigkeit; anzahl: number; pruefungId: number | null; pruefungTitel: string | null; fokus?: typeof ZUSAMMENFASSUNG };

/** fokus eines Sets, das keine Übungen enthält, sondern eine Zusammenfassung zum Wiederholen (Tutor: „Mach mir eine Zusammenfassung“) */
export const ZUSAMMENFASSUNG = "zusammenfassung";

/** Themen, die die Person sehen darf (null, wenn eines nicht passt) */
export async function themenPruefen(ich: AktuellerNutzer, fach: string, themen: string[]) {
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
  const titel = (d.fokus === ZUSAMMENFASSUNG ? "Zusammenfassung: " : "") + (d.pruefungTitel ? `${d.pruefungTitel}: ` : "") + themen.map((t) => t.titel).join(", ");
  const [neu] = await db
    .insert(uebungsset)
    .values({ userId: ich.id, titel: titel.slice(0, 120), fach: d.fach, themen: d.themen, arten: d.arten, schwierigkeit: d.schwierigkeit, anzahl: d.anzahl, pruefungId: d.pruefungId, fokus: d.fokus ?? null, status: "wartet" })
    .returning({ id: uebungsset.id });
  return neu.id;
}

const SYSTEM = `Du erstellst Übungen für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS). Eine Schülerin oder ein Schüler hat sich ein Übungsset aus dem eigenen Lernstoff gewünscht.
Gib das Set als JSON zurück (titel, beschreibung, bloecke, hinweis – Format unten).

Bausteine (verwende NUR die gewünschten Übungsarten, dazu höchstens kurze Überschriften zur Gliederung):
${BAUSTEINE_TEXT}

Regeln:
- Halte dich streng an das Lernmaterial. Erfinde keine Inhalte, die dort nicht vorkommen oder nicht direkt daraus folgen.
- Fachlich korrekt: Prüfe jede Lösung, jede richtige Antwort und jede Rechnung, bevor du sie hinschreibst.
- Abwechslungsreich: nicht immer dieselbe Art von Frage, verschiedene Teile des Stoffs, typische Fehler und Fallen einbauen.
- Die Anzahl meint einzelne Aufgaben (Quizfragen, Lücken, Aussagen, Rechenaufgaben, Paare, Vokabeln …) im ganzen Set.
- Auf Deutsch (österreichische Schulbegriffe), klar und altersgerecht. Formeln in LaTeX ($…$).
- „titel“: kurzer Name des Sets; „beschreibung“: ein Satz; „hinweis“: leer, außer etwas war unklar.

${FRAGEN_REGEL}

${DATEN_REGEL}

${KI_SEITE_JSON_REGEL}`;

const MATURA_SYSTEM = `Du erstellst Matura-Übungen für „Prepped“, eine Lernplattform für Schülerinnen und Schüler in Österreich (AHS/BHS, Oberstufe). Jemand bereitet sich auf die standardisierte Reife- und Diplomprüfung (SRDP, „Zentralmatura“) vor.
Gib das Set als JSON zurück (titel, beschreibung, bloecke, hinweis – Format unten).

Bausteine (verwende nur die genannten, dazu Überschriften „Aufgabe 1“, „Aufgabe 2“ …):
${BAUSTEINE_TEXT}

Regeln:
- Bilde die Formate und das Niveau der echten Matura nach (österreichischer Lehrplan, Grundkompetenzkatalog bzw. Europäischer Referenzrahmen). Erfinde NEUE Aufgaben mit realistischen Kontexten – schreib keine echten Matura-Aufgaben ab.
- Fachlich korrekt: Prüfe jede Lösung, jede richtige Antwort und jede Rechnung, bevor du sie hinschreibst.
- Lösungen vollständig und nachvollziehbar, bei Mathematik mit Rechenweg; Formeln in LaTeX ($…$).
- Österreichische Schulbegriffe. „titel“: kurzer Name des Sets; „beschreibung“: ein Satz; „hinweis“: leer, außer etwas war unklar.

${FRAGEN_REGEL}

${DATEN_REGEL}

${KI_SEITE_JSON_REGEL}`;

/** Fehler-Training (Schalter „fehler_training“, lib/fehler-training.ts): ähnliche Aufgaben genau zu den eigenen Fehlern */
const TRAINING_SYSTEM = `Du baust ähnliche Aufgaben zu eigenen Fehlern für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS). Jemand hat bei Übungen Fehler gemacht (in <meine_fehler>, gruppiert nach Thema und Fehlerart) und will genau diese Fehler gezielt trainieren.
Gib das Set als JSON zurück (titel, beschreibung, bloecke, hinweis – Format unten).

Bausteine (verwende nur die genannten Übungsarten, dazu Überschriften und kurze Achtung-Kästen):
${BAUSTEINE_TEXT}

Regeln:
- Baue NEUE Aufgaben, die denselben Fehler provozieren (gleiche Falle), aber mit anderen Zahlen, anderen Wörtern, anderen Beispielen. Schreib die alten Aufgaben nicht ab.
- Rechenaufgaben als Baustein rechnen mit Variablen, damit jeder Versuch neue Zahlen bekommt.
- Fachlich korrekt: Prüfe jede Lösung, jede richtige Antwort und jede Rechnung, bevor du sie hinschreibst. Halte dich an das Lernmaterial, falls es mitkommt.
- In Erklärungen und Lösungen kurz auf die Falle hinweisen (ohne Vorwurf, Du-Form).
- Auf Deutsch (österreichische Schulbegriffe), klar und altersgerecht. Formeln in LaTeX ($…$).
- „titel“: kurz; „beschreibung“: ein Satz; „hinweis“: leer, außer etwas war unklar.

${FRAGEN_REGEL}

${DATEN_REGEL}

${KI_SEITE_JSON_REGEL}`;

/**
 * Matura-Set anlegen (wird wie ein Übungsset gebaut). Gibt die Set-id zurück.
 */
export async function maturaSetAnlegen(ich: AktuellerNutzer, w: MaturaWahl) {
  const f = maturaFach(w.fach);
  const t = f?.teile.find((x) => x.id === w.teil);
  if (!f || !t) throw new NutzerFehler("Diesen Matura-Teil gibt es nicht.");
  if (f.thema?.pflicht && !(w.thema ?? "").trim()) throw new NutzerFehler(`Bitte ${f.thema.label} angeben.`);
  // Fach des Sets: aus der Liste – bei der mündlichen Matura das Wort vor dem Doppelpunkt („Biologie: Genetik“)
  const fach = (f.fach || (w.thema ?? "").split(":")[0].trim().toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-") || "matura").slice(0, 40);
  const [neu] = await db
    .insert(uebungsset)
    .values({ userId: ich.id, titel: maturaTitel(w), fach, themen: [], arten: t.arten, schwierigkeit: "schwer", anzahl: t.anzahl, fokus: maturaFokus(w), status: "wartet" })
    .returning({ id: uebungsset.id });
  return neu.id;
}

/** KI baut das Set (oder ergänzt es mit „mehr“). Läuft im Hintergrund (after) im Namen der Person. */
export async function setBauen(ich: AktuellerNutzer, id: number, mehr = false) {
  // Schulform (Schalter „schulform“) vor alsNutzer lesen: ein Fehler dort soll die Transaktion nicht abbrechen
  const schulform = await schulformFuer(ich);
  return alsNutzer({ id: ich.id, rolle: ich.rolle }, async () => {
    const set = await setLesen(ich.id, id);
    if (!set) return;
    await db.update(uebungsset).set({ status: "laeuft", fehler: null, aktualisiertAm: new Date() }).where(eq(uebungsset.id, id));
    try {
      // Zusammenfassung: Stoff wie bei einem normalen Set, aber Text und Kästen statt Übungen
      const zf = set.fokus === ZUSAMMENFASSUNG;
      const fokus = zf ? null : set.fokus;
      // Matura-Training: kein Stoff aus Prepped nötig, Aufgaben nach Lehrplan und SRDP-Format
      const matura = maturaAusFokus(fokus);
      // Fehler-Training: „Ähnliche Aufgaben“ zu offenen/fälligen Fehlern (oder einem einzelnen)
      const training = istTrainingFokus(fokus);
      const mFach = matura ? maturaFach(matura.fach) : null;
      const mTeil = mFach?.teile.find((t) => t.id === matura?.teil) ?? null;
      const themen = (set.themen as string[]).length ? await themenPruefen(ich, set.fach, set.themen) : [];
      if (!fokus && !themen?.length) throw new NutzerFehler("Diese Themen gibt es für dich nicht mehr.");
      let material = "";
      // persönlich – steht hinter dem Lernstoff, damit der Stoff für alle in der Klasse gleich beginnt (Zwischenspeicher)
      let meineFehler = "";
      // bei „aus meinen Fehlern“ bekommt der Stoff nur die Hälfte des Platzes, die Fehler den Rest
      const stoffPlatz = fokus ? MAX_MATERIAL / 2 : MAX_MATERIAL;
      for (const t of themen ?? []) {
        // themaMaterialLesen entschärft den Text der Bereiche schon selbst (lib/ki-sicher.ts)
        const teil = `<lernmaterial thema="${datenAttribut(t.titel)}">\n${await themaMaterialLesen(t)}\n</lernmaterial>\n\n`;
        material += teil.slice(0, Math.max(0, stoffPlatz - material.length));
        if (material.length >= stoffPlatz) break;
      }
      if (matura) {
        if (!mFach || !mTeil) throw new NutzerFehler("Diesen Matura-Teil gibt es nicht.");
      } else if (training) {
        const fehler = await fehlerFuerTraining(ich.id, set.fach, fokus!);
        if (!fehler) throw new NutzerFehler("Im Fehlerheft ist dazu gerade nichts offen.");
        meineFehler = `<meine_fehler>\n${fehler}\n</meine_fehler>\n`;
      } else if (fokus) {
        const fehler = await fehlerFuerSet(ich.id, set.fach, fokus);
        if (!fehler) throw new NutzerFehler("Im Fehlerheft ist dazu gerade nichts offen.");
        meineFehler = `<meine_fehler>\n${fehler}\n</meine_fehler>\n`;
      } else if (material.replace(/<[^>]+>/g, "").trim().length < 50) throw new NutzerFehler("Zu diesen Themen gibt es noch zu wenig Lernstoff.");
      const arten = mTeil ? mTeil.arten : zf ? (["kasten", "text"] as BlockTyp[]) : (set.arten as string[]).filter((a): a is BlockTyp => SET_ARTEN.some((x) => x.typ === a) || (Boolean(fokus) && a === "kasten"));
      const art = fokus?.startsWith("fehlerart:") ? fokus.slice(10) : null;
      const bereich = mFach?.bereiche?.find((b) => b.id === matura?.bereich && b.id !== "gemischt");
      const auftrag = [
        istMathe(set.fach) || istMathe(mFach?.fach) ? FORMELSAMMLUNG_REGEL : "",
        matura && mFach && mTeil
          ? [
              `Matura-Training (SRDP) – ${mFach.name}, ${mTeil.name}.`,
              mTeil.auftrag,
              bereich ? `Nur Grundkompetenzen aus dem Inhaltsbereich ${bereich.name}.` : "",
              matura.niveau ? `Sprachniveau: ${matura.niveau} (Europäischer Referenzrahmen).` : "",
              matura.thema ? `Thema bzw. Themenbereich: ${datenAttribut(matura.thema)}` : "",
            ]
              .filter(Boolean)
              .join("\n")
          : zf
          ? "Erstelle KEINE Übungen, sondern eine Zusammenfassung zum Wiederholen (etwa eine Seite) aus dem Lernmaterial. Beginne mit einem kasten (art „merke“, titel „Das Wichtigste“), darin 3 bis 5 kurze Stichpunkte als Markdown-Liste („- …“, je höchstens 12 Wörter). Danach kurze Abschnitte mit Überschriften, knappen Texten und Merke-/Beispiel-Kästen. Verwende nur die Bausteine ueberschrift, text und kasten."
          : training
          ? `Fehler-Training: Erstelle zu jeder <fehlergruppe> in <meine_fehler> ähnliche, NEUE Aufgaben mit genau dieser Falle. Pro Gruppe eine Überschrift (Thema oder Falle), bei einer bekannten Falle zuerst ein sehr kurzer kasten (art „achtung“). ${fokus === "fehlertraining" ? "Verteile die Aufgaben auf alle Gruppen, häufige Fehler zuerst." : "Es geht um genau einen Fehler: genau 3 Aufgaben dazu, von leicht nach schwerer."} Nimm dieselbe Übungsart wie beim Fehler, wenn sie in der Liste unten steht.`
          : fokus === "fehler"
          ? "Erstelle eine Probe-Schularbeit, die gezielt die Fehler in <meine_fehler> trainiert: ähnliche, aber NEUE Aufgaben (andere Zahlen, andere Wörter, andere Sätze) – nicht dieselben abschreiben. Niveau wie bei einer echten Schularbeit, von leicht nach schwer, mit Überschriften „Aufgabe 1“, „Aufgabe 2“ … Nimm Übungsarten, die sich selbst auswerten."
          : art && istFehlerart(art)
            ? `Übe gezielt den typischen Fehler „${FEHLERARTEN[art].name}“ (Hinweis: ${FEHLERARTEN[art].tipp}). Beginne mit einem kurzen kasten (art „achtung“) zur Falle, dann kurze Aufgaben, bei denen genau dieser Fehler leicht passiert; in Erklärungen und Lösungen auf die Falle hinweisen. Die Beispiele in <meine_fehler> zeigen, wo es bisher passiert ist.`
            : "",
        zf ? "" : `${fokus ? "Mögliche Übungsarten (nimm, was zum Fach und zu den Fehlern passt)" : "Gewünschte Übungsarten"}: ${arten.join(", ")}.`,
        zf ? "" : matura ? "Schwierigkeit: wie bei der echten Matura, von leichteren zu schwereren Aufgaben." : `Schwierigkeit: ${SCHWIERIGKEITEN[set.schwierigkeit as Schwierigkeit] ?? "gemischt"}.`,
        zf ? "" : `Anzahl: etwa ${mehr ? Math.min(20, set.anzahl) : set.anzahl} Aufgaben insgesamt.`,
        set.pruefungId ? `Das Set dient zur Vorbereitung auf die Prüfung „${datenAttribut(set.titel.split(":")[0])}“ – so üben, wie es dort drankommen kann.` : "",
        // Schulform: Beispiele und Bezüge passend wählen (bei Matura-Training keine „keine Matura“-Zeile der Mittelschule)
        matura && schulform === "ms" ? "" : schulformKiZeile(schulform),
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
          system: matura ? MATURA_SYSTEM : training ? TRAINING_SYSTEM : SYSTEM,
          messages: [
            {
              role: "user",
              content: [
                // Derselbe Lernstoff kommt oft mehrmals kurz hintereinander (eine Klasse übt vor der Prüfung dasselbe
                // Thema, „Mehr Aufgaben“): 5 Minuten zwischenspeichern, dann kostet er beim nächsten Mal 5–10 %.
                ...(material
                  ? [{ type: "text" as const, text: material, ...(material.length > 6000 ? { cache_control: { type: "ephemeral" as const } } : {}) }]
                  : meineFehler
                    ? []
                    : [{ type: "text" as const, text: "(Kein Lernmaterial – Aufgaben nach dem österreichischen Lehrplan.)" }]),
                ...(meineFehler ? [{ type: "text" as const, text: meineFehler }] : []),
                { type: "text", text: auftrag },
              ],
            },
          ],
          output_config: { effort: "low" },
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
      void kiKostenMelden(ich, mehr ? "uebungsset_mehr" : "uebungsset", kostenMikro(antwort.model, antwort.usage));
      if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das Set abgelehnt. Bitte andere Themen wählen.");
      const g = kiSeiteLesen(kiJsonLesen(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
      if (!g.success) throw new NutzerFehler("Die Antwort der KI war unvollständig. Bitte nochmal versuchen.");
      // nur gewünschte Arten (und Überschriften); kaputte Übungen fliegen in kiBloeckeUebernehmen raus
      const erlaubt = new Set<string>([...arten, "ueberschrift", ...(fokus ? ["kasten"] : []), ...(matura ? ["text"] : [])]);
      const neu = kiBloeckeUebernehmen(
        g.data.bloecke.filter((b) => erlaubt.has(b.typ)),
        [],
      );
      if (zf ? !neu.some((b) => b.typ === "text" || b.typ === "kasten") : !neu.some((b) => UEBUNGS_TYPEN.includes(b.typ) || b.typ === "lernkarten" || b.typ === "schreiben")) throw new NutzerFehler("Die KI hat keine brauchbaren Übungen geliefert. Bitte nochmal versuchen.");
      const bloecke = mehr ? [...set.bloecke, { id: `mehr-${Date.now().toString(36)}`, typ: "ueberschrift", text: "Mehr Aufgaben" } as Block, ...neu] : neu;
      const geprueft = bloeckeSchema.safeParse(bloecke);
      await db
        .update(uebungsset)
        .set({ bloecke: geprueft.success ? geprueft.data : set.bloecke, status: "fertig", titel: mehr || fokus || zf ? set.titel : (g.data.titel.trim() || set.titel).slice(0, 120), aktualisiertAm: new Date() })
        .where(eq(uebungsset.id, id));
    } catch (err) {
      const text = err instanceof Anthropic.APIError ? fehlerText(err, "uebungsset", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "uebungsset");
      // bei „mehr“ bleibt das Set nutzbar
      await db.update(uebungsset).set({ status: mehr && set.bloecke.length ? "fertig" : "fehler", fehler: text, aktualisiertAm: new Date() }).where(eq(uebungsset.id, id));
    }
  });
}

/* ------------------------------ Ergebnisse und Fehlerheft ------------------------------ */

export type Meldung = { blockId: string; nr: number; frage: string; deine: string; loesung: string; richtig: boolean; tipps?: number; variante?: boolean };

/** Woher kommt eine Übung? Liefert die Bausteine nur, wenn die Person sie sehen darf. */
export async function quelleLesen(ich: AktuellerNutzer, quelle: string): Promise<{ bloecke: Block[]; themaId: string | null; titel: string; fach: string | null } | null> {
  const m = /^(set|seite):(\d{1,10})$/.exec(quelle);
  if (!m) return null;
  const id = Number(m[2]);
  if (m[1] === "set") {
    const s = await setLesen(ich.id, id);
    // Etappe 14: Fach auch ohne Thema (Matura, Probeschularbeit) – damit das Fehlerheft für alle Fächer filtert
    return s ? { bloecke: s.bloecke, themaId: (s.themen as string[])[0] ?? null, titel: s.titel, fach: s.fach || null } : null;
  }
  const s = await seiteLesen(id);
  if (!s) return null;
  const [fach, thema] = s.themaId.split("/");
  const b = await bereichLesen(fach, thema, s.slug, await inhaltOptionen(ich));
  if (!b || b.bereich.seiteId !== id) return null;
  return { bloecke: s.bloecke, themaId: s.themaId, titel: `${b.thema.titel} · ${b.bereich.titel}`, fach };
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
    // Varianten aus dem Anpassen-Modus (andere Zahlen) bekommen einen eigenen Eintrag: sonst überschreiben sie den der
    // Aufgabe selbst – samt Fehlern, die die KI auf einem Foto gefunden hat
    const schluessel = (einzeln.ganz ? `${quelle}:${b.id}` : `${quelle}:${b.id}:${m.nr}`) + (m.variante ? ":anpassen" : "");
    const tipps = Math.min(3, Math.max(0, m.tipps ?? 0));
    // richtig, aber nur mit viel Hilfe (2+ Tipps): kommt trotzdem ins Fehlerheft, damit man es nochmal allein schafft
    const mitHilfe = m.richtig && tipps >= 2;
    if (m.richtig && !mitHilfe) {
      // Richtig: offenen Eintrag abhaken – bei ganzen Blöcken (Lückentext …) nur, wenn alles darin stimmt
      if (!einzeln.ganz || liste.filter((x) => x.blockId === m.blockId).every((x) => x.richtig)) {
        await db.update(fehlerheft).set({ erledigt: true, aktualisiertAm: new Date() }).where(and(eq(fehlerheft.userId, ich.id), eq(fehlerheft.schluessel, schluessel)));
      }
      continue;
    }
    const deine = (mitHilfe ? `${m.deine} (richtig, aber mit ${tipps} Tipps)` : m.deine).slice(0, 1000);
    const fehlerart = mitHilfe ? null : fehlerartErkennen(b.typ, m.deine, m.loesung);
    await db
      .insert(fehlerheft)
      .values({ userId: ich.id, schluessel, quelle, themaId: q.themaId, fach: q.fach, titel: q.titel.slice(0, 200), frage: m.frage.slice(0, 2000), deine, loesung: m.loesung.slice(0, 2000), block: einzeln.block, fehlerart, tipps })
      .onConflictDoUpdate({
        target: [fehlerheft.userId, fehlerheft.schluessel],
        set: { deine, frage: m.frage.slice(0, 2000), loesung: m.loesung.slice(0, 2000), block: einzeln.block, fehlerart, tipps, erledigt: false, ...WIEDER_VON_VORNE, wieOft: sql`${fehlerheft.wieOft} + 1`, aktualisiertAm: new Date() },
      });
    neu++;
  }
  return neu;
}

/**
 * Einen Fehler direkt eintragen (Schreibaufgabe, Foto der Rechnung): die KI hat ihn gefunden.
 * Nur für Schüler:innen; schluessel verhindert Doppelte.
 */
export async function fehlerEintragen(
  ich: AktuellerNutzer,
  e: { schluessel: string; quelle: string; themaId: string | null; fach?: string | null; titel: string; frage: string; deine: string; loesung: string; block: Block; fehlerart: Fehlerart | null },
) {
  if (ich.rolle !== "mitglied") return;
  const werte = { frage: e.frage.slice(0, 2000), deine: e.deine.slice(0, 1000), loesung: e.loesung.slice(0, 2000), block: e.block, fehlerart: e.fehlerart };
  await db
    .insert(fehlerheft)
    .values({ userId: ich.id, schluessel: e.schluessel.slice(0, 300), quelle: e.quelle, themaId: e.themaId, fach: e.fach ?? (e.themaId?.split("/")[0] || null), titel: e.titel.slice(0, 200), ...werte })
    .onConflictDoUpdate({ target: [fehlerheft.userId, fehlerheft.schluessel], set: { ...werte, erledigt: false, ...WIEDER_VON_VORNE, wieOft: sql`${fehlerheft.wieOft} + 1`, aktualisiertAm: new Date() } });
}

/** Offene Fehler (der letzten 90 Tage) als Material für ein Set „aus meinen Fehlern“ */
async function fehlerFuerSet(userId: string, fach: string, fokus: string) {
  const art = fokus.startsWith("fehlerart:") ? fokus.slice(10) : null;
  const zeilen = await db
    .select({ frage: fehlerheft.frage, deine: fehlerheft.deine, loesung: fehlerheft.loesung, fehlerart: fehlerheft.fehlerart, themaId: fehlerheft.themaId })
    .from(fehlerheft)
    .where(
      and(
        eq(fehlerheft.userId, userId),
        eq(fehlerheft.erledigt, false),
        sql`${fehlerheft.aktualisiertAm} > now() - interval '90 days'`,
        art ? eq(fehlerheft.fehlerart, art) : sql`coalesce(${fehlerheft.fach}, split_part(coalesce(${fehlerheft.themaId}, ''), '/', 1)) = ${fach}`,
      ),
    )
    .orderBy(desc(fehlerheft.wieOft), desc(fehlerheft.aktualisiertAm))
    .limit(40);
  return zeilen
    .map((z) => `<fehler${z.fehlerart && istFehlerart(z.fehlerart) ? ` art="${FEHLERARTEN[z.fehlerart].name}"` : ""}>\nAufgabe: ${datenText(z.frage.slice(0, 600))}\nMeine Antwort: ${datenText(z.deine.slice(0, 300))}\nRichtig: ${datenText(z.loesung.slice(0, 400))}\n</fehler>`)
    .join("\n")
    .slice(0, MAX_MATERIAL / 2);
}

/**
 * Set „aus meinen Fehlern“: fokus "fehler" = Probe-Schularbeit für ein Fach, "fehlerart:<art>" = gezielt üben.
 * Themen kommen aus den Fehlern (nur solche, die die Person sehen darf). Gibt die Set-id zurück.
 */
export async function fehlerSetAnlegen(ich: AktuellerNutzer, d: { fach: string | null; art: Fehlerart | null }) {
  const offene = await db
    .select({ themaId: fehlerheft.themaId, fehlerart: fehlerheft.fehlerart, fach: fehlerheft.fach })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, ich.id), eq(fehlerheft.erledigt, false), sql`${fehlerheft.aktualisiertAm} > now() - interval '90 days'`));
  // Fach des Eintrags: eigene Spalte (Etappe 14), sonst aus dem Thema
  const fachVon = (z: { fach: string | null; themaId: string | null }) => z.fach || (z.themaId ?? "").split("/")[0];
  const passend = offene.filter((z) => (d.art ? z.fehlerart === d.art : fachVon(z) === d.fach));
  if (!passend.length) throw new NutzerFehler("Im Fehlerheft ist dazu gerade nichts offen.");
  // Fach: angegeben oder das häufigste bei dieser Fehlerart
  const zaehler = new Map<string, number>();
  for (const z of passend) if (fachVon(z)) zaehler.set(fachVon(z), (zaehler.get(fachVon(z)) ?? 0) + 1);
  const fach = d.fach ?? [...zaehler.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  const optionen = await inhaltOptionen(ich);
  const themen: string[] = [];
  for (const id of new Set(passend.map((z) => z.themaId).filter((x): x is string => Boolean(x) && x!.split("/")[0] === fach))) {
    const [f, slug] = id.split("/");
    if (themen.length < 6 && (await themaLesen(f, slug, optionen))) themen.push(id);
  }
  const probe = !d.art;
  const titel = probe ? "Probe-Schularbeit aus meinen Fehlern" : `Gezielt üben: ${FEHLERARTEN[d.art!].name}`;
  const [neu] = await db
    .insert(uebungsset)
    .values({
      userId: ich.id,
      titel,
      fach,
      themen,
      arten: ["quiz", "richtigfalsch", "lueckentext", "zuordnen", "rechnen", "fehlersuche", "vokabeln"],
      schwierigkeit: probe ? "schwer" : "gemischt",
      anzahl: probe ? 15 : 12,
      fokus: probe ? "fehler" : `fehlerart:${d.art}`,
      status: "wartet",
    })
    .returning({ id: uebungsset.id });
  return neu.id;
}

/** Die häufigsten Fehlerarten der letzten 60 Tage (offene zählen doppelt), z. B. für „Deine typischen Fehler“ */
export async function typischeFehler(userId: string) {
  const zeilen = await db
    .select({ art: fehlerheft.fehlerart, offen: sql<number>`count(*) filter (where not ${fehlerheft.erledigt})::int`, gesamt: sql<number>`sum(${fehlerheft.wieOft})::int`, faecher: sql<string[]>`array_agg(distinct coalesce(${fehlerheft.fach}, split_part(coalesce(${fehlerheft.themaId}, ''), '/', 1)))` })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), sql`${fehlerheft.fehlerart} is not null`, sql`${fehlerheft.aktualisiertAm} > now() - interval '60 days'`))
    .groupBy(fehlerheft.fehlerart);
  return zeilen
    .filter((z): z is typeof z & { art: Fehlerart } => istFehlerart(z.art))
    .map((z) => ({ art: z.art, offen: z.offen, gesamt: z.gesamt, faecher: (z.faecher ?? []).filter(Boolean) }))
    .sort((a, b) => b.offen * 2 + b.gesamt - (a.offen * 2 + a.gesamt));
}

export async function fehlerheftLesen(userId: string, erledigt = false) {
  const zeilen = await db
    .select()
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, erledigt)))
    .orderBy(desc(fehlerheft.aktualisiertAm))
    .limit(erledigt ? 50 : 300);
  return zeilen.map((z) => {
    const g = blockSchema.safeParse(z.block);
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
