"use server";

import { revalidatePath } from "next/cache";
import { pruefeFormular, pruefeText } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import { grosseAktionFehlt } from "@/lib/grosse-aktion";
import { adminPflicht } from "@/lib/session";
import { resticJetzt, wienerZeitLesen, zurueckAbbrechen, zurueckAnfordern } from "@/lib/sicherung";
import { serverStatusLesen } from "@/lib/system";
import { datumMitZeit } from "@/lib/zeit";

type Ergebnis = { ok: boolean; text: string };

/** Admin → Zustand & Backup: Datenbank auf einen Zeitpunkt zurücksetzen (Auftrag an den Server) */
export async function zurueckAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  pruefeFormular(f);
  // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const zeit = wienerZeitLesen(String(f.get("zeitpunkt") ?? ""));
  if (!zeit) return { ok: false, text: "Bitte Datum und Uhrzeit wählen." };
  if (String(f.get("bestaetigung") ?? "").trim().toUpperCase() !== "ZURÜCK") return { ok: false, text: "Zur Bestätigung bitte ZURÜCK eintippen." };
  if (zeit.getTime() > Date.now() - 60_000) return { ok: false, text: "Der Zeitpunkt muss in der Vergangenheit liegen." };
  const s = await serverStatusLesen();
  const aelteste = s?.lueckenlos?.aelteste;
  if (!s?.lueckenlos?.archiv || !aelteste) return { ok: false, text: "Die lückenlose Sicherung läuft noch nicht (siehe oben)." };
  if (zeit.getTime() < aelteste * 1000) return { ok: false, text: `So weit zurück geht es nicht – frühestens ${datumMitZeit(new Date(aelteste * 1000))}.` };
  await zurueckAnfordern(zeit);
  await protokollieren("warnung", "system", `Datenbank zurücksetzen angefordert auf ${datumMitZeit(zeit)}`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/system");
  return { ok: true, text: `Angefordert: zurück auf ${datumMitZeit(zeit)}. Der Server macht es in den nächsten 2 Minuten – die Seite ist dabei kurz weg.` };
}

export async function zurueckAbbrechenAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  await zurueckAbbrechen();
  await protokollieren("info", "system", "Datenbank zurücksetzen abgebrochen", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/system");
  return { ok: true, text: "Abgebrochen." };
}

/** Verschlüsselte Sicherung gleich jetzt (statt beim nächsten stündlichen Lauf) */
export async function resticJetztAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  await resticJetzt();
  await protokollieren("info", "system", "Verschlüsselte Sicherung angefordert", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/system");
  return { ok: true, text: "Angefordert – startet in den nächsten 2 Minuten." };
}

/** Passwort der verschlüsselten Sicherung zeigen (wird protokolliert) */
export async function resticPasswortAktion(grund: string): Promise<Ergebnis> {
  grund = pruefeText(grund, "grund", 40);
  // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const pw = (await serverStatusLesen())?.resticPasswort;
  if (!pw) return { ok: false, text: "Noch kein Passwort – es entsteht beim ersten Lauf der verschlüsselten Sicherung." };
  await protokollieren("warnung", "system", `Passwort der verschlüsselten Sicherung angezeigt (${grund || "Admin"})`, { id: ich.id, name: ich.benutzername });
  return { ok: true, text: pw };
}
