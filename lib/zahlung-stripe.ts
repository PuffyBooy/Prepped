import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, inArray, isNull, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { planZuweisung, user, zahlungAbo, zahlungElternAnfrage, zahlungEreignis } from "@/lib/db/schema";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailPlusBestaetigung } from "@/lib/mail-vorlagen";
import { datumDeutsch } from "@/lib/plaene-katalog";
import { planNach, zuweisen } from "@/lib/plaene";
import { protokollieren } from "@/lib/protokoll";
import { datumMitZeit, heuteInWien } from "@/lib/zeit";
import type { KasseErgebnis, WebhookErgebnis, ZahlungsAnbieter } from "@/lib/zahlung";
import {
  aboStandAus,
  ereignisLesen,
  formKodieren,
  PREIS_ERSATZ,
  preisText,
  signaturPruefen,
  STRIPE_VERSION,
  stripeKonfig,
  zuweisungBis,
  type AboStand,
  type Ereignis,
  type FormWert,
  type KasseFertig,
} from "@/lib/zahlung-stripe-rein";

/**
 * Bezahlen für Plus – Stripe über die REST-Schnittstelle (fetch, kein npm-Paket). Reine Hilfen (Signatur, Abbildung
 * der Ereignisse) stehen in lib/zahlung-stripe-rein.ts, die Funktionen für die Oberfläche in lib/zahlung-dienst.ts.
 *
 * Ablauf: Kasse (Checkout Session, mode=subscription) → Webhook checkout.session.completed → Zeile in zahlung_abo
 * wird „aktiv“, plan_zuweisung (grund „kauf“, extern_id = Abo-Nummer) bis Laufzeitende + 1 Tag Kulanz →
 * Bestätigungsmail. Jede weitere Meldung (Verlängerung, Kündigung, Zahlung gescheitert) holt das Abo frisch von
 * Stripe und gleicht Zeile und Zuweisung ab – so ist die Reihenfolge der Meldungen egal.
 *
 * Sicherheit: nur Testschlüssel, außer BEZAHLEN_LIVE=ja (stripeKonfig). Webhooks nur mit gültiger Signatur.
 * Doppelte Meldungen erkennt zahlung_ereignis (Ereignis-ID).
 */

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const neuesToken = () => randomBytes(32).toString("base64url");

export class StripeFehler extends Error {
  constructor(
    text: string,
    readonly status: number,
  ) {
    super(text);
    this.name = "StripeFehler";
  }
}

type Objekt = Record<string, unknown>;

