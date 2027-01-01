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
import { gesperrt, hostAus } from "@/lib/suchmaschinen";
import { alteCookieDomain, basisDomain, COOKIE_PRAEFIX, HOST_UEBERGANG_COOKIE, hostUebergangZeilen } from "@/lib/login-cookie";
import { istSchulInstallation } from "@/lib/schul-installation";
import { SC_ALTES_COOKIE, SC_COOKIES, scAdresse } from "@/lib/sacre-coeur";
import { ausAdresse, fassungen, folgtGewaehlterSprache, istSprache, SPRACH_COOKIE, SPRACH_HEADER, type Sprache } from "@/lib/sprache";

/** Adresse mit Sprach-Vorsilbe (lib/sprache.ts): Sprache und deutscher Pfad der Seite, auf die intern umgeschrieben wird */
type SprachZiel = { sprache: Sprache; dePfad: string };

/** gesetzt, solange der Admin die Seite als andere Person ansieht (app/admin/aktionen.ts) */
const ANSICHT_COOKIE = "prepped_ansicht";

const OEFFENTLICH = ["/", "/demo", "/eingeladen", "/demo/rundgang", "/api/besuch", "/api/botschutz", "/api/schulen/suche", "/login", "/registrieren", "/datenschutz", "/impressum", "/nutzungsbedingungen", "/hilfe", "/passwort-vergessen", "/passwort-neu", "/email-bestaetigen", "/eltern/bestaetigen", "/eltern/widerrufen",
  // Bezahlen für Plus (lib/zahlung-dienst.ts): Eltern ohne Login – Seite mit Link aus der Mail, Danke-Seite, Abo verwalten
  "/eltern/plus", "/eltern/plus/danke", "/eltern/plus/verwalten",
  // Etappe 6: öffentliche Seiten (components/oeffentlich)
  "/preise", "/funktionen", "/so-funktionierts", "/fuer-schulen", "/anfrage", "/faq", "/kontakt", "/presse", "/schulen",
  // Ratgeber (lib/ratgeber): Übersicht; Artikel /ratgeber/<slug> unten über startsWith
  "/ratgeber",
  // Für Eltern, Über uns, Kooperationen, Notenrechner ohne Login
  "/fuer-eltern", "/ueber-uns", "/kooperationen", "/notenrechner"];

/**
 * Öffentliche Seiten von Prepped (Startseite für Besucher, Demo, Preise, Schulseiten …). In einer Schul-Installation
 * (lib/schul-installation.ts) gibt es sie nicht – siehe zuPrepped().
 */
const NUR_PREPPED = ["/demo", "/eingeladen", "/preise", "/funktionen", "/so-funktionierts", "/fuer-schulen", "/anfrage", "/faq", "/kontakt", "/presse", "/schulen", "/ratgeber", "/fuer-eltern", "/ueber-uns", "/kooperationen", "/notenrechner"];

/**
 * Seiten bekommen eine CSP mit Nonce (lib/csp.ts). Der Nonce steht auch im Anfrage-Header, damit Next.js ihn an
 * seine eingebetteten Skripte hängt. API-Routen setzen ihre Header selbst (Dateien, Lernseiten, JSON).
 */
