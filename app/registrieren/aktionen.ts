"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { adminBenachrichtigen } from "@/lib/mail";
import { protokollieren } from "@/lib/protokoll";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { auth, BENUTZERNAME_MUSTER, MIN_PASSWORT_LAENGE } from "@/lib/auth";
import { db } from "@/lib/db";
import { klassenMitglied, user } from "@/lib/db/schema";
import { klassenCodeLesen } from "@/lib/einstellungen";
import { EINLADUNG_ROLLEN, type Einladung, einladungAnwenden, type EinladungRolle, nutzungReservieren, nutzungZurueckgeben } from "@/lib/einladungen";
import { klasseZuCode } from "@/lib/klassen";
import { ipAusHeadern, bremse } from "@/lib/versuchsbremse";
import { botPruefenFormular } from "@/lib/botschutz";
import { pruefeFormular } from "@/lib/eingaben";

export type RegistrierenStatus = { fehler?: string; benutzername?: string; email?: string; vorname?: string; nachname?: string };

const eingabeSchema = z
  .object({
    benutzername: z
      .string()
      .trim()
      .toLowerCase()
      .regex(BENUTZERNAME_MUSTER, "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich."),
    email: z.string().trim().toLowerCase().email("Bitte eine gültige E-Mail-Adresse angeben.").max(200),
    passwort: z.string().min(MIN_PASSWORT_LAENGE, `Das Passwort braucht mindestens ${MIN_PASSWORT_LAENGE} Zeichen.`).max(128),
    passwort2: z.string(),
    vorname: z.string().trim().min(1, "Bitte gib deinen Vornamen ein.").max(60).regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, "Vorname: bitte nur Buchstaben."),
    nachname: z.string().trim().min(1, "Bitte gib deinen Nachnamen ein.").max(60).regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, "Nachname: bitte nur Buchstaben."),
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

/**
 * Server-Funktion für das Registrieren-Formular. Prüft ZUERST den Klassen-Code
 * oder – bei einem Einladungslink (Feld "einladung") – die Einladung.
 */
export async function registrieren(_vorher: RegistrierenStatus, formular: FormData): Promise<RegistrierenStatus> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const h = await headers();
  const benutzernameRoh = String(formular.get("benutzername") ?? "");
  const token = String(formular.get("einladung") ?? "").trim();

  // Bot-Schutz: am Server, bevor irgendetwas verarbeitet wird
  const bot = botPruefenFormular(formular);
  if (bot) return { fehler: bot, benutzername: benutzernameRoh };
  if (bremse("registrieren", ipAusHeadern(h))) {
    return { fehler: "Zu viele Versuche. Bitte warte 15 Minuten.", benutzername: benutzernameRoh };
  }

  const geprueft = eingabeSchema.safeParse({
    benutzername: benutzernameRoh,
    email: formular.get("email") ?? "",
    passwort: formular.get("passwort"),
    passwort2: formular.get("passwort2"),
    vorname: formular.get("vorname") ?? "",
    nachname: formular.get("nachname") ?? "",
    // mit Einladung braucht es keinen Code
    klassenCode: token ? "einladung" : formular.get("klassenCode"),
    hinweisGelesen: formular.get("hinweisGelesen"),
  });
  if (!geprueft.success) {
    return {
      fehler: geprueft.error.issues[0]?.message ?? "Bitte prüfe deine Eingaben.",
      benutzername: benutzernameRoh,
      email: String(formular.get("email") ?? ""),
      vorname: String(formular.get("vorname") ?? ""),
      nachname: String(formular.get("nachname") ?? ""),
    };
  }
  const d = geprueft.data;
  const zurueck = { benutzername: d.benutzername, email: d.email, vorname: d.vorname, nachname: d.nachname };
  const [schonDa] = await db.select({ id: user.id }).from(user).where(eq(user.email, d.email));
  if (schonDa) return { fehler: "Mit dieser E-Mail-Adresse gibt es schon einen Account. Passwort vergessen? Dann über „Passwort vergessen“ ein neues festlegen.", ...zurueck };

  let einl: Einladung | null = null;
  let perCode = false;
  let klassenTreffer: { id: number; name: string } | null = null;
  if (token) {
    // Nutzung gleich reservieren (scheitert das Anlegen, wird sie unten zurückgegeben)
    einl = await nutzungReservieren(token);
    if (!einl) return { fehler: "Dieser Einladungslink ist nicht mehr gültig. Bitte frag nach einem neuen.", ...zurueck };
  } else {
    // Gültig ist ein Zugangscode (bringt Rolle und/oder Klasse), der allgemeine Code (Admin → Einladungen & Codes)
    // oder der Code einer Klasse (dann gleich beitreten).
    einl = await nutzungReservieren(d.klassenCode, true);
    perCode = Boolean(einl);
    if (!einl) {
      const richtigerCode = await klassenCodeLesen();
      const allgemeinOk = Boolean(richtigerCode) && gleich(d.klassenCode, richtigerCode!);
      klassenTreffer = allgemeinOk ? null : await klasseZuCode(d.klassenCode);
      if (!allgemeinOk && !klassenTreffer) {
        return { fehler: "Der Code stimmt nicht.", ...zurueck };
      }
    }
  }

  try {
    // Legt den Account an und meldet gleich an (setzt das Session-Cookie).
    const neu = await auth.api.signUpEmail({
      body: {
        email: d.email,
        name: d.benutzername,
        username: d.benutzername,
        displayUsername: d.benutzername,
        password: d.passwort,
        vorname: d.vorname,
        nachname: d.nachname,
      },
      headers: h,
    });
    if (einl) {
      await einladungAnwenden(neu.user.id, einl);
    } else if (klassenTreffer) {
      await db.insert(klassenMitglied).values({ klasseId: klassenTreffer.id, userId: neu.user.id, rolle: "schueler" }).onConflictDoNothing();
    }
  } catch (e) {
    if (einl) await nutzungZurueckgeben(einl.id);
    if (e instanceof APIError) {
      const code = (e.body as { code?: string } | undefined)?.code ?? "";
      if (code.includes("USERNAME") || code.includes("USER_ALREADY_EXISTS")) {
        return { fehler: "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.", ...zurueck };
      }
      if (code.includes("PASSWORD")) return { fehler: "Das Passwort ist zu kurz oder zu lang.", ...zurueck };
    }
    console.error("[registrieren]", e);
    return { fehler: "Das hat nicht geklappt. Versuch es bitte nochmal.", ...zurueck };
  }

  const wie = einl
    ? `${perCode ? "mit einem Zugangscode" : "über einen Einladungslink"} als ${EINLADUNG_ROLLEN[einl.rolle as EinladungRolle] ?? einl.rolle}${einl.notiz ? ` („${einl.notiz}“)` : ""}`
    : klassenTreffer
      ? `mit dem Code der Klasse ${klassenTreffer.name}`
      : "mit dem allgemeinen Klassen-Code";
  await protokollieren("info", einl ? "einladungen" : "konten", `${d.benutzername} hat sich ${wie} registriert`);
  after(() =>
    adminBenachrichtigen(
      einl ? "einladung" : "registrierung",
      `${einl ? "Einladung angenommen" : "Neue Registrierung"}: ${d.benutzername}`,
      `${d.benutzername} hat sich ${wie} registriert.\n\nWenn du die Person nicht kennst: im Admin-Bereich sperren oder löschen.`,
      { text: "Nutzer ansehen", pfad: "/admin/nutzer" },
    ),
  );
  redirect(einl?.rolle === "lehrkraft" ? "/unterricht" : einl?.klasseId || klassenTreffer ? "/abgaben" : "/");
}
