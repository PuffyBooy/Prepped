/**
 * Material hochladen (Lehrkräfte und Admin): PUT /api/material/hochladen?name=…&titel=…&thema=fach/thema&urheberrecht=1
 * Etappe 4: mit &gruppe=123 auch Schüler – Unterlagen für „Stoff bauen“ in einer Gruppe (lib/schueler-upload.ts prüft
 * Schalter und Gruppen-Recht; kein Thema, keine Videos). Danach derselbe Weg wie sonst (nachDemHochladen: Fotos ohne
 * Standort- und Kamera-Daten, lib/verkleinern.ts).
 * Selbst bauen: mit &selbst=1 Schüler:innen für /hochladen (lib/selbst-bauen.ts prüft Schalter und Sperren; kein Thema,
 * keine Videos).
 * Die Datei kommt als roher Inhalt (kein Formular), damit auch große Videos direkt auf die Platte gestreamt werden.
 * Diese Adresse ist in proxy.ts ausgenommen (sonst würde der Proxy den ganzen Upload im Speicher puffern).
 */
import { fehlerAntwort, vorpruefen } from "@/lib/hochladen";
import { materialHochladen } from "@/lib/material";
import { nachDemHochladen } from "@/lib/material-nachher";
import { gruppeAusParam, gruppenDateiErlaubt, gruppenUploadGrund } from "@/lib/schueler-upload";
import { selbstDateiErlaubt, selbstUploadGrund } from "@/lib/selbst-bauen";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

const antwort = (status: number, ok: boolean, text: string, id?: number) => Response.json({ ok, text, id }, { status });

export async function PUT(anfrage: Request) {
  // Anmeldung, Demo, „Als Nutzer ansehen“, Bremse – was sonst proxy.ts macht (lib/hochladen.ts)
  const { ich, fehler } = await vorpruefen(anfrage);
  if (!ich) return fehler;
  const p = new URL(anfrage.url).searchParams;
  const gruppe = gruppeAusParam(p.get("gruppe"));
  const selbst = gruppe === null && p.get("selbst") === "1";
  if (selbst) {
    const grund = await selbstUploadGrund(ich, { ki: true });
    if (grund) return antwort(403, false, grund);
    if (p.get("thema")) return antwort(400, false, "Hier ohne Thema hochladen.");
    if (!selbstDateiErlaubt(p.get("name") ?? "")) return antwort(415, false, "Dieser Dateityp geht hier nicht. Erlaubt: Fotos, PDF, Word, PowerPoint, GoodNotes, Text, Code – keine Videos.");
  }
  if (gruppe === null && !selbst && ich.rolle !== "lehrkraft" && ich.rolle !== "admin") return antwort(403, false, "Nur für Lehrkräfte.");
  const sperre = selbst ? null : await funktionApiSperre(gruppe === null ? "stoff" : "gruppen");
  if (sperre) return sperre;
  const name = p.get("name") ?? "";
  const themaId = p.get("thema") || null;
  if (gruppe !== null) {
    // ki: true – die Dateien gehen an die KI (Vorprüfung, große PDFs gleich nach dem Upload): Eltern-OK und KI-Einwilligung
    const grund = await gruppenUploadGrund(ich, gruppe, { ki: true });
    if (grund) return antwort(403, false, grund);
    if (themaId) return antwort(400, false, "In der Gruppe ohne Thema hochladen.");
    if (!gruppenDateiErlaubt(name)) return antwort(415, false, "Dieser Dateityp geht hier nicht. Erlaubt: Fotos, PDF, Word, PowerPoint, GoodNotes, Text, Code – keine Videos.");
  }
  const titel = p.get("titel") ?? "";
  // Format am Server prüfen: Dateiname 1–255 Zeichen ohne Pfad/Steuerzeichen, Titel höchstens 200 Zeichen
   
  if (!name || name.length > 255 || /[\/\\\u0000-\u001F\u007F]/.test(name)) return antwort(400, false, "Ungültiger Dateiname.");
   
  if (titel.length > 200 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(titel)) return antwort(400, false, "Ungültiger Titel (höchstens 200 Zeichen).");
  if (themaId && !(/^[a-z0-9-]+\/[a-z0-9-]+$/.test(themaId) && (await darfThemaBearbeiten(ich, themaId)))) {
    return antwort(403, false, "Dieses Thema gehört dir nicht.");
  }
  if (!anfrage.body) return antwort(400, false, "Keine Datei.");
  try {
    const id = await materialHochladen(ich, anfrage.body, {
      dateiname: name,
      titel,
      themaId,
      urheberrecht: p.get("urheberrecht") === "1",
      laenge: Number(anfrage.headers.get("content-length") ?? 0) || undefined,
    });
    return antwort(200, true, await nachDemHochladen(id, name, themaId, ich), id);
  } catch (e) {
    return fehlerAntwort(e, "material");
  }
}
