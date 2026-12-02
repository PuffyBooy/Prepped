"use server";
/**
 * Server-Funktionen der Medienablage (/admin/medien). JEDE prüft zuerst mit adminPflicht(), dass wirklich der Admin sie aufruft.
 * Löschen und Umbenennen nutzen dieselben Funktionen wie die Mediathek (lib/material.ts) und landen im Protokoll (Bereich „Medien“,
 * Bezug: Besitzerin und ihre Schule).
 */
import { revalidatePath } from "next/cache";
import { darfMaterialVerwalten, doppelteZusammenlegen, materialAendern, materialLesen, materialLoeschen } from "@/lib/material";
import { schuleDerPerson } from "@/lib/medienablage";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht, demoGesperrt, type AktuellerNutzer } from "@/lib/session";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText, NutzerFehler } from "@/lib/fehler";

export type MedienErgebnis = { ok: boolean; text: string };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

function neuLaden(themaId: string | null) {
  revalidatePath("/admin/medien");
  revalidatePath("/unterricht/material");
  if (themaId) revalidatePath(`/unterricht/stoff/thema/${themaId}`);
}

async function vorbereiten(ich: AktuellerNutzer, id: unknown) {
  const n = pruefeZahl(id, "id");
  const demo = await demoGesperrt();
  if (demo) throw new NutzerFehler(demo);
  const m = await materialLesen(n);
  if (!m) throw new NutzerFehler("Diesen Eintrag gibt es nicht mehr.");
  if (!darfMaterialVerwalten(ich, m)) throw new NutzerFehler("Das darfst du nicht.");
  return m;
}

/** Titel ändern (Dateiname und Datei bleiben) */
export async function medienUmbenennen(id: number, titel: string): Promise<MedienErgebnis> {
  // außerhalb von try: adminPflicht() leitet weiter (das darf nicht als Fehler abgefangen werden)
  const ich = await adminPflicht();
  try {
    const t = pruefeText(titel, "titel", 400).trim().slice(0, 200);
    if (!t) return { ok: false, text: "Bitte einen Titel eingeben." };
    const m = await vorbereiten(ich, id);
    if (t === m.titel) return { ok: true, text: "Unverändert." };
    await materialAendern(m.id, { titel: t });
    await protokollieren("info", "medien", `Medienablage: „${m.titel}“ umbenannt in „${t}“ (#${m.id})`, wer(ich), {
      zielId: m.besitzerId,
      schuleId: await schuleDerPerson(m.besitzerId),
    });
    neuLaden(m.themaId);
    return { ok: true, text: "Umbenannt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Eintrag löschen; die Datei selbst erst, wenn kein anderer Eintrag sie mehr nutzt (lib/material.ts) */
export async function medienLoeschen(id: number): Promise<MedienErgebnis> {
  const ich = await adminPflicht();
  try {
    const m = await vorbereiten(ich, id);
    await materialLoeschen(m);
    const groesse = m.groesse ? ` (${Math.max(1, Math.round(m.groesse / 1048576))} MB)` : "";
    await protokollieren("info", "medien", `Medienablage: „${m.titel}“ gelöscht${m.dateiname ? ` – ${m.dateiname}` : ""}${groesse} (#${m.id})`, wer(ich), {
      zielId: m.besitzerId,
      schuleId: await schuleDerPerson(m.besitzerId),
    });
    neuLaden(m.themaId);
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Gleiche Dateien zusammenlegen (eine Datei für alle Einträge) */
export async function medienZusammenlegen(sha256: string): Promise<MedienErgebnis> {
  const ich = await adminPflicht();
  try {
    const s = pruefeText(sha256, "sha256", 64);
    if (!/^[0-9a-f]{64}$/.test(s)) return { ok: false, text: "Ungültige Eingabe." };
    const demo = await demoGesperrt();
    if (demo) return { ok: false, text: demo };
    const frei = await doppelteZusammenlegen(ich, s);
    const mb = Math.round(frei / 1048576);
    await protokollieren("info", "medien", `Medienablage: doppelte Dateien zusammengelegt (${mb} MB frei)`, wer(ich));
    neuLaden(null);
    return { ok: true, text: frei ? `Zusammengelegt – ${mb < 1 ? "unter 1" : mb} MB frei geworden.` : "Zusammengelegt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
