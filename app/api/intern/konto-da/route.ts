/**
 * Gibt es hier ein Konto mit diesem Benutzernamen bzw. dieser E-Mail? Nur in einer Schul-Installation (Sacré Coeur,
 * lib/schul-installation.ts). Fragt nur prepped.at auf demselben Server (lib/sacre-coeur-abfrage.ts), wenn sich dort
 * jemand anmelden will, den es selbst nicht kennt (gemeinsamer Login, docs/plan-mega.md 5.5):
 *
 *   POST /api/intern/konto-da   Header x-prepped-geheimnis: <INTERN_GEHEIMNIS>   Body { "name": "…" }
 *   → 200 { "da": true | false }
 *
 * Kein Passwort, keine Daten zum Konto – nur ja oder nein. prepped.at schickt dann (und nur dann) die Person
 * mit vorausgefülltem Benutzernamen auf unsere Login-Seite.
 *
 * Schutz:
 * - nur über das Docker-Netz „prepped-intern“ bzw. vom Server selbst (lib/intern.ts); der Eingang sperrt
 *   /api/intern/ zusätzlich für das Internet. Von außen, ohne oder mit falschem Geheimnis, ohne eingetragenes
 *   Geheimnis, außerhalb einer Schul-Installation: immer 404 – als gäbe es die Adresse nicht (auch kein 401, das würde die Schnittstelle verraten).
 * - Geheimnis zeitkonstant verglichen, Antwort für ja und nein gleich lang (feste Mindestdauer), damit man aus der
 *   Zeit nicht abliest, ob es den Namen gibt.
 * - Bremse pro IP der Person (gibt prepped.at mit) und gesamt (lib/versuchsbremse.ts) → sonst 429.
 * - Protokoll ohne Namen: nur ein kurzer Kennwert (HMAC mit dem Geheimnis). Gleiche Namen sind erkennbar
 *   (z. B. jemand probiert denselben Namen oft), der Name selbst lässt sich aus dem Protokoll nicht zurückrechnen.
 *
 * In proxy.ts ausgenommen (kein Login, keine allgemeine Bremse pro IP – alle Anfragen kämen von derselben).
 */
import { and, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { BESUCHER_IP_KOPF, GEHEIMNIS_KOPF, geheimnisStimmt, kennwert, mindestensWarten, nichtGefunden, vomServer } from "@/lib/intern";
import { protokollieren } from "@/lib/protokoll";
import { istSchulInstallation } from "@/lib/schul-installation";
import { bremse } from "@/lib/versuchsbremse";

export const dynamic = "force-dynamic";

/** So lange dauert jede Antwort mindestens – länger als die Abfrage in der Datenbank je braucht */
const MINDESTENS_MS = 300;

function antwort(da: boolean) {
  return Response.json({ da }, { headers: { "cache-control": "no-store" } });
}

/** Wie der Login: mit @ die E-Mail-Adresse, sonst der Benutzername – ohne Rücksicht auf Groß/Klein. Demo-Konten zählen nicht. */
async function kontoDa(name: string): Promise<boolean> {
  const spalte = name.includes("@") ? user.email : user.username;
  const [z] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(sql`lower(${spalte}) = ${name}`, isNull(user.demoWelt)))
    .limit(1);
  return Boolean(z);
}

export async function POST(anfrage: Request) {
  const beginn = Date.now();
  if (!istSchulInstallation() || !vomServer(anfrage.headers) || !geheimnisStimmt(anfrage.headers.get(GEHEIMNIS_KOPF))) return nichtGefunden();

  const ip = (anfrage.headers.get(BESUCHER_IP_KOPF) ?? "").trim().slice(0, 64) || "unbekannt";
  if (bremse("kontoDaIp", ip) || bremse("kontoDaGesamt", "alle")) {
    await protokollieren("warnung", "anmeldung", "Konto-Abfrage von prepped.at: zu viele Anfragen, abgelehnt");
    return new Response("Zu viele Anfragen", { status: 429, headers: { "cache-control": "no-store" } });
  }

  let name = "";
  try {
    const body = (await anfrage.json()) as { name?: unknown };
    if (typeof body?.name === "string") name = body.name.trim().toLowerCase();
  } catch {}
  // gleiche Grenzen wie beim Anmelden: Benutzername bis 30, E-Mail bis 200 Zeichen
  const gueltig = name.length >= 3 && name.length <= 200;
  const da = gueltig ? await kontoDa(name).catch(() => false) : false;
  await protokollieren("info", "anmeldung", `Konto-Abfrage von prepped.at (Name #${kennwert(name)}): ${da ? "ja" : "nein"}`);
  await mindestensWarten(beginn, MINDESTENS_MS);
  return antwort(da);
}

/** Alles andere als POST: wie nicht vorhanden */
export function GET() {
  return nichtGefunden();
}
