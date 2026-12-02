"use server";
/** Beispielkurs anlegen / löschen (lib/beispielkurs.ts) */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { beispielkursAnlegen, beispielkursLoeschen } from "@/lib/beispielkurs";
import { protokollieren } from "@/lib/protokoll";
import { lehrkraftPflicht } from "@/lib/session";
import { funktionPflicht } from "@/lib/funktion-pflicht";

export async function beispielkursAnlegenAktion() {
  await funktionPflicht("unterricht");
  const ich = await lehrkraftPflicht();
  // in der Demo gibt es schon Beispieldaten; beim „Als Nutzer ansehen“ wird nichts geändert
  if (ich.demo || ich.ansichtVon) redirect("/unterricht");
  const kursId = await beispielkursAnlegen(ich.id);
  await protokollieren("info", "klassen", `${ich.benutzername} hat einen Beispielkurs angelegt`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/unterricht");
  redirect(`/unterricht/kurs/${kursId}`);
}

export async function beispielkursLoeschenAktion() {
  await funktionPflicht("unterricht");
  const ich = await lehrkraftPflicht();
  if (ich.ansichtVon) redirect("/unterricht");
  await beispielkursLoeschen(ich.id);
  revalidatePath("/unterricht");
  redirect("/unterricht");
}
