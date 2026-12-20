// Etappe 3 · Plus für Nutzer (lib/plaene.ts, components/PlusSperre.tsx, components/PlusAbzeichen.tsx, app/konto/Plan.tsx,
// components/StartphaseHinweis.tsx):
// - Startphase aus (und kein Gründer-Vorteil): schueler.a sieht beim Matura-Training die Sperre „Das kann Plus“ mit
//   „Code einlösen“ (Vorschau inert), Plus-Abzeichen unter „Üben“; der Server lehnt „Mündlich prüfen“ und die
//   Spracheingabe ab (403, plus: tutor_muendlich); Konto → Mitgliedschaft (/konto/plan) zeigt Gratis; der Admin darf alles
// - Einlösecode (per SQL angelegt, eingelöst im Code-Feld unter Konto → Schule & Klassen): falscher Code → Fehlermeldung,
//   richtiger → „Eingelöst“, plan_zuweisung (grund code), Konto → Mitgliedschaft zeigt Plus und „Einlösecode“, Matura-Training frei, der Server lehnt nicht mehr ab
// - Startphase an mit Ende in 10 Tagen: schueler.c sieht den Banner „Die Startphase endet am …“ (mit Gründer-Vorteil),
//   auf der Startseite „Startphase: Plus gratis bis …“, das Abzeichen hat diesen Tooltip, Matura-Training frei,
//   Gründer-Abzeichen im Konto; schueler.a (Plan per Code über das Ende hinaus) sieht keinen Banner
// Am Ende: Einstellung plaene_startphase gelöscht, Codes und Zuweisungen weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const startphase = (e) => sql(`insert into einstellung (schluessel, wert) values ('plaene_startphase', '${JSON.stringify(e)}')
  on conflict (schluessel) do update set wert = excluded.wert, aktualisiert_am = now()`);
// „Mündlich prüfen“ im allgemeinen Tutor – genau der Text aus lib/tutor-start.ts
const tutorStart = fs.readFileSync(path.join(__dirname, '../../lib/tutor-start.ts'), 'utf8');
const MUENDLICH = /export const MUENDLICH =\s*"([^"]+)"/.exec(tutorStart)[1].replace('zu diesem Thema', 'zum Stoff meiner nächsten Prüfung');
const CODE = 'P82PLUS7KQ4';
const deutsch = (iso) => { const [j, m, t] = iso.split('-').map(Number); return `${t}.${m}.${j}`; };

function aufraeumen() {
  sql(`delete from einstellung where schluessel = 'plaene_startphase'`);
  sql(`delete from plan_zuweisung where code_id in (select id from einloese_code where notiz like 'P82%')`);
  sql(`delete from einloese_code where notiz like 'P82%'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const [sa, sc] = ['schueler.a', 'schueler.c'].map(uid);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Startphase aus: Sperre „Das kann Plus“, Server lehnt ab');
    // Ende längst vorbei und kein Gründer-Vorteil (die Grunddaten-Konten wären sonst Gründer)
    startphase({ an: false, bis: '2026-01-01', vorlaufTage: 30, gruenderMonate: 0 });
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    await a.goto(B + '/uebungen/matura');
    const sperre = a.locator('[data-plus-sperre="matura"]');
    pruef(await sperre.isVisible(), 'Matura-Training: Sperre sichtbar');
    pruef((await sperre.innerText()).includes('Das kann Plus') && (await sperre.innerText()).includes('Matura-Training'), 'Karte: Name der Funktion und „Das kann Plus“');
    pruef((await sperre.locator('a', { hasText: 'Code einlösen' }).getAttribute('href')) === '/konto/schule#code' && (await sperre.locator('a', { hasText: 'Mehr zu Plus' }).getAttribute('href')) === '/konto/plan', 'Knöpfe „Code einlösen“ → /konto/schule#code, „Mehr zu Plus“ → /konto/plan');
    pruef((await sperre.locator('.plus-sperre-vorschau[inert][aria-hidden="true"]').count()) === 1, 'Vorschau ist inert und aria-hidden');
    await a.goto(B + '/uebungen');
    const abz = a.locator('.uebung-kachel .plus-abzeichen').first();
    pruef((await a.locator('.uebung-kachel .plus-abzeichen').count()) >= 2, 'Üben: Plus-Abzeichen an „Neues Übungsset“ und „Matura-Training“');
    pruef(!(await abz.getAttribute('title')).startsWith('Startphase'), 'ohne Startphase: Tooltip ohne „Startphase“');

    let r = await a.request.post(B + '/api/tutor', { data: { bereich: 'allgemein/alle', verlauf: [{ rolle: 'user', text: MUENDLICH }] } });
    let j = await r.json().catch(() => ({}));
    pruef(r.status() === 403 && j.plus === 'tutor_muendlich' && /gehört zu Plus/.test(j.fehler ?? ''), 'Server: „Mündlich prüfen“ → 403 „… gehört zu Plus“ (' + r.status() + ')');
    r = await a.request.post(B + '/api/tutor/sprache');
    j = await r.json().catch(() => ({}));
    pruef(r.status() === 403 && j.plus === 'tutor_muendlich', 'Server: Spracheingabe → 403 (Plus)');

    // alter Link aus Mails/Lesezeichen: /konto#plan führt in den Bereich „Mitgliedschaft“ (app/konto/AnkerWeiche.tsx)
    await a.goto(B + '/konto#plan');
    pruef(await a.waitForURL(/\/konto\/plan$/, { timeout: 10000 }).then(() => true, () => false), 'alter Link /konto#plan → /konto/plan (' + a.url() + ')');
    const plan = a.locator('#plan');
    pruef((await plan.locator('[data-plan-name]').innerText()).trim() === 'Gratis', 'Konto → Plan: Gratis');
    pruef((await plan.locator('[data-funktion="matura"]').getAttribute('data-frei')) === 'nein', 'Konto → Plan: Matura-Training gesperrt');

    const admin = await login(b, 'admin', 'testtest1234');
    await admin.goto(B + '/uebungen/matura');
    pruef((await admin.locator('[data-plus-sperre]').count()) === 0, 'Admin: keine Sperre (Admin darf alles)');

    console.log('2 Code einlösen (Konto → Schule & Klassen, ein Feld für alle Codes)');
    sql(`insert into einloese_code (code, plan_id, laufzeit_tage, max_einloesungen, notiz) values ('${CODE}', (select id from plan where schluessel = 'plus'), 30, 1, 'P82 Test')`);
    await a.goto(B + '/konto/schule');
    const feld = a.locator('#code');
    await feld.locator('input[name=code]').fill('P82-FALSCH-00');
    await feld.locator('button[type=submit]').click();
    await feld.locator('.meldung.fehler').waitFor({ timeout: 10000 });
    pruef(/gibt es nicht/.test(await feld.locator('.meldung').innerText()), 'falscher Code: „Diesen Code gibt es nicht“');
    await feld.locator('input[name=code]').fill('p82p-lus7-kq4');
    await feld.locator('button[type=submit]').click();
    await feld.locator('.meldung.ok').waitFor({ timeout: 10000 });
    pruef(/Eingelöst/.test(await feld.locator('.meldung').innerText()), 'richtiger Code (klein, mit Strichen): „Eingelöst!“');
    pruef(sql(`select count(*) from plan_zuweisung where ziel_art = 'person' and ziel_id = '${sa}' and grund = 'code'`) === '1', 'plan_zuweisung angelegt (grund code)');
    pruef(sql(`select eingeloest from einloese_code where code = '${CODE}'`) === '1', 'Code als eingelöst gezählt');
    await a.goto(B + '/konto/plan');
    pruef(/Plus/.test(await plan.locator('[data-plan-name]').innerText()) && /Einlösecode/.test(await plan.locator('[data-plan-quelle]').innerText()), 'Konto → Plan: Plus über „Einlösecode“, mit „gültig bis“');
    pruef((await plan.locator('[data-funktion="matura"]').getAttribute('data-frei')) === 'ja', 'Konto → Plan: Matura-Training frei');
    await a.goto(B + '/uebungen/matura');
    pruef((await a.locator('[data-plus-sperre]').count()) === 0, 'Matura-Training jetzt ohne Sperre');
    r = await a.request.post(B + '/api/tutor/sprache');
    j = await r.json().catch(() => ({}));
    pruef(!(r.status() === 403 && j.plus), 'Server: Spracheingabe nicht mehr wegen Plus abgelehnt (' + r.status() + ')');

    console.log('3 Startphase an, Ende in 10 Tagen: Banner und Hinweis');
    const bis = sql(`select to_char((now() at time zone 'Europe/Vienna')::date + 10, 'YYYY-MM-DD')`);
    startphase({ an: true, bis, vorlaufTage: 30, gruenderMonate: 3 });
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    await c.goto(B + '/');
    const banner = c.locator('[data-startphase-banner]');
    pruef(await banner.isVisible(), 'schueler.c: Banner sichtbar');
    const bt = await banner.innerText();
    pruef(bt.includes(`Die Startphase endet am ${deutsch(bis)}`) && bt.includes('Danach brauchst du für Plus-Funktionen einen Code'), 'Banner: „Die Startphase endet am …. Danach brauchst du … einen Code“');
    pruef(bt.includes('von Anfang an dabei'), 'Banner: Gründer-Vorteil „von Anfang an dabei“ (registriert vor dem Ende)');
    pruef((await c.locator('[data-startphase-hinweis]').innerText()).includes(`Startphase: Plus gratis bis ${deutsch(bis)}`), 'Startseite: „Startphase: Plus gratis bis …“');
    await c.goto(B + '/uebungen');
    pruef((await c.locator('.uebung-kachel .plus-abzeichen').first().getAttribute('title')) === `Startphase: Plus gratis bis ${deutsch(bis)}`, 'Plus-Abzeichen bleibt, Tooltip „Startphase: Plus gratis bis …“');
    await c.goto(B + '/uebungen/matura');
    pruef((await c.locator('[data-plus-sperre]').count()) === 0, 'Startphase: Matura-Training frei');
    await c.goto(B + '/konto');
    pruef((await c.locator('.konto-profilkopf .gruender-abzeichen').count()) === 1, 'Konto: Gründer-Abzeichen');
    await c.goto(B + '/konto/plan');
    pruef((await c.locator('#plan').innerText()).includes(`Startphase: Plus ist bis ${deutsch(bis)} für alle offen`), 'Konto → Mitgliedschaft: Startphase-Hinweis');
    await a.goto(B + '/');
    pruef((await a.locator('[data-startphase-banner]').count()) === 0, 'schueler.a (Plan per Code über das Ende hinaus): kein Banner');
    await admin.goto(B + '/');
    pruef((await admin.locator('[data-startphase-banner]').count()) === 0, 'Admin: kein Banner');

    fehler.push(...a.__fehler, ...c.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from einstellung where schluessel = 'plaene_startphase'`) === '0' && sql(`select count(*) from plan_zuweisung where ziel_id in ('${sa}', '${sc}') and grund = 'code'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