/** Eine Anfrage an api.stripe.com (Formular-kodiert, gepinnte Version). Wirft StripeFehler. */
export async function stripeAnfrage<T = Objekt>(methode: "GET" | "POST" | "DELETE", pfad: string, daten?: Record<string, FormWert>, idempotenz?: string): Promise<T> {
  const k = stripeKonfig();
  if (!k.schluesselOk) throw new StripeFehler(k.sperre || "Stripe ist nicht eingerichtet.", 0);
  const body = daten ? formKodieren(daten) : "";
  const url = `https://api.stripe.com/v1/${pfad}${methode === "GET" && body ? `?${body}` : ""}`;
  const kopf: Record<string, string> = { Authorization: `Bearer ${k.schluessel}`, "Stripe-Version": STRIPE_VERSION };
  if (methode !== "GET") kopf["Content-Type"] = "application/x-www-form-urlencoded";
  if (idempotenz) kopf["Idempotency-Key"] = idempotenz;
  const antwort = await fetch(url, { method: methode, headers: kopf, body: methode === "GET" ? undefined : body, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  const json = (await antwort.json().catch(() => ({}))) as Objekt;
  if (!antwort.ok) {
    const f = (json.error ?? {}) as Objekt;
    throw new StripeFehler(`Stripe ${antwort.status}: ${typeof f.message === "string" ? f.message : "unbekannter Fehler"}`, antwort.status);
  }
  return json as T;
}

/* ------------------------------ Preis ------------------------------ */

const PREIS_MERKEN_MS = 60 * 60_000;
const preisSpeicher = globalThis as unknown as { __stripePreis?: { id: string; bis: number; wert: { betrag: string; intervall: string } } };

/** Preis zum Anzeigen (einmal pro Stunde von Stripe gelesen; sonst 6,99 € pro Monat) */
export async function preisAnzeige(): Promise<{ betrag: string; intervall: string }> {
  const k = stripeKonfig();
  if (!k.bereit) return { ...PREIS_ERSATZ };
  const m = preisSpeicher.__stripePreis;
  if (m && m.id === k.preisId && m.bis > Date.now()) return m.wert;
  try {
    const wert = preisText(await stripeAnfrage("GET", `prices/${encodeURIComponent(k.preisId)}`));
    preisSpeicher.__stripePreis = { id: k.preisId, bis: Date.now() + PREIS_MERKEN_MS, wert };
    return wert;
  } catch (e) {
    console.error("[zahlung] Preis lesen:", e);
    // Fehler kurz merken, damit nicht jede Seite wartet
    preisSpeicher.__stripePreis = { id: k.preisId, bis: Date.now() + 5 * 60_000, wert: { ...PREIS_ERSATZ } };
    return { ...PREIS_ERSATZ };
  }
}

/* ------------------------------ Kasse und Kundenportal ------------------------------ */

export type KasseDaten = {
  userId: string;
  plan: string;
  zahler: "selbst" | "eltern";
  /** Zeile in zahlung_abo (status „kasse“), kommt als Metadaten zurück */
  aboZeile: number;
  anfrageId?: number | null;
  /** bekannter Stripe-Kunde (dann keine Adresse mitschicken) */
  kundeId?: string | null;
  email?: string | null;
  erfolgUrl: string;
  abbruchUrl: string;
};

/** Checkout Session anlegen (mode=subscription). Liefert Adresse und Nummer der Kasse. */
export async function kasseAnlegen(d: KasseDaten): Promise<{ id: string; url: string }> {
  const k = stripeKonfig();
  if (!k.bereit) throw new StripeFehler("Stripe ist nicht eingerichtet (Schlüssel oder Preis fehlt).", 0);
  const metadata: Record<string, string> = { userId: d.userId, plan: d.plan, zahler: d.zahler, aboZeile: String(d.aboZeile) };
  if (d.anfrageId) metadata.anfrageId = String(d.anfrageId);
  const daten: Record<string, FormWert> = {
    mode: "subscription",
    "line_items": [{ price: k.preisId, quantity: 1 }],
    client_reference_id: d.userId,
    metadata,
    subscription_data: { metadata },
    success_url: d.erfolgUrl,
    cancel_url: d.abbruchUrl,
    locale: "de",
    allow_promotion_codes: false,
  };
  if (d.kundeId) daten.customer = d.kundeId;
  else if (d.email) daten.customer_email = d.email;
  // Managed Payments (Stripe als Merchant of Record): docs.stripe.com/payments/managed-payments/update-checkout
  if (k.managedPayments) daten.managed_payments = { enabled: true };
  const s = await stripeAnfrage<{ id: string; url: string }>("POST", "checkout/sessions", daten, `kasse-${d.aboZeile}`);
  if (!s.url) throw new StripeFehler("Stripe hat keine Kassen-Adresse geliefert.", 0);
  return { id: s.id, url: s.url };
}

/** Kundenportal (kündigen, Karte ändern, Belege) für einen Stripe-Kunden */
export async function kundenportalAnlegen(kundeId: string, rueckUrl: string): Promise<string> {
  const s = await stripeAnfrage<{ url: string }>("POST", "billing_portal/sessions", { customer: kundeId, return_url: rueckUrl, locale: "de" });
  return s.url;
}

/* ------------------------------ Abo abgleichen ------------------------------ */

type AboZeile = typeof zahlungAbo.$inferSelect;

/** Zeile und plan_zuweisung an den Stand bei Stripe anpassen */
export async function abgleichen(zeile: AboZeile, stand: AboStand): Promise<AboZeile> {
  const [z] = zeile.zuweisungId ? await db.select().from(planZuweisung).where(eq(planZuweisung.id, zeile.zuweisungId)) : [];
  const bis = zuweisungBis(stand, z?.bis ?? null);
  let zuweisungId = z?.id ?? null;
  if (z) {
    await db.update(planZuweisung).set({ bis, externId: stand.aboId }).where(eq(planZuweisung.id, z.id));
  } else if (stand.status !== "beendet") {
    const p = await planNach(zeile.plan);
    if (!p) throw new Error(`Plan „${zeile.plan}“ gibt es nicht.`);
    const neu = await zuweisen({ planId: p.id, zielArt: "person", zielId: zeile.userId, bis, grund: "kauf", externId: stand.aboId, notiz: zeile.zahler === "eltern" ? "Stripe (Eltern zahlen)" : "Stripe" });
    zuweisungId = neu.id;
  }
  const [neu] = await db
    .update(zahlungAbo)
    .set({ status: stand.status, bis: stand.bis, endetAmLaufzeitende: stand.endetAmLaufzeitende, stripeAbo: stand.aboId, stripeKunde: stand.kundeId ?? zeile.stripeKunde, zuweisungId, geaendertAm: new Date() })
    .where(eq(zahlungAbo.id, zeile.id))
    .returning();
  return neu;
}

async function aboHolen(aboId: string): Promise<AboStand> {
  const stand = aboStandAus(await stripeAnfrage("GET", `subscriptions/${encodeURIComponent(aboId)}`));
  if (!stand) throw new Error(`Abo ${aboId} bei Stripe nicht lesbar.`);
  return stand;
}

/* ------------------------------ Webhook ------------------------------ */

async function kasseFertig(k: KasseFertig): Promise<string> {
  if (!k.bezahlt) return "Kasse fertig, Zahlung noch offen";
  if (!k.aboId) throw new Error("Kasse ohne Abo-Nummer");
  let [zeile] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.stripeKasse, k.kasseId));
  if (!zeile && k.aboZeile) [zeile] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.id, k.aboZeile));
  if (!zeile) [zeile] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.stripeAbo, k.aboId));
  if (!zeile) {
    if (!k.userId) return "Kasse ohne Person – übersprungen";
    const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, k.userId));
    if (!u) return "Person gibt es nicht mehr – übersprungen";
    [zeile] = await db.insert(zahlungAbo).values({ userId: k.userId, zahler: k.zahler, anfrageId: k.anfrageId, testmodus: stripeKonfig().testmodus, stripeKasse: k.kasseId }).returning();
  }
  [zeile] = await db
    .update(zahlungAbo)
    .set({ stripeAbo: k.aboId, stripeKunde: k.kundeId ?? zeile.stripeKunde, zahlerEmail: zeile.zahlerEmail ?? k.email, geaendertAm: new Date() })
    .where(eq(zahlungAbo.id, zeile.id))
    .returning();
  zeile = await abgleichen(zeile, await aboHolen(k.aboId));
  if (zeile.zahler === "eltern" && zeile.anfrageId) {
    await db.update(zahlungElternAnfrage).set({ stand: "bezahlt", bezahltAm: new Date() }).where(and(eq(zahlungElternAnfrage.id, zeile.anfrageId), eq(zahlungElternAnfrage.stand, "offen")));
  }
  await bestaetigungSchicken(zeile);
  const [u] = await db.select({ name: user.username }).from(user).where(eq(user.id, zeile.userId));
  await protokollieren("info", "plaene", `Plus gekauft (Stripe${zeile.testmodus ? ", Testmodus" : ""}, ${zeile.zahler === "eltern" ? "Eltern zahlen" : "selbst"}): ${u?.name ?? zeile.userId}`, null, { zielId: zeile.userId });
  return `Abo ${k.aboId} aktiv`;
}

