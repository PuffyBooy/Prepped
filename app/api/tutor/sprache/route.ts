/**
 * Spracheingabe im Tutor: POST /api/tutor/sprache (Formular mit dem Feld „ton“)
 *
 * Der Browser nimmt höchstens 90 Sekunden auf und schickt die Aufnahme hierher, nicht direkt an ElevenLabs (der Key
 * bleibt am Server). Zurück kommt nur der Text ({ text }). Die Aufnahme wird nirgends gespeichert – weder auf der
 * Festplatte noch in der Datenbank; sie liegt nur während der Anfrage im Arbeitsspeicher.
 * Das Abschreiben zählt nicht als Tutor-Frage – erst das Abschicken des Texts (wie getippt).
 */
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperrGrund } from "@/lib/eltern";
import { NutzerFehler } from "@/lib/fehler";
import { darf } from "@/lib/plaene";
import { plusText } from "@/lib/plaene-katalog";
import { nutzerLesen } from "@/lib/session";
import { aufnahmenHeute, SPRACHE_MAX_BYTES, SPRACHE_PRO_TAG, spracheAbschreiben, tutorSpracheBereit } from "@/lib/tutor-sprache";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

function fehler(status: number, nachricht: string, extra: Record<string, unknown> = {}) {
  return Response.json({ fehler: nachricht, ...extra }, { status });
}

export async function POST(anfrage: Request) {
  const nutzer = await nutzerLesen();
  if (!nutzer) return fehler(401, "Bitte melde dich an.");
  const abgeschaltet = await funktionApiSperre("ki_tutor");
  if (abgeschaltet) return abgeschaltet;
  if (nutzer.demo) return fehler(403, "In der Demo gibt es keine Spracheingabe.");
  if (nutzer.ansichtVon) return fehler(403, "Beim „Als Nutzer ansehen“ gibt es keine Spracheingabe.");
  const warten = bremse("tutorSprache", nutzer.id);
  if (warten) return new Response(JSON.stringify({ fehler: warteText(warten) }), { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(warten) } });

  // Etappe 3: mit dem Tutor sprechen ist Plus (lib/plaene.ts)
  if (!(await darf(nutzer, "tutor_muendlich")).erlaubt) return fehler(403, plusText("tutor_muendlich"), { plus: "tutor_muendlich" });
  if (!(await tutorSpracheBereit())) return fehler(503, "Die Spracheingabe ist gerade ausgeschaltet. Bitte tippe deine Antwort.");
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts) – vor der Einwilligung, wie app/api/tutor/route.ts
  const sperre = await kiSperrGrund(nutzer);
  if (sperre) return fehler(403, sperre, { kiSperre: true });
  // Die Aufnahme geht an ElevenLabs: nur mit derselben Einwilligung wie der Tutor (der Hinweis nennt die Spracheingabe)
  if (!(await kiEinwilligungLesen(nutzer.id)).erteilt) return fehler(403, "Bitte stimme zuerst dem Hinweis zum KI-Tutor zu.", { einwilligung: false });

  // Größe schon vor dem Lesen prüfen: ohne gültige Content-Length (z. B. „chunked“) gar nicht erst lesen,
  // sonst könnte formData() beliebig viel in den Arbeitsspeicher holen. Danach nochmal am echten Inhalt.
  const rohLaenge = anfrage.headers.get("content-length");
  const laenge = rohLaenge && /^\d{1,12}$/.test(rohLaenge.trim()) ? Number(rohLaenge) : NaN;
  if (!Number.isFinite(laenge) || laenge <= 0) return fehler(411, "Ungültige Anfrage.");
  if (laenge > SPRACHE_MAX_BYTES + 64 * 1024) return fehler(413, "Die Aufnahme ist zu lang. Höchstens 90 Sekunden.");
  if (!(anfrage.headers.get("content-type") ?? "").startsWith("multipart/form-data")) return fehler(400, "Ungültige Anfrage.");

  if ((await aufnahmenHeute(nutzer.id)) >= SPRACHE_PRO_TAG) return fehler(429, "Für heute hast du sehr viel gesprochen – tipp deine Antwort bitte. Morgen geht es wieder.");

  const form = await anfrage.formData().catch(() => null);
  const ton = form?.get("ton");
  if (!ton || typeof ton === "string") return fehler(400, "Keine Aufnahme erhalten.");
  if (ton.size > SPRACHE_MAX_BYTES) return fehler(413, "Die Aufnahme ist zu lang. Höchstens 90 Sekunden.");
  if (ton.size < 1000) return fehler(400, "Die Aufnahme war zu kurz. Halt das Mikrofon etwas länger offen.");

  try {
    const text = await spracheAbschreiben(nutzer, new Uint8Array(await ton.arrayBuffer()));
    if (!text) return fehler(422, "Ich habe nichts verstanden. Sprich etwas lauter oder näher am Mikrofon – oder tippe.");
    return Response.json({ text });
  } catch (e) {
    if (e instanceof NutzerFehler) return fehler(502, e.message);
    console.error("[tutor-sprache]", e);
    return fehler(500, "Das Abschreiben hat nicht geklappt. Bitte nochmal versuchen oder tippen.");
  }
}
