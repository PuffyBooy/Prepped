import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, inArray, isNull, isNotNull, lt, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { planZuweisung, user, zahlungAbo, zahlungElternAnfrage, zahlungEreignis } from "@/lib/db/schema";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailPlusBestaetigung, mailPlusDoppelt } from "@/lib/mail-vorlagen";
import { datumDeutsch } from "@/lib/plaene-katalog";
import { planNach, zuweisen } from "@/lib/plaene";
import { protokollieren } from "@/lib/protokoll";
import { datumMitZeit, heuteInWien } from "@/lib/zeit";
import type { KasseErgebnis, WebhookErgebnis, ZahlungsAnbieter } from "@/lib/zahlung";
import {
  aboStandAus,
  ereignisLesen,
  erstattungsZiele,
  formKodieren,
  PREIS_ERSATZ,
  preisText,
  signaturPruefen,
  STRIPE_VERSION,
  stripeKonfig,
  zuweisungBis,
  ZAHLUNG_FRISTEN,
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
 *
 * Doppel-Abos: Vor jeder Kasse schließt lib/zahlung-dienst.ts (unter einer Sperre je Person) andere offene Kassen
 * derselben Person. Kommt trotzdem ein zweites bezahltes Abo an (Eltern und Kind gleichzeitig, zwei Tabs, alte
 * Kasse), gewinnt das schon laufende: das neue wird sofort beendet, die Zahlung erstattet und die zahlende Person
 * bekommt eine Mail (doppeltesAboBeenden). Plus wird dafür nie ein zweites Mal zugewiesen.
 */

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const neuesToken = () => randomBytes(32).toString("base64url");

export class StripeFehler extends Error {
  constructor(
    text: string,
    readonly status: number,
    /** Fehler-Code von Stripe (z. B. „charge_already_refunded“), falls geliefert */
    readonly code: string | null = null,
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
  const url = `${k.apiBasis}/${pfad}${methode === "GET" && body ? `?${body}` : ""}`;
  const kopf: Record<string, string> = { Authorization: `Bearer ${k.schluessel}`, "Stripe-Version": STRIPE_VERSION };
  if (methode !== "GET") kopf["Content-Type"] = "application/x-www-form-urlencoded";
  if (idempotenz) kopf["Idempotency-Key"] = idempotenz;
  const antwort = await fetch(url, { method: methode, headers: kopf, body: methode === "GET" ? undefined : body, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  const json = (await antwort.json().catch(() => ({}))) as Objekt;
  if (!antwort.ok) {
    const f = (json.error ?? {}) as Objekt;
    throw new StripeFehler(`Stripe ${antwort.status}: ${typeof f.message === "string" ? f.message : "unbekannter Fehler"}`, antwort.status, typeof f.code === "string" ? f.code : null);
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
  // Doppel-Abo: nie Plus zuweisen, nur den Stand von Stripe merken
  if (zeile.doppeltAm) {
    const [neu] = await db
      .update(zahlungAbo)
      .set({ status: stand.status === "beendet" ? "beendet" : zeile.status, endetAmLaufzeitende: stand.endetAmLaufzeitende, geaendertAm: new Date() })
      .where(eq(zahlungAbo.id, zeile.id))
      .returning();
    return neu;
  }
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

/* ------------------------------ Doppel-Abos ------------------------------ */

/** Höchstens so lange auf die Sperre einer Person warten */
const SPERRE_WARTEN_MS = 25_000;

/**
 * Sperre je Person (Postgres-Advisory-Lock auf Sitzungsebene, eigene Verbindung ohne offene Transaktion – darum kein
 * Abbruch durch idle_in_transaction_session_timeout, egal wie lange Stripe braucht): Kasse öffnen und „bezahlt“
 * verarbeiten laufen für dieselbe Person nie gleichzeitig. Wer wartet, hält keine Verbindung fest (try-lock, kurze
 * Pausen), damit der Pool nicht vollläuft. Die Arbeit selbst nutzt die normalen Verbindungen.
 */
export async function mitPersonenSperre<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const schluessel = `zahlung:${userId}`;
  const bis = Date.now() + SPERRE_WARTEN_MS;
  for (;;) {
    const c = await db.$client.connect();
    let kaputt = false;
    const fehler = (e: Error) => {
      kaputt = true;
      console.error("[zahlung] Sperr-Verbindung:", e);
    };
    c.on("error", fehler);
    try {
      const r = await c.query<{ ok: boolean }>("select pg_try_advisory_lock(hashtext($1)) as ok", [schluessel]);
      if (r.rows[0]?.ok) {
        try {
          return await fn();
        } finally {
          await c.query("select pg_advisory_unlock(hashtext($1))", [schluessel]).catch(() => (kaputt = true));
        }
      }
    } finally {
      c.off("error", fehler);
      // kaputte Verbindung verwerfen – dann ist auch eine evtl. noch gehaltene Sperre weg
      c.release(kaputt);
    }
    if (Date.now() > bis) throw new Error("Zahlung: Sperre für diese Person ist gerade belegt – bitte gleich nochmal.");
    await new Promise((r) => setTimeout(r, 150 + Math.random() * 150));
  }
}

const LAUFEND = ["aktiv", "gekuendigt", "zahlung_offen"];

/** Hat die Person außer dieser Zeile schon ein laufendes Abo (mit Plus bis in die Zukunft)? */
async function anderesLaufendesAbo(zeile: AboZeile) {
  const [z] = await db
    .select({ id: zahlungAbo.id })
    .from(zahlungAbo)
    .where(
      and(
        eq(zahlungAbo.userId, zeile.userId),
        ne(zahlungAbo.id, zeile.id),
        inArray(zahlungAbo.status, LAUFEND),
        gt(zahlungAbo.bis, new Date()),
        isNull(zahlungAbo.doppeltAm),
        ...(zeile.stripeAbo ? [sql`${zahlungAbo.stripeAbo} is distinct from ${zeile.stripeAbo}`] : []),
      ),
    )
    .limit(1);
  return z ?? null;
}

/**
 * Zweites bezahltes Abo derselben Person: Zeile als „doppelt“ markieren (Plus wird dafür nie zugewiesen), Abo bei
 * Stripe sofort beenden, die Zahlung ganz erstatten (Grund „duplicate“) und die zahlende Person per Mail informieren.
 * Wiederholbar: Stripe-Schritte mit Idempotenz-Schlüssel, Mail nur einmal. Scheitert Stripe, wirft die Funktion –
 * der Webhook antwortet 500 und Stripe schickt die Meldung später nochmal.
 */
export async function doppeltesAboBeenden(zeile: AboZeile): Promise<string> {
  const aboId = zeile.stripeAbo;
  if (!aboId) throw new Error("Doppel-Abo ohne Abo-Nummer");
  if (!zeile.doppeltAm) {
    [zeile] = await db.update(zahlungAbo).set({ doppeltAm: new Date(), status: "beendet", bis: new Date(), geaendertAm: new Date() }).where(eq(zahlungAbo.id, zeile.id)).returning();
    // falls für dieses Abo doch schon Plus zugewiesen wurde: sofort beenden
    if (zeile.zuweisungId) await db.update(planZuweisung).set({ bis: new Date() }).where(and(eq(planZuweisung.id, zeile.zuweisungId), gt(planZuweisung.bis, new Date())));
    await protokollieren("warnung", "plaene", `Doppeltes Plus-Abo erkannt (Stripe ${aboId}) – wird beendet und erstattet`, null, { zielId: zeile.userId });
  }
  try {
    const abo = await stripeAnfrage<Record<string, unknown>>("GET", `subscriptions/${encodeURIComponent(aboId)}`);
    if (abo.status !== "canceled" && abo.status !== "incomplete_expired") {
      await stripeAnfrage("DELETE", `subscriptions/${encodeURIComponent(aboId)}`, { prorate: false, invoice_now: false });
    }
    const rechnung = typeof abo.latest_invoice === "string" ? abo.latest_invoice : ((abo.latest_invoice as { id?: string } | null)?.id ?? null);
    let erstattet = 0;
    if (rechnung) {
      const ziele = erstattungsZiele(await stripeAnfrage("GET", "invoice_payments", { invoice: rechnung, limit: 10 }));
      for (const z of ziele) {
        try {
          await stripeAnfrage(
            "POST",
            "refunds",
            { ...(z.paymentIntent ? { payment_intent: z.paymentIntent } : { charge: z.charge }), reason: "duplicate", metadata: { aboZeile: String(zeile.id), grund: "doppeltes Plus-Abo" } },
            `doppelt-${zeile.id}-${z.paymentIntent ?? z.charge}`,
          );
        } catch (e) {
          // schon erstattet (z. B. Wiederholung nach mehr als 24 h, wenn der Idempotenz-Schlüssel abgelaufen ist) = erledigt
          if (!(e instanceof StripeFehler && e.code === "charge_already_refunded")) throw e;
        }
        erstattet++;
      }
    }
    // Mail an die zahlende Person – nur einmal (bestaetigt_am dient hier als „Mail ist raus“)
    const [frisch] = await db.update(zahlungAbo).set({ bestaetigtAm: new Date() }).where(and(eq(zahlungAbo.id, zeile.id), isNull(zahlungAbo.bestaetigtAm))).returning();
    if (frisch) await doppeltMailSchicken(frisch, erstattet > 0);
    await protokollieren("info", "plaene", `Doppeltes Plus-Abo beendet (Stripe ${aboId}), ${erstattet} Zahlung(en) erstattet`, null, { zielId: zeile.userId });
    return `Doppel-Abo ${aboId} beendet, ${erstattet} erstattet`;
  } catch (e) {
    await protokollieren(
      "fehler",
      "plaene",
      `Doppeltes Plus-Abo (Stripe ${aboId}) nicht automatisch beendet/erstattet: ${e instanceof Error ? e.message : String(e)} – Stripe versucht es erneut; sonst im Stripe-Dashboard kündigen und erstatten.`,
      null,
      { zielId: zeile.userId },
    );
    throw e;
  }
}

async function doppeltMailSchicken(zeile: AboZeile, erstattet: boolean) {
  const [u] = await db.select({ vorname: user.vorname, username: user.displayUsername, name: user.name, email: user.email }).from(user).where(eq(user.id, zeile.userId));
  if (!u) return;
  const eigene = u.email && !u.email.endsWith(".invalid") ? u.email : null;
  const an = zeile.zahler === "eltern" ? zeile.zahlerEmail : (zeile.zahlerEmail ?? eigene);
  if (!an) return;
  const vorname = u.vorname?.trim() || u.username || u.name;
  await mailEinreihen(an, mailPlusDoppelt({ name: vorname, eltern: zeile.zahler === "eltern", kind: vorname, erstattet, testmodus: zeile.testmodus, url: await seitenUrl("/hilfe") }), "zahlung");
}

/* ------------------------------ Webhook ------------------------------ */

async function kasseFertig(k: KasseFertig): Promise<string> {
  if (!k.aboId) {
    if (!k.bezahlt) return "Kasse fertig, Zahlung noch offen";
    throw new Error("Kasse ohne Abo-Nummer");
  }
  const aboId = k.aboId;
  let [zeile] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.stripeKasse, k.kasseId));
  if (!zeile && k.aboZeile) [zeile] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.id, k.aboZeile));
  if (!zeile) [zeile] = await db.select().from(zahlungAbo).where(eq(zahlungAbo.stripeAbo, aboId));
  if (!k.bezahlt) {
    // Zahlung läuft noch (z. B. Lastschrift): Abo-Nummer merken – die Zeile bleibt dann beim Aufräumen länger stehen
    // (samt Zustimmungen), bis checkout.session.async_payment_succeeded kommt
    if (zeile && !zeile.stripeAbo) await db.update(zahlungAbo).set({ stripeAbo: aboId, geaendertAm: new Date() }).where(eq(zahlungAbo.id, zeile.id));
    return "Kasse fertig, Zahlung noch offen";
  }
  if (!zeile) {
    if (!k.userId) return "Kasse ohne Person – übersprungen";
    const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, k.userId));
    if (!u) return "Person gibt es nicht mehr – übersprungen";
    [zeile] = await db.insert(zahlungAbo).values({ userId: k.userId, zahler: k.zahler, anfrageId: k.anfrageId, testmodus: stripeKonfig().testmodus, stripeKasse: k.kasseId }).returning();
  }
  // Unter der Sperre je Person und mit frisch gelesener Zeile: zwei gleichzeitige Meldungen (auch dieselbe doppelt
  // zugestellt, oder Abo-/Rechnungsmeldungen dazu) weisen nie zweimal Plus zu. Doppel-Abo? Dann gewinnt das schon
  // laufende, dieses wird beendet und erstattet.
  const zeilenId = zeile.id;
  const ergebnis = await mitPersonenSperre<{ doppelt: string } | { zeile: AboZeile }>(zeile.userId, async () => {
    const [frisch] = await db
      .update(zahlungAbo)
      .set({ stripeAbo: aboId, stripeKunde: sql`coalesce(${k.kundeId}, ${zahlungAbo.stripeKunde})`, zahlerEmail: sql`coalesce(${zahlungAbo.zahlerEmail}, ${k.email})`, geaendertAm: new Date() })
      .where(eq(zahlungAbo.id, zeilenId))
      .returning();
    if (!frisch) throw new Error(`Zeile ${zeilenId} gibt es nicht mehr`);
    if (frisch.doppeltAm || (await anderesLaufendesAbo(frisch))) return { doppelt: await doppeltesAboBeenden(frisch) };
    return { zeile: await abgleichen(frisch, await aboHolen(aboId)) };
  });
  if ("doppelt" in ergebnis) return ergebnis.doppelt;
  zeile = ergebnis.zeile;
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
      const aboId = e.aboId;
      const z0 = await zeileZumAbo(aboId);
      if (!z0) return "Abo noch ohne Zeile (kommt mit checkout.session.completed)";
      // unter der Sperre und frisch gelesen (sonst könnte parallel zu checkout.session.completed zweimal Plus entstehen)
      return mitPersonenSperre(z0.userId, async () => {
        const z = await zeileZumAbo(aboId);
        if (!z) return "Abo-Zeile inzwischen weg";
        if (z.status === "kasse") return "Abo wartet noch auf die Zahlung (kommt mit checkout.session.completed)";
        if (z.doppeltAm) return `Doppel-Abo ${aboId}: ${(await abgleichen(z, await aboHolen(aboId))).status}`;
        const neu = await abgleichen(z, await aboHolen(aboId));
        if (e.geloescht || (neu.status === "beendet" && z.status !== "beendet")) await protokollieren("info", "plaene", `Plus-Abo beendet (Stripe ${aboId})`, null, { zielId: z.userId });
        return `Abo ${aboId}: ${neu.status}`;
      });
    }
    case "rechnung": {
      const aboId = e.aboId;
      const z0 = await zeileZumAbo(aboId);
      if (!z0 || !aboId) return "Rechnung ohne bekanntes Abo";
      return mitPersonenSperre(z0.userId, async () => {
        const z = await zeileZumAbo(aboId);
        if (!z) return "Abo-Zeile inzwischen weg";
        if (z.status === "kasse") return "Rechnung zu einem Abo, dessen Kasse noch nicht fertig ist – kommt mit checkout.session.completed";
        if (z.doppeltAm) return "Rechnung zu einem Doppel-Abo – nichts zu tun";
        let stand = await aboHolen(aboId);
        // Abbuchung gescheitert: Plus bleibt bis zum Laufzeitende, Status zeigt „Zahlung offen“
        if (!e.bezahlt && (stand.status === "aktiv" || stand.status === "gekuendigt")) stand = { ...stand, status: "zahlung_offen" };
        const neu = await abgleichen(z, stand);
        if (!e.bezahlt) await protokollieren("warnung", "plaene", `Plus-Abo: Zahlung gescheitert (Stripe ${aboId})`, null, { zielId: z.userId });
        return `Rechnung ${e.bezahlt ? "bezahlt" : "nicht bezahlt"}, Abo ${neu.status}`;
      });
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
  async kasseStarten(): Promise<KasseErgebnis> {
    // Absichtlich gesperrt: ohne die Prüfungen aus lib/zahlung-dienst.ts (Häkchen, Minderjährige, Doppel-Abo) keine Kasse
    return { ok: false, fehler: "Bitte über Konto → Mitgliedschaft bezahlen." };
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

/* ------------------------------ Löschfristen ------------------------------ */

/**
 * Zahlungsdaten aufräumen (stündlich aus lib/aufraeumen.ts, Fristen: ZAHLUNG_FRISTEN in lib/zahlung-stripe-rein.ts):
 * nie bezahlte Kassen nach 2 Tagen, Bitten an die Eltern 30 Tage nach Ablauf bzw. Zahlung, Webhook-Meldungen nach
 * 90 Tagen, beendete Abos 3 Jahre nach dem Ende. Laufende Abos bleiben, solange sie laufen.
 */
export async function zahlungsdatenAufraeumen() {
  const tage = (n: number) => new Date(Date.now() - n * 86_400_000);
  await db.delete(zahlungAbo).where(and(eq(zahlungAbo.status, "kasse"), isNull(zahlungAbo.stripeAbo), lt(zahlungAbo.erstelltAm, tage(ZAHLUNG_FRISTEN.kasseTage))));
  // Kasse fertig, Zahlung (z. B. Lastschrift) noch unterwegs: länger warten
  await db.delete(zahlungAbo).where(and(eq(zahlungAbo.status, "kasse"), isNotNull(zahlungAbo.stripeAbo), lt(zahlungAbo.erstelltAm, tage(ZAHLUNG_FRISTEN.kasseZahlungLaeuftTage))));
  await db
    .delete(zahlungAbo)
    .where(and(eq(zahlungAbo.status, "beendet"), sql`coalesce(${zahlungAbo.bis}, ${zahlungAbo.geaendertAm}) < now() - make_interval(years => ${ZAHLUNG_FRISTEN.aboJahre})`));
  await db
    .delete(zahlungElternAnfrage)
    .where(sql`coalesce(${zahlungElternAnfrage.bezahltAm}, ${zahlungElternAnfrage.tokenBis}) < now() - make_interval(days => ${ZAHLUNG_FRISTEN.elternAnfrageTage})`);
  await db.delete(zahlungEreignis).where(lt(zahlungEreignis.am, tage(ZAHLUNG_FRISTEN.ereignisTage)));
}
