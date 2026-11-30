/**
 * Läuft vor jeder Anfrage: Wer kein Login-Cookie hat, wird zur Login-Seite geschickt.
 *
 * Das ist nur eine schnelle Vorprüfung. Die echte Prüfung (ist die Session gültig,
 * ist der Account gesperrt, ist man Admin?) passiert in jeder Seite und Route selbst
 * über lib/session.ts.
 */
import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { bremse, ipAusHeadern, zuVieleAnfragen } from "@/lib/versuchsbremse";
import { sichererPfad } from "@/lib/weiter";
import { cspFuer, neuerNonce } from "@/lib/csp";
import { ALTES_PRAEFIX, basisDomain, cookieDomain, cookiePraefix, sichereCookies, sitzungsCookie } from "@/lib/login-cookie";

/** gesetzt, solange der Admin die Seite als andere Person ansieht (app/admin/aktionen.ts) */
const ANSICHT_COOKIE = "prepped_ansicht";

/**
 * Ohne Login erreichbar. Eine öffentliche Startseite gibt es hier nicht: „/“ führt ohne Login zum Login.
 * Demo und Anfrage-Formular gehören zu prepped.at – siehe zuPrepped().
 */
const OEFFENTLICH = ["/demo", "/demo/rundgang", "/api/besuch", "/api/botschutz", "/login", "/registrieren", "/datenschutz", "/impressum", "/hilfe", "/passwort-vergessen", "/passwort-neu", "/email-bestaetigen"];

/**
 * Seiten bekommen eine CSP mit Nonce (lib/csp.ts). Der Nonce steht auch im Anfrage-Header, damit Next.js ihn an
 * seine eingebetteten Skripte hängt. API-Routen setzen ihre Header selbst (Dateien, Lernseiten, JSON).
 */
function weiter(anfrage: NextRequest, cookiesGeaendert = false) {
  // geänderte Cookies (cookieUebergang) auch an API-Routen weitergeben
  if (anfrage.nextUrl.pathname.startsWith("/api/")) return cookiesGeaendert ? NextResponse.next({ request: { headers: anfrage.headers } }) : NextResponse.next();
  const csp = cspFuer(neuerNonce());
  const kopf = new Headers(anfrage.headers);
  kopf.set("content-security-policy", csp);
  // für „nach dem Login zurück hierher“ (lib/session.ts nutzerPflicht) – immer selbst gesetzt, nie vom Browser übernommen
  kopf.set("x-prepped-pfad", anfrage.nextUrl.pathname + anfrage.nextUrl.search);
  const antwort = NextResponse.next({ request: { headers: kopf } });
  antwort.headers.set("Content-Security-Policy", csp);
  return antwort;
}

/**
 * Nur HTTPS: Caddy bzw. nginx melden im Header X-Forwarded-Proto, wie die Anfrage ankam. Kam sie über http (z. B. nginx
 * ohne Zertifikat), wird auf https umgeleitet statt ausgeliefert (308: auch POST bleibt POST). Lokal (localhost,
 * Entwicklung, Tests) gibt es keinen solchen Header – dort bleibt alles wie es ist.
 */
