/**
 * Foto/PDF zu einem Aufgabenblatt hochladen: POST /api/abgaben/12/datei (multipart, Feld "datei").
 * Nur Schüler des Blatts, nur wenn die Lehrkraft Datei-Abgabe eingeschaltet hat und das Blatt nicht gesperrt ist.
 */
import { abhakenErlaubt, abgabeDateiSpeichern, blattLesen, darfBlattSehen, DATEI_MAX_MB, DATEI_MAX_PRO_BLATT, DATEI_TYPEN, meineAbgabeDateien } from "@/lib/abgaben";
import { nutzerLesen } from "@/lib/session";
import { idAusText } from "@/lib/eingaben";
import { FALSCHER_INHALT, fileInhaltPasst } from "@/lib/dateipruefung";

const antwort = (status: number, ok: boolean, text: string, id?: number) => Response.json({ ok, text, id }, { status });

export async function POST(anfrage: Request, { params }: { params: Promise<{ blattId: string }> }) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, false, "Bitte melde dich an.");
  if (ich.demo) return antwort(403, false, "In der Demo geht das nicht – an eurer Schule schon.");
  const blattId = idAusText((await params).blattId);
  const blatt = blattId ? await blattLesen(blattId) : null;
  if (!blatt || !(await darfBlattSehen(ich.id, blatt))) return antwort(404, false, "Dieses Blatt gibt es für dich nicht.");
  if (!blatt.dateiAbgabe) return antwort(400, false, "Bei diesem Blatt gibt es keine Datei-Abgabe.");
  if (!abhakenErlaubt(blatt)) return antwort(400, false, "Die Frist ist vorbei, das Blatt ist gesperrt.");
  if (Number(anfrage.headers.get("content-length") ?? 0) > (DATEI_MAX_MB + 1) * 1024 * 1024) return antwort(413, false, `Höchstens ${DATEI_MAX_MB} MB pro Datei.`);
  const formular = await anfrage.formData().catch(() => null);
  const datei = formular?.get("datei");
  if (!(datei instanceof File) || datei.size === 0) return antwort(400, false, "Bitte eine Datei auswählen.");
  if (datei.size > DATEI_MAX_MB * 1024 * 1024) return antwort(413, false, `Höchstens ${DATEI_MAX_MB} MB pro Datei.`);
  const ext = /\.([a-z0-9]{1,10})$/i.exec(datei.name)?.[1].toLowerCase() ?? "";
  if (!DATEI_TYPEN[ext]) return antwort(415, false, "Nur Fotos (JPG, PNG, HEIC, WebP) oder PDF.");
  // Inhalt prüfen, nicht nur die Endung (lib/dateipruefung.ts)
  if (!(await fileInhaltPasst(ext, datei))) return antwort(415, false, FALSCHER_INHALT);
  if ((await meineAbgabeDateien(blatt.id, ich.id)).length >= DATEI_MAX_PRO_BLATT) return antwort(400, false, `Höchstens ${DATEI_MAX_PRO_BLATT} Dateien pro Blatt.`);
  try {
    const id = await abgabeDateiSpeichern(blatt.id, ich.id, datei);
    return antwort(200, true, `„${datei.name}“ ist hochgeladen.`, id);
  } catch (e) {
    console.error("[abgabe-datei]", e);
    return antwort(500, false, "Speichern hat nicht geklappt.");
  }
}