/** Bestätigungsmail (einmal je Abo): selbst an die eigene Adresse, sonst an die Eltern mit Verwalten-Link */
async function bestaetigungSchicken(zeile: AboZeile) {
  const token = zeile.zahler === "eltern" ? neuesToken() : null;
  const [frisch] = await db
    .update(zahlungAbo)
    .set({ bestaetigtAm: new Date(), ...(token ? { verwaltenTokenHash: tokenHash(token) } : {}) })
    .where(and(eq(zahlungAbo.id, zeile.id), isNull(zahlungAbo.bestaetigtAm)))
    .returning();
  if (!frisch) return; // schon bestätigt
  const [u] = await db.select({ vorname: user.vorname, username: user.displayUsername, name: user.name, email: user.email }).from(user).where(eq(user.id, zeile.userId));
  if (!u) return;
  const eigene = u.email && !u.email.endsWith(".invalid") ? u.email : null;
  const an = zeile.zahler === "eltern" ? zeile.zahlerEmail : (zeile.zahlerEmail ?? eigene);
  if (!an) return;
  const k = stripeKonfig();
  const preis = await preisAnzeige();
  const zustimmung = zeile.widerrufVerzichtAm ?? zeile.sofortZustimmungAm ?? zeile.erstelltAm;
  const vorname = u.vorname?.trim() || u.username || u.name;
  await mailEinreihen(
    an,
    mailPlusBestaetigung({
      name: vorname,
      eltern: zeile.zahler === "eltern",
      kind: vorname,
      preis: preis.betrag,
      intervall: preis.intervall,
      beginnText: datumDeutsch(heuteInWien()),
      bisText: zeile.bis ? datumDeutsch(heuteInWien(zeile.bis)) : null,
      zustimmungText: datumMitZeit(zustimmung),
      url: await seitenUrl(token ? `/eltern/plus/verwalten?t=${token}` : "/konto/plan"),
      testmodus: zeile.testmodus,
      managedPayments: k.managedPayments,
    }),
    "zahlung",
  );
}

