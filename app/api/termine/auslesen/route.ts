/**
 * Schularbeitsplan auslesen: POST /api/termine/auslesen (multipart: datei und/oder text).
 * Nur Lehrkräfte und Admin. Gibt Vorschläge zurück – angelegt wird erst mit „Übernehmen“ (Server-Aktion).
 */
import Anthropic from "@anthropic-ai/sdk";
import { budgetStand } from "@/lib/ki-bau";
import { fachNamen } from "@/lib/inhalte";
import { alleKlassen, kurseDerLehrkraft } from "@/lib/kurse";
import { endung } from "@/lib/mitschriften";
import { protokollieren } from "@/lib/protokoll";
import { nutzerLesen } from "@/lib/session";
import { planAuslesen, xlsxZuText, zuordnen } from "@/lib/termine-import";
import { bremse, zuVieleAnfragen } from "@/lib/versuchsbremse";
import { FALSCHER_INHALT, fileInhaltPasst } from "@/lib/dateipruefung";
import { fehlerText } from "@/lib/fehler";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

const MAX_MB = 15;
const antwort = (status: number, daten: object) => Response.json(daten, { status });

export async function POST(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, { ok: false, text: "Bitte melde dich an." });
  const sperre = await funktionApiSperre("termine");
  if (sperre) return sperre;
  if (ich.demo) return antwort(403, { ok: false, text: "In der Demo geht das nicht – an eurer Schule schon." });
  if (ich.rolle !== "lehrkraft" && ich.rolle !== "admin") return antwort(403, { ok: false, text: "Nur für Lehrkräfte." });
  const warten = bremse("termineAuslesen", ich.id);
  if (warten) return zuVieleAnfragen(warten);
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return antwort(400, { ok: false, text: budget.grund });
  if (Number(anfrage.headers.get("content-length") ?? 0) > (MAX_MB + 1) * 1024 * 1024) return antwort(413, { ok: false, text: `Höchstens ${MAX_MB} MB.` });
  const f = await anfrage.formData().catch(() => null);
  if (!f) return antwort(400, { ok: false, text: "Keine Daten." });
  const datei = f.get("datei");
  const text = String(f.get("text") ?? "").trim().slice(0, 100_000);

  let quelle: Parameters<typeof planAuslesen>[1];
  if (datei instanceof File && datei.size > 0) {
    if (datei.size > MAX_MB * 1024 * 1024) return antwort(413, { ok: false, text: `Höchstens ${MAX_MB} MB.` });
    const ext = endung(datei.name);
    if (!["pdf", "jpg", "jpeg", "png", "webp", "xlsx", "csv", "txt"].includes(ext)) return antwort(415, { ok: false, text: "Bitte ein Foto (JPG, PNG), PDF, Excel (.xlsx) oder CSV." });
    // Inhalt prüfen, nicht nur die Endung (lib/dateipruefung.ts)
    if (!(await fileInhaltPasst(ext, datei))) return antwort(415, { ok: false, text: FALSCHER_INHALT });
    const daten = Buffer.from(await datei.arrayBuffer());
    if (ext === "pdf") quelle = { art: "pdf", daten };
    else if (ext === "jpg" || ext === "jpeg") quelle = { art: "bild", daten, typ: "image/jpeg" };
    else if (ext === "png") quelle = { art: "bild", daten, typ: "image/png" };
    else if (ext === "webp") quelle = { art: "bild", daten, typ: "image/webp" };
    else if (ext === "xlsx") quelle = { art: "text", text: await xlsxZuText(daten).catch(() => "") };
    else if (ext === "csv" || ext === "txt") quelle = { art: "text", text: daten.toString("utf8").slice(0, 100_000) };
    else return antwort(415, { ok: false, text: "Bitte ein Foto (JPG, PNG), PDF, Excel (.xlsx) oder CSV." });
    if (quelle.art === "text" && !quelle.text.trim()) return antwort(400, { ok: false, text: "In der Datei steht nichts Lesbares." });
  } else if (text.length >= 10) {
    quelle = { art: "text", text };
  } else {
    return antwort(400, { ok: false, text: "Bitte eine Datei wählen oder den Plan als Text einfügen." });
  }

  const namen = await fachNamen();
  const [kurse, klassen] = await Promise.all([kurseDerLehrkraft(ich, namen), alleKlassen(ich)]);
  try {
    const ki = await planAuslesen(ich, quelle, { klassen: klassen.map((k) => k.name), faecher: [...namen.values()] });
    const vorschlaege = await zuordnen(ki.termine, kurse, namen);
    await protokollieren("info", "ki", `Schularbeitsplan ausgelesen: ${vorschlaege.length} Termine`, { id: ich.id, name: ich.benutzername });
    return antwort(200, { ok: true, text: "", vorschlaege, hinweis: ki.hinweis });
  } catch (e) {
    const text = e instanceof Anthropic.APIError ? fehlerText(e, "termine", `Fehler der KI (${e.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(e, "termine");
    return antwort(500, { ok: false, text });
  }
}
