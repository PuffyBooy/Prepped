/**
 * Bezahlen für Plus (lib/zahlung-stripe-rein.ts): Webhook-Signatur, Sperre gegen echte Schlüssel, Formular-Kodierung,
 * Preis-Text und die Abbildung von Stripe-Ereignissen (alte und neue API-Form) auf den Stand eines Abos.
 * Ohne Datenbank und ohne Netz.
 *
 *   npx tsx tests/einheit/zahlung.ts
 */
import assert from "node:assert/strict";
import {
  aboStandAus,
  apiBasisAus,
  bekanntMinderjaehrig,
  ereignisLesen,
  erstattungsZiele,
  formKodieren,
  KULANZ_MS,
  periodenEnde,
  preisText,
  schluesselPruefen,
  signaturBauen,
  signaturPruefen,
  statusAusStripe,
  stripeKonfig,
  zuweisungBis,
  ZAHLUNG_FRISTEN,
} from "@/lib/zahlung-stripe-rein";

let fehler = 0;
let anzahl = 0;
function pruefe(beschreibung: string, f: () => void) {
  anzahl++;
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

/* ------------------------------ Signatur ------------------------------ */

const GEHEIM = "whsec_test_geheimnis";
const roh = JSON.stringify({ id: "evt_1", type: "invoice.paid" });
const jetzt = 1_800_000_000;

pruefe("gültige Signatur", () => assert.deepEqual(signaturPruefen(roh, signaturBauen(roh, GEHEIM, jetzt), GEHEIM, jetzt), { ok: true }));
pruefe("falsches Geheimnis", () => assert.equal(signaturPruefen(roh, signaturBauen(roh, "whsec_anderes", jetzt), GEHEIM, jetzt).ok, false));
pruefe("veränderter Text", () => assert.equal(signaturPruefen(roh + " ", signaturBauen(roh, GEHEIM, jetzt), GEHEIM, jetzt).ok, false));
pruefe("zu alt (301 s)", () => {
  const r = signaturPruefen(roh, signaturBauen(roh, GEHEIM, jetzt - 301), GEHEIM, jetzt);
  assert.equal(r.ok, false);
  assert.match(!r.ok ? r.grund : "", /alt/);
});
pruefe("noch gut (299 s)", () => assert.equal(signaturPruefen(roh, signaturBauen(roh, GEHEIM, jetzt - 299), GEHEIM, jetzt).ok, true));
pruefe("aus der Zukunft (> 300 s)", () => assert.equal(signaturPruefen(roh, signaturBauen(roh, GEHEIM, jetzt + 400), GEHEIM, jetzt).ok, false));
pruefe("mehrere v1, eine passt", () => {
  const richtig = signaturBauen(roh, GEHEIM, jetzt).split(",")[1];
  const falsch = signaturBauen(roh, "whsec_alt", jetzt).split(",")[1];
  assert.equal(signaturPruefen(roh, `t=${jetzt},${falsch},${richtig},v0=abc`, GEHEIM, jetzt).ok, true);
});
pruefe("mehrere v1, keine passt", () => {
  const a = signaturBauen(roh, "whsec_a", jetzt).split(",")[1];
  const b = signaturBauen(roh, "whsec_b", jetzt).split(",")[1];
  assert.equal(signaturPruefen(roh, `t=${jetzt},${a},${b}`, GEHEIM, jetzt).ok, false);
});
pruefe("nur v0 zählt nicht", () => {
  const v1 = signaturBauen(roh, GEHEIM, jetzt).split(",")[1].slice(3);
  assert.equal(signaturPruefen(roh, `t=${jetzt},v0=${v1}`, GEHEIM, jetzt).ok, false);
});
pruefe("ohne Header", () => assert.equal(signaturPruefen(roh, null, GEHEIM, jetzt).ok, false));
pruefe("ohne Geheimnis", () => assert.equal(signaturPruefen(roh, signaturBauen(roh, "", jetzt), "", jetzt).ok, false));
pruefe("Müll im Header", () => assert.equal(signaturPruefen(roh, "t=abc,v1=xyz", GEHEIM, jetzt).ok, false));
pruefe("Umlaute im Text (UTF-8)", () => {
  const u = JSON.stringify({ name: "Jürgen Größ" });
  assert.equal(signaturPruefen(u, signaturBauen(u, GEHEIM, jetzt), GEHEIM, jetzt).ok, true);
});

/* ------------------------------ Schlüssel ------------------------------ */

pruefe("Testschlüssel ok", () => assert.deepEqual(schluesselPruefen("sk_test_123", false), { ok: true, testmodus: true }));
pruefe("eingeschränkter Testschlüssel ok", () => assert.deepEqual(schluesselPruefen("rk_test_123", false), { ok: true, testmodus: true }));
pruefe("Live-Schlüssel ohne Freigabe gesperrt", () => assert.equal(schluesselPruefen("sk_live_123", false).ok, false));
pruefe("rk_live ohne Freigabe gesperrt", () => assert.equal(schluesselPruefen("rk_live_123", false).ok, false));
pruefe("Live-Schlüssel mit BEZAHLEN_LIVE", () => assert.deepEqual(schluesselPruefen("sk_live_123", true), { ok: true, testmodus: false }));
pruefe("öffentlicher Schlüssel abgelehnt", () => assert.equal(schluesselPruefen("pk_test_123", true).ok, false));
pruefe("Konfig: live ohne Freigabe → nicht bereit, Testmodus angezeigt", () => {
  const k = stripeKonfig({ STRIPE_SECRET_KEY: "sk_live_x", STRIPE_PREIS_PLUS: "price_1" });
  assert.equal(k.bereit, false);
  assert.equal(k.schluessel, "");
  assert.equal(k.schluesselDa, true);
  assert.equal(k.testmodus, true);
  assert.match(k.sperre, /BEZAHLEN_LIVE/);
});
pruefe("Konfig: live mit Freigabe", () => {
  const k = stripeKonfig({ STRIPE_SECRET_KEY: "sk_live_x", STRIPE_PREIS_PLUS: "price_1", BEZAHLEN_LIVE: "ja" });
  assert.equal(k.bereit, true);
  assert.equal(k.testmodus, false);
});
pruefe("Konfig: Test, ohne Preis nicht bereit", () => assert.equal(stripeKonfig({ STRIPE_SECRET_KEY: "sk_test_x" }).bereit, false));
pruefe("Konfig: Test komplett, Managed Payments", () => {
  const k = stripeKonfig({ STRIPE_SECRET_KEY: "sk_test_x", STRIPE_PREIS_PLUS: "price_1", STRIPE_MANAGED_PAYMENTS: "ja" });
  assert.equal(k.bereit, true);
  assert.equal(k.managedPayments, true);
  assert.equal(stripeKonfig({ STRIPE_SECRET_KEY: "sk_test_x", STRIPE_PREIS_PLUS: "price_1", STRIPE_MANAGED_PAYMENTS: "nein" }).managedPayments, false);
});
pruefe("Konfig: leer", () => {
  const k = stripeKonfig({});
  assert.equal(k.bereit, false);
  assert.equal(k.schluesselDa, false);
  assert.equal(k.sperre, "");
});

/* ------------------------------ Formular und Preis ------------------------------ */

pruefe("Formular verschachtelt", () =>
  assert.equal(
    formKodieren({ mode: "subscription", line_items: [{ price: "price_1", quantity: 1 }], metadata: { userId: "u 1" }, leer: null, managed_payments: { enabled: true } }),
    "mode=subscription&line_items%5B0%5D%5Bprice%5D=price_1&line_items%5B0%5D%5Bquantity%5D=1&metadata%5BuserId%5D=u%201&managed_payments%5Benabled%5D=true",
  ),
);
pruefe("Preis 6,99 € pro Monat", () => {
  const p = preisText({ unit_amount: 699, currency: "eur", recurring: { interval: "month", interval_count: 1 } });
  assert.equal(p.betrag.replace(/\s/g, " "), "6,99 €");
  assert.equal(p.intervall, "pro Monat");
});
pruefe("Preis alle 3 Monate", () => assert.equal(preisText({ unit_amount: 1999, currency: "eur", recurring: { interval: "month", interval_count: 3 } }).intervall, "alle 3 Monate"));
pruefe("Preis unbekannt → Ersatz", () => assert.deepEqual(preisText({}), { betrag: "6,99 €", intervall: "pro Monat" }));

/* ------------------------------ Abo-Stand ------------------------------ */

const ENDE = 1_802_592_000;
const aboAlt = { id: "sub_1", object: "subscription", status: "active", cancel_at_period_end: false, current_period_end: ENDE, customer: "cus_1", metadata: { userId: "u1" } };
const aboNeu = { id: "sub_1", object: "subscription", status: "active", cancel_at_period_end: false, customer: { id: "cus_1" }, items: { data: [{ current_period_end: ENDE - 10 }, { current_period_end: ENDE }] }, metadata: {} };

pruefe("Periodenende alte Form", () => assert.equal(periodenEnde(aboAlt), ENDE));
pruefe("Periodenende neue Form (Positionen)", () => assert.equal(periodenEnde(aboNeu), ENDE));
pruefe("Abo aktiv (alte Form)", () => {
  const s = aboStandAus(aboAlt)!;
  assert.equal(s.status, "aktiv");
  assert.equal(s.bis?.getTime(), ENDE * 1000);
  assert.equal(s.kundeId, "cus_1");
  assert.equal(s.metadata.userId, "u1");
});
pruefe("Abo aktiv (neue Form, Kunde ausgeklappt)", () => {
  const s = aboStandAus(aboNeu)!;
  assert.equal(s.status, "aktiv");
  assert.equal(s.kundeId, "cus_1");
  assert.equal(s.bis?.getTime(), ENDE * 1000);
});
pruefe("gekündigt zum Laufzeitende", () => {
  const s = aboStandAus({ ...aboNeu, cancel_at_period_end: true })!;
  assert.equal(s.status, "gekuendigt");
  assert.equal(s.endetAmLaufzeitende, true);
});
pruefe("gekündigt über cancel_at (neuere Portale)", () => {
  const s = aboStandAus({ ...aboNeu, cancel_at: ENDE - 100 })!;
  assert.equal(s.status, "gekuendigt");
  assert.equal(s.bis?.getTime(), (ENDE - 100) * 1000);
});
pruefe("Status-Abbildung", () => {
  assert.equal(statusAusStripe("past_due", false), "zahlung_offen");
  assert.equal(statusAusStripe("unpaid", false), "zahlung_offen");
  assert.equal(statusAusStripe("canceled", false), "beendet");
  assert.equal(statusAusStripe("incomplete_expired", false), "beendet");
  assert.equal(statusAusStripe("trialing", false), "aktiv");
});

/* ------------------------------ Ereignisse ------------------------------ */

const ev = (type: string, object: object) => ({ id: "evt_x", type, data: { object } });

pruefe("checkout.session.completed", () => {
  const e = ereignisLesen(
    ev("checkout.session.completed", {
      id: "cs_1",
      mode: "subscription",
      subscription: "sub_1",
      customer: "cus_1",
      client_reference_id: "u1",
      payment_status: "paid",
      customer_details: { email: "eltern@example.at" },
      metadata: { userId: "u1", zahler: "eltern", anfrageId: "7", aboZeile: "12" },
    }),
  );
  assert.equal(e.art, "kasse_fertig");
  if (e.art !== "kasse_fertig") return;
  assert.deepEqual(e.kasse, { kasseId: "cs_1", aboId: "sub_1", kundeId: "cus_1", userId: "u1", zahler: "eltern", anfrageId: 7, aboZeile: 12, email: "eltern@example.at", bezahlt: true });
});
pruefe("Kasse in mode=payment ist egal", () => assert.equal(ereignisLesen(ev("checkout.session.completed", { id: "cs_2", mode: "payment" })).art, "egal"));
pruefe("Kasse noch nicht bezahlt", () => {
  const e = ereignisLesen(ev("checkout.session.completed", { id: "cs_3", mode: "subscription", payment_status: "unpaid", subscription: { id: "sub_9" } }));
  assert.ok(e.art === "kasse_fertig" && !e.kasse.bezahlt && e.kasse.aboId === "sub_9" && e.kasse.zahler === "selbst");
});
pruefe("subscription.updated", () => {
  const e = ereignisLesen(ev("customer.subscription.updated", { ...aboNeu, status: "past_due" }));
  assert.ok(e.art === "abo" && e.aboId === "sub_1" && e.stand?.status === "zahlung_offen" && !e.geloescht);
});
pruefe("subscription.deleted", () => {
  const e = ereignisLesen(ev("customer.subscription.deleted", { ...aboAlt, status: "canceled" }));
  assert.ok(e.art === "abo" && e.geloescht && e.stand?.status === "beendet");
});
pruefe("invoice.paid alte Form", () => assert.deepEqual(ereignisLesen(ev("invoice.paid", { id: "in_1", subscription: "sub_1" })), { art: "rechnung", aboId: "sub_1", bezahlt: true }));
pruefe("invoice.paid neue Form (parent.subscription_details)", () =>
  assert.deepEqual(ereignisLesen(ev("invoice.paid", { id: "in_1", parent: { type: "subscription_details", subscription_details: { subscription: "sub_2" } } })), { art: "rechnung", aboId: "sub_2", bezahlt: true }),
);
pruefe("invoice.payment_failed", () => {
  const e = ereignisLesen(ev("invoice.payment_failed", { id: "in_2", subscription: "sub_1" }));
  assert.ok(e.art === "rechnung" && !e.bezahlt);
});
pruefe("unbekanntes Ereignis", () => assert.deepEqual(ereignisLesen(ev("customer.created", { id: "cus_1" })), { art: "egal", typ: "customer.created" }));
pruefe("kaputtes Ereignis", () => assert.equal(ereignisLesen({}).art, "egal"));

/* ------------------------------ Zuweisung bis ------------------------------ */

const j = new Date("2027-01-01T00:00:00Z");
const ende = new Date("2027-02-01T00:00:00Z");
pruefe("aktiv: Ende + Kulanz", () => assert.equal(zuweisungBis({ status: "aktiv", bis: ende }, null, j).getTime(), ende.getTime() + KULANZ_MS));
pruefe("gekündigt: genau Ende", () => assert.equal(zuweisungBis({ status: "gekuendigt", bis: ende }, new Date(ende.getTime() + KULANZ_MS), j).getTime(), ende.getTime()));
pruefe("Zahlung offen: bisheriges Ende bleibt (nicht verlängern)", () => {
  const bisher = new Date("2027-01-15T00:00:00Z");
  assert.equal(zuweisungBis({ status: "zahlung_offen", bis: ende }, bisher, j).getTime(), bisher.getTime());
});
pruefe("beendet: jetzt", () => assert.equal(zuweisungBis({ status: "beendet", bis: ende }, ende, j).getTime(), j.getTime()));
pruefe("beendet, schon vorbei: bleibt", () => {
  const frueher = new Date("2026-12-01T00:00:00Z");
  assert.equal(zuweisungBis({ status: "beendet", bis: null }, frueher, j).getTime(), frueher.getTime());
});

/* ------------------------------ Minderjährige ------------------------------ */

pruefe("Lehrkraft: nie minderjährig", () => assert.equal(bekanntMinderjaehrig({ rolle: "lehrkraft", mind14: null }), false));
pruefe("Admin: nie minderjährig", () => assert.equal(bekanntMinderjaehrig({ rolle: "admin", mind14: false }), false));
pruefe("Schüler:in, mind14 nicht beantwortet: minderjährig", () => assert.equal(bekanntMinderjaehrig({ rolle: "mitglied", mind14: null }), true));
pruefe("Schüler:in unter 14: minderjährig", () => assert.equal(bekanntMinderjaehrig({ rolle: "mitglied", mind14: false }), true));
pruefe("Schüler:in mind. 14, ohne Eltern-Zustimmung: darf „18+“ bestätigen", () =>
  assert.equal(bekanntMinderjaehrig({ rolle: "mitglied", mind14: true, elternOkAm: null, elternEmail: null }), false),
);
pruefe("Schüler:in mind. 14, aber früher Eltern-Zustimmung: minderjährig", () =>
  assert.equal(bekanntMinderjaehrig({ rolle: "mitglied", mind14: true, elternOkAm: new Date("2026-12-01") }), true),
);
pruefe("Schüler:in mind. 14 mit Eltern-Adresse: minderjährig", () => assert.equal(bekanntMinderjaehrig({ rolle: "mitglied", mind14: true, elternEmail: "mama@beispiel.at" }), true));
pruefe("leere Eltern-Adresse zählt nicht", () => assert.equal(bekanntMinderjaehrig({ rolle: "mitglied", mind14: true, elternEmail: "  " }), false));

/* ------------------------------ Doppel-Abo: was erstatten ------------------------------ */

pruefe("Erstattung: Payment Intent aus invoice_payments", () =>
  assert.deepEqual(
    erstattungsZiele({
      object: "list",
      data: [
        { id: "inpay_1", status: "paid", payment: { type: "payment_intent", payment_intent: "pi_1" } },
        { id: "inpay_2", status: "open", payment: { type: "payment_intent", payment_intent: "pi_2" } },
        { id: "inpay_3", status: "paid", payment: { type: "charge", charge: { id: "ch_3" } } },
      ],
    }),
    [{ paymentIntent: "pi_1" }, { charge: "ch_3" }],
  ),
);
pruefe("Erstattung: leere/kaputte Liste", () => {
  assert.deepEqual(erstattungsZiele(null), []);
  assert.deepEqual(erstattungsZiele({ data: "x" }), []);
  assert.deepEqual(erstattungsZiele({ data: [{ status: "paid", payment: {} }] }), []);
});

/* ------------------------------ Test-Adresse der Schnittstelle ------------------------------ */

pruefe("API-Basis: ohne Angabe echte Adresse", () => assert.equal(apiBasisAus(undefined, true), "https://api.stripe.com/v1"));
pruefe("API-Basis: Testmodus darf umstellen", () => assert.equal(apiBasisAus("http://127.0.0.1:4010/v1/", true), "http://127.0.0.1:4010/v1"));
pruefe("API-Basis: echter Schlüssel nie umstellbar", () => assert.equal(apiBasisAus("http://127.0.0.1:4010/v1", false), "https://api.stripe.com/v1"));
pruefe("API-Basis: Unsinn wird ignoriert", () => assert.equal(apiBasisAus("javascript:alert(1)", true), "https://api.stripe.com/v1"));
pruefe("stripeKonfig: STRIPE_API_BASIS nur mit Testschlüssel", () => {
  assert.equal(stripeKonfig({ STRIPE_SECRET_KEY: "sk_test_x", STRIPE_API_BASIS: "http://127.0.0.1:4010/v1" }).apiBasis, "http://127.0.0.1:4010/v1");
  assert.equal(stripeKonfig({ STRIPE_SECRET_KEY: "sk_live_x", BEZAHLEN_LIVE: "ja", STRIPE_API_BASIS: "http://127.0.0.1:4010/v1" }).apiBasis, "https://api.stripe.com/v1");
});

/* ------------------------------ Löschfristen ------------------------------ */

pruefe("Fristen wie in docs/bezahlen.md", () => assert.deepEqual({ ...ZAHLUNG_FRISTEN }, { kasseTage: 2, kasseZahlungLaeuftTage: 30, elternAnfrageTage: 30, ereignisTage: 90, aboJahre: 3 }));

if (fehler) {
  console.error(`\n${fehler} von ${anzahl} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Zahlung: ${anzahl} Prüfungen ok.`);
