/**
 * Material in Teilen hochladen – macht nach einem Abbruch weiter (lib/teil-upload.ts):
 *   POST  ?name=…&titel=…&thema=…&urheberrecht=1&groesse=…&schluessel=…  → { id, offset }
 *   GET   ?id=…                                                        → { offset }
 *   PATCH ?id=…&offset=…  (Körper: der nächste Teil, höchstens 16 MB)  → { offset } oder am Ende { fertig, id, text }
 * Wie /api/material/hochladen in proxy.ts ausgenommen (sonst puffert der Proxy die Teile im Speicher).
 * Mitschriften und Abgaben in Teilen: /api/hochladen/teile.
 * Etappe 4: POST mit &gruppe=123 auch für Schüler (lib/schueler-upload.ts); GET/PATCH gehen nur an eigene Uploads.
 * Selbst bauen: POST mit &selbst=1 auch für Schüler:innen (/hochladen, lib/selbst-bauen.ts).
 */
import { fehlerAntwort, UploadFehler, vorpruefen } from "@/lib/hochladen";
import { nachDemHochladen } from "@/lib/material-nachher";
import { gruppeAusParam, gruppenDateiErlaubt, gruppenUploadGrund } from "@/lib/schueler-upload";
import { selbstDateiErlaubt, selbstUploadGrund } from "@/lib/selbst-bauen";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { teilAnhaengen, teilUploadAnlegen, teilUploadStand } from "@/lib/teil-upload";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

const json = (status: number, x: Record<string, unknown>) => Response.json(x, { status });

/**
 * Anmeldung, Demo, „Als Nutzer ansehen“, Bremse (lib/hochladen.ts) – und nur Lehrkräfte. alle = true: auch Schüler
 * (GET/PATCH: teilUploadStand/teilAnhaengen gehen nur an eigene Uploads, und anlegen kann ein Schüler nur mit ?gruppe=…)
 */
async function wer(anfrage: Request, alle = false) {
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return { fehler };
  if (!alle && ich.rolle !== "lehrkraft" && ich.rolle !== "admin") return { fehler: json(403, { ok: false, text: "Nur für Lehrkräfte." }) };
  return { ich };
}

export async function POST(anfrage: Request) {
  const p = new URL(anfrage.url).searchParams;
  const gruppe = gruppeAusParam(p.get("gruppe"));
  const selbst = gruppe === null && p.get("selbst") === "1";
  const { ich, fehler } = await wer(anfrage, gruppe !== null || selbst);
  if (!ich) return fehler;
  const sperre = selbst ? null : await funktionApiSperre(gruppe === null ? "stoff" : "gruppen");
  if (sperre) return sperre;
  if (selbst) {
    const grund = await selbstUploadGrund(ich, { ki: true });
    if (grund) return json(403, { ok: false, text: grund });
    if (p.get("thema")) return json(400, { ok: false, text: "Hier ohne Thema hochladen." });
    if (!selbstDateiErlaubt(p.get("name") ?? "")) return json(415, { ok: false, text: "Dieser Dateityp geht hier nicht – keine Videos." });
  }
  if (gruppe !== null) {
    // ki: true – die Dateien gehen an die KI (Vorprüfung, große PDFs gleich nach dem Upload): Eltern-OK und KI-Einwilligung
    const grund = await gruppenUploadGrund(ich, gruppe, { ki: true });
    if (grund) return json(403, { ok: false, text: grund });
    if (p.get("thema")) return json(400, { ok: false, text: "In der Gruppe ohne Thema hochladen." });
    if (!gruppenDateiErlaubt(p.get("name") ?? "")) return json(415, { ok: false, text: "Dieser Dateityp geht hier nicht – keine Videos." });
  }
  const name = p.get("name") ?? "";
  const titel = p.get("titel") ?? "";
  const themaId = p.get("thema") || null;
  const schluessel = (p.get("schluessel") ?? "").slice(0, 400);
  // Format am Server prüfen (wie beim Upload am Stück)
  if (!name || name.length > 255 || /[\/\\\u0000-\u001F\u007F]/.test(name)) return json(400, { ok: false, text: "Ungültiger Dateiname." });
  if (titel.length > 200 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(titel)) return json(400, { ok: false, text: "Ungültiger Titel (höchstens 200 Zeichen)." });
  if (!/^\d{1,13}$/.test(p.get("groesse") ?? "")) return json(400, { ok: false, text: "Größe fehlt." });
  if (themaId && !(/^[a-z0-9-]+\/[a-z0-9-]+$/.test(themaId) && (await darfThemaBearbeiten(ich, themaId)))) return json(403, { ok: false, text: "Dieses Thema gehört dir nicht." });
  if (p.get("urheberrecht") !== "1") return json(400, { ok: false, text: "Bitte bestätige, dass du das Material verwenden darfst." });
  try {
    const r = await teilUploadAnlegen(ich, { zweck: "material", dateiname: name, titel, themaId, urheberrecht: true, schluessel, groesse: Number(p.get("groesse")) });
    return json(200, { ok: true, ...r });
  } catch (e) {
    return fehlerAntwort(e, "material/teile");
  }
}

export async function GET(anfrage: Request) {
  const { ich, fehler } = await wer(anfrage, true);
  if (!ich) return fehler;
  const s = await teilUploadStand(ich, new URL(anfrage.url).searchParams.get("id") ?? "");
  return s ? json(200, { ok: true, ...s }) : json(404, { ok: false, text: "Diesen Upload gibt es nicht (mehr). Bitte neu starten." });
}

export async function PATCH(anfrage: Request) {
  const { ich, fehler } = await wer(anfrage, true);
  if (!ich) return fehler;
  const p = new URL(anfrage.url).searchParams;
  const offset = p.get("offset") ?? "";
  if (!/^\d{1,13}$/.test(offset) || !anfrage.body) return json(400, { ok: false, text: "Ungültiger Teil." });
  try {
    const r = await teilAnhaengen(ich, p.get("id") ?? "", Number(offset), anfrage.body, ["material"]);
    if (!r.fertig) return json(200, { ok: true, offset: r.offset });
    if (r.zweck !== "material") throw new Error("falscher Zweck");
    return json(200, { ok: true, fertig: true, id: r.materialId, text: await nachDemHochladen(r.materialId, r.dateiname, r.themaId, ich) });
  } catch (e) {
    // „beschäftigt“ (503): kein Ende, der Client versucht denselben Teil gleich nochmal
    return fehlerAntwort(e, "material/teile", { fertig: !(e instanceof UploadFehler && e.status === 503) });
  }
}
