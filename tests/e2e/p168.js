// p168 – Bezahlen für Plus: Schutzfunktionen gegen die Stripe-Attrappe (tests/e2e/mock.js, /stripe/v1, STRIPE_API_BASIS in lauf.sh)
// (lib/zahlung-dienst.ts, lib/zahlung-stripe.ts, lib/zahlung-stripe-rein.ts, app/konto/plan/PlusHolen.tsx,
//  app/konto/bezahlen-aktionen.ts, app/api/zahlung/stripe/route.ts, lib/meine-daten.ts, lib/aufraeumen.ts)
// 1 Schalter „bezahlen“ = alle; Schüler:in unter 14 mit Eltern-OK (schueler.a): /konto/plan → „Plus holen“, Dialog zeigt nur
//   „Eltern zahlen“ ([data-nur-eltern], Mail-Formular), keine Wahl „selbst“, kein Knopf zur Kasse; keine zahlung_abo-Zeile
// 2 schueler.c mit mind14 = true, aber Eltern-Adresse gespeichert: ebenfalls nur „Eltern zahlen“
// 3 schueler.c mit mind14 = true ohne Eltern-Daten: Wahl „selbst“ da, Preis 6,99 € aus der Attrappe; ohne „18+“ bleibt
//   der Knopf gesperrt; mit „18+“ und beiden FAGG-Häkchen → Weiterleitung zur Mock-Kasse; zahlung_abo: eine Zeile
//   „kasse“ mit volljaehrig_am und beiden Zustimmungen; Anfrage an Stripe mit Testschlüssel, Preis, client_reference_id,
//   Idempotency-Key kasse-<Zeile>
// 4 Nochmal zur Kasse: die erste Kasse wird bei Stripe geschlossen (POST checkout/sessions/<id>/expire), es bleibt genau
//   eine Zeile „kasse“ (die neue)
// 5 Doppel-Abo über den Webhook: laufendes Abo (sub_p168_alt) per SQL; signierte Meldung checkout.session.completed für
//   sub_p168_neu → 200, neue Zeile doppelt_am gesetzt + „beendet“, bei Stripe DELETE subscriptions/sub_p168_neu und
//   POST refunds (reason duplicate, payment_intent aus invoice_payments), Mail „Plus war schon bezahlt – Geld zurück“,
//   keine plan_zuweisung mit extern_id sub_p168_neu. Falsche Signatur → 400. Gleiche Meldung nochmal → „schon verarbeitet“;
//   mit neuer Ereignis-ID → 200, kein zweites DELETE, keine zweite Mail, keine zweite Zeile
// 6 Datenexport /api/konto/daten: Abschnitt zahlungen (abos mit „doppelt“ und „18+“-Zeitpunkt, bittenAnEltern),
//   keine Felder mit hash/token, die gespeicherten Hashes kommen nicht vor
// 7 Löschfristen (zahlungsdatenAufraeumen): Kasse > 2 Tage, beendetes Abo > 3 Jahre, Eltern-Bitte > 30 Tage nach Ablauf
//   bzw. Zahlung, Stripe-Meldung > 90 Tage weg – frische Kontrollzeilen bleiben. Angestoßen über Admin → KI (Speichern der
//   Chat-Löschfrist ruft datenAufraeumen() sofort auf; /api/zeitplan räumt nur einmal pro Stunde je Serverprozess auf).
const { chromium, request } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const B = 'http://localhost:3000';
const GEHEIM = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_nur_e2e';
const LOG = __dirname + '/mock-stripe.json';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const K = 'bezahlen';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const A = sql(`select id from "user" where username = 'schueler.a'`);
const C = sql(`select id from "user" where username = 'schueler.c'`);
const C_VORHER = sql(`select coalesce(mind14::text, 'null') || '|' || coalesce(eltern_email, '') || '|' || coalesce(eltern_ok_am::text, '') from "user" where id = '${C}'`).split('|');
const CHAT_VORHER = sql(`select coalesce((select wert from einstellung where schluessel = 'chat_aufbewahrung_tage'), '')`);
const stripeLog = () => { try { return JSON.parse(fs.readFileSync(LOG, 'utf8')).alle || []; } catch { return []; } };
const warte = async (fn, ms = 30000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 700)); } return false; };

