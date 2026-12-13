import { NextResponse } from "next/server";
import { EINLADER_COOKIE, EINLADER_TAGE, einladerAusLink } from "@/lib/einladungslinks";
import { programmAn } from "@/lib/einladen-programm";
import { nutzerLesen } from "@/lib/session";
import { offeneRegistrierungLesen } from "@/lib/schulwahl";

/** Weiterleitung mit relativer Adresse (hinter Caddy/nginx kennt der Server seine öffentliche Adresse nicht sicher) */
function weiter(ziel: string) {
  return new NextResponse(null, { status: 307, headers: { Location: ziel, "Cache-Control": "no-store" } });
}

/**
 * Persönlicher Einladungslink /e/<code> (Etappe 5, Schalter „einladungslinks“, lib/einladungslinks.ts):
 * merkt sich den Code höchstens 1 Tag (Cookie, nur für den Server, EINLADER_TAGE) und schickt zum Registrieren. Ist das Registrieren ohne Code
 * aus, kommt nur ein Hinweis – der Link gibt dann keinen Zugang, er ordnet nur zu. Ungültige Codes: einfach weiter, ohne
 * etwas zu merken. Wer schon angemeldet ist, landet auf der Startseite.
 *
 * Etappe 9 (Schalter „einladen_programm“ der einladenden Person): auch /e/<benutzername> (Wunsch-Link), und statt
 * direkt zum Registrieren geht es auf die Startseite „… lädt dich ein“ (/eingeladen). Im Cookie steht immer der Code.
 */
export async function GET(_anfrage: Request, { params }: { params: Promise<{ code: string }> }) {
  if (await nutzerLesen()) return weiter("/");
  const roh = decodeURIComponent((await params).code ?? "").slice(0, 60);
  const einlader = await einladerAusLink(roh);
  const programm = einlader ? await programmAn(einlader) : false;
  const antwort = weiter(programm ? "/eingeladen" : (await offeneRegistrierungLesen()) ? "/registrieren" : "/e/hinweis");
  if (einlader) {
    antwort.cookies.set(EINLADER_COOKIE, einlader.code, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: EINLADER_TAGE * 86_400,
    });
  }
  return antwort;
}
