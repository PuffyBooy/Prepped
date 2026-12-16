"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { APIError, createEmailVerificationToken } from "better-auth/api";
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
import {
  EINLADUNG_ROLLEN,
  type Einladung,
  einladungAnwenden,
  type EinladungRolle,
  nutzungReservieren,
  nutzungZurueckgeben,
} from "@/lib/einladungen";
import { klasseZuCode } from "@/lib/klassen";
import { benutzernamePruefen, VERGEBEN_TEXT } from "@/lib/benutzername";
import { klarnameFehler } from "@/lib/namenspruefung";
import { ipAusHeadern, bremse, warteSekunden } from "@/lib/versuchsbremse";
import { willkommensMail } from "@/lib/konto-mails";
import { botPruefenFormular } from "@/lib/botschutz";
import { pruefeFormular } from "@/lib/eingaben";
import { alsNutzer } from "@/lib/db/rls";
import { ALTER_FEHLT, elternEmailMerken, elternEmailPruefen, elternMailAnfordern } from "@/lib/eltern";
import { einladungZuordnen } from "@/lib/einladungslinks";
import { hauptSchuleSetzen, installationsSchule, schuleBeitreten, type SchulRolle } from "@/lib/schulen";
import { istSchulInstallation } from "@/lib/schul-installation";
import { schalterStufe } from "@/lib/schalter";
import { istSchulform } from "@/lib/schulform";
import { schulformMerken } from "@/lib/schulform-server";
import {
  offeneRegistrierungLesen,
  schulCodeAusFormular,
  schuleDerKlasse,
  schulIdAusFormular,
  schulWahlPruefen,
} from "@/lib/schulwahl";

export type RegistrierenStatus = {
  fehler?: string;
  /** zu welchem Schritt der Oberfläche der Fehler gehört (1 = Konto, 2 = Schule und Klasse) */
  schritt?: 1 | 2;
  benutzername?: string;
  email?: string;
  vorname?: string;
  nachname?: string;
  /** Etappe 8: Benutzername vergeben oder gesperrt – bis zu 3 freie Vorschläge (lib/benutzername.ts) */
  vorschlaege?: string[];
};

const eingabeSchema = z
  .object({
    benutzername: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        BENUTZERNAME_MUSTER,
        "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.",
      ),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Bitte eine gültige E-Mail-Adresse angeben.")
      .max(200),
    passwort: z
      .string()
      .min(
        MIN_PASSWORT_LAENGE,
        `Das Passwort braucht mindestens ${MIN_PASSWORT_LAENGE} Zeichen.`,
      )
      .max(128),
    // „Passwort wiederholen“ gibt es im Formular nicht mehr – schickt es jemand trotzdem mit, muss es gleich sein
    passwort2: z.string().optional(),
    vorname: z
      .string()
      .trim()
      .min(1, "Bitte gib deinen Vornamen ein.")
      .max(60)
      .regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, "Vorname: bitte nur Buchstaben."),
    nachname: z
      .string()
      .trim()
      .min(1, "Bitte gib deinen Nachnamen ein.")
      .max(60)
      .regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, "Nachname: bitte nur Buchstaben."),
    // leer = ohne Code (nur bei offener Registrierung, siehe unten)
    klassenCode: z.string().trim().max(60, "Der Code ist zu lang."),
    hinweisGelesen: z.literal("ja", {
      message: "Bitte setz den Haken: Ohne dein OK zu den Nutzungsbedingungen können wir dein Konto nicht anlegen.",
    }),
  })
  .refine((d) => d.passwort2 === undefined || d.passwort === d.passwort2, {
    message: "Die beiden Passwörter sind nicht gleich.",
    path: ["passwort2"],
  });