function aufraeumen() {
  sql(`delete from plan_zuweisung where extern_id like 'sub_p168%';
    delete from zahlung_abo where user_id in ('${A}', '${C}');
    delete from zahlung_eltern_anfrage where user_id in ('${A}', '${C}');
    delete from zahlung_ereignis where id like 'evt_p168%';
    delete from mail_ausgang where an = 'c@x.at' and betreff like 'Plus%';
    delete from rate_limit; delete from login_fehlversuch`);
}

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
/** /konto/plan öffnen und den Dialog „Plus holen“ zeigen (der Server merkt sich Schalter bis zu 30 Sekunden) */
async function dialogOeffnen(p) {
  const da = await warte(async () => {
    await p.goto(B + '/konto/plan');
    return (await p.locator('[data-plus-holen]').count()) === 1;
  }, 45000);
  if (!da) return null;
  await p.locator('[data-plus-holen]').click();
  const d = p.locator('dialog[data-plus-dialog]');
  await d.waitFor({ state: 'visible', timeout: 10000 });
  return d;
}
function signiert(objekt) {
  const roh = JSON.stringify(objekt);
  const t = Math.floor(Date.now() / 1000);
  return { roh, kopf: `t=${t},v1=${crypto.createHmac('sha256', GEHEIM).update(`${t}.${roh}`, 'utf8').digest('hex')}` };
}
const kasseFertig = (evt) => ({
  id: evt, object: 'event', type: 'checkout.session.completed', livemode: false, created: Math.floor(Date.now() / 1000),
  data: { object: { id: 'cs_test_p168_doppelt', object: 'checkout.session', mode: 'subscription', status: 'complete', payment_status: 'paid',
    subscription: 'sub_p168_neu', customer: 'cus_test_p168', client_reference_id: C, customer_details: { email: 'c@x.at' },
    metadata: { userId: C, plan: 'plus', zahler: 'selbst' } } },
});
const schluesselMit = (o, muster, pfad = '') => {
  if (!o || typeof o !== 'object') return [];
  return Object.entries(o).flatMap(([k, w]) => [...(muster.test(k) ? [pfad + k] : []), ...schluesselMit(w, muster, pfad + k + '.')]);
};

