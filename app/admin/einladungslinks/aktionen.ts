"use server";
import { revalidatePath } from "next/cache";
import { wertungSetzen } from "@/lib/einladen-programm";
import { adminPflicht } from "@/lib/session";

/** Etappe 9 · Admin: verdächtige Einladung freigeben (zählt dann) oder sperren (zählt nie) */
export async function einladungWerten(id: string, status: "frei" | "gesperrt"): Promise<{ ok: boolean }> {
  const admin = await adminPflicht();
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(id) || (status !== "frei" && status !== "gesperrt")) return { ok: false };
  await wertungSetzen([id], status, { id: admin.id, name: admin.benutzername });
  revalidatePath("/admin/einladungslinks/programm");
  return { ok: true };
}