function weiter(anfrage: NextRequest, ziel?: SprachZiel) {
  if (anfrage.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  const csp = cspFuer(neuerNonce());
  const kopf = new Headers(anfrage.headers);
  kopf.set("content-security-policy", csp);
  // für „nach dem Login zurück hierher“ (lib/session.ts nutzerPflicht) – immer selbst gesetzt, nie vom Browser übernommen
  kopf.set("x-prepped-pfad", anfrage.nextUrl.pathname + anfrage.nextUrl.search);
  // Sprache (lib/sprache.ts): nur proxy.ts setzt sie, nie der Browser
  kopf.delete(SPRACH_HEADER);
  // Etappe 2: App-Seiten (ohne eigene Adresse pro Sprache) in der gewählten Sprache (Cookie, lib/sprache.ts)
  const gewaehlt = anfrage.cookies.get(SPRACH_COOKIE)?.value;
  // „/“ ist angemeldet die App-Startseite „Heute“ – auch die in der gewählten Sprache
  const appStart = anfrage.nextUrl.pathname === "/" && Boolean(getSessionCookie(anfrage, { cookiePrefix: COOKIE_PRAEFIX }));
  if (!ziel && istSprache(gewaehlt) && (appStart || folgtGewaehlterSprache(anfrage.nextUrl.pathname))) kopf.set(SPRACH_HEADER, gewaehlt);
  if (ziel) {
    // /en/pricing → intern dieselbe Seite wie /preise, mit Sprache im Header
    kopf.set(SPRACH_HEADER, ziel.sprache);
    const url = anfrage.nextUrl.clone();
    url.pathname = ziel.dePfad;
    const antwort = NextResponse.rewrite(url, { request: { headers: kopf } });
    antwort.headers.set("Content-Security-Policy", csp);
    return antwort;
  }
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

/** Host dieser Installation (aus BETTER_AUTH_URL), z. B. prepped.at */
function eigenerHost() {
  try {
    return new URL(process.env.BETTER_AUTH_URL ?? "").host.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Altlast vom Umschalten (lib/sacre-coeur.ts): Wer hier nicht angemeldet ist, aber ein Login-Cookie von Sacré Coeur
 * mitbringt, wollte zu Sacré Coeur – also gleich dorthin, mit gleichem Pfad. Nur für Seitenaufrufe (GET) auf der
 * eigenen Adresse, nie für API-Routen, und nicht für Anmelden/Registrieren & Co. (sonst käme jemand mit Konten an
 * beiden Stellen nie zur Anmeldung hier). Aus, solange SC_DOMAIN leer ist.
 */
function zuSacreCoeur(anfrage: NextRequest, oeffentlich: boolean): NextResponse | null {
  const { pathname, search } = anfrage.nextUrl;
  if (istSchulInstallation()) return null;
  if (anfrage.method !== "GET" && anfrage.method !== "HEAD") return null;
  if (pathname.startsWith("/api/") || (oeffentlich && pathname !== "/")) return null;
  if (getSessionCookie(anfrage, { cookiePrefix: COOKIE_PRAEFIX })) return null;
  const namen = anfrage.cookies.getAll().map((c) => c.name.replace(/^__Secure-/, ""));
  if (!SC_COOKIES.some((n) => namen.includes(n))) return null;
  const host = (anfrage.headers.get("x-forwarded-host") ?? anfrage.headers.get("host") ?? "").toLowerCase();
  if (!host || host !== eigenerHost()) return null;
  const ziel = scAdresse(pathname + search);
  if (!ziel) return null;
  const antwort = NextResponse.redirect(ziel, 307);
  // das alte Cookie (nur für diesen Host) hilft niemandem mehr – weg damit, sonst ginge es jedes Mal wieder dorthin
  for (const c of anfrage.cookies.getAll()) {
    if (c.name.replace(/^__Secure-/, "") === SC_ALTES_COOKIE) antwort.cookies.set({ name: c.name, value: "", path: "/", maxAge: 0, secure: c.name.startsWith("__Secure-"), httpOnly: true, sameSite: "lax" });
  }
  return antwort;
}

/**
 * Schul-Installation (z. B. sacrecoeur.prepped.at): nur Login und App. Die öffentlichen Seiten von Prepped (NUR_PREPPED,
 * /presse/…, /demo/…, öffentliche Schulseiten) leben auf der Basis-Domain – wer sie hier aufruft, landet dort, mit
 * gleichem Pfad. Ohne richtige Basis-Domain (lokal, Tests) geht es zum Login. Das Verwalten der Schule bleibt hier.
 */
function zuPrepped(anfrage: NextRequest, ziel?: SprachZiel): NextResponse | null {
  if (!istSchulInstallation()) return null;
  const { search } = anfrage.nextUrl;
  // Adressen mit Sprach-Vorsilbe (/en/pricing) gelten wie ihre deutsche Seite; umgeleitet wird mit der Original-Adresse
  const pathname = ziel?.dePfad ?? anfrage.nextUrl.pathname;
  const original = anfrage.nextUrl.pathname;
  const marketing =
    NUR_PREPPED.includes(pathname) || pathname.startsWith("/demo/") || pathname.startsWith("/presse/") || pathname.startsWith("/ratgeber/") || (pathname.startsWith("/schule/") && !pathname.endsWith("/verwalten"));
  if (!marketing) return null;
  const basis = basisDomain();
  // (nie zu sich selbst – sonst ginge es im Kreis)
  if (basis && basis !== eigenerHost().replace(/:\d+$/, "")) return NextResponse.redirect(new URL(original + search, `https://${basis}`), 308);
  return NextResponse.redirect(new URL("/login", anfrage.url));
}

function pruefen(anfrage: NextRequest, ziel?: SprachZiel) {
  const https = nurHttps(anfrage);
  if (https) return https;
  const prepped = zuPrepped(anfrage, ziel);
  if (prepped) return prepped;
  // Seiten mit Sprach-Vorsilbe (/en/…) gelten wie ihre deutsche Seite (öffentlich, Login nötig …)
  const pathname = ziel?.dePfad ?? anfrage.nextUrl.pathname;
  // Alle API-Routen zusammen pro IP begrenzen (Login/Registrieren begrenzt Better Auth selbst, strenger;
  // teure Routen wie Tutor und KI haben zusätzlich eigene Grenzen pro Person – siehe lib/versuchsbremse.ts)
  // /api/raum/<code> (Gemeinsam lernen) fragt alle 2,5 s nach – eigene Bremse pro Person in der Route, sonst wäre die
  // Grenze pro IP im Schul-WLAN mit ein paar Lernräumen schnell voll
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/") && !pathname.startsWith("/api/raum/")) {
    const warten = bremse("api", ipAusHeadern(anfrage.headers));
    if (warten) return zuVieleAnfragen(warten, false);
  }
  // Kalender-Abo (/api/kalender/<geheimes Token>.ics) holen Kalender-Apps ohne Login ab
  // Schul-Installation: „/“ ohne Login führt zum Login (keine öffentliche Startseite)
  const oeffentlich = (OEFFENTLICH.includes(pathname) && !(pathname === "/" && istSchulInstallation())) || pathname.startsWith("/api/auth/") || pathname.startsWith("/einladung/") || pathname.startsWith("/e/") || pathname.startsWith("/api/kalender/") || pathname.startsWith("/presse/") || pathname.startsWith("/ratgeber/") ||
    // Etappe 2: öffentliche Schulseite (Verwalten prüft die Seite selbst) und Schul-Logos
    (pathname.startsWith("/schule/") && !pathname.endsWith("/verwalten")) || /^\/api\/schulen\/\d+\/logo$/.test(pathname);
  const sc = zuSacreCoeur(anfrage, oeffentlich);
  if (sc) return sc;
  if (oeffentlich) return weiter(anfrage, ziel);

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

  if (!getSessionCookie(anfrage, { cookiePrefix: COOKIE_PRAEFIX })) {
    if (pathname.startsWith("/api/")) return new NextResponse("Nicht eingeloggt", { status: 401 });
    const ziel = new URL("/login", anfrage.url);
    // nach dem Login zurück hierher (z. B. Aufgabenblatt aus einer Teams-Aufgabe) – nur eigene Seiten
    const zurueck = sichererPfad(pathname + anfrage.nextUrl.search);
    if (zurueck && zurueck !== "/") ziel.searchParams.set("weiter", zurueck);
    return NextResponse.redirect(ziel);
  }
  return weiter(anfrage, ziel);
}

/**
 * Sprache (lib/sprache.ts):
 * - /en/… ohne englische Fassung (z. B. /en/login) → zur deutschen Seite.
 * - Gemerkte Sprachwahl (Cookie): Wer nicht angemeldet ist und eine öffentliche Seite in einer anderen Sprache aufruft,
 *   als er gewählt hat, kommt zur Fassung in seiner Sprache (nur wenn es die gibt). Google hat kein Cookie und sieht
 *   immer beide Fassungen.
 */
function sprachWeiche(anfrage: NextRequest): { umleiten: NextResponse } | { ziel?: SprachZiel } {
  const { pathname, search } = anfrage.nextUrl;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return {};
  const adresse = ausAdresse(pathname);
  if (adresse && !adresse.dePfad) {
    const ohne = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
    return { umleiten: NextResponse.redirect(new URL(ohne + search, anfrage.url), 307) };
  }
  const jetzt: Sprache = adresse?.sprache ?? "de";
  const dePfad = adresse?.dePfad ?? pathname;
  const gewaehlt = anfrage.cookies.get(SPRACH_COOKIE)?.value;
  if (
    (anfrage.method === "GET" || anfrage.method === "HEAD") &&
    istSprache(gewaehlt) &&
    gewaehlt !== jetzt &&
    !getSessionCookie(anfrage, { cookiePrefix: COOKIE_PRAEFIX })
  ) {
    // nur feste Seiten (SEITEN); Ratgeber-Artikel sind pro Sprache eigene Texte und leiten selbst weiter
    const dort = fassungen(dePfad)[gewaehlt];
    if (dort && dort !== pathname) return { umleiten: NextResponse.redirect(new URL(dort + search, anfrage.url), 307) };
  }
  return adresse?.dePfad ? { ziel: { sprache: adresse.sprache, dePfad: adresse.dePfad } } : {};
}

/** einmal beim Start gelesen, wie COOKIE_PRAEFIX */
const ALTE_COOKIE_DOMAIN = alteCookieDomain();

/**
 * Rückweg vom Basis-Domain-Cookie (lib/login-cookie.ts, COOKIE_DOMAIN_ALT): beim ersten Aufruf in diesem Browser das
 * Login-Cookie auf den eigenen Host übernehmen und für die Basis-Domain löschen. Danach steht der Merker – nie wieder.
 * Better Auth liest in dieser Anfrage noch das mitgeschickte Cookie, darum muss an der Anfrage nichts geändert werden.
 */
function cookieAufHost(anfrage: NextRequest, antwort: Response) {
  if (!ALTE_COOKIE_DOMAIN || anfrage.cookies.has(HOST_UEBERGANG_COOKIE)) return;
  const zeilen = hostUebergangZeilen(anfrage.cookies.getAll(), COOKIE_PRAEFIX, ALTE_COOKIE_DOMAIN, anfrage.nextUrl.protocol === "https:" || (anfrage.headers.get("x-forwarded-proto") ?? "").startsWith("https"));
  try {
    for (const z of zeilen) antwort.headers.append("Set-Cookie", z);
  } catch {
    // unveränderliche Antwort (z. B. Response.redirect) – dann eben beim nächsten Aufruf
  }
}

export function proxy(anfrage: NextRequest) {
  const weiche = sprachWeiche(anfrage);
  const antwort = "umleiten" in weiche ? weiche.umleiten : pruefen(anfrage, weiche.ziel);
  cookieAufHost(anfrage, antwort);
  // Schul-Installation, Testsysteme, SUCHMASCHINEN=aus: nichts davon in Suchmaschinen (lib/suchmaschinen.ts)
  if (gesperrt(hostAus(anfrage.headers))) antwort.headers.set("X-Robots-Tag", "noindex, nofollow");
  return antwort;
}

export const config = {
  // Nicht für Next.js-eigene Dateien (JavaScript, Bilder, Schriften) und das Favicon.
  // Auch nicht für robots.txt, llms.txt, indexnow.txt (IndexNow-Schlüssel), sitemap.xml und die Vorschaubilder für Links (app/opengraph-image.tsx) – die brauchen kein Login.
  // Ebenso public/bilder/ (öffentliche Bilder, z. B. die Bildschirmfotos im Ratgeber) – sonst schickt der Proxy Google zum Login.
  // Auch nicht für die Uploads (Material, /api/hochladen: Mitschriften, Abgaben, Teile): der Proxy würde den ganzen
  // Upload im Speicher puffern. Was er sonst für /api/ tut (Bremse pro IP, Login, „Als Nutzer ansehen“ = nur lesen),
  // machen diese Routen selbst über vorpruefen() in lib/hochladen.ts. /api/zeitplan ist der interne Takt (geheimer Schlüssel statt Login).
  // /api/intern/tls-erlaubt fragt der Eingang (Caddy) vor jedem neuen Zertifikat – ohne Login, antwortet nur dem Server selbst.
  // /api/karten/ (Kartendateien, Schalter karte): viele kleine Range-Anfragen pro Karte – prüft das Login-Cookie selbst, ohne IP-Bremse.
  // /api/code/ (Schalter code_feld): abgeschotteter Rahmen zum Code-Ausführen mit eigener CSP und die Python-Dateien (Pyodide) – ohne Login, ohne Cookies.
  // /api/zahlung/stripe ist der Webhook von Stripe – ohne Login, mit Signatur (app/api/zahlung/stripe/route.ts).
  // /api/intern/hq/ ist die Schnittstelle zum HQ (lib/hq/zugriff.ts): ohne Login-Cookie, mit eigenem Schlüssel (Admin → Sicherheit), eigener Bremse für falsche Schlüssel, nur vom Server selbst.
  // /api/intern/konto-da fragt prepped.at eine Schul-Installation über das Docker-Netz – ohne Login, mit gemeinsamem Geheimnis, eigener Bremse.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|favicon-96.png|robots.txt|llms.txt|indexnow.txt|sitemap.xml|opengraph-image|twitter-image|manifest.webmanifest|icon-192.png|icon-512.png|icon-maskable-512.png|apple-touch-icon.png|sw.js|offline.html|mail/|bilder/|api/material/hochladen|api/material/teile|api/hochladen|api/zeitplan|api/gesund|api/fehler|api/nutzung|api/intern/tls-erlaubt|api/intern/konto-da|api/intern/hq/|api/zahlung/stripe|api/karten/|api/code/).*)"],
};
