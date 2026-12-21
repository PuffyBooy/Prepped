"use server";

import { revalidatePath } from "next/cache";
import { protokollieren } from "@/lib/protokoll";
import { grosseAktionFehlt } from "@/lib/grosse-aktion";
import { schluesselAusstellen, schluesselListe, schluesselSperren } from "@/lib/hq/schluessel";
import { adminPflicht } from "@/lib/session";
import { schluesselwechselAnfordern } from "@/lib/sicherheit";
import { serverStatusLesen } from "@/lib/system";

type Ergebnis = { ok: boolean; text: string };

/** Neuer Hauptschlüssel – die Arbeit macht scripts/schluessel-wechseln.sh am Server (über server-pflege.sh) */
export async function schluesselWechselnAktion(bestaetigung: string): Promise<Ergebnis> {
  // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  if (String(bestaetigung).trim().toUpperCase() !== "WECHSELN") return { ok: false, text: "Zum Bestätigen bitte WECHSELN eintippen." };
  if (!(await serverStatusLesen())) return { ok: false, text: "Der Server meldet sich nicht – der Wechsel läuft über das automatische Update (README)." };
  await schluesselwechselAnfordern();
  await protokollieren("warnung", "system", "Neuer Hauptschlüssel angefordert", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/sicherheit");
  return { ok: true, text: "Angefordert – in den nächsten 2 Minuten. Danach sind alle abgemeldet (auch du) und melden sich neu an." };
}

/* ---------- Schlüssel fürs HQ (lib/hq/schluessel.ts, docs/hq-schnittstelle.md) ---------- */

/**
 * Neuen HQ-Schlüssel ausstellen: große Aktion (Pflicht-2FA). Der Klartext kommt genau einmal in der Antwort zurück,
 * gespeichert wird nur der Hash. Im Protokoll steht nur Name und Anfang (nie der ganze Schlüssel).
 */
export async function hqSchluesselAusstellenAktion(name: string): Promise<Ergebnis & { schluessel?: string }> {
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const sauber = String(name ?? "").trim();
  if (sauber.length < 2 || sauber.length > 60) return { ok: false, text: "Bitte gib einen Namen mit 2 bis 60 Zeichen an, zum Beispiel „HQ Server“." };
  if ((await schluesselListe()).filter((s) => !s.gesperrtAm).length >= 10) return { ok: false, text: "Es gibt schon 10 aktive Schlüssel. Sperre zuerst einen, den du nicht mehr brauchst." };
  const neu = await schluesselAusstellen(sauber, ich.id);
  await protokollieren("warnung", "hq", `HQ-Schlüssel „${sauber}“ (${neu.praefix}…) ausgestellt`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/sicherheit");
  return { ok: true, text: "Schlüssel ausgestellt.", schluessel: neu.klartext };
}

/** HQ-Schlüssel sperren: wirkt sofort, bei der nächsten Anfrage des HQ. Große Aktion (Pflicht-2FA). */
export async function hqSchluesselSperrenAktion(id: number): Promise<Ergebnis> {
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const nr = Number(id);
  if (!Number.isInteger(nr) || nr < 1) return { ok: false, text: "Diesen Schlüssel gibt es nicht." };
  const z = await schluesselSperren(nr, ich.id);
  if (!z) return { ok: false, text: "Dieser Schlüssel ist schon gesperrt oder existiert nicht." };
  await protokollieren("warnung", "hq", `HQ-Schlüssel „${z.name}“ (${z.praefix}…) gesperrt`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/sicherheit");
  return { ok: true, text: "Gesperrt. Das HQ hat mit diesem Schlüssel keinen Zugriff mehr." };
}
