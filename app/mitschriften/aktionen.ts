"use server";
/** Server-Funktionen für hochgeladene Mitschriften. */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { mitschrift } from "@/lib/db/schema";
import { mitschriftEntfernen, mitschriftLesen } from "@/lib/mitschriften";
import { adminPflicht, nutzerPflicht } from "@/lib/session";
import { pruefeWahr, pruefeZahl } from "@/lib/eingaben";

function neuLaden() {
  revalidatePath("/mitschriften");
  revalidatePath("/admin/mitschriften");
}

/** Löschen: die eigene, noch nicht verarbeitete Datei – oder jede, wenn man Admin ist. */
export async function mitschriftLoeschen(id: number) {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  const m = await mitschriftLesen(id);
  if (!m) return;
  if (ich.rolle !== "admin" && !(m.userId === ich.id && m.status === "neu")) return;
  await mitschriftEntfernen(id);
  neuLaden();
}

/** Admin: als verarbeitet markieren (oder zurück auf neu). */
export async function mitschriftStatus(id: number, verarbeitet: boolean) {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  verarbeitet = pruefeWahr(verarbeitet, "verarbeitet");
  await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  await db.update(mitschrift).set({ status: verarbeitet ? "verarbeitet" : "neu" }).where(eq(mitschrift.id, id));
  neuLaden();
}
