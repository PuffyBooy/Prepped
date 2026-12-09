"use server";
/** Server-Funktionen für gespeicherte Tutor-Gespräche. Jede liest/ändert nur die eigenen. */
import { revalidatePath } from "next/cache";
import { chatLesen, chatsLesen, chatsLoeschen, karteAendern } from "@/lib/chats";
import { demoGesperrt, nutzerPflicht } from "@/lib/session";
import { pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { abgabeSetzen, blattLesen, darfBlattSehen, meineBlaetter } from "@/lib/abgaben";
import type { AbhakenKarte } from "@/lib/tutor-teile";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const THEMA = /^[a-z0-9-]+\/[a-z0-9-]+$/;

/** Frühere Gespräche zu einem Thema ("fach/thema") für die Liste im Chatfenster. */
export async function chatsZumThema(thema: string) {
  await funktionPflicht("ki_tutor");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  thema = pruefeText(thema, "thema");
  const ich = await nutzerPflicht();
  if (!THEMA.test(thema)) return [];
  // Seitenchat mit allgemeinem Tutor („allgemein/<fach>“ bzw. „allgemein/alle“): Gespräche heißen genau so, ohne „/bereich“ dahinter
  if (thema.startsWith("allgemein/")) {
    const allgemeine = await chatsLesen(ich.id, { thema: "allgemein", max: 60 });
    return allgemeine
      .filter((c) => thema === "allgemein/alle" || c.bereich === thema)
      .slice(0, 20)
      .map((c) => ({ ...c, aktualisiertAm: c.aktualisiertAm.toISOString() }));
  }
  return (await chatsLesen(ich.id, { thema, max: 20 })).map((c) => ({ ...c, aktualisiertAm: c.aktualisiertAm.toISOString() }));
}

/** Ein eigenes Gespräch laden, um es weiterzuführen. */
export async function chatOeffnen(id: number) {
  await funktionPflicht("ki_tutor");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return null;
  const c = await chatLesen(ich.id, id);
  return c ? { id: c.id, bereich: c.bereich, titel: c.titel, nachrichten: c.nachrichten } : null;
}

export async function chatLoeschen(id: number) {
  await funktionPflicht("ki_tutor");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  await chatsLoeschen(ich.id, [id]);
  revalidatePath("/chats");
}

export async function alleChatsLoeschen() {
  await funktionPflicht("ki_tutor");
  const ich = await nutzerPflicht();
  await chatsLoeschen(ich.id, "alle");
  revalidatePath("/chats");
}

/**
 * „2.18 als erledigt abhaken?“ im Tutor: Ja oder Nein. Nur so wird abgehakt – die KI selbst kann es nicht.
 * Blatt und Beispiel kommen aus der gespeicherten Karte im eigenen Gespräch (nicht vom Browser), abgehakt wird
 * mit denselben Prüfungen wie auf der Seite „Abgaben“ (abgabeSetzen: Beispiel auf dem Blatt, Frist/Sperre).
 */
export async function abhakenBestaetigen(chatId: number, karteId: string, ja: boolean): Promise<{ ok: boolean; karte?: AbhakenKarte; text?: string }> {
  await funktionPflicht("ki_tutor");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  chatId = pruefeZahl(chatId, "chatId");
  karteId = pruefeText(karteId, "karteId", 40);
  ja = pruefeWahr(ja, "ja");
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) return { ok: false, text: "In der Ansicht als andere Person geht das nicht." };
  const karte = await karteAendern<AbhakenKarte>(ich.id, chatId, karteId, async (k) => {
    if (k.art !== "abhaken" || k.status !== "offen") return null;
    if (!ja) return { ...k, status: "nein" };
    const blatt = await blattLesen(k.blattId);
    if (!blatt || !(await darfBlattSehen(ich.id, blatt))) return { ...k, status: "fehler", hinweis: "Dieses Blatt gibt es für dich nicht mehr." };
    const e = await abgabeSetzen(ich.id, blatt, k.beispiel, true);
    if (!e.ok) return { ...k, status: "fehler", hinweis: e.text ?? "Hat nicht geklappt." };
    const neu = (await meineBlaetter(ich.id)).find((x) => x.blatt.id === blatt.id);
    return { ...k, status: "erledigt", verspaetet: Boolean(e.verspaetet), ...(neu ? { stand: { erledigt: neu.stand.erledigt, noetig: neu.stand.noetig, gesamt: neu.stand.gesamt, schwelle: neu.blatt.schwelle } } : {}) };
  });
  if (!karte) return { ok: false, text: "Diese Frage ist schon beantwortet oder nicht mehr da." };
  if (ja) revalidatePath("/abgaben");
  return { ok: karte.status !== "fehler", karte, text: karte.hinweis };
}
