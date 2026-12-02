"use server";
/** Podcast zu einem Thema erzeugen, Stand abfragen, löschen (lib/podcast.ts) */
import { revalidatePath } from "next/cache";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { budgetStand } from "@/lib/ki-bau";
import { podcastLesen, podcastLoeschen, podcastStarten, themaFuer } from "@/lib/podcast";
import { demoSperre, lehrkraftPflicht, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { seiteLesen } from "@/lib/stoff";
import { podcastsBereit } from "@/lib/stimme";
import { plusGrund } from "@/lib/plaene";
import { kiSperrGrund } from "@/lib/eltern";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";

const THEMA = /^[a-z0-9-]+\/[a-z0-9-]+$/;

/** Gibt es diese Lernseite im Thema (und darf die Person sie sehen)? seiteId 0 = Podcast zum Thema */
async function seiteOk(ich: AktuellerNutzer, themaId: string, seiteId: number) {
  if (seiteId === 0) return true;
  const s = await seiteLesen(seiteId);
  return Boolean(s && s.themaId === themaId && (s.sichtbar || ich.rolle !== "mitglied"));
}

export async function podcastErstellen(themaId: string, seiteId = 0): Promise<{ ok: boolean; text: string }> {
  await funktionPflicht("podcast");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaId = pruefeText(themaId, "themaId", 120);
  seiteId = seiteId ? pruefeZahl(seiteId, "seiteId") : 0;
  if (!THEMA.test(themaId)) return { ok: false, text: "Dieses Thema gibt es nicht." };
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (!(await podcastsBereit())) return { ok: false, text: "Podcasts sind an deiner Schule noch nicht eingerichtet." };
  // Etappe 3: Podcasts und Hörfassungen sind Plus (lib/plaene.ts)
  const plus = await plusGrund(ich, "podcast");
  if (plus) return { ok: false, text: plus };
  // Etappe 4: unter 14 erst mit Zustimmung der Eltern (lib/eltern.ts)
  const eltern = await kiSperrGrund(ich);
  if (eltern) return { ok: false, text: eltern };
  const thema = await themaFuer(ich, themaId);
  if (!thema || !(await seiteOk(ich, themaId, seiteId))) return { ok: false, text: "Dieses Thema gibt es für dich nicht." };
  // Hörfassungen erstellen Lehrkräfte (oder sie entstehen beim Seitenbau automatisch)
  if (seiteId && ich.rolle === "mitglied") return { ok: false, text: "Die Hörfassung erstellt deine Lehrkraft." };
  const da = await podcastLesen(themaId, seiteId);
  if (da && (da.status === "wartet" || da.status === "laeuft")) return { ok: true, text: "Der Podcast wird schon erstellt." };
  // einen fertigen Podcast neu erzeugen dürfen nur Lehrkräfte und der Admin
  if (da?.datei && ich.rolle === "mitglied") return { ok: false, text: "Den Podcast gibt es schon." };
  const budget = await budgetStand(ich);
  if (!budget.aktiv) return { ok: false, text: budget.grund };
  const warten = bremse("podcast", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  await podcastStarten(ich, themaId, seiteId);
  revalidatePath(`/${themaId}`, "layout");
  return { ok: true, text: seiteId ? "Die Hörfassung wird erstellt – das dauert 1–3 Minuten." : "Der Podcast wird erstellt – das dauert 1–3 Minuten." };
}

export async function podcastStatus(themaId: string, seiteId = 0): Promise<string | null> {
  await funktionPflicht("podcast");
  themaId = pruefeText(themaId, "themaId", 120);
  seiteId = seiteId ? pruefeZahl(seiteId, "seiteId") : 0;
  const ich = await nutzerPflicht();
  if (!(await themaFuer(ich, themaId)) || !(await seiteOk(ich, themaId, seiteId))) return null;
  return (await podcastLesen(themaId, seiteId))?.status ?? null;
}

export async function podcastEntfernen(themaId: string, seiteId = 0): Promise<{ ok: boolean; text: string }> {
  await funktionPflicht("podcast");
  themaId = pruefeText(themaId, "themaId", 120);
  seiteId = seiteId ? pruefeZahl(seiteId, "seiteId") : 0;
  const ich = await lehrkraftPflicht();
  if (!THEMA.test(themaId) || !(await themaFuer(ich, themaId))) return { ok: false, text: "Dieses Thema gibt es nicht." };
  await podcastLoeschen(themaId, seiteId);
  revalidatePath(`/${themaId}`, "layout");
  return { ok: true, text: seiteId ? "Hörfassung gelöscht." : "Podcast gelöscht." };
}
