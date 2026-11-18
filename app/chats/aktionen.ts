"use server";
/** Server-Funktionen für gespeicherte Tutor-Gespräche. Jede liest/ändert nur die eigenen. */
import { revalidatePath } from "next/cache";
import { chatLesen, chatsLesen, chatsLoeschen } from "@/lib/chats";
import { nutzerPflicht } from "@/lib/session";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";

const THEMA = /^[a-z0-9-]+\/[a-z0-9-]+$/;

/** Frühere Gespräche zu einem Thema ("fach/thema") für die Liste im Chatfenster. */
export async function chatsZumThema(thema: string) {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  thema = pruefeText(thema, "thema");
  const ich = await nutzerPflicht();
  if (!THEMA.test(thema)) return [];
  return (await chatsLesen(ich.id, { thema, max: 20 })).map((c) => ({ ...c, aktualisiertAm: c.aktualisiertAm.toISOString() }));
}

/** Ein eigenes Gespräch laden, um es weiterzuführen. */
export async function chatOeffnen(id: number) {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return null;
  const c = await chatLesen(ich.id, id);
  return c ? { id: c.id, bereich: c.bereich, titel: c.titel, nachrichten: c.nachrichten } : null;
}

export async function chatLoeschen(id: number) {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  await chatsLoeschen(ich.id, [id]);
  revalidatePath("/chats");
}

export async function alleChatsLoeschen() {
  const ich = await nutzerPflicht();
  await chatsLoeschen(ich.id, "alle");
  revalidatePath("/chats");
}
