"use server";
/**
 * Bezahlen für Plus (Schalter „bezahlen“): Knöpfe unter Konto → Mitgliedschaft (app/konto/plan/PlusHolen.tsx).
 * Die eigentliche Arbeit (Stripe, Schalter, Mail an die Eltern) machen die Funktionen aus lib/zahlung-dienst.ts; hier
 * nur Eingaben prüfen, Demo und „Als Nutzer ansehen“ sperren, Versuchsbremse, Protokoll.
 * Kasse und Kundenportal liefern die Stripe-Adresse zurück – der Browser geht dann selbst hin (window.location).
 */
import { revalidatePath } from "next/cache";
import { pruefeText, pruefeWahr } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { protokollieren } from "@/lib/protokoll";
import { nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { warteSekunden } from "@/lib/versuchsbremse";
import { elternZahlungAnfragen, kasseFuerMich, kundenportalFuerMich } from "@/lib/zahlung-dienst";
import type { TextErgebnis, UrlErgebnis } from "@/lib/zahlung-vertrag";
import { TEXTE } from "./plan/texte";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Wer darf hier etwas tun? (keine Demo, kein „Als Nutzer ansehen“, Versuchsbremse pro Person) */
async function ichPruefen(art: string, max: number, minuten: number): Promise<{ ich: AktuellerNutzer } | { fehler: string }> {
  const f = TEXTE[await spracheAktuell()].bezahlen.fehler;
  const ich = await nutzerPflicht();
  if (ich.demo) return { fehler: f.demo };
  if (ich.ansichtVon) return { fehler: f.ansicht };
  if (warteSekunden(`${art}:${ich.id}`, max, minuten)) return { fehler: f.bremse };
  return { ich };
}

/** Kasse für mich (Lehrkraft oder volljährige:r Schüler:in): zwei Häkchen nach FAGG § 18 sind Pflicht */
export async function plusKasseStarten(e: { sofortBeginnen: boolean; widerrufVerzicht: boolean; volljaehrig?: boolean }): Promise<UrlErgebnis> {
  const sofortBeginnen = pruefeWahr(e?.sofortBeginnen, "sofortBeginnen");
  const widerrufVerzicht = pruefeWahr(e?.widerrufVerzicht, "widerrufVerzicht");
  const volljaehrig = e?.volljaehrig === undefined ? undefined : pruefeWahr(e.volljaehrig, "volljaehrig");
  const f = TEXTE[await spracheAktuell()].bezahlen.fehler;
  if (!sofortBeginnen || !widerrufVerzicht) return { ok: false, fehler: f.haken };
  const p = await ichPruefen("bezahlKasse", 10, 15);
  if ("fehler" in p) return { ok: false, fehler: p.fehler };
  if (p.ich.rolle === "mitglied" && !volljaehrig) return { ok: false, fehler: f.volljaehrig };
  try {
    const r = await kasseFuerMich(p.ich, { plan: "plus", sofortBeginnen, widerrufVerzicht, volljaehrig });
    if (!r.ok) return r;
    await protokollieren("info", "konten", `${p.ich.benutzername} geht zur Kasse für Plus`, { id: p.ich.id, name: p.ich.benutzername });
    return r;
  } catch (err) {
    return { ok: false, fehler: fehlerText(err, "plus-kasse", f.aus) };
  }
}

/** Schüler:in bittet die Eltern ums Bezahlen (Mail mit Link /eltern/plus?t=…) */
export async function plusElternAnfragen(email: string): Promise<TextErgebnis> {
  email = pruefeText(email, "email", 200).trim();
  const f = TEXTE[await spracheAktuell()].bezahlen.fehler;
  if (!EMAIL.test(email)) return { ok: false, text: f.email };
  const p = await ichPruefen("bezahlEltern", 5, 60);
  if ("fehler" in p) return { ok: false, text: p.fehler };
  try {
    const r = await elternZahlungAnfragen(p.ich, { plan: "plus", email });
    if (r.ok) await protokollieren("info", "konten", `${p.ich.benutzername} bittet die Eltern, Plus zu bezahlen`, { id: p.ich.id, name: p.ich.benutzername });
    revalidatePath("/konto/plan");
    return r;
  } catch (err) {
    return { ok: false, text: fehlerText(err, "plus-eltern", f.aus) };
  }
}

/** Kundenportal für das eigene (selbst bezahlte) Abo: kündigen, Karte ändern, Rechnungen */
export async function plusAboVerwalten(): Promise<UrlErgebnis> {
  const f = TEXTE[await spracheAktuell()].bezahlen.fehler;
  const p = await ichPruefen("bezahlPortal", 20, 15);
  if ("fehler" in p) return { ok: false, fehler: p.fehler };
  try {
    return await kundenportalFuerMich(p.ich);
  } catch (err) {
    return { ok: false, fehler: fehlerText(err, "plus-portal", f.aus) };
  }
}
