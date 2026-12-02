"use server";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, CODE_MINUTEN } from "@/lib/auth";
import { mailBereit } from "@/lib/mail";
import { protokollieren } from "@/lib/protokoll";
import { nutzerPflicht } from "@/lib/session";
import { bremse, warteSekunden, warteText } from "@/lib/versuchsbremse";
import { sichererPfad } from "@/lib/weiter";

/** Wartezeit zwischen zwei Codes (pro Person); gesetzt auch beim Registrieren (app/registrieren/aktionen.ts) */
const WARTE_SEKUNDEN = 45;

export type BestaetigenStatus = { fehler?: string; falsch?: boolean };
export type NeuerCodeStatus = { ok?: string; fehler?: string; warte?: number };

/** Code aus der Mail eingeben (Registrieren, Schritt 3). Richtig → protokollieren und weiter. */
export async function codeBestaetigen(_vorher: BestaetigenStatus, formular: FormData): Promise<BestaetigenStatus> {
  const ich = await nutzerPflicht();
  const weiter = sichererPfad(formular.get("weiter")) ?? "/";
  if (!ich.email || ich.emailBestaetigt) redirect(weiter);
  const code = String(formular.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { fehler: "Bitte gib den 6-stelligen Code aus der Mail ein." };
  try {
    // höchstens 3 Versuche pro Code (emailOTP in lib/auth.ts), danach ist er weg
    await auth.api.verifyEmailOTP({ body: { email: ich.email, otp: code }, headers: await headers() });
  } catch (e) {
    const art = e instanceof APIError ? String((e.body as { code?: string } | undefined)?.code ?? "") : "";
    if (art === "OTP_EXPIRED" || art === "TOO_MANY_ATTEMPTS") return { fehler: "Der Code ist abgelaufen. Hol dir einen neuen.", falsch: true };
    if (!(e instanceof APIError)) console.error("[bestaetigen]", e);
    return { fehler: "Der Code stimmt nicht.", falsch: true };
  }
  await protokollieren("info", "konten", `${ich.benutzername} hat die E-Mail-Adresse bestätigt`, { id: ich.id, name: ich.benutzername });
  redirect(weiter);
}

/** „Neuen Code schicken“: höchstens alle 45 Sekunden und 5-mal pro Stunde (GRENZEN.bestaetigungsCode). */
export async function neuenCodeSchicken(): Promise<NeuerCodeStatus> {
  const ich = await nutzerPflicht();
  if (!ich.email) return { fehler: "Trag zuerst im Konto eine E-Mail-Adresse ein." };
  if (ich.emailBestaetigt) return { ok: "Deine E-Mail-Adresse ist schon bestätigt." };
  const warte = warteSekunden(`bestaetigungsCodeWarte:${ich.id}`, 1, WARTE_SEKUNDEN / 60);
  if (warte) return { fehler: `Bitte warte noch ${warte} Sekunden.`, warte };
  const s = bremse("bestaetigungsCode", ich.id);
  if (s) return { fehler: warteText(s) };
  if (!(await mailBereit())) return { fehler: "Der E-Mail-Versand ist gerade nicht eingerichtet. Sag dem Admin Bescheid." };
  try {
    // verschickt über lib/konto-mails.ts (anmeldeCodeMail, „… ist dein Bestätigungs-Code“)
    await auth.api.sendVerificationOTP({ body: { email: ich.email, type: "email-verification" } });
  } catch (e) {
    console.error("[bestaetigen] neuer Code:", e);
    return { fehler: "Das hat nicht geklappt. Versuch es bitte gleich nochmal." };
  }
  return { ok: `Neuer Code ist unterwegs. Er gilt ${CODE_MINUTEN} Minuten.`, warte: WARTE_SEKUNDEN };
}