(async () => {
  aufraeumen();
  try { fs.unlinkSync(LOG); } catch {}
  sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'alle') on conflict (schluessel) do update set stufe = 'alle', schule_id = null`);
  sql(`update "user" set mind14 = null, eltern_email = null, eltern_ok_am = null where id = '${C}'`);
  // schueler.a hat in den Grunddaten seit der Altersfrage (#155) mind14 = true; „ohne Antwort“ gibt es nur noch kurz
  // (dann kommt das Alters-Fenster über alles). Hier daher „unter 14, Eltern haben zugestimmt“ – ebenso nur Eltern zahlen.
  const A_VORHER = sql(`select coalesce(mind14::text, 'null') || '|' || coalesce('''' || eltern_ok_am::text || '''', 'null') from "user" where id = '${A}'`).split('|');
  sql(`update "user" set mind14 = false, eltern_ok_am = now() where id = '${A}'`);
  const b = await chromium.launch();
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  const fehler = [];
  let a = null;
  try {
    console.log('1 Schüler:in unter 14: nur „Eltern zahlen“');
    a = await login(b, 'schueler.a', 'schueler.apass1');
    let d = await dialogOeffnen(a);
    pruef(Boolean(d), 'Schalter an: Knopf „Plus holen“ auf /konto/plan');
    if (d) {
      pruef(await d.locator('[data-nur-eltern]').count() === 1, 'Hinweis „Unter 18 zahlen deine Eltern“ ([data-nur-eltern])');
      pruef(await d.locator('input[type=radio]').count() === 0, 'keine Wahl „selbst“/„Eltern“');
      pruef(await d.locator('[data-zur-kasse]').count() === 0 && await d.locator('input[name=volljaehrig]').count() === 0, 'kein Knopf zur Kasse, kein „18+“-Häkchen');
      pruef(await d.locator('[data-eltern-senden]').count() === 1 && await d.locator('input[type=email]').count() === 1, 'Formular „Mail an die Eltern“ da');
    }
    pruef(sql(`select count(*) from zahlung_abo where user_id = '${A}'`) === '0', 'keine zahlung_abo-Zeile');
    fehler.push(...a.__fehler);

    console.log('2 mind14 = true, aber Eltern-Adresse gespeichert: nur „Eltern zahlen“');
    sql(`update "user" set mind14 = true, eltern_email = 'p168-eltern@x.at' where id = '${C}'`);
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    d = await dialogOeffnen(c);
    pruef(Boolean(d) && await d.locator('[data-nur-eltern]').count() === 1 && await d.locator('input[type=radio]').count() === 0, 'nur „Eltern zahlen“, keine Wahl');
    pruef(Boolean(d) && await d.locator('input[type=email]').inputValue() === 'p168-eltern@x.at', 'Eltern-Adresse vorausgefüllt');

    console.log('3 mind14 = true ohne Eltern-Daten: selbst zahlen → Mock-Kasse');
    sql(`update "user" set eltern_email = null, eltern_ok_am = null where id = '${C}'`);
    let kasse1 = '';
    d = await dialogOeffnen(c);
    pruef(Boolean(d) && await d.locator('[data-nur-eltern]').count() === 0 && await d.locator('input[type=radio][value=selbst]').count() === 1, 'Wahl „selbst“ da');
    if (d) {
      await d.locator('input[type=radio][value=selbst]').check();
      pruef(/6,99/.test(await d.innerText()), 'Preis 6,99 € im Dialog');
      await d.locator('input[name=sofortBeginnen]').check();
      await d.locator('input[name=widerrufVerzicht]').check();
      pruef(await d.locator('[data-zur-kasse]').isDisabled(), 'ohne „18+“ bleibt der Knopf gesperrt');
      await d.locator('input[name=volljaehrig]').check();
      await d.locator('[data-zur-kasse]').click();
      await c.waitForURL(/127\.0\.0\.1:4010\/stripe\/kasse\//, { timeout: 20000 }).catch(() => {});
      const url = c.url();
      kasse1 = (/\/stripe\/kasse\/([\w-]+)/.exec(url) || [])[1] || '';
      pruef(/^cs_test_p168_/.test(kasse1), `weitergeleitet zur Mock-Kasse (${url.slice(0, 80)})`);
    }
    let zeilen = sql(`select id || '|' || stripe_kasse || '|' || (volljaehrig_am is not null) || '|' || (sofort_zustimmung_am is not null and widerruf_verzicht_am is not null) || '|' || zahler from zahlung_abo where user_id = '${C}' and status = 'kasse'`).split('\n').filter(Boolean);
    pruef(zeilen.length === 1, `eine Zeile „kasse“ (${zeilen.length})`);
    const [zeile1, kz1, vj1, fagg1, zahler1] = (zeilen[0] || '').split('|');
    pruef(kz1 === kasse1 && kasse1 !== '', 'Zeile gehört zur Kasse (stripe_kasse)');
    pruef(vj1 === 'true' && fagg1 === 'true' && zahler1 === 'selbst', 'volljaehrig_am und beide Zustimmungen gespeichert, zahler selbst');
    const anlegen = stripeLog().filter((x) => x.methode === 'POST' && x.pfad === 'checkout/sessions');
    const an1 = anlegen[anlegen.length - 1] || { daten: {} };
    pruef(anlegen.length === 1, `Stripe: eine Kasse angelegt (${anlegen.length})`);
    pruef(an1.daten.mode === 'subscription' && an1.daten['line_items[0][price]'] === 'price_test_plus' && an1.daten.client_reference_id === C && an1.daten['metadata[aboZeile]'] === zeile1, 'Kasse: Abo, Preis-ID, client_reference_id, Metadaten');
    pruef(an1.idem === `kasse-${zeile1}` && /^Bearer sk_test/.test(an1.schluessel), 'Idempotency-Key kasse-<Zeile>, Testschlüssel');

    console.log('4 Nochmal zur Kasse: erste Kasse wird geschlossen');
    d = await dialogOeffnen(c);
    let kasse2 = '';
    if (d) {
      await d.locator('input[type=radio][value=selbst]').check();
      for (const n of ['volljaehrig', 'sofortBeginnen', 'widerrufVerzicht']) await d.locator(`input[name=${n}]`).check();
      await d.locator('[data-zur-kasse]').click();
      await c.waitForURL(/127\.0\.0\.1:4010\/stripe\/kasse\//, { timeout: 20000 }).catch(() => {});
      kasse2 = (/\/stripe\/kasse\/([\w-]+)/.exec(c.url()) || [])[1] || '';
    }
    pruef(kasse2 !== '' && kasse2 !== kasse1, `neue Kasse (${kasse2})`);
    pruef(stripeLog().some((x) => x.methode === 'POST' && x.pfad === `checkout/sessions/${kasse1}/expire`), 'Stripe: erste Kasse per expire geschlossen');
    zeilen = sql(`select stripe_kasse from zahlung_abo where user_id = '${C}' and status = 'kasse'`).split('\n').filter(Boolean);
    pruef(zeilen.length === 1 && zeilen[0] === kasse2, `genau eine Zeile „kasse“, die neue (${zeilen.join(', ')})`);
    fehler.push(...c.__fehler);

    console.log('5 Doppel-Abo über den Webhook');
    sql(`insert into zahlung_abo (user_id, status, stripe_abo, stripe_kunde, bis, zahler, testmodus, verwalten_token_hash) values ('${C}', 'aktiv', 'sub_p168_alt', 'cus_test_p168', now() + interval '20 days', 'selbst', true, 'p168verwaltenhash0000')`);
    const falsch = await r.post('/api/zahlung/stripe', { data: JSON.stringify(kasseFertig('evt_p168_1')), headers: { 'content-type': 'application/json', 'stripe-signature': `t=${Math.floor(Date.now() / 1000)},v1=${'0'.repeat(64)}` } });
    pruef(falsch.status() === 400, `falsche Signatur → 400 (${falsch.status()})`);
    let s = signiert(kasseFertig('evt_p168_1'));
    let w = await r.post('/api/zahlung/stripe', { data: s.roh, headers: { 'content-type': 'application/json', 'stripe-signature': s.kopf } });
    let wt = await w.text();
    pruef(w.status() === 200, `Meldung angenommen: ${w.status()} ${wt.slice(0, 120)}`);
    const neuZeile = sql(`select coalesce(doppelt_am is not null, false) || '|' || status || '|' || coalesce(zuweisung_id::text, '') from zahlung_abo where stripe_abo = 'sub_p168_neu'`);
    pruef(neuZeile === 'true|beendet|', `neue Zeile: doppelt_am gesetzt, beendet, ohne Zuweisung (${neuZeile})`);
    pruef(sql(`select status from zahlung_abo where stripe_abo = 'sub_p168_alt'`) === 'aktiv', 'altes Abo läuft weiter');
    let log = stripeLog();
    const loeschen = () => stripeLog().filter((x) => x.methode === 'DELETE' && x.pfad === 'subscriptions/sub_p168_neu').length;
    pruef(loeschen() === 1, 'Stripe: DELETE subscriptions/sub_p168_neu');
    pruef(!log.some((x) => x.methode === 'DELETE' && x.pfad === 'subscriptions/sub_p168_alt'), 'altes Abo bei Stripe nicht angefasst');
    pruef(log.some((x) => x.methode === 'GET' && x.pfad === 'invoice_payments' && x.daten.invoice === 'in_sub_p168_neu'), 'Stripe: Zahlungen der Rechnung gelesen (invoice_payments)');
    const erst = log.filter((x) => x.methode === 'POST' && x.pfad === 'refunds');
    pruef(erst.length === 1 && erst[0].daten.payment_intent === 'pi_in_sub_p168_neu' && erst[0].daten.reason === 'duplicate', `Stripe: Erstattung (reason duplicate, payment_intent) (${erst.length})`);
    pruef(sql(`select count(*) from plan_zuweisung where extern_id = 'sub_p168_neu'`) === '0', 'keine plan_zuweisung für sub_p168_neu');
    const mails = () => sql(`select count(*) from mail_ausgang where an = 'c@x.at' and betreff = 'Plus war schon bezahlt – Geld zurück'`);
    pruef(mails() === '1', 'Mail „Plus war schon bezahlt – Geld zurück“');
    pruef(sql(`select ok from zahlung_ereignis where id = 'evt_p168_1'`) === 't', 'Meldung als verarbeitet gemerkt');
    w = await r.post('/api/zahlung/stripe', { data: s.roh, headers: { 'content-type': 'application/json', 'stripe-signature': s.kopf } });
    wt = await w.text();
    pruef(w.status() === 200 && /schon verarbeitet/.test(wt), `gleiche Meldung nochmal: ${w.status()} ${wt.slice(0, 80)}`);
    s = signiert(kasseFertig('evt_p168_2'));
    w = await r.post('/api/zahlung/stripe', { data: s.roh, headers: { 'content-type': 'application/json', 'stripe-signature': s.kopf } });
    wt = await w.text();
    pruef(w.status() === 200, `neue Ereignis-ID, gleiche Kasse: ${w.status()} ${wt.slice(0, 120)}`);
    pruef(loeschen() === 1, 'kein zweites DELETE (Abo schon beendet)');
    pruef(mails() === '1', 'keine zweite Mail');
    pruef(sql(`select count(*) from zahlung_abo where stripe_abo = 'sub_p168_neu' or stripe_kasse = 'cs_test_p168_doppelt'`) === '1', 'keine zweite Zeile');
    pruef(sql(`select count(*) from plan_zuweisung where extern_id = 'sub_p168_neu'`) === '0', 'weiter keine plan_zuweisung');

    console.log('6 Datenexport');
    sql(`insert into zahlung_eltern_anfrage (user_id, email, token_hash, token_bis) values ('${C}', 'p168-eltern@x.at', 'p168anfragehash0000', now() + interval '5 days')`);
    const ex = await c.request.get(B + '/api/konto/daten');
    const roh = await ex.text();
    let daten = null;
    try { daten = JSON.parse(roh); } catch {}
    pruef(ex.status() === 200 && daten && daten.zahlungen, `/api/konto/daten: ${ex.status()}, Abschnitt zahlungen`);
    const z = (daten && daten.zahlungen) || { abos: [], bittenAnEltern: [] };
    const anzahl = Number(sql(`select count(*) from zahlung_abo where user_id = '${C}'`));
    pruef(Array.isArray(z.abos) && z.abos.length === anzahl && anzahl === 3, `alle Abo-Zeilen (${z.abos?.length}/${anzahl})`);
    pruef((z.abos || []).some((x) => x.status === 'doppelt (beendet und erstattet)' && x.doppeltErkannt && x.stripeAbo === 'sub_p168_neu'), 'Doppel-Abo als „doppelt (beendet und erstattet)“');
    pruef((z.abos || []).some((x) => x.status === 'kasse' && x.volljaehrigBestaetigt), '„18+“-Zeitpunkt im Export');
    pruef((z.bittenAnEltern || []).some((x) => x.email === 'p168-eltern@x.at' && x.gueltigBis), 'Bitte an die Eltern im Export');
    const schl = schluesselMit(z, /hash|token/i);
    pruef(schl.length === 0, `keine Felder mit hash/token (${schl.join(', ')})`);
    pruef(!roh.includes('p168verwaltenhash') && !roh.includes('p168anfragehash'), 'gespeicherte Hashes nicht im Export');

    console.log('7 Löschfristen');
    sql(`insert into zahlung_abo (user_id, status, stripe_kasse, erstellt_am) values ('${A}', 'kasse', 'cs_p168_kasse_alt', now() - interval '3 days'), ('${A}', 'kasse', 'cs_p168_kasse_frisch', now() - interval '1 day');
      insert into zahlung_abo (user_id, status, stripe_abo, bis, geaendert_am) values ('${A}', 'beendet', 'sub_p168_ende_alt', now() - interval '4 years', now() - interval '4 years'), ('${A}', 'beendet', 'sub_p168_ende_frisch', now() - interval '1 year', now() - interval '1 year');
      insert into zahlung_abo (user_id, status, stripe_abo, bis) values ('${A}', 'aktiv', 'sub_p168_laeuft', now() + interval '10 days');
      insert into zahlung_eltern_anfrage (user_id, email, token_hash, token_bis, bezahlt_am, stand) values
        ('${A}', 'p168-alt@x.at', 'p168_anfrage_alt', now() - interval '40 days', null, 'offen'),
        ('${A}', 'p168-bezahlt@x.at', 'p168_anfrage_bezahlt', now() + interval '1 day', now() - interval '40 days', 'bezahlt'),
        ('${A}', 'p168-frisch@x.at', 'p168_anfrage_frisch', now() - interval '10 days', null, 'offen');
      insert into zahlung_ereignis (id, art, am, ok) values ('evt_p168_alt', 'test', now() - interval '100 days', true), ('evt_p168_frisch', 'test', now() - interval '10 days', true)`);
    const ad = await login(b, 'admin', 'testtest1234');
    await ad.goto(B + '/admin/ki');
    const feld = ad.locator('#chattage');
    const tage = Number(await feld.inputValue());
    const anders = tage < 365 ? tage + 1 : tage - 1;
    await feld.fill(String(anders));
    await feld.press('Tab');
    const gespeichert = await warte(async () => sql(`select coalesce((select wert from einstellung where schluessel = 'chat_aufbewahrung_tage'), '')`) === String(anders), 20000);
    pruef(gespeichert, `Admin → KI: Chat-Löschfrist gespeichert (${tage} → ${anders}), räumt dabei auf`);
    const weg = await warte(async () => sql(`select count(*) from zahlung_abo where stripe_kasse = 'cs_p168_kasse_alt' or stripe_abo = 'sub_p168_ende_alt'`) === '0', 20000);
    pruef(weg, 'Kasse > 2 Tage und beendetes Abo > 3 Jahre gelöscht');
    pruef(sql(`select count(*) from zahlung_abo where stripe_kasse = 'cs_p168_kasse_frisch' or stripe_abo in ('sub_p168_ende_frisch', 'sub_p168_laeuft')`) === '3', 'frische Kasse, Abo vor 1 Jahr beendet und laufendes Abo bleiben');
    pruef(sql(`select string_agg(token_hash, ',' order by token_hash) from zahlung_eltern_anfrage where user_id = '${A}'`) === 'p168_anfrage_frisch', 'Eltern-Bitten 30 Tage nach Ablauf bzw. Zahlung weg, frische bleibt');
    pruef(sql(`select string_agg(id, ',') from zahlung_ereignis where id in ('evt_p168_alt', 'evt_p168_frisch')`) === 'evt_p168_frisch', 'Stripe-Meldung > 90 Tage weg, frische bleibt');
    pruef(sql(`select count(*) from zahlung_abo where user_id = '${C}'`) === '3', 'Zahlungsdaten von schueler.c (frisch) unberührt');
    // Chat-Löschfrist zurück (über die Seite, damit der Server den Wert nicht mehr gemerkt hat)
    await feld.fill(String(tage));
    await feld.press('Tab');
    await warte(async () => sql(`select coalesce((select wert from einstellung where schluessel = 'chat_aufbewahrung_tage'), '')`) === String(tage), 20000);
    fehler.push(...ad.__fehler);

    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (err) { fail++; console.log('  ✗ Abbruch:', err.message); }
  finally {
    aufraeumen();
    sql(`update "user" set mind14 = ${A_VORHER[0]}, eltern_ok_am = ${A_VORHER[1]} where id = '${A}'`);
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`delete from funktion_schalter where schluessel = '${K}'`);
    // der Server merkt sich Schalter bis zu 30 Sekunden – abwarten, damit spätere Tests (p150 …) den alten Stand sehen
    if (a && STUFE_VORHER !== 'alle' && STUFE_VORHER !== 'fertig') {
      await warte(async () => { await a.goto(B + '/konto/plan'); return (await a.locator('[data-plus-holen]').count()) === 0; }, 45000).catch(() => {});
    }
    await b.close();
    await r.dispose();
    const [m14, ee, eok] = C_VORHER;
    sql(`update "user" set mind14 = ${m14 === 'null' ? 'null' : m14}, eltern_email = ${ee ? `'${ee.replace(/'/g, "''")}'` : 'null'}, eltern_ok_am = ${eok ? `'${eok}'` : 'null'} where id = '${C}'`);
    if (!CHAT_VORHER) sql(`delete from einstellung where schluessel = 'chat_aufbewahrung_tage'`);
    else sql(`update einstellung set wert = '${CHAT_VORHER.replace(/'/g, "''")}' where schluessel = 'chat_aufbewahrung_tage'`);
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
