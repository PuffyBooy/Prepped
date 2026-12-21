import "server-only";

/**
 * Bremse (Rate-Limit) im Speicher des Servers: wie oft darf ein Schlüssel (Person oder IP-Adresse) etwas in einem
 * Zeitfenster tun? Läuft komplett am Server – im Browser lässt sich daran nichts drehen.
 * Reicht für Prepped, weil nur ein App-Container läuft; nach einem Neustart fängt die Zählung neu an.
 *
 * Zusätzlich (nicht hier): Better Auth begrenzt Login pro IP in der Datenbank (lib/auth.ts), und pro Benutzername
 * gibt es nach 5 Fehlversuchen 15 Minuten Pause. Tutor und KI-Seitenbau haben außerdem Tages- bzw. Monatsgrenzen.
 */
const versuche = new Map<string, number[]>();

/** Wartezeit in Sekunden, bis der nächste Versuch erlaubt ist (0 = jetzt erlaubt, und der Versuch wird gezählt). */
export function warteSekunden(schluessel: string, max: number, fensterMinuten: number): number {
  const jetzt = Date.now();
  const fenster = fensterMinuten * 60 * 1000;
  const grenze = jetzt - fenster;
  const liste = (versuche.get(schluessel) ?? []).filter((t) => t > grenze);
  if (liste.length >= max) {
    versuche.set(schluessel, liste);
    return Math.max(1, Math.ceil((liste[0] + fenster - jetzt) / 1000));
  }
  liste.push(jetzt);
  versuche.set(schluessel, liste);
  // Aufräumen, damit die Liste nicht endlos wächst
  if (versuche.size > 5000) for (const [k, v] of versuche) if (v.every((t) => t <= grenze)) versuche.delete(k);
  return 0;
}

export function versuchErlaubt(schluessel: string, max: number, fensterMinuten: number): boolean {
  return warteSekunden(schluessel, max, fensterMinuten) === 0;
}

/**
 * Alle Grenzen an einer Stelle. Strenger bei Login/Registrieren/Passwort und überall, wo es Geld kostet
 * (KI-Anfragen an Anthropic, E-Mails über den SMTP-Anbieter).
 */
