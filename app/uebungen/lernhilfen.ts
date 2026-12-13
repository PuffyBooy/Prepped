"use server";
/**
 * KI-Lernhilfen bei Übungen:
 * - Foto der eigenen Rechnung prüfen: Die KI sucht den ersten Fehler und gibt einen Hinweis – nicht die Lösung.
 *   Das Foto wird nicht gespeichert, es geht nur für diese eine Antwort an die KI.
 * - Schreibaufgabe korrigieren: Punkte je Kriterium, markierte Fehler, verbesserte Fassung. Der Text wird gespeichert,
 *   damit die Lehrkraft der Lernseite ihn sieht (lib/schreiben.ts).
 * Beides zählt als eine Tutor-Frage (Tageslimit) und braucht die KI-Einwilligung wie der Tutor.
 * Die Aufgabe selbst nimmt der Server aus der Quelle (Lernseite oder Übungsset), nicht vom Browser.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { zufallsGenerator, type Block } from "@/lib/bloecke";
import { db } from "@/lib/db";
import { schreibversuch } from "@/lib/db/schema";
import { fileInhaltPasst } from "@/lib/dateipruefung";
import { pruefeFormular, pruefeText, pruefeZahl } from "@/lib/eingaben";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { FEHLERART_KEYS, fehlerartAusText } from "@/lib/fehlerarten";
import { KRISEN_REGEL_KURZ } from "@/lib/ki-krise";
import { DATEN_REGEL, datenText } from "@/lib/ki-sicher";
import { auswerten, einsetzen, zahlText, zufallsWerte } from "@/lib/rechnen";
import { demoSperre, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { fehlerEintragen, quelleLesen } from "@/lib/uebungen";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { plusGrund } from "@/lib/plaene";
import { kiSperrGrund } from "@/lib/eltern";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const MAX_BILD = 4 * 1024 * 1024;

/** Gemeinsame Vorprüfung: angemeldet, keine Demo, Einwilligung, KI eingerichtet, Bremse, Tagesfrage buchen */
async function kiVorbereiten(art: "rechnungFoto" | "textKorrektur", themaId: string) {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { fehler: demo } as const;
  if (ich.ansichtVon) return { fehler: "Beim „Als Nutzer ansehen“ geht das nicht." } as const;
  // Etappe 3: KI-Lernhilfen (Foto der Rechnung prüfen, Text korrigieren) gehören zu „Eigene Übungen mit KI“ (Plus)
  const plus = await plusGrund(ich, "ki_uebungen");
  if (plus) return { fehler: plus } as const;
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { fehler: eltern } as const;
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return { fehler: "Bitte stimme zuerst im Tutor dem Hinweis zur KI zu." } as const;
  const e = await tutorEinstellungenLesen();
  if (!e.apiKeyVorhanden) return { fehler: "Die KI ist noch nicht eingerichtet." } as const;
  const warten = bremse(art, ich.id);
  if (warten) return { fehler: warteText(warten) } as const;
  const buchung = await frageBuchen(ich.id, themaId);
  if (!buchung.erlaubt) return { fehler: `Du hast heute schon alle ${buchung.limit} KI-Fragen gestellt. Morgen geht es weiter.` } as const;
  return { ich, e, buchungId: buchung.id } as const;
}

/** Block aus der Quelle (Lernseite/Set), wenn die Person sie sehen darf */
async function blockAusQuelle(ich: AktuellerNutzer, quelle: string, blockId: string) {
  const q = await quelleLesen(ich, quelle);
  const b = q?.bloecke.find((x) => x.id === blockId);
  return q && b ? { q, b } : null;
}

const kurzHash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 12);

/* ------------------------------ Foto der Rechnung ------------------------------ */

const fotoSchema = z.object({
  /** richtig = alles stimmt; fehler = es gibt einen Fehler; unlesbar; andere_aufgabe = passt nicht zur Angabe */
  status: z.enum(["richtig", "fehler", "unlesbar", "andere_aufgabe"]),
  /** wo der erste Fehler steckt (kurz zitiert oder beschrieben), sonst leer */
  stelle: z.string(),
  /** 1–3 Sätze: Hinweis, wie man den Fehler selbst findet – ohne die Lösung */
  hinweis: z.string(),
  fehlerart: z.enum(["keine", ...FEHLERART_KEYS] as [string, ...string[]]),
});

