/**
 * „Meine Daten herunterladen“ (Art. 15/20 DSGVO): alles, was am Server über mich gespeichert ist, als JSON-Datei.
 */
import { dsKonto, dsVermerken } from "@/lib/hq/datenschutz";
import { meineDatenSammeln } from "@/lib/meine-daten";
import { nutzerLesen } from "@/lib/session";

export async function GET() {
  const nutzer = await nutzerLesen();
  if (nutzer?.ansichtVon) return new Response("Beim „Als Nutzer ansehen“ nicht möglich.", { status: 403 });
  if (!nutzer) return new Response("Nicht eingeloggt", { status: 401 });
  const daten = await meineDatenSammeln(nutzer.id);
  // fürs HQ: Vorgang „Datenexport“ vermerken (nur Art und Konto-Nummer, Protokoll)
  await dsVermerken("export", nutzer.id, await dsKonto(nutzer.id));
  const datum = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(daten, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="prepped-meine-daten-${datum}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
