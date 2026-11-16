/**
 * Mitschrift hochladen: POST /api/mitschriften (multipart/form-data, eine Datei pro Anfrage)
 * Felder: datei, fuer ("", "fach" oder "fach/thema"), notiz.
 * Nur eingeloggte Mitglieder; ansehen/herunterladen kann nur der Admin.
 */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { adminBenachrichtigen } from "@/lib/mail";
import { fragenZielPruefen } from "@/lib/lehrerfragen";
import { endung, ERLAUBT, ERLAUBT_TEXT, hochgeladenHeute, MAX_GROESSE, MAX_GROESSE_MB, MAX_PRO_TAG, mitschriftSpeichern } from "@/lib/mitschriften";
import { nutzerLesen } from "@/lib/session";

function antwort(status: number, ok: boolean, text: string) {
  return Response.json({ ok, text }, { status });
}

export async function POST(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, false, "Bitte melde dich an.");

  // Grobe Größenprüfung vorab, damit riesige Dateien gar nicht erst eingelesen werden
  const laenge = Number(anfrage.headers.get("content-length") ?? 0);
  if (laenge > MAX_GROESSE + 1024 * 1024) return antwort(413, false, `Die Datei ist zu groß (höchstens ${MAX_GROESSE_MB} MB).`);

  const formular = await anfrage.formData().catch(() => null);
  const datei = formular?.get("datei");
  if (!formular || !(datei instanceof File) || datei.size === 0) return antwort(400, false, "Bitte eine Datei auswählen.");
  if (datei.size > MAX_GROESSE) return antwort(413, false, `„${datei.name}“ ist zu groß (höchstens ${MAX_GROESSE_MB} MB).`);
  if (!ERLAUBT[endung(datei.name)]) return antwort(415, false, `„${datei.name}“: Diese Dateiart geht nicht. Erlaubt: ${ERLAUBT_TEXT}.`);

  const ziel = await fragenZielPruefen(String(formular.get("fuer") ?? ""), ich.rolle === "admin");
  if (!ziel) return antwort(400, false, "Dieses Fach oder Thema gibt es nicht.");
  const notiz = String(formular.get("notiz") ?? "").trim().slice(0, 500);

  if ((await hochgeladenHeute(ich.id)) >= MAX_PRO_TAG) {
    return antwort(429, false, `Du hast heute schon ${MAX_PRO_TAG} Dateien hochgeladen. Morgen geht's weiter.`);
  }

  try {
    await mitschriftSpeichern(ich.id, ziel, notiz, datei);
  } catch (e) {
    console.error("[mitschriften] Speichern fehlgeschlagen:", e);
    return antwort(500, false, "Speichern hat nicht geklappt. Bitte später nochmal versuchen.");
  }
  revalidatePath("/mitschriften");
  revalidatePath("/admin/mitschriften");
  after(() =>
    adminBenachrichtigen(
      "mitschrift",
      `Neue Mitschrift von ${ich.benutzername}`,
      `${ich.benutzername} hat „${datei.name}“ hochgeladen${notiz ? `:\n\n${notiz}` : "."}`,
      { text: "Mitschriften ansehen", pfad: "/admin/mitschriften" },
    ),
  );
  return antwort(200, true, `„${datei.name}“ ist angekommen. Danke!`);
}
