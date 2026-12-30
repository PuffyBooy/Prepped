/**
 * Nachbarschaft zu Sacré Coeur (Etappe 0c, docs/server-zwei-installationen.md).
 *
 * Bis zum Umschalten lief Sacré Coeur unter prepped.at, danach unter sacrecoeur.prepped.at, und prepped.at gehört
 * dem neuen Prepped. Damit dabei niemand verloren geht:
 * - Wer sich hier anmelden will, aber nur bei Sacré Coeur ein Konto hat, wird mit vorausgefülltem Benutzernamen
 *   dorthin geschickt (lib/auth.ts, lib/sacre-coeur-abfrage.ts) – das Passwort bleibt hier, ungeprüft und ungespeichert.
 * - Alte Links aus Sacré-Coeur-Mails (Einladung, Passwort, E-Mail bestätigen) und Lesezeichen auf Stoff, den es hier
 *   nicht gibt, führen dorthin weiter – aber nur, wenn das neue Prepped Link bzw. Fach nicht selbst kennt.
 * - Wer noch ein Login-Cookie von Sacré Coeur hat (und hier nicht angemeldet ist), kommt beim Öffnen einer Seite gleich
 *   zu Sacré Coeur (proxy.ts).
 *
 * Alles hängt an SC_DOMAIN (z. B. sacrecoeur.prepped.at): leer = alles aus. Ohne „://“ ist https gemeint; mit Schema
 * (z. B. http://localhost:4012) nur für Tests. Ohne "server-only", weil proxy.ts es auch braucht.
 * In einer Schul-Installation (lib/schul-installation.ts) ist alles aus.
 */
import { SPRACH_CODES } from "@/lib/sprache";
import { istSchulInstallation } from "@/lib/schul-installation";

/** Basis-Adresse von Sacré Coeur (ohne / am Ende), oder null = aus */
export function scBasis(): string | null {
  // eine Schul-Installation (Sacré Coeur selbst) schickt nie zu Sacré Coeur weiter
  if (istSchulInstallation()) return null;
  const roh = (process.env.SC_DOMAIN ?? "").trim().replace(/\/+$/, "");
  if (!roh) return null;
  try {
    const u = new URL(roh.includes("://") ? roh : `https://${roh}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

/** Gleicher Pfad samt Query bei Sacré Coeur. `pfad` beginnt mit „/“ (aus nextUrl bzw. x-prepped-pfad, nie vom Browser). */
export function scAdresse(pfad: string): string | null {
  const basis = scBasis();
  if (!basis) return null;
  // Anhängen statt new URL(pfad, basis): so kann ein „//fremd.example“ im Pfad nie die Adresse wechseln
  return basis + "/" + pfad.replace(/^\/+/, "");
}

/** Login-Seite von Sacré Coeur, nur mit vorausgefülltem Namen (und dem Ziel danach) – nie mit Passwort */
export function scLoginAdresse(name?: string, weiter?: string | null): string | null {
  const q = new URLSearchParams();
  if (name) q.set("name", name.slice(0, 200));
  if (weiter) q.set("weiter", weiter);
  const s = q.toString();
  return scAdresse("/login" + (s ? "?" + s : ""));
}

/**
 * Login-Cookie von Sacré Coeur, das noch zur Weiterleitung führt: das alte „better-auth.session_token“ (nur für
 * prepped.at – stammt noch aus der Zeit vor dem Umschalten). NICHT dabei: „sc.session_token“ (Domain=prepped.at). Es
 * gilt auch auf prepped.at, weil Sacré Coeur sich das Cookie mit COOKIE_DOMAIN teilt – wer dort angemeldet ist, würde
 * sonst jedes Mal von der Startseite prepped.at zum Sacré-Coeur-Login geschickt. Unser eigenes heißt
 * „prepped.session_token“ (lib/login-cookie.ts). Über HTTPS mit __Secure- davor.
 */
export const SC_COOKIES = ["better-auth.session_token"] as const;
/** das alte Cookie gilt nur für diesen Host: beim Weiterschicken gleich löschen, sonst landet man immer wieder dort */
export const SC_ALTES_COOKIE = "better-auth.session_token";

/**
 * Oberste Adressen, die der Seite selbst gehören (Ordner in app/ ohne [fach]) – alles andere ist ein Fach.
 * tests/e2e/p68.js prüft, dass die Liste zu app/ passt.
 */
export const EIGENE_ADRESSEN = new Set([
  "abgaben", "admin", "anfrage", "api", "baukasten", "chats", "datenschutz", "demo", "e", "eingeladen", "einladung", "eltern", "email-bestaetigen", "erste-seite", "faecher", "faq", "fast-fertig", "formelsammlung", "fragen", "freunde", "fuer-eltern", "fuer-schulen", "funktionen", "g", "gruppen",
  "hilfe", "hochladen", "kontakt", "kooperationen", "presse", "preise", "schulen", "so-funktionierts", "sprachen", "impressum", "ki-hinweis", "konto", "llms.txt", "indexnow.txt", "kurse", "login", "merkzettel", "mitschriften", "notenrechner", "nutzungsbedingungen", "passwort-neu", "passwort-vergessen", "podcast", "postfach",
  "profil", "pruefungen", "r", "ratgeber", "registrieren", "schule", "suche", "tour", "tutor", "ueber-uns", "uebungen", "unterricht", "video", "wissenslandkarte", "wuensche",
  // Sprach-Vorsilben der öffentlichen Seiten (lib/sprache.ts: /en/pricing …)
  ...SPRACH_CODES,
]);

/** Erstes Stück eines Pfads, wenn er zu einem Fach gehören würde (/<fach>/<thema>…), sonst null */
export function fachAusPfad(pfad: string): string | null {
  const erstes = pfad.split(/[?#]/)[0].split("/")[1] ?? "";
  if (!/^[a-z0-9][a-z0-9-]*$/.test(erstes) || EIGENE_ADRESSEN.has(erstes)) return null;
  return erstes;
}