export const GRENZEN = {
  // alle API-Routen zusammen, pro IP (Schul-WLAN: viele teilen sich eine IP – darum großzügig)
  api: { max: 300, minuten: 1 },
  // Konten
  registrieren: { max: 10, minuten: 15 },
  passwortVergessenIp: { max: 5, minuten: 15 },
  passwortVergessenKonto: { max: 3, minuten: 60 },
  passwortNeu: { max: 10, minuten: 15 },
  // Registrieren: „Benutzername frei?“ beim Tippen, pro IP
  benutzernameFrei: { max: 60, minuten: 5 },
  // Sofort-Suche beim Tippen (app/api/sofort-suche), pro Person – entprellt kommt höchstens etwa eine Anfrage je 200 ms
  sofortSuche: { max: 120, minuten: 1 },
  // „Neuen Code schicken“ beim Bestätigen der E-Mail, pro Person
  bestaetigungsCode: { max: 5, minuten: 60 },
  // Anmelden mit Code per Mail (app/login/aktionen.ts): Codes anfordern pro IP (Schul-WLAN!) und pro Konto, Codes prüfen pro IP
  anmeldeCodeIp: { max: 30, minuten: 15 },
  anmeldeCodeKonto: { max: 5, minuten: 60 },
  anmeldeCodePruefen: { max: 60, minuten: 15 },
  // KI (kostet pro Anfrage)
  tutor: { max: 10, minuten: 1 },
  tutorSprache: { max: 12, minuten: 1 },
  kiSeiten: { max: 20, minuten: 60 },
  // Schalter freie_bilder: Bildsuche im Baukasten (fremde APIs) und Übernehmen (KI-Prüfung kostet), pro Person
  bildSuche: { max: 30, minuten: 10 },
  bildUebernehmen: { max: 15, minuten: 10 },
  termineAuslesen: { max: 10, minuten: 60 },
  stoffBau: { max: 20, minuten: 60 },
  // Gespräch vor dem Bauen: höchstens 12 Antworten je Stapel, also großzügiger
  stoffBauChat: { max: 60, minuten: 60 },
  kiTest: { max: 10, minuten: 60 },
  uebungBewerten: { max: 10, minuten: 1 },
  // „Warum falsch?“ mit KI (app/uebungen/warum-falsch.ts) – nur wenn keine Regel passt
  warumFalsch: { max: 10, minuten: 1 },
  // „Schritt für Schritt lösen“ (app/uebungen/schritte/aktionen.ts): Schritt prüfen und Tipps zusammen
  schrittLoesen: { max: 20, minuten: 1 },
  // „Ganzes Beispiel durchrechnen“ (app/ganzes-beispiel-aktion.ts): ein Beispiel ist eine größere Antwort
  ganzesBeispiel: { max: 10, minuten: 5 },
  // „Erklär's mir zurück“ (lib/erklaer-zurueck.ts): eine Bewertung braucht viel Lernstoff
  erklaerZurueck: { max: 6, minuten: 5 },
  // Gemeinsam lernen (lib/lernraum.ts): Räume starten (KI baut Inhalte), Codes probieren (gegen Raten), „Jetzt du“ (KI)
  lernraum: { max: 20, minuten: 60 },
  lernraumCode: { max: 30, minuten: 10 },
  lernraumKi: { max: 10, minuten: 10 },
  // Abfrage im Raum alle 2,5 s (GET /api/raum/<code>) – pro Person statt pro IP (proxy.ts nimmt sie aus der IP-Bremse)
  lernraumAbfrage: { max: 90, minuten: 1 },
  rechnungFoto: { max: 6, minuten: 10 },
  textKorrektur: { max: 5, minuten: 10 },
  fehlerSet: { max: 4, minuten: 60 },
  uebungsset: { max: 12, minuten: 60 },
  podcast: { max: 6, minuten: 60 },
  stimmprobe: { max: 10, minuten: 60 },
  monatsbericht: { max: 5, minuten: 60 },
  // Einlösecodes (Konto → Plan): gegen Durchprobieren – pro Person und pro IP
  planCode: { max: 6, minuten: 15 },
  planCodeIp: { max: 30, minuten: 15 },
  // E-Mails (kosten bzw. können Postfächer zuschütten)
  anfrage: { max: 3, minuten: 60 },
  kontakt: { max: 3, minuten: 60 },
  // Feedback-Knopf (Etappe 3c): pro Person
  feedback: { max: 10, minuten: 10 },
  /** Aktives Feedback (lib/umfragen.ts): Antworten und Abfragen zusammen */
  umfrage: { max: 60, minuten: 10 },
  mitteilungMail: { max: 10, minuten: 60 },
  schuelerAnlegen: { max: 10, minuten: 60 },
  einladungMail: { max: 30, minuten: 60 },
  passwortLink: { max: 20, minuten: 60 },
  // offene Routen ohne Login
  besuch: { max: 120, minuten: 1 },
  kalender: { max: 60, minuten: 1 },
  // Anmelden mit einem Namen, den es nur bei Sacré Coeur gibt (lib/sacre-coeur-abfrage.ts): Frage dorthin pro IP und gesamt
  scAbfrageIp: { max: 10, minuten: 15 },
  scAbfrageGesamt: { max: 200, minuten: 15 },
  // Schul-Installation: Konto-Abfrage von prepped.at (app/api/intern/konto-da) pro IP der Person und für alle zusammen
  kontoDaIp: { max: 20, minuten: 15 },
  kontoDaGesamt: { max: 300, minuten: 15 },
  // HQ-Schnittstelle (lib/hq/zugriff.ts): falsche oder gesperrte Schlüssel zusammen – danach 429 statt 401 (nur Ablehnungen zählen, ein gültiger Schlüssel wird nie gebremst)
  hqFalsch: { max: 60, minuten: 15 },
} as const;

export type Grenze = keyof typeof GRENZEN;

/** Wartezeit in Sekunden für eine der GRENZEN (0 = erlaubt). */
export function bremse(art: Grenze, wer: string): number {
  const g = GRENZEN[art];
  return warteSekunden(`${art}:${wer}`, g.max, g.minuten);
}

/** Kurzer Text für die Oberfläche. */
export function warteText(sekunden: number) {
  return sekunden > 90 ? `Zu viele Anfragen. Bitte in ${Math.ceil(sekunden / 60)} Minuten nochmal.` : "Zu viele Anfragen. Bitte gleich nochmal.";
}

/** 429-Antwort für API-Routen (mit Retry-After). */
export function zuVieleAnfragen(sekunden: number, json = true) {
  const text = warteText(sekunden);
  return new Response(json ? JSON.stringify({ ok: false, text }) : text, {
    status: 429,
    headers: { "Retry-After": String(sekunden), "Content-Type": json ? "application/json" : "text/plain; charset=utf-8" },
  });
}

/**
 * IP-Adresse der Anfrage (Audit K4/SEC-03). Vertraut wird nur, was der eigene Proxy setzt UND dabei überschreibt:
 *   - X-Real-IP: die Weiche (weiche/ziel-vorlage, {client_ip}) setzt ihn bei jeder Anfrage neu; davor setzen der
 *     Erst-Hop-Caddy (Caddyfile, eingang/Caddyfile: header_up … {remote_host}) bzw. nginx (scripts/nginx-einrichten.sh)
 *     die Adresse des Besuchers. Was der Browser selbst als X-Real-IP mitschickt, kommt so nicht bis hierher.
 *   - Ersatz X-Forwarded-For: nur der LETZTE Eintrag – den hat der Proxy direkt vor der App angehängt; alles links
 *     davon kann der Browser erfunden haben.
 * Die App lauscht nur auf 127.0.0.1 bzw. im Docker-Netz hinter der Weiche (docker-compose.yml).
 */
export function ipAusHeadern(h: Headers): string {
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "unbekannt";
}
