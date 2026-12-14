/**
 * Bezahlen für Plus – reine Hilfen für Stripe ohne Datenbank, Netz und „server-only“ (darum auch im Einheitstest
 * tests/einheit/zahlung.ts nutzbar): Einstellungen aus der Umgebung (mit Sperre gegen echte Schlüssel), Signatur der
 * Webhooks, Formular-Kodierung, Preis-Text und die Abbildung von Stripe-Objekten auf den Stand eines Abos.
 *
 * Stripe-Version: STRIPE_VERSION wird bei jeder Anfrage mitgeschickt. Webhooks kommen aber in der Version, die beim
 * Webhook-Endpunkt im Stripe-Dashboard eingestellt ist – darum lesen die Funktionen hier beide Formen:
 *   - Laufzeitende: bis 2025-03-31.basil subscription.current_period_end, seitdem subscription.items.data[].current_period_end
 *   - Abo einer Rechnung: früher invoice.subscription, seit basil invoice.parent.subscription_details.subscription
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AboStatus } from "@/lib/zahlung-vertrag";

/** Gepinnte API-Version (docs.stripe.com/changelog/endive) */
export const STRIPE_VERSION = "2026-11-18.endive";

/** Höchstes Alter einer Webhook-Signatur in Sekunden (wie Stripes eigene Bibliotheken) */
export const SIGNATUR_TOLERANZ = 300;

/** Ersatz, wenn der Preis bei Stripe (noch) nicht gelesen werden kann */
export const PREIS_ERSATZ = { betrag: "6,99 €", intervall: "pro Monat" };

/** Auf diese Meldungen hört der Webhook (Liste auch in docs/bezahlen.md) */
export const STRIPE_EREIGNISSE = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
] as const;

/* ------------------------------ Einstellungen ------------------------------ */

export type SchluesselPruefung = { ok: true; testmodus: boolean } | { ok: false; grund: string };

/**
 * Darf dieser Schlüssel benutzt werden? Testschlüssel (sk_test_/rk_test_) immer; echte (sk_live_/rk_live_) nur mit
 * BEZAHLEN_LIVE=ja – damit nicht aus Versehen echtes Geld abgebucht wird. Alles andere (z. B. pk_… = öffentlicher
 * Schlüssel) wird abgelehnt.
 */
export function schluesselPruefen(schluessel: string, liveErlaubt: boolean): SchluesselPruefung {
  const s = schluessel.trim();
  if (!s) return { ok: false, grund: "STRIPE_SECRET_KEY ist leer." };
  if (/^(sk|rk)_test_/.test(s)) return { ok: true, testmodus: true };
  if (/^(sk|rk)_live_/.test(s)) {
    return liveErlaubt ? { ok: true, testmodus: false } : { ok: false, grund: "Echter Stripe-Schlüssel (live) ohne BEZAHLEN_LIVE=ja – gesperrt, damit nichts Echtes abgebucht wird." };
  }
  return { ok: false, grund: "STRIPE_SECRET_KEY ist kein geheimer Stripe-Schlüssel (sk_test_… oder rk_test_…)." };
}

export type StripeKonfig = {
  schluessel: string;
  /** Schlüssel gesetzt (egal ob benutzbar) */
  schluesselDa: boolean;
  /** benutzbarer Schlüssel (gesetzt und nicht gesperrt) */
  schluesselOk: boolean;
  testmodus: boolean;
  /** warum der Schlüssel nicht benutzt wird (leer = alles gut) */
  sperre: string;
  webhookGeheimnis: string;
  preisId: string;
  managedPayments: boolean;
  /** Kasse möglich: Schlüssel benutzbar und Preis-ID da */
  bereit: boolean;
  /**
   * Adresse der Stripe-Schnittstelle: https://api.stripe.com/v1. Nur für Tests (E2E-Attrappe in tests/e2e/mock.js)
   * über STRIPE_API_BASIS umstellbar – und nur im Testmodus, echte Schlüssel gehen immer an Stripe.
   */
  apiBasis: string;
};

export const STRIPE_API = "https://api.stripe.com/v1";

/** STRIPE_API_BASIS (nur Testmodus, nur http(s)) – sonst die echte Adresse */
export function apiBasisAus(wert: string | undefined, testmodus: boolean): string {
  const w = (wert ?? "").trim().replace(/\/+$/, "");
  if (!w || !testmodus || !/^https?:\/\/[^\s]+$/.test(w)) return STRIPE_API;
  return w;
}