/** Vergleicht zwei Texte so, dass man an der Antwortzeit nicht erkennt, wie viel gestimmt hat. */
function gleich(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * Server-Funktion für das Registrieren-Formular. Prüft ZUERST den Klassen-Code
 * oder – bei einem Einladungslink (Feld "einladung") – die Einladung. Ohne Code geht es nur, wenn die offene
 * Registrierung an ist (Admin-Schalter, lib/schulwahl.ts). Die Schule (optional) und ihr Schul-Code werden ebenfalls
 * vorher geprüft, damit bei einem falschen Schul-Code kein Account entsteht.
 */
export async function registrieren(
  _vorher: RegistrierenStatus,
  formular: FormData,
): Promise<RegistrierenStatus> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const h = await headers();
  const benutzernameRoh = String(formular.get("benutzername") ?? "");
  const token = String(formular.get("einladung") ?? "").trim();

  // Bot-Schutz: am Server, bevor irgendetwas verarbeitet wird
  const bot = botPruefenFormular(formular);
  if (bot) return { fehler: bot, benutzername: benutzernameRoh };
  if (bremse("registrieren", ipAusHeadern(h))) {
    return {
      fehler: "Zu viele Versuche. Bitte warte 15 Minuten.",
      benutzername: benutzernameRoh,
    };
  }

  const geprueft = eingabeSchema.safeParse({
    benutzername: benutzernameRoh,
    email: formular.get("email") ?? "",
    passwort: formular.get("passwort"),
    passwort2: formular.get("passwort2") ?? undefined,
    vorname: formular.get("vorname") ?? "",
    nachname: formular.get("nachname") ?? "",
    // mit Einladung braucht es keinen Code
    klassenCode: token ? "einladung" : (formular.get("klassenCode") ?? ""),
    hinweisGelesen: formular.get("hinweisGelesen"),
  });
  if (!geprueft.success) {
    const fehler = geprueft.error.issues[0];
    const feld = String(fehler?.path[0] ?? "");
    return {
      fehler: fehler?.message ?? "Bitte prüfe deine Eingaben.",
      schritt: feld === "klassenCode" || feld === "hinweisGelesen" ? 2 : 1,
      benutzername: benutzernameRoh,
      email: String(formular.get("email") ?? ""),
      vorname: String(formular.get("vorname") ?? ""),
      nachname: String(formular.get("nachname") ?? ""),
    };
  }
  const d = geprueft.data;
  const zurueck = {
    benutzername: d.benutzername,
    email: d.email,
    vorname: d.vorname,
    nachname: d.nachname,
  };
  // Etappe 4: „Bist du mindestens 14?“ (Pflicht für Schüler:innen – geprüft unten, sobald die Rolle feststeht: eine
  // Einladung bzw. ein Zugangscode kann eine Lehrkraft machen) und die Adresse der Eltern (optional)
  const mind14Roh = formular.get("mind14");
  const mind14 = mind14Roh === "ja" ? true : mind14Roh === "nein" ? false : null;
  const elternRoh = mind14 === false ? String(formular.get("elternEmail") ?? "").trim() : "";
  const eltern = elternRoh ? elternEmailPruefen(elternRoh, d.email) : null;
  if (eltern && "fehler" in eltern) return { fehler: `E-Mail deiner Eltern: ${eltern.fehler}`, schritt: 2, ...zurueck };
  // Vor- und Nachname: keine Beleidigungen, NS-Wörter oder „Admin“ (lib/namenspruefung.ts)
  const klarFehler = klarnameFehler(d.vorname, d.nachname);
  if (klarFehler) return { fehler: klarFehler, schritt: 1, ...zurueck };
  // Etappe 8: Benutzername frei, nicht zu ähnlich (lena.maier = lena_maier), nicht reserviert, kein gesperrtes Wort
  const namePruefung = await benutzernamePruefen(d.benutzername, { vorname: d.vorname, nachname: d.nachname });
  if (!namePruefung.ok) return { fehler: namePruefung.fehler, schritt: 1, vorschlaege: namePruefung.vorschlaege, ...zurueck };
  const [schonDa] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, d.email));
  if (schonDa)
    return {
      fehler:
        "Mit dieser E-Mail-Adresse gibt es schon einen Account. Passwort vergessen? Dann über „Passwort vergessen“ ein neues festlegen.",
      schritt: 1,
      ...zurueck,
    };

  // Schule (optional): vorher prüfen, damit ein falscher Schul-Code keinen Account anlegt
  // Schul-Installation (lib/schul-installation.ts): keine Schulwahl – die Schule der Installation kommt unten dazu
  const eigene = istSchulInstallation();
  const schuleId = eigene ? null : schulIdAusFormular(formular.get("schuleId"));
  const schulCode = eigene ? "" : schulCodeAusFormular(formular.get("schulCode"));
  if (schulCode && !schuleId)
    return {
      fehler:
        "Bitte wähle zuerst deine Schule aus – der Schul-Code gehört zu ihr.",
      schritt: 2,
      ...zurueck,
    };
  if (schuleId) {
    const w = await schulWahlPruefen(schuleId, schulCode);
    if (!w.ok) return { fehler: w.fehler, schritt: 2, ...zurueck };
  }

  // ohne Code: nur bei offener Registrierung
  const ohneCode = !token && d.klassenCode === "";
  if (ohneCode && !(await offeneRegistrierungLesen()))
    return {
      fehler: "Bitte gib den Code von deiner Lehrkraft oder Schule ein.",
      schritt: 2,
      ...zurueck,
    };

  let einl: Einladung | null = null;
  let perCode = false;
  let klassenTreffer: { id: number; name: string } | null = null;
  let neueId = "";
  if (token) {
    // Nutzung gleich reservieren (scheitert das Anlegen, wird sie unten zurückgegeben)
    einl = await nutzungReservieren(token);
    if (!einl)
      return {
        fehler:
          "Dieser Einladungslink ist nicht mehr gültig. Bitte frag nach einem neuen.",
        schritt: 2,
        ...zurueck,
      };
  } else if (!ohneCode) {
    // Gültig ist ein Zugangscode (bringt Rolle und/oder Klasse), der allgemeine Code (Admin → Einladungen & Codes)
    // oder der Code einer Klasse (dann gleich beitreten).
    einl = await nutzungReservieren(d.klassenCode, true);
    perCode = Boolean(einl);
    if (!einl) {
      const richtigerCode = await klassenCodeLesen();
      const allgemeinOk =
        Boolean(richtigerCode) && gleich(d.klassenCode, richtigerCode!);
      klassenTreffer = allgemeinOk ? null : await klasseZuCode(d.klassenCode);
      if (!allgemeinOk && !klassenTreffer) {
        return { fehler: "Der Code stimmt nicht.", schritt: 2, ...zurueck };
      }
    }
  }

  // Fast alles in Prepped ist KI: Schüler:innen müssen „Bist du mindestens 14?“ beantworten (unter 14 ist erlaubt –
  // dann braucht die KI das OK der Eltern, lib/eltern.ts). Lehrkräfte (Einladung/Zugangscode als Lehrkraft) nicht.
  if (mind14 === null && einl?.rolle !== "lehrkraft") {
    if (einl) await nutzungZurueckgeben(einl.id);
    return { fehler: ALTER_FEHLT, schritt: 2, ...zurueck };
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
    neueId = neu.user.id;
    if (einl) {
      await einladungAnwenden(neu.user.id, einl);
    } else if (klassenTreffer) {
      await db
        .insert(klassenMitglied)
        .values({
          klasseId: klassenTreffer.id,
          userId: neu.user.id,
          rolle: "schueler",
        })
        .onConflictDoNothing();
    }
  } catch (e) {
    if (einl) await nutzungZurueckgeben(einl.id);
    // gleichzeitig vergeben: eindeutiger Index auf benutzername_schluessel (lib/auth.ts setzt ihn beim Anlegen)
    if (/benutzername_schluessel|username_unique/.test(String((e as { cause?: unknown })?.cause ?? "") + String(e))) {
      return { fehler: VERGEBEN_TEXT, schritt: 1, ...zurueck };
    }
    if (e instanceof APIError) {
      const code = (e.body as { code?: string } | undefined)?.code ?? "";
      if (code.includes("USERNAME") || code.includes("USER_ALREADY_EXISTS")) {
        return {
          fehler:
            "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.",
          schritt: 1,
          ...zurueck,
        };
      }
      if (code.includes("PASSWORD"))
        return { fehler: "Das Passwort ist zu kurz oder zu lang.", schritt: 1, ...zurueck };
    }
    console.error("[registrieren]", e);
    return {
      fehler: "Das hat nicht geklappt. Versuch es bitte nochmal.",
      ...zurueck,
    };
  }

  // Etappe 5: über einen persönlichen Einladungslink (/e/<code>) gekommen? → user.eingeladenVon (lib/einladungslinks.ts)
  await einladungZuordnen(neueId);

  // Schulen: die gewählte (bestätigt per Schul-Code oder Schul-Mail) und die Schule der Klasse aus dem Code bzw. der
  // Einladung (in eine Klasse gesetzt von einer Lehrkraft = bestätigt). Scheitert das, bleibt der Account trotzdem.
  try {
    const schulRolle: SchulRolle =
      einl?.rolle === "lehrkraft" ? "lehrkraft" : "schueler";
    // Die Anfrage hat noch kein Login-Cookie: für die Regeln (RLS auf schul_mitglied) ausdrücklich als die neue Person
    await alsNutzer(
      {
        id: neueId,
        rolle: einl?.rolle === "lehrkraft" ? "lehrkraft" : "mitglied",
      },
      async () => {
        if (schuleId)
          await schuleBeitreten(neueId, schuleId, {
            rolle: schulRolle,
            email: d.email,
            code: schulCode || null,
          });
        const klasseId = einl?.klasseId ?? klassenTreffer?.id ?? null;
        const klassenSchule = klasseId ? await schuleDerKlasse(klasseId) : null;
        if (klassenSchule)
          await schuleBeitreten(neueId, klassenSchule, {
            rolle: schulRolle,
            email: d.email,
            bestaetigt: "lehrkraft",
          });
        // Schul-Installation: immer zur Schule der Installation, und sie ist die Hauptschule. Wer mit
        // Code oder Einladung kommt, ist bestätigt (zählt für die Pläne der Schule); ohne Code nur per Schul-Mail.
        // Gibt es die Schule in dieser Datenbank noch nicht, passiert nichts.
        const inst = eigene ? await installationsSchule() : null;
        if (inst)
          await schuleBeitreten(neueId, inst.id, {
            rolle: schulRolle,
            email: d.email,
            bestaetigt: ohneCode ? null : "code",
          });
        if (inst) await hauptSchuleSetzen(neueId, inst.id);
      },
    );
  } catch (e) {
    console.error("[registrieren] Schule:", e);
  }

  // Schalter „schulform“ (lib/schulform.ts): ohne Schule einmal die Schulform – mit Schule kommt sie automatisch aus der
  // Schule. Leer = „weiß ich nicht“. Nur gemerkt, nie Pflicht; scheitert es, bleibt der Account trotzdem.
  const schulformRoh = String(formular.get("schulform") ?? "");
  if (!schuleId && !eigene && istSchulform(schulformRoh)) {
    try {
      if ((await schalterStufe("schulform")) !== "aus") await schulformMerken(neueId, schulformRoh);
    } catch (e) {
      console.error("[registrieren] Schulform:", e);
    }
  }

  // Etappe 4: Alter und Eltern (nur Schüler:innen). Unter 14 mit Adresse der Eltern: die Mail mit dem Zustimmungs-Link
  // geht gleich – unabhängig vom Schalter „eltern_zustimmung“ (Kinderschutz streng, fast alles ist KI). Klappt das
  // Verschicken nicht (Mail-Versand nicht eingerichtet …), wird die Adresse wenigstens gemerkt (Konto → Alter und Eltern).
  if (mind14 !== null && (einl?.rolle ?? "mitglied") === "mitglied") {
    try {
      await db.update(user).set({ mind14 }).where(eq(user.id, neueId));
      if (eltern && "email" in eltern) {
        const r = await elternMailAnfordern({ id: neueId, benutzername: d.benutzername, vorname: d.vorname, email: d.email }, eltern.email);
        if (!r.ok) await elternEmailMerken(neueId, eltern.email);
      }
    } catch (e) {
      console.error("[registrieren] Alter/Eltern:", e);
    }
  }

  const wie = einl
    ? `${perCode ? "mit einem Zugangscode" : "über einen Einladungslink"} als ${EINLADUNG_ROLLEN[einl.rolle as EinladungRolle] ?? einl.rolle}${einl.notiz ? ` („${einl.notiz}“)` : ""}`
    : klassenTreffer
      ? `mit dem Code der Klasse ${klassenTreffer.name}`
      : ohneCode
        ? "ohne Code"
        : "mit dem allgemeinen Klassen-Code";
  await protokollieren(
    "info",
    einl ? "einladungen" : "konten",
    `${d.benutzername} hat sich ${wie} registriert`,
  );
  after(() =>
    adminBenachrichtigen(
      einl ? "einladung" : "registrierung",
      `${einl ? "Einladung angenommen" : "Neue Registrierung"}: ${d.benutzername}`,
      `${d.benutzername} hat sich ${wie} registriert.\n\nWenn du die Person nicht kennst: im Admin-Bereich sperren oder löschen.`,
      { text: "Nutzer ansehen", pfad: "/admin/nutzer" },
    ),
  );
  // Willkommens-Mail mit 6-stelligem Code (für /registrieren/bestaetigen) und Bestätigungs-Link als zweitem Weg.
  // Better Auth schickt beim Anlegen nichts selbst (emailVerification.sendOnSignUp: false in lib/auth.ts).
  try {
    const code = await auth.api.createVerificationOTP({
      body: { email: d.email, type: "email-verification" },
    });
    // Link-Token wie bei Better Auth selbst (signiert, an die Person gebunden)
    const token = await createEmailVerificationToken(
      (await auth.$context).secret,
      d.email,
      undefined,
      auth.options.emailVerification?.expiresIn,
      { userId: neueId },
    );
    await willkommensMail(
      { id: neueId, email: d.email, name: d.benutzername, username: d.benutzername },
      token,
      code,
    );
    // gerade ein Code verschickt: „Neuen Code schicken“ erst nach der Wartezeit (app/registrieren/bestaetigen/aktionen.ts)
    warteSekunden(`bestaetigungsCodeWarte:${neueId}`, 1, 0.75);
  } catch (e) {
    console.error("[registrieren] Willkommens-Mail:", e);
  }

  const ziel =
    einl?.rolle === "lehrkraft"
      ? "/unterricht"
      : einl?.klasseId || klassenTreffer
        ? "/abgaben"
        : "/";
  // Schritt 3: E-Mail mit dem Code bestätigen (oder „Später bestätigen“ → ziel)
  redirect(`/registrieren/bestaetigen?weiter=${encodeURIComponent(ziel)}`);
}

