/**
 * Mitschrift hochladen: PUT /api/hochladen/mitschrift?name=…&kurs=…&fuer=…&notiz=…&gruppe=…  (Körper: die Datei, roh)
 * kurs: id oder leer = an den Admin; fuer: "", "fach" oder "fach/thema". Große Dateien in Teilen: /api/hochladen/teile.
 * Der Körper wird direkt auf die Platte gestreamt (lib/mitschriften-hochladen.ts) – /api/hochladen ist dafür in
 * proxy.ts ausgenommen (sonst puffert der Proxy den ganzen Upload im Speicher); vorpruefen() macht, was sonst der Proxy tut.
 */
import { fehlerAntwort, uploadAntwort, vorpruefen } from "@/lib/hochladen";
import { mitschriftAngabenPruefen, mitschriftAusStrom, mitschriftNachher } from "@/lib/mitschriften-hochladen";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

export async function PUT(anfrage: Request) {
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return fehler;
  const sperre = await funktionApiSperre("mitschriften");
  if (sperre) return sperre;
  const p = new URL(anfrage.url).searchParams;
  const name = p.get("name") ?? "";
  if (!anfrage.body) return uploadAntwort(400, { ok: false, text: "Bitte eine Datei auswählen." });
  try {
    const angaben = await mitschriftAngabenPruefen(ich, name, { fuer: p.get("fuer") ?? "", kurs: p.get("kurs") ?? "", notiz: p.get("notiz") ?? "", gruppe: p.get("gruppe") ?? "", eigen: p.get("eigen") ?? "" });
    await mitschriftAusStrom(ich, name, angaben, anfrage.body, Number(anfrage.headers.get("content-length") ?? 0) || undefined);
    return uploadAntwort(200, { ok: true, text: mitschriftNachher(ich, name, angaben) });
  } catch (e) {
    return fehlerAntwort(e, "mitschriften");
  }
}
