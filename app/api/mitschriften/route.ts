/**
 * Früher: Mitschrift per Formular hochladen (die ganze Datei landete im Speicher). Jetzt: PUT /api/hochladen/mitschrift
 * (gestreamt). Diese Antwort bekommt nur, wer die Seite noch von vor dem Update offen hat.
 */
export function POST() {
  return Response.json({ ok: false, text: "Prepped wurde gerade aktualisiert. Bitte lade die Seite neu und versuch es nochmal." }, { status: 409 });
}
