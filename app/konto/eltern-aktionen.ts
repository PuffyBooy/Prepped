"use server";
/**
 * Etappe 4: „Alter und Eltern“ (Konto und Tutor) – lib/eltern.ts.
 * Gibt nach jeder Änderung den neuen Stand zurück, damit die Anzeige (components/ElternBereich.tsx) gleich passt.
 */
import { revalidatePath } from "next/cache";
import { pruefeText, pruefeWahr } from "@/lib/eingaben";
import { elternAnzeige, elternMailAnfordern, elternPflichtAn, elternWiderrufen, mind14Setzen, type ElternAnzeige } from "@/lib/eltern";
import { demoSperre, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";

type Antwort = { ok: boolean; text: string; stand?: ElternAnzeige };

/** Für wen gilt das hier? (Schalter an, Schüler:in, keine Demo) */
async function ichPruefen(): Promise<{ ich: AktuellerNutzer } | { fehler: string }> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { fehler: demo };
  if (!(await elternPflichtAn(ich))) return { fehler: "Das brauchst du nicht." };
  return { ich };
}

/** „Bist du mindestens 14?“ beantworten oder ändern */
export async function altersFrageBeantworten(ja: boolean): Promise<Antwort> {
  ja = pruefeWahr(ja, "ja");
  const p = await ichPruefen();
  if ("fehler" in p) return { ok: false, text: p.fehler };
  // „unter 14“ → „mindestens 14“ geht selbst nur nach Eltern-Zustimmung (lib/eltern.ts mind14Setzen)
  const r = await mind14Setzen(p.ich, ja);
  if (!r.ok) return { ok: false, text: r.text, stand: await elternAnzeige(p.ich.id) };
  revalidatePath("/konto", "layout");
  revalidatePath("/tutor");
  return {
    ok: true,
    text: ja ? "Danke! Du kannst die KI-Funktionen nutzen." : "Danke! Für die KI-Funktionen brauchen wir noch die Zustimmung deiner Eltern.",
    stand: await elternAnzeige(p.ich.id),
  };
}

/** Mail an die Eltern (zum ersten Mal oder erneut, auch an eine neue Adresse) */
export async function elternMailSchicken(email: string): Promise<Antwort> {
  email = pruefeText(email, "email", 200);
  const p = await ichPruefen();
  if ("fehler" in p) return { ok: false, text: p.fehler };
  const r = await elternMailAnfordern(p.ich, email);
  revalidatePath("/konto", "layout");
  return { ...r, stand: await elternAnzeige(p.ich.id) };
}

/** Zustimmung der Eltern zurücknehmen – danach ist die KI wieder gesperrt */
export async function elternZustimmungZuruecknehmen(): Promise<Antwort> {
  const p = await ichPruefen();
  if ("fehler" in p) return { ok: false, text: p.fehler };
  await elternWiderrufen(p.ich);
  revalidatePath("/konto", "layout");
  revalidatePath("/tutor");
  return { ok: true, text: "Die Zustimmung ist zurückgenommen. Die KI-Funktionen sind wieder gesperrt.", stand: await elternAnzeige(p.ich.id) };
}