async function zeileZumAbo(aboId: string | null) {
  if (!aboId) return null;
  const [z] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.stripeAbo, aboId));
  return z ?? null;
}

async function ereignisVerarbeiten(e: Ereignis): Promise<string> {
  switch (e.art) {
    case "kasse_fertig":
      return kasseFertig(e.kasse);
    case "abo": {
      const z = await zeileZumAbo(e.aboId);
      if (!z) return "Abo noch ohne Zeile (kommt mit checkout.session.completed)";
      const stand = await aboHolen(e.aboId);
      const neu = await abgleichen(z, stand);
      if (e.geloescht || (neu.status === "beendet" && z.status !== "beendet")) await protokollieren("info", "plaene", `Plus-Abo beendet (Stripe ${e.aboId})`, null, { zielId: z.userId });
      return `Abo ${e.aboId}: ${neu.status}`;
    }
    case "rechnung": {
      const z = await zeileZumAbo(e.aboId);
      if (!z || !e.aboId) return "Rechnung ohne bekanntes Abo";
      let stand = await aboHolen(e.aboId);
      // Abbuchung gescheitert: Plus bleibt bis zum Laufzeitende, Status zeigt „Zahlung offen“
      if (!e.bezahlt && (stand.status === "aktiv" || stand.status === "gekuendigt")) stand = { ...stand, status: "zahlung_offen" };
      const neu = await abgleichen(z, stand);
      if (!e.bezahlt) await protokollieren("warnung", "plaene", `Plus-Abo: Zahlung gescheitert (Stripe ${e.aboId})`, null, { zielId: z.userId });
      return `Rechnung ${e.bezahlt ? "bezahlt" : "nicht bezahlt"}, Abo ${neu.status}`;
    }
    default:
      return `nicht gebraucht (${e.typ})`;
  }
}

/**
 * Meldung von Stripe verarbeiten. 400 = Signatur/Inhalt falsch (Stripe versucht es nicht nochmal sinnvoll),
 * 500 = vorübergehender Fehler (Stripe versucht es später erneut), 200 = erledigt oder nicht gebraucht.
 */
export async function stripeWebhook(rohtext: string, signatur: string | null): Promise<{ status: number; text: string }> {
  const k = stripeKonfig();
  const sig = signaturPruefen(rohtext, signatur, k.webhookGeheimnis);
  if (!sig.ok) return { status: 400, text: `Signatur: ${sig.grund}` };
  let json: Objekt;
  try {
    json = JSON.parse(rohtext) as Objekt;
  } catch {
    return { status: 400, text: "kein JSON" };
  }
  const id = typeof json.id === "string" ? json.id : "";
  const art = typeof json.type === "string" ? json.type : "";
  if (!id || !art) return { status: 400, text: "Ereignis ohne id/type" };
  // Echte Meldungen (livemode) ohne Freigabe nicht verarbeiten
  if (json.livemode === true && k.testmodus) return { status: 200, text: "Live-Ereignis im Testmodus ignoriert" };

  const [schon] = await db.select().from(zahlungEreignis).where(eq(zahlungEreignis.id, id));
  if (schon?.ok) return { status: 200, text: "schon verarbeitet" };
  const merken = (ok: boolean, text: string) =>
    db
      .insert(zahlungEreignis)
      .values({ id, art, ok, text: text.slice(0, 500) })
      .onConflictDoUpdate({ target: zahlungEreignis.id, set: { ok, text: text.slice(0, 500), am: new Date() } });
  try {
    const text = await ereignisVerarbeiten(ereignisLesen(json));
    await merken(true, text);
    return { status: 200, text };
  } catch (e) {
    const text = e instanceof Error ? e.message : String(e);
    await merken(false, text).catch(() => {});
    await protokollieren("fehler", "plaene", `Stripe-Meldung ${art} (${id}) nicht verarbeitet: ${text}`);
    return { status: 500, text: "vorübergehender Fehler" };
  }
}