const FOTO_SYSTEM = `Du bist eine geduldige Mathematik-Lehrkraft (Österreich, AHS/BHS). Eine Schülerin oder ein Schüler hat die eigene, handschriftliche Rechnung zu einer Aufgabe fotografiert.
Du bekommst die Angabe, die richtige Lösung (nur für dich!) und das Foto.
- Lies die Rechnung Schritt für Schritt und finde den ERSTEN Fehler (Rechenfehler, Vorzeichen, falsche Formel, Klammern, Einheiten, Abschreibfehler …).
- status: „richtig“, wenn Rechenweg und Ergebnis stimmen; „fehler“, wenn etwas falsch ist; „unlesbar“, wenn man es nicht lesen kann; „andere_aufgabe“, wenn das Foto nicht zur Angabe passt.
- stelle: wo der Fehler steckt (z. B. „in der 3. Zeile: 3·(x−2) = 3x−2“), sonst leer.
- hinweis: 1–3 kurze Sätze auf Deutsch, direkt an die Person („Du …“). Gib einen HINWEIS, mit dem sie den Fehler selbst findet. Verrate NIE das richtige Endergebnis und rechne nicht vor. Bei „richtig“: kurz loben, was gut war.
- fehlerart: die passende Art des Fehlers aus der Liste, sonst „keine“.
Formeln in LaTeX ($…$).

${DATEN_REGEL}`;

export type FotoErgebnis = { ok: boolean; text: string; status?: "richtig" | "fehler" | "unlesbar" | "andere_aufgabe"; stelle?: string };

/** Foto der eigenen Rechnung zu einer Aufgabe (Baustein „rechnen“ oder „aufgaben“) prüfen lassen */
export async function rechnungPruefen(f: FormData): Promise<FotoErgebnis> {
  await funktionPflicht("ki_tutor");
  pruefeFormular(f);
  const quelle = pruefeText(f.get("quelle"), "quelle", 40);
  const blockId = pruefeText(f.get("blockId"), "blockId", 60);
  const nr = pruefeZahl(Number(f.get("nr")), "nr");
  // die Zufallszahlen, die die Person gesehen hat (werden am Server gegen die erlaubten Bereiche geprüft)
  let gesehen: Record<string, number> = {};
  try {
    const roh = JSON.parse(pruefeText(f.get("werte") ?? "{}", "werte", 500));
    if (roh && typeof roh === "object") gesehen = roh;
  } catch {}
  const bild = f.get("bild");
  if (!(bild instanceof Blob) || bild.size === 0) return { ok: false, text: "Bitte ein Foto aufnehmen oder wählen." };
  if (bild.size > MAX_BILD) return { ok: false, text: "Das Foto ist zu groß." };
  const typ = bild.type === "image/png" ? "png" : bild.type === "image/webp" ? "webp" : "jpg";
  if (!(await fileInhaltPasst(typ, bild))) return { ok: false, text: "Das ist kein Foto (JPG, PNG oder WebP)." };

  const v = await kiVorbereiten("rechnungFoto", "uebung/foto");
  if ("fehler" in v) return { ok: false, text: v.fehler ?? "Geht gerade nicht." };
  const { ich, e, buchungId } = v;
  try {
    const gefunden = await blockAusQuelle(ich, quelle, blockId);
    if (!gefunden) throw new Error("Aufgabe nicht gefunden");
    const { q, b } = gefunden;
    let angabe = "";
    let loesung = "";
    if (b.typ === "rechnen") {
      const a = b.aufgaben[nr];
      if (!a) throw new Error("Aufgabe nicht gefunden");
      // dieselben Zahlen wie im Browser – aber nur Werte im erlaubten Bereich der Variablen, sonst eigene
      const passt = a.variablen.every((v) => typeof gesehen[v.name] === "number" && Number.isFinite(gesehen[v.name]) && gesehen[v.name] >= v.min - 1e-9 && gesehen[v.name] <= v.max + 1e-9);
      const werte = passt ? Object.fromEntries(a.variablen.map((v) => [v.name, gesehen[v.name]])) : zufallsWerte(a.variablen, zufallsGenerator(`${b.id}:${nr}:0`));
      angabe = einsetzen(a.frage, werte, a.stellen);
      let erg = "?";
      try {
        erg = zahlText(auswerten(a.ergebnis, werte), a.stellen) + (a.einheit ? ` ${a.einheit}` : "");
      } catch {}
      loesung = `Ergebnis: ${erg}\n${einsetzen(a.loesung, werte, a.stellen)}`;
    } else if (b.typ === "aufgaben") {
      const a = b.aufgaben[nr];
      if (!a) throw new Error("Aufgabe nicht gefunden");
      angabe = a.frage;
      loesung = a.loesung;
    } else throw new Error("Falscher Baustein");

    const daten = Buffer.from(await bild.arrayBuffer()).toString("base64");
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 90_000 });
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 4000,
        system: FOTO_SYSTEM,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: typ === "png" ? "image/png" : typ === "webp" ? "image/webp" : "image/jpeg", data: daten } },
              { type: "text", text: `<angabe>\n${datenText(angabe)}\n</angabe>\n\n<richtige_loesung nur_fuer_dich="ja">\n${datenText(loesung)}\n</richtige_loesung>\n\nDas Foto zeigt meine Rechnung. Wo ist mein Fehler?` },
            ],
          },
        ],
        output_config: { effort: "medium", format: zodOutputFormat(fotoSchema) },
      })
      .finalMessage();
    await frageTokens(buchungId, r.usage);
    if (r.stop_reason === "refusal") return { ok: false, text: "Die KI konnte dieses Foto nicht prüfen." };
    const g = fotoSchema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success) throw new Error("Antwort der KI unvollständig");
    const d = g.data;
    if (d.status === "fehler") {
      const block = b.typ === "rechnen" ? ({ ...b, id: `${b.id}-${nr}`, titel: "", aufgaben: [b.aufgaben[nr]] } as Block) : ({ ...b, id: `${b.id}-${nr}`, titel: "", aufgaben: [b.aufgaben[nr]] } as Block);
      await fehlerEintragen(ich, {
        schluessel: `${quelle}:${b.id}:${nr}`,
        quelle,
        themaId: q.themaId,
        fach: q.fach,
        titel: q.titel,
        frage: angabe,
        deine: `📷 ${d.stelle || "Fehler in der Rechnung"}`.slice(0, 1000),
        loesung: loesung.split("\n")[0],
        block,
        fehlerart: d.fehlerart === "keine" ? null : fehlerartAusText(d.fehlerart),
      });
      revalidatePath("/uebungen/fehlerheft");
    }
    return { ok: true, status: d.status, stelle: d.stelle.slice(0, 500), text: d.hinweis.slice(0, 1500) };
  } catch (err) {
    await frageStornieren(buchungId);
    console.error("[rechnung-foto]", err);
    return { ok: false, text: "Die KI ist gerade nicht erreichbar. Versuch es später nochmal." };
  }
}

