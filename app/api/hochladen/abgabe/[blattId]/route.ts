/**
 * Foto/PDF zu einem Aufgabenblatt hochladen: PUT /api/hochladen/abgabe/12?name=…  (Körper: die Datei, roh)
 * Nur Schüler des Blatts, nur wenn die Lehrkraft Datei-Abgabe eingeschaltet hat und das Blatt nicht gesperrt ist.
 * Gestreamt auf die Platte (lib/abgaben.ts); große Dateien in Teilen über /api/hochladen/teile. In proxy.ts ausgenommen.
 */
import { abgabeDateiAusStrom, abgabeDateiPruefen } from "@/lib/abgaben";
import { idAusText } from "@/lib/eingaben";
import { fehlerAntwort, uploadAntwort, vorpruefen } from "@/lib/hochladen";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

export async function PUT(anfrage: Request, { params }: { params: Promise<{ blattId: string }> }) {
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return fehler;
  const sperre = await funktionApiSperre("abgaben");
  if (sperre) return sperre;
  const name = new URL(anfrage.url).searchParams.get("name") ?? "";
  if (!anfrage.body) return uploadAntwort(400, { ok: false, text: "Bitte eine Datei auswählen." });
  try {
    const p = await abgabeDateiPruefen(ich, idAusText((await params).blattId), name);
    const id = await abgabeDateiAusStrom(ich, p.blattId, name, p, anfrage.body, Number(anfrage.headers.get("content-length") ?? 0) || undefined);
    return uploadAntwort(200, { ok: true, text: `„${name}“ ist hochgeladen.`, id });
  } catch (e) {
    return fehlerAntwort(e, "abgabe-datei");
  }
}
