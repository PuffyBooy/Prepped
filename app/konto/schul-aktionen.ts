"use server";
import { revalidatePath } from "next/cache";
import { pruefeFormular, pruefeZahl } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import { hauptSchuleSetzen, rolleAnSchule, schuleBeitreten, schuleVerlassen, schuleZuId, type SchulRolle } from "@/lib/schulen";
import { schulCodeAusFormular, schulIdAusFormular } from "@/lib/schulwahl";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { versuchErlaubt } from "@/lib/versuchsbremse";

/**
 * „Meine Schule(n)“ im Konto (app/konto/MeineSchulen.tsx): Schule hinzufügen, mit Schul-Code bestätigen,
 * Hauptschule wählen, Schule verlassen. Beim „Als Nutzer ansehen“ sperrt nutzerPflicht() (lib/session.ts) alles.
 */

export type SchulErgebnis = { ok: boolean; text: string };

const BESTAETIGT_TEXT = { mail_domain: "per Schul-Mail-Adresse", code: "per Schul-Code", lehrkraft: "durch eine Lehrkraft", admin: "durch den Admin" } as const;

/** Schule hinzufügen (optional gleich mit Schul-Code) */
export async function schuleHinzufuegen(_vorher: SchulErgebnis | null, formular: FormData): Promise<SchulErgebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const schuleId = schulIdAusFormular(formular.get("schuleId"));
  const code = schulCodeAusFormular(formular.get("schulCode"));
  if (!schuleId) return { ok: false, text: "Bitte such zuerst deine Schule und wähle sie aus." };
  if (await rolleAnSchule(schuleId, ich.id)) return { ok: false, text: "An dieser Schule bist du schon. Bestätigen kannst du sie oben mit „Code eingeben“." };
  if (code && !versuchErlaubt(`schulcode:${ich.id}`, 10, 60)) return { ok: false, text: "Zu viele Versuche mit Schul-Codes. Bitte warte eine Stunde." };
  const rolle: SchulRolle = ich.rolle === "mitglied" ? "schueler" : "lehrkraft";
  const r = await schuleBeitreten(ich.id, schuleId, { rolle, email: ich.email, code: code || null });
  if (!r.ok) return { ok: false, text: r.fehler };
  const s = await schuleZuId(schuleId);
  await protokollieren("info", "konten", `${ich.benutzername} hat die Schule ${s?.name ?? schuleId} hinzugefügt${r.bestaetigt ? ` (bestätigt ${BESTAETIGT_TEXT[r.bestaetigt]})` : ""}`, {
    id: ich.id,
    name: ich.benutzername,
  }, { schuleId });
  revalidatePath("/konto", "layout");
  return { ok: true, text: r.bestaetigt ? `Hinzugefügt und bestätigt (${BESTAETIGT_TEXT[r.bestaetigt]}).` : "Hinzugefügt. Bestätigen kannst du die Schule mit dem Schul-Code oder deiner Schul-Mail-Adresse." };
}

/** Mitgliedschaft mit dem Schul-Code bestätigen */
export async function schulCodeEinloesen(schuleId: number, code: string): Promise<SchulErgebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  schuleId = pruefeZahl(schuleId, "schuleId");
  const c = schulCodeAusFormular(typeof code === "string" ? code.slice(0, 100) : "");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!c) return { ok: false, text: "Bitte gib den Schul-Code ein." };
  if (!(await rolleAnSchule(schuleId, ich.id))) return { ok: false, text: "An dieser Schule bist du nicht." };
  if (!versuchErlaubt(`schulcode:${ich.id}`, 10, 60)) return { ok: false, text: "Zu viele Versuche mit Schul-Codes. Bitte warte eine Stunde." };
  // ohne Rolle: die bisherige Rolle an der Schule bleibt
  const r = await schuleBeitreten(ich.id, schuleId, { code: c });
  if (!r.ok) return { ok: false, text: r.fehler };
  revalidatePath("/konto", "layout");
  return { ok: true, text: "Bestätigt." };
}

/** Hauptschule wählen */
export async function alsHauptschule(schuleId: number): Promise<SchulErgebnis> {
  schuleId = pruefeZahl(schuleId, "schuleId");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!(await hauptSchuleSetzen(ich.id, schuleId))) return { ok: false, text: "An dieser Schule bist du nicht." };
  revalidatePath("/", "layout");
  return { ok: true, text: "Hauptschule geändert." };
}

/** Schule verlassen (die Bestätigung passiert vorher in der Oberfläche) */
export async function schuleVerlassenAktion(schuleId: number): Promise<SchulErgebnis> {
  schuleId = pruefeZahl(schuleId, "schuleId");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const rolle = await rolleAnSchule(schuleId, ich.id);
  if (!rolle) return { ok: false, text: "An dieser Schule bist du nicht." };
  await schuleVerlassen(ich.id, schuleId);
  const s = await schuleZuId(schuleId);
  await protokollieren("info", "konten", `${ich.benutzername} hat die Schule ${s?.name ?? schuleId} verlassen`, { id: ich.id, name: ich.benutzername }, { schuleId });
  revalidatePath("/", "layout");
  return { ok: true, text: "Schule verlassen." };
}
