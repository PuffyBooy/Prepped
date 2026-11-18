"use server";
import { APIError } from "better-auth/api";
import { redirect } from "next/navigation";
import { auth, MIN_PASSWORT_LAENGE } from "@/lib/auth";
import { headers } from "next/headers";
import { bremse, ipAusHeadern, warteText } from "@/lib/versuchsbremse";
import { pruefeFormular } from "@/lib/eingaben";

export type Status = { fehler: string } | null;

export async function passwortNeuSetzen(_vorher: Status, formular: FormData): Promise<Status> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const warten = bremse("passwortNeu", ipAusHeadern(await headers()));
  if (warten) return { fehler: warteText(warten) };
  const token = String(formular.get("token") ?? "");
  const pw = String(formular.get("passwort") ?? "");
  // Better-Auth-Token: nur Buchstaben und Ziffern, feste Länge – alles andere gar nicht erst weitergeben
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return { fehler: "Der Link ist ungültig. Fordere unter „Passwort vergessen“ einen neuen an." };
  if (pw.length < MIN_PASSWORT_LAENGE) return { fehler: `Das Passwort braucht mindestens ${MIN_PASSWORT_LAENGE} Zeichen.` };
  if (pw.length > 128) return { fehler: "Das Passwort ist zu lang." };
  if (pw !== formular.get("passwort2")) return { fehler: "Die beiden Passwörter sind nicht gleich." };
  try {
    await auth.api.resetPassword({ body: { newPassword: pw, token } });
  } catch (e) {
    if (e instanceof APIError) return { fehler: "Der Link ist abgelaufen oder wurde schon benutzt. Fordere unter „Passwort vergessen“ einen neuen an." };
    console.error("[passwort-neu]", e);
    return { fehler: "Das hat nicht geklappt. Versuch es bitte nochmal." };
  }
  redirect("/login?passwort=neu");
}