export type NameStand = "frei" | "vergeben" | "ungueltig" | "unbekannt";
/** Ergebnis der Prüfung beim Tippen: Stand, bei „vergeben“ der Grund (auch „zu ähnlich“, gesperrt) und Vorschläge */
export type NamePruefungLive = { stand: NameStand; text?: string; vorschlaege?: string[] };

/**
 * Prüfung beim Tippen (Registrieren, Schritt 1): Gibt es den Benutzernamen schon – auch anders geschrieben
 * (lena_maier, wenn es lena.maier gibt)? Ist er gesperrt? Dazu bis zu 3 freie Vorschläge aus Vor- und Nachname.
 * Pro IP gebremst (GRENZEN.benutzernameFrei); ist die Grenze erreicht, kommt „unbekannt“ (dann prüft das Absenden).
 */
export async function benutzernameFrei(name: string, vorname = "", nachname = ""): Promise<NamePruefungLive> {
  const n = typeof name === "string" ? name.trim().toLowerCase() : "";
  if (!BENUTZERNAME_MUSTER.test(n)) return { stand: "ungueltig" };
  if (bremse("benutzernameFrei", ipAusHeadern(await headers()))) return { stand: "unbekannt" };
  const p = await benutzernamePruefen(n, { vorname: String(vorname ?? "").slice(0, 60), nachname: String(nachname ?? "").slice(0, 60) });
  if (p.ok) return { stand: "frei" };
  if (p.art === "ungueltig") return { stand: "ungueltig" };
  return { stand: "vergeben", text: p.fehler, vorschlaege: p.vorschlaege };
}
