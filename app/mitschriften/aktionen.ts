"use server";
/** Server-Funktionen für hochgeladene Mitschriften. */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { mitschrift } from "@/lib/db/schema";
import { mitschriftEntfernen, mitschriftLesen } from "@/lib/mitschriften";
import { adminPflicht, nutzerPflicht } from "@/lib/session";
import { pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import { funktionPflicht } from "@/lib/funktion-pflicht";

function neuLaden() {
  revalidatePath("/mitschriften");
  revalidatePath("/admin/mitschriften");
}

/** Löschen: die eigene, noch nicht verarbeitete Datei – oder jede, wenn man Admin ist. */
export async function mitschriftLoeschen(id: number) {
  await funktionPflicht("mitschriften");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  const m = await mitschriftLesen(id);
  if (!m) return;
  if (ich.rolle !== "admin" && !(m.userId === ich.id && m.status === "neu")) return;
  await mitschriftEntfernen(id);
  if (ich.rolle === "admin" && m.userId !== ich.id)
    await protokollieren("info", "stoff", `Mitschrift #${id} gelöscht`, { id: ich.id, name: ich.benutzername }, { zielId: m.userId });
  neuLaden();
}

/** Admin: als verarbeitet markieren (oder zurück auf neu). */
export async function mitschriftStatus(id: number, verarbeitet: boolean) {
  await funktionPflicht("mitschriften");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  verarbeitet = pruefeWahr(verarbeitet, "verarbeitet");
  const ich = await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  const [m] = await db.update(mitschrift).set({ status: verarbeitet ? "verarbeitet" : "neu" }).where(eq(mitschrift.id, id)).returning({ userId: mitschrift.userId });
  if (m)
    await protokollieren("info", "stoff", `Mitschrift #${id} ${verarbeitet ? "als verarbeitet freigegeben" : "zurück auf neu"}`, { id: ich.id, name: ich.benutzername }, { zielId: m.userId });
  neuLaden();
}
