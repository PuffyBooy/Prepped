"use server";
/**
 * „In eigenen Worten“: Die KI vergleicht die Antwort mit der Musterlösung und gibt eine kurze Rückmeldung.
 * Zählt als eine Tutor-Frage (gleiches Tageslimit) und braucht die KI-Einwilligung wie der Tutor.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { pruefeText } from "@/lib/eingaben";
import { KRISEN_REGEL_KURZ } from "@/lib/ki-krise";
import { DATEN_REGEL, datenText } from "@/lib/ki-sicher";
import { nutzerPflicht } from "@/lib/session";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const bewertungSchema = z.object({
  /** 0 = falsch/fehlt, 1 = Ansatz, 2 = fast, 3 = richtig und vollständig */
  punkte: z.number().int(),
  rueckmeldung: z.string(),
});

const SYSTEM = `Du bist eine freundliche Lehrkraft und bewertest die Antwort einer Schülerin oder eines Schülers (Österreich) auf eine Lernfrage.
Vergleiche mit der Musterlösung: Stimmt der Inhalt? Fehlt etwas Wichtiges? Ist etwas falsch?
- punkte: 0 (falsch oder fehlt), 1 (richtiger Ansatz, aber Wesentliches fehlt oder ist falsch), 2 (fast vollständig), 3 (richtig und vollständig). Eigene Worte, andere Reihenfolge und kleine Rechtschreibfehler sind kein Abzug.
- rueckmeldung: 2–4 kurze Sätze auf Deutsch, direkt an die Person („Du …“): erst was stimmt, dann was fehlt oder falsch ist. Verrate die Musterlösung nicht wörtlich, gib lieber einen Hinweis. Markdown und Formeln ($…$) sind erlaubt.
- ${KRISEN_REGEL_KURZ} Das schreibst du dann in „rueckmeldung“.

${DATEN_REGEL}`;

export async function antwortBewerten(frage: string, muster: string, antwort: string): Promise<{ ok: boolean; text: string; punkte?: number }> {
  await funktionPflicht("ki_tutor");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  frage = pruefeText(frage, "frage", 4000);
  muster = pruefeText(muster, "muster", 6000);
  antwort = pruefeText(antwort, "antwort", 2000);
  const ich = await nutzerPflicht();
  if (antwort.trim().length < 3) return { ok: false, text: "Schreib zuerst eine Antwort." };
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return { ok: false, text: "Bitte stimme zuerst im Tutor dem Hinweis zur KI zu." };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  const e = await tutorEinstellungenLesen();
  if (!e.apiKeyVorhanden) return { ok: false, text: "Die KI ist noch nicht eingerichtet." };
  const warten = bremse("uebungBewerten", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const buchung = await frageBuchen(ich.id, "uebung/bewerten");
  if (!buchung.erlaubt) return { ok: false, text: `Du hast heute schon alle ${buchung.limit} KI-Fragen gestellt. Morgen geht es weiter – die Musterlösung kannst du trotzdem ansehen.` };
  try {
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 60_000 });
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 1200,
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: `<frage>\n${datenText(frage)}\n</frage>\n\n<musterloesung>\n${datenText(muster)}\n</musterloesung>\n\n<antwort>\n${datenText(antwort)}\n</antwort>`,
          },
        ],
        output_config: { effort: "low", format: zodOutputFormat(bewertungSchema) },
      })
      .finalMessage();
    await frageTokens(buchung.id, r.usage);
    const g = bewertungSchema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success) throw new Error("Antwort der KI unvollständig");
    return { ok: true, punkte: Math.min(3, Math.max(0, g.data.punkte)), text: g.data.rueckmeldung.slice(0, 2000) };
  } catch (err) {
    await frageStornieren(buchung.id);
    console.error("[uebung-bewerten]", err);
    return { ok: false, text: "Die KI ist gerade nicht erreichbar. Vergleiche inzwischen mit der Musterlösung." };
  }
}
