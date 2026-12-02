"use server";

import { revalidatePath } from "next/cache";
import { ALARM_REGELN, alarmeAuswerten, alarmKonfigLesen, alarmKonfigSpeichern, type AlarmRegel } from "@/lib/alarme";
import { alsSystem } from "@/lib/db/rls";
import { pruefeFormular } from "@/lib/eingaben";
import { abfragenZuruecksetzen } from "@/lib/messung";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { herzschlagSenden, herzschlagUrlSpeichern } from "@/lib/herzschlag";
import { dsnSpeichern, fehlerMelden } from "@/lib/fehler-sammler";

type Ergebnis = { ok: boolean; text: string };

/** Alarm-Regeln: an/aus und Schwellen */
export async function alarmeSpeichernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  pruefeFormular(f);
  const ich = await adminPflicht();
  const k = await alarmKonfigLesen();
  for (const r of Object.keys(ALARM_REGELN) as AlarmRegel[]) {
    k[r].an = f.get(`an-${r}`) === "ja";
    const s = ALARM_REGELN[r].schwelle;
    if (s) {
      const w = Number(String(f.get(`schwelle-${r}`) ?? "").replace(",", "."));
      if (!Number.isFinite(w) || w < s.min || w > s.max) return { ok: false, text: `${ALARM_REGELN[r].name}: zwischen ${s.min} und ${s.max} ${s.einheit}.` };
      k[r].schwelle = w;
    }
  }
  await alarmKonfigSpeichern(k);
  await protokollieren("info", "einstellungen", "Alarm-Regeln gespeichert", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/ueberwachung");
  return { ok: true, text: "Gespeichert. Geprüft wird alle 5 Minuten." };
}

/** Alarme gleich prüfen (sonst alle 5 Minuten) – meldet wie der Zeitplan per Mail */
export async function alarmeJetztAktion(): Promise<Ergebnis> {
  await adminPflicht();
  const r = await alsSystem(() => alarmeAuswerten());
  revalidatePath("/admin/ueberwachung");
  const n = Object.keys(r.aktiv).length;
  return { ok: n === 0, text: n === 0 ? `Alles in Ordnung.${r.entwarnt ? " Entwarnung verschickt." : ""}` : `${n} Alarm${n === 1 ? "" : "e"}${r.gemeldet ? " – Mail verschickt" : " (schon gemeldet)"}.` };
}

export async function abfragenZuruecksetzenAktion(): Promise<Ergebnis> {
  await adminPflicht();
  try {
    await abfragenZuruecksetzen();
  } catch {
    return { ok: false, text: "Geht hier nicht (pg_stat_statements nicht eingerichtet)." };
  }
  revalidatePath("/admin/ueberwachung");
  return { ok: true, text: "Zurückgesetzt – ab jetzt wird neu gezählt." };
}

/** Überwachung von außen: Heartbeat-Adresse speichern und gleich einmal melden */
export async function herzschlagSpeichernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  pruefeFormular(f);
  const ich = await adminPflicht();
  const fehler = await herzschlagUrlSpeichern(String(f.get("url") ?? ""));
  if (fehler) return { ok: false, text: fehler };
  await protokollieren("info", "einstellungen", "Heartbeat-Adresse gespeichert", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/ueberwachung");
  const r = await herzschlagSenden();
  if (!r) return { ok: true, text: "Gespeichert. Heartbeat ist aus." };
  return r.ok
    ? { ok: true, text: "Gespeichert und gleich einmal gemeldet – der Dienst hat geantwortet. Ab jetzt alle 5 Minuten." }
    : { ok: false, text: `Gespeichert, aber der Dienst hat nicht geantwortet (${r.status || "keine Verbindung"}). Bitte die Adresse prüfen.` };
}

/** Fehler-Sammler (Sentry/GlitchTip): DSN speichern und einen Testfehler schicken */
export async function sammlerSpeichernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  pruefeFormular(f);
  const ich = await adminPflicht();
  const dsn = String(f.get("dsn") ?? "");
  const fehler = await dsnSpeichern(dsn);
  if (fehler) return { ok: false, text: fehler };
  await protokollieren("info", "einstellungen", "Fehler-Sammler gespeichert", { id: ich.id, name: ich.benutzername });
  revalidatePath("/admin/ueberwachung");
  if (!dsn.trim()) return { ok: true, text: "Gespeichert. Fehler-Sammler ist aus." };
  const ok = await fehlerMelden({ quelle: "server", art: "Testfehler", text: `Testfehler aus Prepped (Admin → Überwachung, ${new Date().toISOString()})`, ort: "Admin → Überwachung" });
  return ok
    ? { ok: true, text: "Gespeichert. Ein Testfehler ist beim Dienst angekommen – schau dort nach." }
    : { ok: false, text: "Gespeichert, aber der Dienst hat den Testfehler nicht angenommen. Bitte den DSN prüfen." };
}
