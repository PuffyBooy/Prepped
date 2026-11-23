/**
 * Material hochladen (Lehrkräfte und Admin): PUT /api/material/hochladen?name=…&titel=…&thema=fach/thema&urheberrecht=1
 * Die Datei kommt als roher Inhalt (kein Formular), damit auch große Videos direkt auf die Platte gestreamt werden.
 * Diese Adresse ist in proxy.ts ausgenommen (sonst würde der Proxy den ganzen Upload im Speicher puffern).
 */
import { after } from "next/server";
import { MATERIAL_TYPEN, materialHochladen, UploadFehler } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { transkriptAusfuehren, transkriptBereit, transkriptVormerken } from "@/lib/transkript";
import { auszugAusfuehren, pdfNachUpload } from "@/lib/pdf-auszug";
import { protokollieren } from "@/lib/protokoll";
import { nutzerLesen } from "@/lib/session";
import { darfThemaBearbeiten } from "@/lib/stoff";

const antwort = (status: number, ok: boolean, text: string, id?: number) => Response.json({ ok, text, id }, { status });

export async function PUT(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, false, "Bitte melde dich an.");
  if (ich.demo) return antwort(403, false, "In der Demo geht das nicht – an eurer Schule schon.");
  if (ich.rolle !== "lehrkraft" && ich.rolle !== "admin") return antwort(403, false, "Nur für Lehrkräfte.");
  const p = new URL(anfrage.url).searchParams;
  const name = p.get("name") ?? "";
  const themaId = p.get("thema") || null;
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
    await protokollieren("info", "stoff", `Material hochgeladen: „${name}“${themaId ? ` (${themaId})` : ""}`, { id: ich.id, name: ich.benutzername });
    // Videos: im Hintergrund transkribieren (Admin → Einstellungen → Material & Videos)
    if (MATERIAL_TYPEN[endung(name)]?.art === "video" && (await transkriptBereit())) {
      await transkriptVormerken(id);
      after(() => transkriptAusfuehren(id));
      return antwort(200, true, `„${name}“ ist hochgeladen. Das Transkript wird im Hintergrund erstellt.`, id);
    }
    // große PDFs: einmal in Teilen für die KI aufbereiten (lib/pdf-auszug.ts)
    if (endung(name) === "pdf" && (await pdfNachUpload(id))) {
      after(() => auszugAusfuehren(id));
      return antwort(200, true, `„${name}“ ist hochgeladen. Das PDF ist groß – die KI bereitet es im Hintergrund für den Seitenbau auf.`, id);
    }
    return antwort(200, true, `„${name}“ ist hochgeladen.`, id);
  } catch (e) {
    if (e instanceof UploadFehler) return antwort(e.status, false, e.message);
    console.error("[material]", e);
    return antwort(500, false, "Speichern hat nicht geklappt.");
  }
}
