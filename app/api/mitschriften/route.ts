/**
 * Mitschrift hochladen: POST /api/mitschriften (multipart/form-data, eine Datei pro Anfrage)
 * Felder: datei, kurs (id oder leer = an den Admin), fuer ("", "fach" oder "fach/thema"), notiz.
 * Ansehen/herunterladen: die Lehrkräfte des Kurses und der Admin.
 */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { lehrkraefteBenachrichtigen } from "@/lib/einreichungen";
import { kursIdsDesSchuelers, kurseDerLehrkraft } from "@/lib/kurse";
import { adminBenachrichtigen } from "@/lib/mail";
import { fragenZielPruefen } from "@/lib/lehrerfragen";
import { endung, ERLAUBT, ERLAUBT_TEXT, hochgeladenHeute, MAX_GROESSE, MAX_GROESSE_MB, MAX_PRO_TAG, mitschriftSpeichern } from "@/lib/mitschriften";
import { nutzerLesen } from "@/lib/session";
import { idAusText } from "@/lib/eingaben";
import { FALSCHER_INHALT, fileInhaltPasst } from "@/lib/dateipruefung";

function antwort(status: number, ok: boolean, text: string) {
  return Response.json({ ok, text }, { status });
}

export async function POST(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich) return antwort(401, false, "Bitte melde dich an.");
  if (ich.demo) return antwort(403, false, "In der Demo geht das nicht – an eurer Schule schon.");

  // Grobe Größenprüfung vorab, damit riesige Dateien gar nicht erst eingelesen werden
  const laenge = Number(anfrage.headers.get("content-length") ?? 0);
  if (laenge > MAX_GROESSE + 1024 * 1024) return antwort(413, false, `Die Datei ist zu groß (höchstens ${MAX_GROESSE_MB} MB).`);

  const formular = await anfrage.formData().catch(() => null);
  const datei = formular?.get("datei");
  if (!formular || !(datei instanceof File) || datei.size === 0) return antwort(400, false, "Bitte eine Datei auswählen.");
  if (datei.size > MAX_GROESSE) return antwort(413, false, `„${datei.name}“ ist zu groß (höchstens ${MAX_GROESSE_MB} MB).`);
  if (!ERLAUBT[endung(datei.name)]) return antwort(415, false, `„${datei.name}“: Diese Dateiart geht nicht. Erlaubt: ${ERLAUBT_TEXT}.`);
  // Inhalt prüfen, nicht nur die Endung (lib/dateipruefung.ts)
  if (!(await fileInhaltPasst(endung(datei.name), datei))) return antwort(415, false, `„${datei.name}“: ${FALSCHER_INHALT}`);

  const ziel = await fragenZielPruefen(String(formular.get("fuer") ?? ""), ich.rolle === "admin");
  if (!ziel) return antwort(400, false, "Dieses Fach oder Thema gibt es nicht.");
  const notiz = String(formular.get("notiz") ?? "").trim().slice(0, 500);
  const kursFeld = formular.get("kurs");
  const kursId = kursFeld ? idAusText(kursFeld) : null;
  if (kursFeld && !kursId) return antwort(400, false, "Diesen Kurs gibt es für dich nicht.");
  if (kursId) {
    const erlaubt = ich.rolle === "mitglied" ? await kursIdsDesSchuelers(ich.id) : (await kurseDerLehrkraft(ich)).map((k) => k.id);
    if (!erlaubt.includes(kursId)) return antwort(400, false, "Diesen Kurs gibt es für dich nicht.");
  }

  if ((await hochgeladenHeute(ich.id)) >= MAX_PRO_TAG) {
    return antwort(429, false, `Du hast heute schon ${MAX_PRO_TAG} Dateien hochgeladen. Morgen geht's weiter.`);
  }

  try {
    await mitschriftSpeichern(ich.id, ziel, notiz, datei, kursId);
  } catch (e) {
    console.error("[mitschriften] Speichern fehlgeschlagen:", e);
    return antwort(500, false, "Speichern hat nicht geklappt. Bitte später nochmal versuchen.");
  }
  revalidatePath("/mitschriften");
  revalidatePath("/admin/mitschriften");
  revalidatePath("/unterricht/einreichungen");
  after(() =>
    kursId
      ? lehrkraefteBenachrichtigen(kursId, ich.benutzername, datei.name, notiz)
      : adminBenachrichtigen(
      "mitschrift",
      `Neue Mitschrift von ${ich.benutzername}`,
      `${ich.benutzername} hat „${datei.name}“ hochgeladen${notiz ? `:\n\n${notiz}` : "."}`,
      { text: "Mitschriften ansehen", pfad: "/admin/mitschriften" },
    ),
  );
  return antwort(200, true, `„${datei.name}“ ist angekommen. Danke!`);
}