const ja = (w: string | undefined) => ["ja", "true", "1", "an"].includes((w ?? "").trim().toLowerCase());

/** Einstellungen aus der Umgebung (.env): STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PREIS_PLUS, STRIPE_MANAGED_PAYMENTS, BEZAHLEN_LIVE */
export function stripeKonfig(env: Record<string, string | undefined> = process.env): StripeKonfig {
  const schluessel = (env.STRIPE_SECRET_KEY ?? "").trim();
  const p = schluessel ? schluesselPruefen(schluessel, ja(env.BEZAHLEN_LIVE)) : null;
  const schluesselOk = Boolean(p?.ok);
  const preisId = (env.STRIPE_PREIS_PLUS ?? "").trim();
  return {
    schluessel: schluesselOk ? schluessel : "",
    schluesselDa: Boolean(schluessel),
    schluesselOk,
    // ohne (benutzbaren) Schlüssel gilt „Testmodus“ – lieber zu vorsichtig anzeigen
    testmodus: p?.ok ? p.testmodus : true,
    sperre: p && !p.ok ? p.grund : "",
    webhookGeheimnis: (env.STRIPE_WEBHOOK_SECRET ?? "").trim(),
    preisId,
    managedPayments: ja(env.STRIPE_MANAGED_PAYMENTS),
    bereit: schluesselOk && /^price_/.test(preisId),
    apiBasis: apiBasisAus(env.STRIPE_API_BASIS, p?.ok ? p.testmodus : true),
  };
}

/* ------------------------------ Webhook-Signatur ------------------------------ */

export type SignaturErgebnis = { ok: true } | { ok: false; grund: string };

/**
 * Prüft den Header Stripe-Signature („t=…,v1=…,v1=…,v0=…“): HMAC-SHA256 mit dem Webhook-Geheimnis über
 * `${t}.${rohtext}`, zeitkonstant verglichen; mindestens eine v1-Signatur muss passen (mehrere gibt es, solange
 * Stripe ein Geheimnis austauscht). t darf höchstens toleranz Sekunden alt sein (gegen wiederholtes Einspielen).
 */
export function signaturPruefen(rohtext: string, kopf: string | null, geheimnis: string, jetztSek = Math.floor(Date.now() / 1000), toleranz = SIGNATUR_TOLERANZ): SignaturErgebnis {
  if (!geheimnis) return { ok: false, grund: "kein Webhook-Geheimnis eingerichtet" };
  if (!kopf) return { ok: false, grund: "Stripe-Signature fehlt" };
  let t: number | null = null;
  const v1: string[] = [];
  for (const teil of kopf.split(",")) {
    const i = teil.indexOf("=");
    if (i < 0) continue;
    const k = teil.slice(0, i).trim();
    const w = teil.slice(i + 1).trim();
    if (k === "t" && /^\d+$/.test(w)) t = Number(w);
    else if (k === "v1" && /^[0-9a-f]{64}$/i.test(w)) v1.push(w.toLowerCase());
  }
  if (t === null) return { ok: false, grund: "Zeitstempel fehlt" };
  if (!v1.length) return { ok: false, grund: "keine v1-Signatur" };
  if (Math.abs(jetztSek - t) > toleranz) return { ok: false, grund: "Signatur zu alt" };
  const soll = Buffer.from(createHmac("sha256", geheimnis).update(`${t}.${rohtext}`, "utf8").digest("hex"), "utf8");
  let passt = false;
  for (const s of v1) {
    const ist = Buffer.from(s, "utf8");
    if (ist.length === soll.length && timingSafeEqual(ist, soll)) passt = true;
  }
  return passt ? { ok: true } : { ok: false, grund: "Signatur passt nicht" };
}

