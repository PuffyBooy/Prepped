/**
 * Feedback schicken: POST /api/feedback (multipart: text, seite, breite, optional art idee/fehler/lob und bild). Etappe 3c, lib/feedback.ts.
 * Nur angemeldete Personen, für die der Schalter feedback_knopf an ist; nicht in der Demo und nicht beim „Ansehen als“.
 * Bremse pro Person (lib/versuchsbremse.ts feedback). Bild: PNG/JPEG/WebP, höchstens 5 MB, Inhalt geprüft.
 */
import { BILD_MAX_MB, feedbackAnlegen, feedbackMitArt, feedbackBildSpeichern, funktionName, geraetAus, TEXT_MAX } from "@/lib/feedback";
import { protokollieren } from "@/lib/protokoll";
import { istMind14, schalterAn } from "@/lib/schalter";
import { demoSperre, nutzerLesen } from "@/lib/session";
import { bremse, zuVieleAnfragen } from "@/lib/versuchsbremse";

const antwort = (status: number, daten: object) => Response.json(daten, { status });

export async function POST(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, { ok: false, text: "Bitte melde dich an." });
  const demo = demoSperre(ich);
  if (demo) return antwort(403, { ok: false, text: demo });
  if (ich.ansichtVon) return antwort(403, { ok: false, text: "Nur ansehen: Ändern geht hier nicht." });
  if (!(await schalterAn("feedback_knopf", ich))) return antwort(403, { ok: false, text: "Feedback ist gerade nicht eingeschaltet." });
  if (Number(anfrage.headers.get("content-length") ?? 0) > (BILD_MAX_MB + 1) * 1024 * 1024) return antwort(413, { ok: false, text: `Das Bild ist zu groß (höchstens ${BILD_MAX_MB} MB).` });
  const f = await anfrage.formData().catch(() => null);
  if (!f) return antwort(400, { ok: false, text: "Keine Daten." });
  const text = String(f.get("text") ?? "").trim();
  if (!text) return antwort(400, { ok: false, text: "Bitte schreib kurz, worum es geht." });
  if (text.length > TEXT_MAX) return antwort(400, { ok: false, text: `Höchstens ${TEXT_MAX} Zeichen.` });
  const warten = bremse("feedback", ich.id);
  if (warten) return zuVieleAnfragen(warten);

  let bild = "";
  const datei = f.get("bild");
  // Kinderschutz: Schüler:innen ohne „mindestens 14“ schicken kein Bild mit (Bildschirmfotos können Persönliches zeigen)
  const bildErlaubt = ich.rolle !== "mitglied" || (await istMind14(ich.id));
  if (bildErlaubt && datei instanceof File && datei.size > 0) {
    const r = await feedbackBildSpeichern(datei);
    if (!r.ok) return antwort(400, { ok: false, text: r.fehler });
    bild = r.name;
  }
  const breite = Number(f.get("breite"));
  const geraet = geraetAus(anfrage.headers.get("user-agent") ?? "", Number.isFinite(breite) ? breite : null);
  const neu = await feedbackAnlegen({ userId: ich.id, text: feedbackMitArt(String(f.get("art") ?? ""), text), seite: String(f.get("seite") ?? "/"), geraet, bild });
  await protokollieren("info", "feedback", `Feedback #${neu.id} zu „${funktionName(neu.funktion)}“${bild ? " (mit Bild)" : ""}`, { id: ich.id, name: ich.benutzername }, { zielId: ich.id });
  return antwort(200, { ok: true, text: "Danke! Dein Feedback ist angekommen." });
}
