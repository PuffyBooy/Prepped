/**
 * Login-Anfragen aus dem Browser (/api/auth/...) gehen an Better Auth – aber nur die, die die Seite wirklich braucht.
 *
 * Better Auth bringt viele HTTP-Endpunkte mit (get-session, list-sessions, list-accounts, admin/list-users,
 * admin/list-user-sessions …). Einige davon geben den Sitzungs-Token, IP-Adressen und Geräte zurück – damit könnte
 * ein Skript im Browser die Sitzung übernehmen, obwohl der Cookie httpOnly ist. Alles andere (Sitzung lesen,
 * Admin-Funktionen, Passwort zurücksetzen …) macht der Server selbst über auth.api, ohne diese Endpunkte.
 *
 * Darum: nur diese Pfade sind erreichbar, und aus erfolgreichen Antworten werden token, session und user entfernt –
 * der Browser bekommt die Sitzung ausschließlich als httpOnly-Cookie und braucht von der Antwort nur „ok/Fehler“.
 */
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const ERLAUBT = new Set([
  "/sign-in/email",
  "/sign-in/username",
  "/sign-out",
  "/change-password",
  // Zwei-Faktor (freiwillig, app/konto/ZweiFaktor.tsx und Login): einschalten/ausschalten/neue Ersatzcodes nur mit
  // Passwort; Code prüfen nur mit dem kurzlebigen Zwei-Faktor-Cookie nach dem Passwort. Nicht erlaubt bleiben
  // get-totp-uri und view-backup-codes (würden den Schlüssel bzw. die Codes nochmal herausgeben).
  "/two-factor/enable",
  "/two-factor/disable",
  "/two-factor/generate-backup-codes",
  "/two-factor/verify-totp",
  "/two-factor/verify-backup-code",
  // Passkeys (app/konto/Passkeys.tsx, Login): anlegen, umbenennen, entfernen nur mit Sitzung (prüft das Plugin);
  // anmelden mit der Antwort des Geräts. Die Liste lädt der Server selbst (lib/passkeys.ts).
  "/passkey/verify-registration",
  "/passkey/verify-authentication",
  "/passkey/delete-passkey",
  "/passkey/update-passkey",
  // Google/Apple (components/SozialKnoepfe.tsx, app/konto/SozialVerbinden.tsx): Anmelden/Verbinden startet hier und
  // bekommt nur die Adresse des Anbieters zurück; ob der Anbieter erlaubt ist, prüft lib/auth.ts (hooks.before).
  // Trennen nur mit Sitzung (prüft Better Auth). Apple schickt die Antwort per POST (form_post) zurück.
  "/sign-in/social",
  "/link-social",
  "/unlink-account",
  "/callback/apple",
]);
/** GET: nur die „Aufgaben“ für das Gerät (Challenge) – geben nichts über Sitzungen heraus */
const ERLAUBT_GET = new Set([
  "/passkey/generate-register-options",
  "/passkey/generate-authenticate-options",
  // Rückweg von Google/Apple nach dem Anmelden: Better Auth setzt den Sitzungs-Cookie und leitet weiter (302)
  "/callback/google",
  "/callback/apple",
]);
const ENTFERNEN = new Set(["token", "session", "user"]);

const roh = toNextJsHandler(auth);

function pfad(anfrage: Request) {
  return new URL(anfrage.url).pathname.replace(/^\/api\/auth/, "").replace(/\/+$/, "") || "/";
}

async function schlank(antwort: Response): Promise<Response> {
  if (!antwort.ok || !(antwort.headers.get("content-type") ?? "").includes("application/json")) return antwort;
  let daten: unknown;
  try {
    daten = await antwort.clone().json();
  } catch {
    return antwort;
  }
  const rein = daten && typeof daten === "object" && !Array.isArray(daten)
    ? Object.fromEntries(Object.entries(daten).filter(([k]) => !ENTFERNEN.has(k)))
    : {};
  const kopf = new Headers(antwort.headers); // Set-Cookie bleibt erhalten
  kopf.delete("content-length");
  return new Response(JSON.stringify(rein), { status: antwort.status, headers: kopf });
}

export async function POST(anfrage: Request) {
  if (!ERLAUBT.has(pfad(anfrage))) return new Response("Nicht gefunden", { status: 404 });
  return schlank(await roh.POST(anfrage));
}

export async function GET(anfrage: Request) {
  // ohne „schlank“: die Optionen zum Anlegen enthalten ein Feld user (Name fürs Gerät) – das braucht der Browser
  if (ERLAUBT_GET.has(pfad(anfrage))) return roh.GET(anfrage);
  // Der Browser liest über /api/auth nichts – die Sitzung prüft der Server (lib/session.ts).
  return new Response("Nicht gefunden", { status: 404 });
}
