"use server";
/**
 * „Warum falsch?“ (Schalter „mitdenken“): Erst erkennt Prepped typische Fehler ohne KI (lib/fehler-diagnose.ts, im
 * Browser). Nur wenn keine Regel passt, erklärt hier die KI in höchstens 2 Sätzen, was schiefgegangen sein könnte –
 * ohne die Lösung zu verraten. Zählt als eine Tutor-Frage (Tageslimit), braucht die KI-Einwilligung wie der Tutor.
 * Fehlt etwas (Schalter, Einwilligung, Limit), kommt ein freundlicher Satz statt eines Fehlers.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { pruefeText } from "@/lib/eingaben";
import { DATEN_REGEL, datenText } from "@/lib/ki-sicher";
import { nutzerPflicht } from "@/lib/session";
import { schalterAn } from "@/lib/schalter";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { frageBuchen, frageStornieren, frageTokens } from "@/lib/tutor-kontingent";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { ABGESCHALTET_TEXT } from "@/lib/funktion-pflicht";
import { fehlerDiagnose } from "@/lib/fehler-diagnose";

const schema = z.object({ erklaerung: z.string() });

const SYSTEM = `Du erklärst kurz, warum eine Antwort falsch ist. Eine Schülerin oder ein Schüler (Österreich) hat bei einer Übung falsch geantwortet.
Vergleiche die Antwort (<antwort>) mit der richtigen Lösung (<musterloesung>) und sag in höchstens 2 kurzen Sätzen auf Deutsch, direkt an die Person („Du …“), was wahrscheinlich schiefgegangen ist (z. B. verwechselter Begriff, falscher Rechenschritt, falsche Formel).
- Verrate die richtige Lösung NICHT und schreib sie nicht hin, auch nicht teilweise. Gib einen Denkanstoß, mit dem die Person selbst draufkommt.
- Freundlich und ermutigend, keine Fachbegriffe ohne Erklärung. Formeln mit $…$ sind erlaubt.

${DATEN_REGEL}`;

/** Die Lösung wörtlich aus dem Text nehmen, falls die KI sie doch hinschreibt */
function ohneLoesung(text: string, loesung: string): string {
  const l = loesung.trim();
  if (l.length < 2) return text;
  const muster = new RegExp(l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return text.replace(muster, "…");
}

export async function warumFalschKi(frage: string, deine: string, loesung: string): Promise<{ ok: boolean; text: string }> {
  frage = pruefeText(frage, "frage", 4000);
  deine = pruefeText(deine, "deine", 2000);
  loesung = pruefeText(loesung, "loesung", 2000);
  const ich = await nutzerPflicht();
  if (!(await schalterAn("mitdenken", ich))) return { ok: false, text: ABGESCHALTET_TEXT };
  // Regel zuerst auch am Server – dann braucht es keine KI
  const regel = fehlerDiagnose({ deine, richtig: loesung });
  if (regel) return { ok: true, text: regel.text };
  const tipp = "Vergleiche deine Antwort Schritt für Schritt mit der Angabe – wo bist du abgebogen?";
  if (!(await schalterAn("ki_tutor", ich))) return { ok: false, text: `Die KI-Erklärung ist gerade nicht verfügbar. ${tipp}` };
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return { ok: false, text: `Für eine Erklärung von der KI stimme zuerst im Tutor dem Hinweis zur KI zu. ${tipp}` };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  const e = await tutorEinstellungenLesen();
  if (!e.apiKeyVorhanden) return { ok: false, text: `Die KI ist noch nicht eingerichtet. ${tipp}` };
  const warten = bremse("warumFalsch", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const buchung = await frageBuchen(ich.id, "uebung/warum-falsch");
  if (!buchung.erlaubt) return { ok: false, text: `Du hast heute schon alle ${buchung.limit} KI-Fragen gestellt – morgen erklärt die KI wieder. ${tipp}` };
  try {
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 1, timeout: 45_000 });
    const r = await client.messages
      .stream({
        model: e.modell,
        max_tokens: 600,
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: `<frage>\n${datenText(frage)}\n</frage>\n\n<antwort>\n${datenText(deine)}\n</antwort>\n\n<musterloesung>\n${datenText(loesung)}\n</musterloesung>`,
          },
        ],
        output_config: { effort: "low", format: zodOutputFormat(schema) },
      })
      .finalMessage();
    await frageTokens(buchung.id, r.usage);
    const g = schema.safeParse(JSON.parse(r.content.map((x) => (x.type === "text" ? x.text : "")).join("")));
    if (!g.success || !g.data.erklaerung.trim()) throw new Error("Antwort der KI unvollständig");
    return { ok: true, text: ohneLoesung(g.data.erklaerung.trim(), loesung).slice(0, 600) };
  } catch (err) {
    await frageStornieren(buchung.id);
    console.error("[warum-falsch]", err);
    return { ok: false, text: `Die KI ist gerade nicht erreichbar. ${tipp}` };
  }
}
