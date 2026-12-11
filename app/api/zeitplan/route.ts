/**
 * Takt für regelmäßige Arbeiten (Mails, Erinnerungen, Aufräumen). Wird alle 5 Minuten vom Server selbst
 * aufgerufen (instrumentation.ts), mit einem geheimen Schlüssel, der aus BETTER_AUTH_SECRET abgeleitet ist.
 * Mit ?nur=jobs (alle 15 Sekunden) nur die Warteschlange abarbeiten (lib/jobs.ts).
 * Rollen (lib/job-einstellungen.ts): Im Worker läuft alles hier; auf der Seite (PREPPED_ROLLE=web) nur die Messwerte
 * und alle 5 Minuten der Blick, ob der Worker sich noch meldet – Jobs und Zeitplan laufen dort nicht.
 * In proxy.ts ausgenommen, weil es dabei kein Login-Cookie gibt.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { jobsAbarbeiten } from "@/lib/jobs";
import { sammlungSpeichern, systemMessen, type Sammlung } from "@/lib/messung";
import { alarmeAuswerten, workerWachen } from "@/lib/alarme";
import { pruefen as kostenbremsePruefen } from "@/lib/kostenbremse";
import { herzschlagSenden } from "@/lib/herzschlag";
import { lebenszeichenSchreiben, prozessRolle } from "@/lib/job-einstellungen";
import { alsSystem } from "@/lib/db/rls";
import { taktMerken } from "@/lib/system";
import { indexnowMeldenWennNeu } from "@/lib/indexnow-melden";

export const dynamic = "force-dynamic";

function zeitplanSchluessel() {
  return createHash("sha256").update(`prepped-zeitplan:${process.env.BETTER_AUTH_SECRET ?? ""}`).digest("hex");
}

function erlaubt(anfrage: Request) {
  const erwartet = Buffer.from(zeitplanSchluessel());
  const bekommen = Buffer.from(anfrage.headers.get("x-zeitplan") ?? "");
  return Boolean(process.env.BETTER_AUTH_SECRET) && bekommen.length === erwartet.length && timingSafeEqual(bekommen, erwartet);
}

/** Alle 15 Sekunden: gemessene Antwortzeiten abliefern (Überwachung), dann die Warteschlange */
export async function POST(anfrage: Request) {
  if (!erlaubt(anfrage)) return new Response("Nicht erlaubt", { status: 403 });
  try {
    const text = await anfrage.text();
    if (text.length < 500_000) await sammlungSpeichern(JSON.parse(text || "[]") as Sammlung);
    await systemMessen();
  } catch (e) {
    console.warn("[messung] fehlgeschlagen:", e);
  }
  return GET(anfrage);
}

let alarmZuletzt = 0;

export async function GET(anfrage: Request) {
  if (!erlaubt(anfrage)) return new Response("Nicht erlaubt", { status: 403 });
  const rolle = prozessRolle();
  if (rolle === "web") {
    // Seite: keine Jobs, kein Zeitplan – nur alle 5 Minuten nachsehen, ob der Worker noch lebt
    if (new URL(anfrage.url).searchParams.get("nur") !== "jobs") await alsSystem(() => workerWachen()).catch((e) => console.warn("[worker] Prüfung fehlgeschlagen:", e));
    return new Response("ok");
  }
  if (rolle === "worker") await lebenszeichenSchreiben().catch((e) => console.warn("[worker] Lebenszeichen fehlgeschlagen:", e));
  // fällige Jobs (Wiederholungen, nach einem Neustart) starten
  await jobsAbarbeiten().catch((e) => console.warn("[jobs] fehlgeschlagen:", e));
  if (new URL(anfrage.url).searchParams.get("nur") === "jobs") return new Response("ok");
  aufraeumenWennFaellig();
  await taktMerken().catch(() => {});
  // Alarme (Admin → Überwachung) alle 5 Minuten
  if (Date.now() - alarmZuletzt > 4.5 * 60_000) {
    alarmZuletzt = Date.now();
    await alsSystem(() => alarmeAuswerten()).catch((e) => console.warn("[alarme] fehlgeschlagen:", e));
    // KI-Kostenbremse: Stand des Monats festhalten, Warn-/Drossel-Mails an den Admin (lib/kostenbremse.ts)
    await kostenbremsePruefen().catch((e) => console.warn("[kostenbremse] fehlgeschlagen:", e));
    // Überwachung von außen: „ich lebe noch“ an UptimeRobot/Better Stack (lib/herzschlag.ts)
    await herzschlagSenden().catch(() => null);
    // neue Version: neue/geänderte öffentliche Seiten an Bing & Co. melden (lib/indexnow-melden.ts, einmal pro Version)
    await indexnowMeldenWennNeu().catch((e) => console.warn("[indexnow] fehlgeschlagen:", e));
  }
  return new Response("ok");
}