/* ------------------------------ Schreibaufgabe ------------------------------ */

const KORREKTUR_ARTEN = ["grammatik", "endungen", "artikel", "rechtschreibung", "akzente", "wortschatz", "satzbau", "zeichensetzung", "inhalt"] as const;

const korrekturSchema = z.object({
  kriterien: z.array(z.object({ name: z.string(), punkte: z.number().int(), kommentar: z.string() })),
  fehler: z.array(z.object({ original: z.string(), korrektur: z.string(), erklaerung: z.string(), art: z.enum(KORREKTUR_ARTEN) })),
  gesamteindruck: z.string(),
  verbessert: z.string(),
});
export type Korrektur = z.infer<typeof korrekturSchema> & { punkte: number; maxPunkte: number; woerter: number };

const KORREKTUR_SYSTEM = `Du bist eine erfahrene, freundliche Lehrkraft (Österreich, AHS/BHS) und korrigierst eine Schreibaufgabe einer Schülerin oder eines Schülers.
Du bekommst den Arbeitsauftrag, die Sprache, die gewünschte Länge, die Beurteilungskriterien und den Text.
- kriterien: für JEDES vorgegebene Kriterium (gleiche Namen, gleiche Reihenfolge) punkte 0–3 (0 = nicht erfüllt, 1 = ansatzweise, 2 = überwiegend, 3 = vollständig) und einen kurzen kommentar (1–2 Sätze, Deutsch): was gut ist, was fehlt. Bewerte dem Niveau der Schulstufe angemessen – nicht wie bei Muttersprachlern.
- fehler: die wichtigsten Fehler (höchstens 12), in der Reihenfolge im Text. original = die falsche Stelle wörtlich aus dem Text (kurz, nur die betroffenen Wörter), korrektur = die richtige Form in der Sprache des Textes, erklaerung = kurze Regel auf Deutsch (ein Satz), art = Art des Fehlers.
- gesamteindruck: 2–3 Sätze auf Deutsch, direkt an die Person („Du …“): zuerst was gelungen ist, dann der wichtigste nächste Schritt.
- verbessert: der ganze Text in verbesserter Fassung (gleicher Inhalt, eigene Formulierungen der Person möglichst erhalten).
Ist der Text sehr kurz, in der falschen Sprache oder passt er nicht zur Aufgabe, sag das im gesamteindruck und bewerte entsprechend.
- ${KRISEN_REGEL_KURZ} Das schreibst du dann in „gesamteindruck“.

${DATEN_REGEL}`;

