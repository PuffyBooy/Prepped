/**
 * Mitschriften und Abgabe-Dateien in Teilen hochladen – macht nach einem Abbruch weiter (lib/teil-upload.ts):
 *   POST  ?zweck=mitschrift&name=…&groesse=…&schluessel=…&kurs=…&fuer=…&notiz=…  → { id, offset }
 *   POST  ?zweck=abgabe&blatt=12&name=…&groesse=…&schluessel=…                  → { id, offset }
 *   GET   ?id=…                                                                → { offset }
 *   PATCH ?id=…&offset=…  (Körper: der nächste Teil, höchstens 16 MB)          → { offset } oder am Ende { fertig, text }
 * Material in Teilen: /api/material/teile. Wie alle Adressen unter /api/hochladen in proxy.ts ausgenommen.
 */
import { abgabeDateiPruefen } from "@/lib/abgaben";
import { idAusText } from "@/lib/eingaben";
import { fehlerAntwort, UploadFehler, uploadAntwort, vorpruefen } from "@/lib/hochladen";
import { mitschriftAngabenPruefen, mitschriftNachher } from "@/lib/mitschriften-hochladen";
import { teilAnhaengen, teilUploadAnlegen, teilUploadStand } from "@/lib/teil-upload";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

export async function POST(anfrage: Request) {
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return fehler;
  const p = new URL(anfrage.url).searchParams;
  const name = p.get("name") ?? "";
  const schluessel = (p.get("schluessel") ?? "").slice(0, 400);
  if (!/^\d{1,13}$/.test(p.get("groesse") ?? "")) return uploadAntwort(400, { ok: false, text: "Größe fehlt." });
  const basis = { dateiname: name, schluessel, groesse: Number(p.get("groesse")), titel: "", themaId: null, urheberrecht: false };
  try {
    if (p.get("zweck") === "mitschrift") {
      const sperre = await funktionApiSperre("mitschriften");
      if (sperre) return sperre;
      const mitschrift = { fuer: p.get("fuer") ?? "", kurs: p.get("kurs") ?? "", notiz: p.get("notiz") ?? "", gruppe: p.get("gruppe") ?? "", eigen: p.get("eigen") ?? "" };
      await mitschriftAngabenPruefen(ich, name, mitschrift);
      return uploadAntwort(200, { ok: true, ...(await teilUploadAnlegen(ich, { ...basis, zweck: "mitschrift", mitschrift })) });
    }
    if (p.get("zweck") === "abgabe") {
      const sperre = await funktionApiSperre("abgaben");
      if (sperre) return sperre;
      const a = await abgabeDateiPruefen(ich, idAusText(p.get("blatt")), name);
      return uploadAntwort(200, { ok: true, ...(await teilUploadAnlegen(ich, { ...basis, zweck: "abgabe", blattId: a.blattId })) });
    }
    return uploadAntwort(400, { ok: false, text: "Unbekannter Upload." });
  } catch (e) {
    return fehlerAntwort(e, "hochladen/teile");
  }
}

export async function GET(anfrage: Request) {
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return fehler;
  const s = await teilUploadStand(ich, new URL(anfrage.url).searchParams.get("id") ?? "");
  return s ? uploadAntwort(200, { ok: true, ...s }) : uploadAntwort(404, { ok: false, text: "Diesen Upload gibt es nicht (mehr). Bitte neu starten." });
}

export async function PATCH(anfrage: Request) {
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return fehler;
  const p = new URL(anfrage.url).searchParams;
  const offset = p.get("offset") ?? "";
  if (!/^\d{1,13}$/.test(offset) || !anfrage.body) return uploadAntwort(400, { ok: false, text: "Ungültiger Teil." });
  try {
    const r = await teilAnhaengen(ich, p.get("id") ?? "", Number(offset), anfrage.body, ["mitschrift", "abgabe"]);
    if (!r.fertig) return uploadAntwort(200, { ok: true, offset: r.offset });
    if (r.zweck === "mitschrift") return uploadAntwort(200, { ok: true, fertig: true, text: mitschriftNachher(ich, r.dateiname, r.angaben) });
    if (r.zweck === "abgabe") return uploadAntwort(200, { ok: true, fertig: true, id: r.abgabeId, text: `„${r.dateiname}“ ist hochgeladen.` });
    throw new Error("falscher Zweck");
  } catch (e) {
    // „beschäftigt“ (503): kein Ende, der Client versucht denselben Teil gleich nochmal
    return fehlerAntwort(e, "hochladen/teile", { fertig: !(e instanceof UploadFehler && e.status === 503) });
  }
}
