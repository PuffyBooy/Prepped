"use server";
import { demoGesperrt } from "@/lib/session";
/** Einladung mit einem schon bestehenden Account annehmen (wer eingeloggt den Link öffnet). */
import { redirect } from "next/navigation";
import { after } from "next/server";
import { einladungAnwenden, nutzungReservieren } from "@/lib/einladungen";
import { adminBenachrichtigen } from "@/lib/mail";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { nutzerPflicht } from "@/lib/session";
import { pruefeText } from "@/lib/eingaben";

export async function einladungAnnehmen(token: string): Promise<{ fehler: string }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  token = pruefeText(token, "token");
  const demo = await demoGesperrt();
  if (demo) return { fehler: demo };
  const ich = await nutzerPflicht();
  const e = await nutzungReservieren(String(token));
  if (!e) return { fehler: "Dieser Einladungslink ist nicht mehr gültig." };
  await einladungAnwenden(ich.id, e);
  await protokollieren("info", "einladungen", `${ich.benutzername} hat eine Einladung (${e.rolle}) mit dem bestehenden Account angenommen`, { id: ich.id, name: ich.benutzername }, await klassenBezug(e.klasseId));
  after(() =>
    adminBenachrichtigen("einladung", `Einladung angenommen: ${ich.benutzername}`, `${ich.benutzername} hat eine Einladung mit dem bestehenden Account angenommen.`, {
      text: "Nutzer ansehen",
      pfad: "/admin/nutzer",
    }),
  );
  redirect(e.rolle === "lehrkraft" ? "/unterricht" : e.klasseId ? "/abgaben" : "/");
}
