"use server";
/** Konto neu: Farbe des Profilbilds und „Code einlösen“ für alle Codes (Plus-, Klassen-, Gruppen- und Zugangscodes) */
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { pruefeAuswahl, pruefeText } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { mitCodeBeitreten } from "@/lib/gruppen";
import { BILD_FARBEN_LISTE } from "@/lib/konto-bereiche";
import { istPlanCode } from "@/lib/plaene";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";
import { planCodeEinloesen } from "./plan-aktionen";
import { avatarLesen } from "@/lib/avatar";
import { benutzernameAendern } from "@/lib/benutzername";
import { schule } from "@/lib/db/schema";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { GERAET_COOKIE, geraetMerken } from "@/lib/geraet-merken";
import { avatarSpeichern } from "@/lib/profil";

/** Etappe 8 · Avatar speichern (null = wieder Initialen). Schalter „avatar“. */
export async function avatarSetzen(roh: unknown): Promise<{ ok: boolean; text: string }> {
  await funktionPflicht("avatar");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  const a = roh === null ? null : avatarLesen(roh);
  if (roh !== null && !a) return { ok: false, text: "Diesen Avatar gibt es so nicht. Bitte nochmal wählen." };
  await avatarSpeichern(ich.id, a);
  // dieses Gerät merkt sich die Person (Login „Willkommen zurück“): neuen Avatar gleich mitnehmen
  if ((await cookies()).has(GERAET_COOKIE)) await geraetMerken(ich.id);
  revalidatePath("/", "layout");
  return { ok: true, text: a ? "Avatar gespeichert." : "Wieder Initialen." };
}

/** Etappe 8 · Benutzernamen ändern (Konto → Profil): Regeln in lib/benutzername.ts, höchstens 1× in 30 Tagen */
export async function benutzernameAendernAktion(roh: string): Promise<{ ok: boolean; text: string; vorschlaege?: string[] }> {
  const neu = pruefeText(roh, "benutzername", 60);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!versuchErlaubt(`umbenennen:${ich.id}`, 20, 15)) return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
  try {
    const [ort] = await db.select({ ort: schule.ort }).from(user).innerJoin(schule, eq(schule.id, user.hauptSchuleId)).where(eq(user.id, ich.id));
    const r = await benutzernameAendern(ich, neu, ort?.ort);
    if (!r.ok) return { ok: false, text: r.text, vorschlaege: r.vorschlaege };
    if ((await cookies()).has(GERAET_COOKIE)) await geraetMerken(ich.id);
    revalidatePath("/", "layout");
    return { ok: true, text: `Dein Benutzername ist jetzt @${r.name}. Melde dich ab sofort damit an.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "umbenennen") };
  }
}

export async function bildFarbeSetzen(farbe: string): Promise<{ ok: boolean; text: string }> {
  const f = pruefeAuswahl(farbe, BILD_FARBEN_LISTE, "farbe");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  await db.update(user).set({ bildFarbe: f }).where(eq(user.id, ich.id));
  revalidatePath("/konto", "layout");
  return { ok: true, text: "Gespeichert." };
}

/**
 * Ein Feld für alle Codes: zuerst nachsehen, ob es ein Plus-Code ist (dann wie früher unter Konto → Plan), sonst Klasse, Gruppe oder
 * Zugangscode (wie „Klasse beitreten“). Beide Wege haben ihre eigene Versuchsbremse; dazu hier eine gemeinsame.
 */
export async function codeEinloesenAlle(code: string): Promise<{ ok: boolean; text: string }> {
  code = pruefeText(code, "code", 40);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Beim „Als Nutzer ansehen“ kann kein Code eingelöst werden." };
  if (!versuchErlaubt(`code-alle:${ich.id}`, 15, 15) || !versuchErlaubt(`code-alle-ip:${ipAusHeadern(await headers())}`, 40, 15)) {
    return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
  }
  try {
    if (await istPlanCode(code)) return await planCodeEinloesen(code);
    if (!versuchErlaubt(`beitreten:${ich.id}`, 10, 15)) return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
    const z = await mitCodeBeitreten(ich, code);
    if (z.ok) revalidatePath("/", "layout");
    return { ok: z.ok, text: z.text };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "code-einloesen") };
  }
}