/** Header wie von Stripe (für Tests und `stripe trigger` nachbauen) */
export function signaturBauen(rohtext: string, geheimnis: string, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${createHmac("sha256", geheimnis).update(`${t}.${rohtext}`, "utf8").digest("hex")}`;
}

/* ------------------------------ Formular-Kodierung ------------------------------ */

export type FormWert = string | number | boolean | null | undefined | FormWert[] | { [k: string]: FormWert };

/** Verschachtelte Werte wie Stripe sie erwartet: line_items[0][price]=…&metadata[userId]=… (null/undefined fallen weg) */
export function formKodieren(daten: Record<string, FormWert>): string {
  const paare: string[] = [];
  const rein = (schluessel: string, w: FormWert) => {
    if (w === null || w === undefined) return;
    if (Array.isArray(w)) w.forEach((x, i) => rein(`${schluessel}[${i}]`, x));
    else if (typeof w === "object") for (const [k, x] of Object.entries(w)) rein(`${schluessel}[${k}]`, x);
    else paare.push(`${encodeURIComponent(schluessel)}=${encodeURIComponent(String(w))}`);
  };
  for (const [k, w] of Object.entries(daten)) rein(k, w);
  return paare.join("&");
}

/* ------------------------------ Preis ------------------------------ */

type StripePreis = { unit_amount?: number | null; unit_amount_decimal?: string | null; currency?: string; recurring?: { interval?: string; interval_count?: number } | null };

/** Preis-Objekt von Stripe → { betrag: „6,99 €“, intervall: „pro Monat“ } (de-AT) */
export function preisText(p: StripePreis): { betrag: string; intervall: string } {
  const cent = typeof p.unit_amount === "number" ? p.unit_amount : Number(p.unit_amount_decimal ?? NaN);
  if (!Number.isFinite(cent) || !p.currency) return { ...PREIS_ERSATZ };
  // de-AT schreibt „€ 6,99“; wie im Vertrag (und auf der Preisseite) steht das Zeichen hinten: „6,99 €“
  const teile = new Intl.NumberFormat("de-AT", { style: "currency", currency: p.currency.toUpperCase() }).formatToParts(cent / 100);
  const zeichen = teile.find((t) => t.type === "currency")?.value ?? p.currency.toUpperCase();
  const zahl = teile
    .filter((t) => !["currency", "literal"].includes(t.type))
    .map((t) => t.value)
    .join("");
  const betrag = `${zahl} ${zeichen}`;
  const n = p.recurring?.interval_count ?? 1;
  const einzeln: Record<string, string> = { day: "pro Tag", week: "pro Woche", month: "pro Monat", year: "pro Jahr" };
  const mehrere: Record<string, string> = { day: "Tage", week: "Wochen", month: "Monate", year: "Jahre" };
  const iv = p.recurring?.interval ?? "";
  const intervall = !iv ? "einmalig" : n > 1 ? `alle ${n} ${mehrere[iv] ?? iv}` : (einzeln[iv] ?? iv);
  return { betrag, intervall };
}

/* ------------------------------ Abo-Stand ------------------------------ */

type Objekt = Record<string, unknown>;
const obj = (w: unknown): Objekt | null => (w && typeof w === "object" && !Array.isArray(w) ? (w as Objekt) : null);
const text = (w: unknown): string | null => (typeof w === "string" && w ? w : null);
/** Verweis auf ein Stripe-Objekt: entweder die ID als Text oder das ausgeklappte Objekt mit id */
export const idVon = (w: unknown): string | null => text(w) ?? text(obj(w)?.id);

/** Ende der laufenden Abrechnungsperiode (Unix-Sekunden) – alte Form oben am Abo, neue Form an den Positionen */
export function periodenEnde(abo: Objekt): number | null {
  const oben = abo.current_period_end;
  if (typeof oben === "number") return oben;
  const items = obj(abo.items)?.data;
  if (!Array.isArray(items)) return null;
  const enden = items.map((i) => obj(i)?.current_period_end).filter((x): x is number => typeof x === "number");
  return enden.length ? Math.max(...enden) : null;
}

export type AboStand = {
  aboId: string;
  kundeId: string | null;
  status: AboStatus;
  /** Ende der bezahlten Laufzeit */
  bis: Date | null;
  endetAmLaufzeitende: boolean;
  metadata: Record<string, string>;
};

/**
 * Stripe-Status → unser Status. active/trialing: aktiv bzw. gekuendigt (cancel_at_period_end oder cancel_at gesetzt);
 * past_due/unpaid/incomplete/paused: zahlung_offen (Plus bleibt bis zum Laufzeitende); canceled/incomplete_expired: beendet.
 */
export function statusAusStripe(stripeStatus: string, kuendigtZumEnde: boolean): AboStatus {
  switch (stripeStatus) {
    case "active":
    case "trialing":
      return kuendigtZumEnde ? "gekuendigt" : "aktiv";
    case "past_due":
    case "unpaid":
    case "incomplete":
    case "paused":
      return "zahlung_offen";
    default:
      return "beendet";
  }
}

/** Abo-Objekt von Stripe (beide API-Formen) → unser Stand */
export function aboStandAus(abo: Objekt): AboStand | null {
  const aboId = text(abo.id);
  if (!aboId) return null;
  const kuendigtZumEnde = abo.cancel_at_period_end === true || typeof abo.cancel_at === "number";
  const ende = periodenEnde(abo);
  const cancelAt = typeof abo.cancel_at === "number" ? abo.cancel_at : null;
  const endeSek = cancelAt && ende ? Math.min(cancelAt, ende) : (ende ?? cancelAt);
  const meta = obj(abo.metadata) ?? {};
  return {
    aboId,
    kundeId: idVon(abo.customer),
    status: statusAusStripe(text(abo.status) ?? "", kuendigtZumEnde),
    bis: endeSek ? new Date(endeSek * 1000) : null,
    endetAmLaufzeitende: kuendigtZumEnde,
    metadata: Object.fromEntries(Object.entries(meta).filter(([, w]) => typeof w === "string")) as Record<string, string>,
  };
}

/** Abo-Nummer einer Rechnung (alte und neue Form) */
export function aboVonRechnung(rechnung: Objekt): string | null {
  return idVon(rechnung.subscription) ?? idVon(obj(obj(rechnung.parent)?.subscription_details)?.subscription);
}

/* ------------------------------ Ereignisse ------------------------------ */

export type KasseFertig = {
  kasseId: string;
  aboId: string | null;
  kundeId: string | null;
  userId: string | null;
  zahler: "selbst" | "eltern";
  anfrageId: number | null;
  aboZeile: number | null;
  email: string | null;
  bezahlt: boolean;
};

export type Ereignis =
  | { art: "kasse_fertig"; kasse: KasseFertig }
  | { art: "abo"; aboId: string; stand: AboStand | null; geloescht: boolean }
  | { art: "rechnung"; aboId: string | null; bezahlt: boolean }
  | { art: "egal"; typ: string };

/** Stripe-Ereignis → was zu tun ist (ohne Netz und Datenbank). Unbekannte Arten: „egal“ (Webhook antwortet trotzdem 200). */
export function ereignisLesen(ereignis: Objekt): Ereignis {
  const typ = text(ereignis.type) ?? "";
  const o = obj(obj(ereignis.data)?.object) ?? {};
  if (typ === "checkout.session.completed" || typ === "checkout.session.async_payment_succeeded") {
    if (o.mode !== "subscription") return { art: "egal", typ };
    const meta = obj(o.metadata) ?? {};
    const zahl = (w: unknown) => (typeof w === "string" && /^\d+$/.test(w) ? Number(w) : null);
    return {
      art: "kasse_fertig",
      kasse: {
        kasseId: text(o.id) ?? "",
        aboId: idVon(o.subscription),
        kundeId: idVon(o.customer),
        userId: text(o.client_reference_id) ?? text(meta.userId),
        zahler: meta.zahler === "eltern" ? "eltern" : "selbst",
        anfrageId: zahl(meta.anfrageId),
        aboZeile: zahl(meta.aboZeile),
        email: text(obj(o.customer_details)?.email) ?? text(o.customer_email),
        bezahlt: o.payment_status === "paid" || o.payment_status === "no_payment_required",
      },
    };
  }
  if (typ === "customer.subscription.created" || typ === "customer.subscription.updated" || typ === "customer.subscription.deleted") {
    const stand = aboStandAus(o);
    return { art: "abo", aboId: stand?.aboId ?? text(o.id) ?? "", stand, geloescht: typ === "customer.subscription.deleted" };
  }
  if (typ === "invoice.paid" || typ === "invoice.payment_succeeded" || typ === "invoice.payment_failed") {
    return { art: "rechnung", aboId: aboVonRechnung(o), bezahlt: typ !== "invoice.payment_failed" };
  }
  return { art: "egal", typ };
}

/** Kulanz nach dem Laufzeitende, solange das Abo läuft: Stripe bucht die Verlängerung erst rund um das Ende ab */
export const KULANZ_MS = 24 * 3600_000;

/**
 * Bis wann gilt Plus (plan_zuweisung.bis) bei diesem Stand? aktiv: Laufzeitende + Kulanz; gekündigt: genau das
 * Laufzeitende; Zahlung offen: wie bisher, nicht verlängern; beendet: jetzt.
 */
export function zuweisungBis(stand: Pick<AboStand, "status" | "bis">, bisher: Date | null, jetzt = new Date()): Date {
  switch (stand.status) {
    case "aktiv":
      return stand.bis ? new Date(stand.bis.getTime() + KULANZ_MS) : (bisher ?? jetzt);
    case "gekuendigt":
      return stand.bis ?? bisher ?? jetzt;
    case "zahlung_offen":
      // Stripe schiebt das Periodenende bei der Verlängerung weiter, auch wenn die Abbuchung scheitert – darum bisher behalten
      return bisher ?? stand.bis ?? jetzt;
    default:
      return bisher && bisher < jetzt ? bisher : jetzt;
  }
}

/* ------------------------------ Schutz: Minderjährige, Doppel-Abos, Fristen ------------------------------ */

/**
 * Bekannt minderjährig? Dann darf die Person nie selbst zahlen, nur die Eltern (Kinderschutz-Regel seit 13.12.2026:
 * Schüler:innen ohne ausdrückliches mind14 = true zählen wie unter 14). Zusätzlich minderjährig: wer schon einmal eine
 * Eltern-Zustimmung (unter 14) hatte – Prepped gibt es nicht lange genug, dass so jemand inzwischen 18 wäre.
 * Lehrkräfte (Rolle ≠ „mitglied“) zahlen immer selbst.
 */
export function bekanntMinderjaehrig(p: { rolle: string; mind14: boolean | null; elternOkAm?: Date | null; elternEmail?: string | null }): boolean {
  if (p.rolle !== "mitglied") return false;
  if (p.mind14 !== true) return true;
  return Boolean(p.elternOkAm) || Boolean(p.elternEmail?.trim());
}

/**
 * Was bei einer doppelten Zahlung zu erstatten ist: Liste von GET /v1/invoice_payments?invoice=… (seit API 2025-03-31
 * hängen Zahlungen nicht mehr direkt an der Rechnung). Nur bezahlte Einträge; je Eintrag Payment Intent oder Charge.
 */
export function erstattungsZiele(liste: unknown): { paymentIntent?: string; charge?: string }[] {
  const daten = obj(liste)?.data;
  if (!Array.isArray(daten)) return [];
  const ziele: { paymentIntent?: string; charge?: string }[] = [];
  for (const e of daten) {
    const o = obj(e);
    if (!o || (o.status !== undefined && o.status !== "paid")) continue;
    const zahlung = obj(o.payment);
    const pi = idVon(zahlung?.payment_intent);
    const ch = idVon(zahlung?.charge);
    if (pi) ziele.push({ paymentIntent: pi });
    else if (ch) ziele.push({ charge: ch });
  }
  return ziele;
}

/**
 * Löschfristen für Zahlungsdaten (lib/zahlung-stripe.ts → zahlungsdatenAufraeumen, aufgerufen von lib/aufraeumen.ts).
 * Rechnungen und Zahlungsbelege liegen bei Stripe (bzw. beim Verkäufer, 7 Jahre nach § 132 BAO) – Prepped hält nur, was
 * es für das laufende Abo und als Nachweis der Zustimmungen (FAGG, „mindestens 18“) braucht.
 */
export const ZAHLUNG_FRISTEN = {
  /** Kasse geöffnet, nie bezahlt (Stripe-Kassen laufen nach 24 h ab) */
  kasseTage: 2,
  /** Kasse fertig, aber Zahlung (z. B. Lastschrift) noch unterwegs – so lange auf die Bestätigung warten */
  kasseZahlungLaeuftTage: 30,
  /** Bitte an die Eltern (mit deren Mail-Adresse): so viele Tage nach Ablauf des Links bzw. nach der Zahlung */
  elternAnfrageTage: 30,
  /** Webhook-Meldungen (nur Art, Zeitpunkt, Ergebnis – ohne Personendaten) */
  ereignisTage: 90,
  /** beendete Abos (Stripe-Nummern, Zahler-Mail, Zeitpunkte der Zustimmungen): so viele Jahre nach dem Ende (Verjährung) */
  aboJahre: 3,
} as const;
