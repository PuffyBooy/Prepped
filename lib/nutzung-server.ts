import "server-only";
import { cookies } from "next/headers";
import { after } from "next/server";
import { COOKIE_WAHL, wahlLesen } from "@/lib/cookie-wahl";
import { serverSdk } from "@/lib/fehler-sammler";
import { nutzungErlaubt, nutzungKennung, nutzungSchluessel, posthogHost } from "@/lib/nutzung";
import { dollarAusMikro, serverEreignisNutzlast, type ServerMerkmale } from "@/lib/nutzung-ereignis";
import { schulInstallation } from "@/lib/schul-installation";
import type { AktuellerNutzer } from "@/lib/session";

export { serverEreignisNutzlast } from "@/lib/nutzung-ereignis";

/**
 * Nutzungsmessung vom SERVER aus (für das, was der Browser nicht weiß – z. B. KI-Kosten je Person). Dieselben Regeln wie
 * im Browser (lib/nutzung.ts):
 *  - nur mit Einwilligung „Statistik“ (Cookie COOKIE_WAHL dieser Anfrage) – darum NUR im Rahmen einer Anfrage
 *    (Seite, Server-Funktion, Route, after()). Hintergrund-Jobs (Worker, lib/job-arbeit.ts) haben keine Einwilligung
 *    vor sich und schicken nichts.
 *  - nur wenn nutzungErlaubt (nicht unter 14, kein Schulkonto, keine Demo, kein „Als Nutzer ansehen“), nie auf Test-Servern
 *    (nutzungSchluessel)
 *  - keine IP, keine Kopfzeilen des Browsers, keine Namen/E-Mails/Eingaben (lib/nutzung-ereignis.ts säubert die Merkmale)
 * Geschickt wird nebenbei (after(), kurzes Zeitlimit): wirft nie und hält die Antwort nie auf.
 */

type Person = Pick<AktuellerNutzer, "id" | "rolle" | "demo" | "ansichtVon">;

/** Hat diese Anfrage „Statistik“ erlaubt? false auch außerhalb einer Anfrage (Worker, Zeitplan). */
export async function statistikEingewilligt(): Promise<boolean> {
  try {
    return wahlLesen((await cookies()).get(COOKIE_WAHL)?.value)?.statistik === true;
  } catch {
    return false;
  }
}

async function senden(nutzlast: ReturnType<typeof serverEreignisNutzlast>) {
  try {
    await fetch(`${posthogHost()}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(nutzlast),
      signal: AbortSignal.timeout(3000),
      redirect: "manual",
    });
  } catch {
    /* Messung ist nie wichtiger als die Seite */
  }
}

/**
 * Ein Ereignis für diese Person. `einwilligung` nur angeben, wenn das Cookie schon vorher gelesen wurde (z. B. in einem
 * Stream, der nach dem Ende der Anfrage weiterläuft) – sonst wird es hier gelesen.
 */
export async function serverEreignis(ich: Person | null, name: string, merkmale: ServerMerkmale = {}, opt: { einwilligung?: boolean } = {}): Promise<void> {
  try {
    if (!ich) return;
    const schluessel = nutzungSchluessel();
    if (!schluessel) return;
    if (!(opt.einwilligung ?? (await statistikEingewilligt()))) return;
    if (!(await nutzungErlaubt(ich))) return;
    const nutzlast = serverEreignisNutzlast({
      schluessel,
      name,
      kennung: nutzungKennung(ich.id),
      merkmale,
      installation: schulInstallation() ?? "prepped",
      umgebung: process.env.NODE_ENV === "production" ? "production" : "development",
    });
    try {
      after(() => senden(nutzlast));
    } catch {
      // außerhalb von after()-fähigem Rahmen (z. B. im Stream nach der Antwort): einfach nebenbei
      void senden(nutzlast);
    }
  } catch {
    /* nie werfen */
  }
}

/**
 * KI-Kosten einer Anfrage dieser Person → Ereignis „ki_kosten“ { art, dollar } (ergibt „KI-Kosten je Person“).
 * art = der Zweck wie in ki_nutzung.zweck (tutor, websuche, tutor_sprache, uebungsset, probeschularbeit, …).
 */
export async function kiKostenMelden(ich: Person | null, art: string, mikro: number, opt: { einwilligung?: boolean } = {}): Promise<void> {
  const dollar = dollarAusMikro(mikro);
  if (dollar <= 0) return;
  await serverEreignis(ich, "ki_kosten", { art, dollar }, opt);
}

/**
 * Fehler je Person: Sentry kennt Personen nur als nutzerKennung (lib/fehler-sammler.ts, eigene HMAC – mit PostHog nicht
 * verknüpfbar). Mit Einwilligung „Statistik“ und wenn nutzungErlaubt, bekommen die Server-Meldungen dieser Anfrage
 * zusätzlich das Merkmal nutzung_kennung = dieselbe Kennung wie in PostHog – so lassen sich Fehler einer Person in PostHog
 * finden (und umgekehrt). Ohne Einwilligung bleibt es bei der getrennten Sentry-Kennung. Wirft nie.
 */
export async function sentryNutzungMarkieren(ich: Person): Promise<void> {
  try {
    const sdk = serverSdk();
    if (!sdk?.merkmal || !nutzungSchluessel()) return;
    if (!(await statistikEingewilligt()) || !(await nutzungErlaubt(ich))) return;
    sdk.merkmal("nutzung_kennung", nutzungKennung(ich.id));
  } catch {
    /* nie werfen */
  }
}