export async function textKorrigieren(quelle: string, blockId: string, text: string): Promise<{ ok: boolean; text: string; korrektur?: Korrektur }> {
  await funktionPflicht("ki_tutor");
  quelle = pruefeText(quelle, "quelle", 40);
  blockId = pruefeText(blockId, "blockId", 60);
  text = pruefeText(text, "text", 12_000).trim();
  const woerter = text.split(/\s+/).filter(Boolean).length;
  if (woerter < 10) return { ok: false, text: "Schreib zuerst ein paar Sätze (mindestens 10 Wörter)." };

  const v = await kiVorbereiten("textKorrektur", "uebung/schreiben");
  if ("fehler" in v) return { ok: false, text: v.fehler ?? "Geht gerade nicht." };
  const { ich, e, buchungId } = v;
  try {
    const gefunden = await blockAusQuelle(ich, quelle, blockId);
    if (!gefunden || gefunden.b.typ !== "schreiben") throw new Error("Schreibaufgabe nicht gefunden");
    const { q, b } = gefunden as { q: NonNullable<Awaited<ReturnType<typeof quelleLesen>>>; b: Extract<Block, { typ: "schreiben" }> };
    if (b.maxWoerter && woerter > b.maxWoerter * 2 + 50) return { ok: false, text: `Der Text ist viel zu lang (höchstens etwa ${b.maxWoerter} Wörter).` };
    const kriterien = b.kriterien.length ? b.kriterien : ["Aufgabenerfüllung", "Sprache"];
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 120_000 });
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 8000,
        system: KORREKTUR_SYSTEM,
        messages: [
          {
            role: "user",
            content: `<auftrag>\n${datenText(b.auftrag)}\n</auftrag>\nSprache: ${datenText(b.sprache || "Deutsch")}\nLänge: ${b.minWoerter}–${b.maxWoerter} Wörter (geschrieben: ${woerter})\nKriterien: ${kriterien.map((k) => datenText(k)).join(" | ")}\n\n<text>\n${datenText(text)}\n</text>`,
          },
        ],
        output_config: { effort: "medium", format: zodOutputFormat(korrekturSchema) },
      })
      .finalMessage();
    await frageTokens(buchungId, r.usage);
    if (r.stop_reason === "refusal") return { ok: false, text: "Die KI konnte diesen Text nicht korrigieren." };
    const g = korrekturSchema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success) throw new Error("Antwort der KI unvollständig");
    // Kriterien in der vorgegebenen Reihenfolge, Punkte 0–3
    const k = kriterien.map((name, i) => {
      const x = g.data.kriterien.find((y) => y.name.trim().toLowerCase() === name.toLowerCase()) ?? g.data.kriterien[i];
      return { name, punkte: Math.min(3, Math.max(0, Math.round(x?.punkte ?? 0))), kommentar: (x?.kommentar ?? "").slice(0, 600) };
    });
    const korrektur: Korrektur = {
      kriterien: k,
      fehler: g.data.fehler.slice(0, 12).map((f) => ({ ...f, original: f.original.slice(0, 200), korrektur: f.korrektur.slice(0, 200), erklaerung: f.erklaerung.slice(0, 400) })),
      gesamteindruck: g.data.gesamteindruck.slice(0, 1500),
      verbessert: g.data.verbessert.slice(0, 15_000),
      punkte: k.reduce((s, x) => s + x.punkte, 0),
      maxPunkte: k.length * 3,
      woerter,
    };
    if (ich.rolle === "mitglied") {
      const seite = /^seite:(\d+)$/.exec(quelle);
      await db.insert(schreibversuch).values({ userId: ich.id, quelle, seiteId: seite ? Number(seite[1]) : null, blockId, text, ergebnis: korrektur, punkte: korrektur.punkte, maxPunkte: korrektur.maxPunkte });
      // die ersten 5 Fehler ins Fehlerheft: „Verbessere …“ mit Lösung und Regel
      for (const f of korrektur.fehler.slice(0, 5)) {
        await fehlerEintragen(ich, {
          schluessel: `${quelle}:${blockId}:t:${kurzHash(f.original + "|" + f.korrektur)}`,
          quelle,
          themaId: q.themaId,
          fach: q.fach,
          titel: q.titel,
          frage: `Verbessere: „${f.original}“`,
          deine: f.original,
          loesung: `${f.korrektur} – ${f.erklaerung}`,
          block: { id: `t-${kurzHash(f.original)}`, typ: "aufgaben", titel: "", aufgaben: [{ frage: `Verbessere: „${f.original}“${b.sprache ? ` (${b.sprache})` : ""}`, loesung: `**${f.korrektur}**\n\n${f.erklaerung}` }] },
          fehlerart: fehlerartAusText(f.art),
        });
      }
      revalidatePath("/uebungen/fehlerheft");
    }
    return { ok: true, text: "Korrigiert.", korrektur };
  } catch (err) {
    await frageStornieren(buchungId);
    console.error("[schreiben]", err);
    return { ok: false, text: "Die KI ist gerade nicht erreichbar. Dein Text ist nicht verloren – versuch es gleich nochmal." };
  }
}
