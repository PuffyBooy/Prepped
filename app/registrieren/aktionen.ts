"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth, BENUTZERNAME_MUSTER, MIN_PASSWORT_LAENGE, platzhalterEmail } from "@/lib/auth";
import { klassenCodeLesen } from "@/lib/einstellungen";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

export type RegistrierenStatus = { fehler?: string; benutzername?: string };

const eingabeSchema = z
  .object({
    benutzername: z
      .string()
      .trim()
      .toLowerCase()
      .regex(BENUTZERNAME_MUSTER, "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich."),
    passwort: z.string().min(MIN_PASSWORT_LAENGE, `Das Passwort braucht mindestens ${MIN_PASSWORT_LAENGE} Zeichen.`).max(128),
    passwort2: z.string(),
    klassenCode: z.string().trim().min(1, "Bitte gib den Klassen-Code ein."),
    hinweisGelesen: z.literal("ja", { message: "Bitte bestätige den Hinweis zur Statistik." }),
  })
  .refine((d) => d.passwort === d.passwort2, { message: "Die beiden Passwörter sind nicht gleich.", path: ["passwort2"] });

/** Vergleicht zwei Texte so, dass man an der Antwortzeit nicht erkennt, wie viel gestimmt hat. */
function gleich(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Server-Funktion für das Registrieren-Formular. Prüft ZUERST den Klassen-Code. */
export async function registrieren(_vorher: RegistrierenStatus, formular: FormData): Promise<RegistrierenStatus> {
  const h = await headers();
  const benutzernameRoh = String(formular.get("benutzername") ?? "");

  if (!versuchErlaubt(`registrieren:${ipAusHeadern(h)}`, 10, 15)) {
    return { fehler: "Zu viele Versuche. Bitte warte 15 Minuten.", benutzername: benutzernameRoh };
  }

  const geprueft = eingabeSchema.safeParse({
    benutzername: benutzernameRoh,
    passwort: formular.get("passwort"),
    passwort2: formular.get("passwort2"),
    klassenCode: formular.get("klassenCode"),
    hinweisGelesen: formular.get("hinweisGelesen"),
  });
  if (!geprueft.success) {
    return { fehler: geprueft.error.issues[0]?.message ?? "Bitte prüfe deine Eingaben.", benutzername: benutzernameRoh };
  }
  const d = geprueft.data;

  const richtigerCode = await klassenCodeLesen();
  if (!richtigerCode) return { fehler: "Die Registrierung ist gerade geschlossen.", benutzername: d.benutzername };
  if (!gleich(d.klassenCode, richtigerCode)) {
    return { fehler: "Der Klassen-Code stimmt nicht.", benutzername: d.benutzername };
  }

  try {
    // Legt den Account an und meldet gleich an (setzt das Session-Cookie).
    await auth.api.signUpEmail({
      body: {
        email: platzhalterEmail(d.benutzername),
        name: d.benutzername,
        username: d.benutzername,
        displayUsername: d.benutzername,
        password: d.passwort,
      },
      headers: h,
    });
  } catch (e) {
    if (e instanceof APIError) {
      const code = (e.body as { code?: string } | undefined)?.code ?? "";
      if (code.includes("USERNAME") || code.includes("USER_ALREADY_EXISTS")) {
        return { fehler: "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.", benutzername: d.benutzername };
      }
      if (code.includes("PASSWORD")) return { fehler: "Das Passwort ist zu kurz oder zu lang.", benutzername: d.benutzername };
    }
    console.error("[registrieren]", e);
    return { fehler: "Das hat nicht geklappt. Versuch es bitte nochmal.", benutzername: d.benutzername };
  }

  redirect("/");
}