/* ------------------------------ Kündigen ------------------------------ */

/** Abo bei Stripe kündigen: zum Laufzeitende (Standard) oder sofort */
export async function aboKuendigen(aboId: string, sofort = false) {
  if (sofort) return stripeAnfrage("DELETE", `subscriptions/${encodeURIComponent(aboId)}`);
  return stripeAnfrage("POST", `subscriptions/${encodeURIComponent(aboId)}`, { cancel_at_period_end: true });
}

/** Beim Löschen eines Kontos: laufende Abos der Person bei Stripe sofort beenden (wirft nie) */
export async function abosVonPersonBeenden(userId: string) {
  try {
    const abos = await db
      .select({ stripeAbo: zahlungAbo.stripeAbo })
      .from(zahlungAbo)
      .where(and(eq(zahlungAbo.userId, userId), isNotNull(zahlungAbo.stripeAbo), inArray(zahlungAbo.status, ["aktiv", "gekuendigt", "zahlung_offen"])));
    if (!abos.length) return;
    if (!stripeKonfig().schluesselOk) {
      await protokollieren("warnung", "plaene", `Konto gelöscht, ${abos.length} Stripe-Abo(s) konnten nicht beendet werden (Stripe nicht eingerichtet) – bitte im Stripe-Dashboard kündigen.`);
      return;
    }
    for (const a of abos) await aboKuendigen(a.stripeAbo!, true);
  } catch (e) {
    await protokollieren("fehler", "plaene", `Konto gelöscht, Stripe-Abo nicht beendet: ${e instanceof Error ? e.message : String(e)} – bitte im Stripe-Dashboard kündigen.`);
  }
}

/* ------------------------------ Anbieter (lib/zahlung.ts) ------------------------------ */

/**
 * Stripe als ZahlungsAnbieter. kasseStarten ist die rohe Kasse ohne die Häkchen zum Widerrufsrecht – die Oberfläche
 * nimmt lib/zahlung-dienst.ts (kasseFuerMich / kasseFuerEltern), das die Zustimmungen prüft und speichert.
 */
export const stripe: ZahlungsAnbieter = {
  name: "stripe",
  kasseMoeglich: true,
  async kasseStarten(d): Promise<KasseErgebnis> {
    try {
      const [z] = await db.insert(zahlungAbo).values({ userId: d.userId, plan: d.planSchluessel, testmodus: stripeKonfig().testmodus }).returning();
      const s = await kasseAnlegen({ userId: d.userId, plan: d.planSchluessel, zahler: "selbst", aboZeile: z.id, erfolgUrl: d.erfolgUrl, abbruchUrl: d.abbruchUrl });
      await db.update(zahlungAbo).set({ stripeKasse: s.id }).where(eq(zahlungAbo.id, z.id));
      return { ok: true, url: s.url };
    } catch (e) {
      console.error("[zahlung] Kasse:", e);
      return { ok: false, fehler: "Die Kasse konnte gerade nicht geöffnet werden. Bitte versuch es später nochmal." };
    }
  },
  async aboBeenden(externId): Promise<WebhookErgebnis> {
    try {
      await aboKuendigen(externId);
      return { ok: true, text: "Abo bei Stripe zum Ende der Laufzeit gekündigt. Die Zuweisung endet mit der Meldung von Stripe." };
    } catch (e) {
      return { ok: false, text: e instanceof Error ? e.message : String(e) };
    }
  },
  async webhookVerarbeiten(anfrage): Promise<WebhookErgebnis> {
    const r = await stripeWebhook(await anfrage.text(), anfrage.headers.get("stripe-signature"));
    return { ok: r.status === 200, text: r.text };
  },
};

/** Neueste Zeilen (Admin) */
export async function letzteAbos(anzahl = 50) {
  return db.select().from(zahlungAbo).where(inArray(zahlungAbo.status, ["aktiv", "gekuendigt", "zahlung_offen", "beendet"])).orderBy(desc(zahlungAbo.erstelltAm)).limit(anzahl);
}
