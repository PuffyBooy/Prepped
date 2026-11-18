"use server";
/** Podcast zu einem Thema erzeugen, Stand abfragen, löschen (lib/podcast.ts) */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pruefeText } from "@/lib/eingaben";
import { budgetStand } from "@/lib/ki-bau";
import { podcastBauen, podcastLesen, podcastLoeschen, podcastVormerken, themaFuer } from "@/lib/podcast";
import { demoSperre, lehrkraftPflicht, nutzerPflicht } from "@/lib/session";
import { podcastsBereit } from "@/lib/stimme";
import { bremse, warteText } from "@/lib/versuchsbremse";

const THEMA = /^[a-z0-9-]+\/[a-z0-9-]+$/;

export async function podcastErstellen(themaId: string): Promise<{ ok: boolean; text: string }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaId = pruefeText(themaId, "themaId", 120);
  if (!THEMA.test(themaId)) return { ok: false, text: "Dieses Thema gibt es nicht." };
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!(await podcastsBereit())) return { ok: false, text: "Podcasts sind an deiner Schule noch nicht eingerichtet." };
  const thema = await themaFuer(ich, themaId);
  if (!thema) return { ok: false, text: "Dieses Thema gibt es für dich nicht." };
  const da = await podcastLesen(themaId);
  if (da && (da.status === "wartet" || da.status === "laeuft")) return { ok: true, text: "Der Podcast wird schon erstellt." };
  // einen fertigen Podcast neu erzeugen dürfen nur Lehrkräfte und der Admin
  if (da?.datei && ich.rolle === "mitglied") return { ok: false, text: "Den Podcast gibt es schon." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("podcast", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  await podcastVormerken(ich, themaId);
  after(() => podcastBauen(ich, themaId));
  revalidatePath(`/${themaId}`);
  return { ok: true, text: "Der Podcast wird erstellt – das dauert 1–3 Minuten." };
}

export async function podcastStatus(themaId: string): Promise<string | null> {
  themaId = pruefeText(themaId, "themaId", 120);
  const ich = await nutzerPflicht();
  if (!(await themaFuer(ich, themaId))) return null;
  return (await podcastLesen(themaId))?.status ?? null;
}

export async function podcastEntfernen(themaId: string): Promise<{ ok: boolean; text: string }> {
  themaId = pruefeText(themaId, "themaId", 120);
  const ich = await lehrkraftPflicht();
  if (!THEMA.test(themaId) || !(await themaFuer(ich, themaId))) return { ok: false, text: "Dieses Thema gibt es nicht." };
  await podcastLoeschen(themaId);
  revalidatePath(`/${themaId}`);
  return { ok: true, text: "Podcast gelöscht." };
}