function nurHttps(anfrage: NextRequest): NextResponse | null {
  if (process.env.NODE_ENV !== "production") return null;
  const proto = anfrage.headers.get("x-forwarded-proto")?.split(",")[0].trim().toLowerCase();
  const host = anfrage.headers.get("x-forwarded-host") ?? anfrage.headers.get("host") ?? "";
  if (proto !== "http" || !host || /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return null;
  const ziel = new URL(anfrage.nextUrl.pathname + anfrage.nextUrl.search, `https://${host.replace(/:80$/, "")}`);
  return NextResponse.redirect(ziel, 308);
}

/**
 * Übergang zum neuen Login-Cookie (lib/login-cookie.ts, docs/plan-mega.md 5.4 Schritt 2): Ist COOKIE_DOMAIN gesetzt
 * und schickt der Browser nur das alte Cookie („better-auth.session_token“, nur für den Host), wird es EINMAL
 * übernommen: Für diese Anfrage gilt es als neues Cookie (Better Auth sucht nur noch nach „sc.…“), und die Antwort
 * setzt das neue Cookie (Domain=<basis>, gleicher Wert) und löscht das alte. Niemand wird dabei abgemeldet.
 * Der Wert ist nur der signierte Sitzungs-Schlüssel – ob die Sitzung gültig ist, prüft Better Auth wie immer.
 */
function cookieUebergang(anfrage: NextRequest): ((antwort: NextResponse) => void) | null {
  const domain = cookieDomain();
  const neu = sitzungsCookie();
  const alt = sitzungsCookie(ALTES_PRAEFIX);
  if (!domain || cookiePraefix() === ALTES_PRAEFIX) return null;
  const wert = anfrage.cookies.get(alt)?.value;
  if (!wert || anfrage.cookies.has(neu)) return null;
  anfrage.cookies.set(neu, wert);
  anfrage.cookies.delete(alt);
  return (antwort) => {
    const sicher = sichereCookies();
    // Laufzeit wie in lib/auth.ts (14 Tage); Better Auth verlängert sie bei Nutzung wieder selbst
    antwort.cookies.set({ name: neu, value: wert, domain, path: "/", httpOnly: true, secure: sicher, sameSite: "lax", maxAge: 60 * 60 * 24 * 14 });
    antwort.cookies.set({ name: alt, value: "", path: "/", httpOnly: true, secure: sicher, sameSite: "lax", maxAge: 0 });
  };
}

export function proxy(anfrage: NextRequest) {
  const uebergang = cookieUebergang(anfrage);
  const antwort = pruefen(anfrage, uebergang !== null);
  // (nicht bei „zu viele Anfragen“ – dann beim nächsten Mal)
  if (uebergang && antwort instanceof NextResponse) uebergang(antwort);
  return antwort;
}

/**
 * Sacré Coeur ist nur für Login und App da. Die öffentlichen Seiten (Demo, Rundgang, Anfrage) leben auf prepped.at –
 * wer sie hier aufruft, landet dort. Ohne richtige Basis-Domain (lokal, Tests) bleibt die Demo hier erreichbar.
 */
function zuPrepped(anfrage: NextRequest): NextResponse | null {
  const { pathname } = anfrage.nextUrl;
  if (!(pathname === "/demo" || pathname.startsWith("/demo/") || pathname === "/anfrage")) return null;
  const basis = basisDomain();
  if (!basis) return null;
  return NextResponse.redirect(new URL(pathname + anfrage.nextUrl.search, `https://${basis}`), 308);
}

function pruefen(anfrage: NextRequest, cookiesGeaendert: boolean): Response {
  const https = nurHttps(anfrage);
  if (https) return https;
  const prepped = zuPrepped(anfrage);
  if (prepped) return prepped;
  const { pathname } = anfrage.nextUrl;
  // Alle API-Routen zusammen pro IP begrenzen (Login/Registrieren begrenzt Better Auth selbst, strenger;
  // teure Routen wie Tutor und KI haben zusätzlich eigene Grenzen pro Person – siehe lib/versuchsbremse.ts)
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/")) {
    const warten = bremse("api", ipAusHeadern(anfrage.headers));
    if (warten) return zuVieleAnfragen(warten, false);
  }
  // Kalender-Abo (/api/kalender/<geheimes Token>.ics) holen Kalender-Apps ohne Login ab
  if (OEFFENTLICH.includes(pathname) || pathname.startsWith("/api/auth/") || pathname.startsWith("/einladung/") || pathname.startsWith("/api/kalender/")) return weiter(anfrage, cookiesGeaendert);

  // „Als Nutzer ansehen“ (Admin): nur lesen. Alles, was etwas ändert, wird abgelehnt – außer Ansicht beenden und Abmelden.
  // (Server-Funktionen sperrt zusätzlich lib/session.ts.)
  if (
    anfrage.cookies.has(ANSICHT_COOKIE) &&
    !["GET", "HEAD", "OPTIONS"].includes(anfrage.method) &&
    pathname.startsWith("/api/") &&
    !["/api/ansicht/beenden", "/api/auth/sign-out"].includes(pathname)
  ) {
    return new NextResponse("Nur ansehen: Ändern geht hier nicht.", { status: 403 });
  }

  if (!getSessionCookie(anfrage, { cookiePrefix: cookiePraefix() })) {
    if (pathname.startsWith("/api/")) return new NextResponse("Nicht eingeloggt", { status: 401 });
    const ziel = new URL("/login", anfrage.url);
    // nach dem Login zurück hierher (z. B. Aufgabenblatt aus einer Teams-Aufgabe) – nur eigene Seiten
    const zurueck = sichererPfad(pathname + anfrage.nextUrl.search);
    if (zurueck && zurueck !== "/") ziel.searchParams.set("weiter", zurueck);
    return NextResponse.redirect(ziel);
  }
  return weiter(anfrage, cookiesGeaendert);
}

export const config = {
  // Nicht für Next.js-eigene Dateien (JavaScript, Bilder, Schriften) und das Favicon.
  // Auch nicht für die Uploads (Material, /api/hochladen: Mitschriften, Abgaben, Teile): der Proxy würde den ganzen
  // Upload im Speicher puffern. Was er sonst für /api/ tut (Bremse pro IP, Login, „Als Nutzer ansehen“ = nur lesen),
  // machen diese Routen selbst über vorpruefen() in lib/hochladen.ts. /api/zeitplan ist der interne Takt (geheimer Schlüssel statt Login).
  // /api/intern/konto-da fragt das neue Prepped über das Docker-Netz – ohne Login, mit gemeinsamem Geheimnis, eigener Bremse.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|manifest.webmanifest|icon-192.png|icon-512.png|icon-maskable-512.png|apple-touch-icon.png|sw.js|api/material/hochladen|api/material/teile|api/hochladen|api/zeitplan|api/gesund|api/intern/konto-da).*)"],
};
