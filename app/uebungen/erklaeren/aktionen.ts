"use server";
/**
 * Server-Aktionen für „Erklär's mir zurück“ (Schalter erklaer_zurueck, lib/erklaer-zurueck.ts): Erklärung bewerten lassen,
 * Nachfrage beantworten (2. Runde), eigenen Versuch löschen. Fehlt etwas (KI, Einwilligung, Eltern-OK, Limit), kommt ein
 * freundlicher Satz zurück statt eines Fehlers.
 */
import { revalidatePath } from "next/cache";
import { pruefeText } from "@/lib/eingaben";
import {
  erklaerungBewerten,
  kiHindernis,
  versuchFuerRunde2,
  versuchLoeschen,
  type BewertenErgebnis,
} from "@/lib/erklaer-zurueck";
import { type VersuchAnsicht, MAX_ZEICHEN, MAX_ZEICHEN_ANTWORT, MIN_WOERTER, MIN_WOERTER_ANTWORT, woerterZaehlen } from "@/lib/erklaer-zurueck-teile";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { themaLesen } from "@/lib/inhalte";
import { nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { inhaltOptionen } from "@/lib/zugang";
import { TEXTE } from "./texte";

type Antwort = { ok: true; versuch: VersuchAnsicht } | { ok: false; text: string };

/** Thema "fach/slug" lesen – nur, wenn die Person es sehen darf (gleiche Prüfung wie die Themenseite) */
async function themaFuer(ich: AktuellerNutzer, themaId: string) {
  const [fach, slug, rest] = themaId.split("/");
  if (!fach || !slug || rest !== undefined) return null;
  return themaLesen(fach, slug, await inhaltOptionen(ich));
}

function fehlerText(r: Extract<BewertenErgebnis, { ok: false }>, t: (typeof TEXTE)["de"]): string {
  if (r.art === "bremse") return r.text ?? t.kiFehler;
  if (r.art === "limit") return t.limit(r.text ?? "");
  if (r.art === "stoff") return t.stoffFehlt;
  return t.kiFehler;
}

async function vorbereiten(): Promise<{ ich: AktuellerNutzer; t: (typeof TEXTE)["de"]; sprache: "de" | "en"; hindernis: string | null }> {
  await funktionPflicht("erklaer_zurueck");
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const h = await kiHindernis(ich);
  return { ich, t, sprache, hindernis: h ? (h.text ?? t.hindernis[h.art]) : null };
}

export async function erklaerungPruefen(themaIdRoh: string, textRoh: string): Promise<Antwort> {
  const themaId = pruefeText(themaIdRoh, "thema", 200);
  const text = pruefeText(textRoh, "text", MAX_ZEICHEN * 2).trim();
  const { ich, t, sprache, hindernis } = await vorbereiten();
  const thema = await themaFuer(ich, themaId);
  if (!thema) return { ok: false, text: t.nichtGefunden };
  if (text.length > MAX_ZEICHEN) return { ok: false, text: t.zuLang };
  if (woerterZaehlen(text) < MIN_WOERTER) return { ok: false, text: t.zuKurz(MIN_WOERTER) };
  if (hindernis) return { ok: false, text: hindernis };
  const r = await erklaerungBewerten(ich, thema, text, sprache, null);
  if (!r.ok) return { ok: false, text: fehlerText(r, t) };
  revalidatePath("/uebungen/erklaeren");
  return r;
}

export async function nachfrageAntworten(versuchId: number, antwortRoh: string): Promise<Antwort> {
  const antwort = pruefeText(antwortRoh, "antwort", MAX_ZEICHEN_ANTWORT * 2).trim();
  const { ich, t, sprache, hindernis } = await vorbereiten();
  if (!Number.isInteger(versuchId)) return { ok: false, text: t.kiFehler };
  const v = await versuchFuerRunde2(ich.id, versuchId);
  if (!v) return { ok: false, text: t.kiFehler };
  const thema = await themaFuer(ich, v.themaId);
  if (!thema) return { ok: false, text: t.nichtGefunden };
  if (antwort.length > MAX_ZEICHEN_ANTWORT) return { ok: false, text: t.zuLang };
  if (woerterZaehlen(antwort) < MIN_WOERTER_ANTWORT) return { ok: false, text: t.antwortZuKurz };
  if (hindernis) return { ok: false, text: hindernis };
  const r = await erklaerungBewerten(ich, thema, v.text, sprache, { id: v.id, frage: v.frage, antwort, abdeckung: v.abdeckung });
  if (!r.ok) return { ok: false, text: fehlerText(r, t) };
  revalidatePath("/uebungen/erklaeren");
  return r;
}

export async function versuchEntfernen(versuchId: number): Promise<{ ok: boolean }> {
  await funktionPflicht("erklaer_zurueck");
  const ich = await nutzerPflicht();
  if (ich.ansichtVon || !Number.isInteger(versuchId)) return { ok: false };
  const ok = await versuchLoeschen(ich.id, versuchId);
  if (ok) revalidatePath("/uebungen/erklaeren");
  return { ok };
}
