// Etappe 3 · Admin → Pläne (app/admin/plaene, lib/plaene.ts, lib/plaene-admin.ts):
// - der Admin sieht /admin/plaene (im Admin-Menü), Startphase-Stand „Läuft noch … Tage“
// - Startphase-Enddatum ändern → in der Datenbank (einstellung plaene_startphase)
// - eine Grenze von Plus ändern → plan.limits; die anderen Werte bleiben
// - 2 Einlösecodes erzeugen (mit Vorsilbe und Notiz) → einloese_code, gut kopierbar angezeigt, in der Liste
// - einer Person Plus mit Ablaufdatum geben → plan_zuweisung, dann „Beenden“ → bis ≤ jetzt
// - Admin-Seite einer Schule: KI-Budget pro Monat → schule.einstellungen.kiBudgetDollar, „Kein Plan“ mit Link
// - Nicht-Admin (lehrerin) kommt nicht auf /admin/plaene
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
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
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const esc = (s) => s.replace(/'/g, "''");

// Stand vor dem Test (wird am Ende wiederhergestellt)
const startAlt = sql(`select wert from einstellung where schluessel = 'plaene_startphase'`);
let plusGrenze = Number(sql(`select coalesce(limits->>'tutor_fragen_tag', '50') from plan where schluessel = 'plus'`));
if (plusGrenze === 77) plusGrenze = 50; // Rest eines abgebrochenen Laufs

function aufraeumen() {
  sql(`delete from plan_zuweisung where notiz like 'p80%'`);
  sql(`delete from einloese_code where notiz like 'p80%'`);
  sql(`delete from schule where slug like 'p80-%'`);
  sql(startAlt ? `update einstellung set wert = '${esc(startAlt)}' where schluessel = 'plaene_startphase'` : `delete from einstellung where schluessel = 'plaene_startphase'`);
  sql(`update plan set limits = jsonb_set(limits, '{tutor_fragen_tag}', '${plusGrenze}') where schluessel = 'plus'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const sa = sql(`select id from "user" where username = 'schueler.a'`);
  const plusId = sql(`select id from plan where schluessel = 'plus'`);
  const flagsVorher = sql(`select flags::text from plan where schluessel = 'plus'`);
  const schuleId = sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status) values ('p80-schule', 'P80 Gymnasium', 'Graz', '8010', 'Steiermark', 'AHS', 'inoffiziell') returning id`).split('\n')[0];

  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Admin sieht die Seite');
    const a = await login(b, 'admin', 'testtest1234');
    let antwort = await a.goto(B + '/admin/plaene');
    pruef(antwort.status() === 200 && (await a.locator('h1').innerText()) === 'Pläne', '/admin/plaene: 200, Überschrift „Pläne“');
    pruef((await a.locator('.admin-leiste-gross a[href="/admin/plaene"]').count()) === 1, 'Pläne im Admin-Menü');
    for (const id of ['startphase', 'plaene', 'zuweisungen', 'codes']) pruef((await a.locator('#' + id).count()) === 1, 'Abschnitt #' + id);
    pruef((await a.locator('#plan-gratis').count()) === 1 && (await a.locator('#plan-plus').count()) === 1, 'Pläne Gratis und Plus');

    console.log('2 Startphase');
    await a.fill('#sp-bis', '2027-06-30');
    await a.check('#sp-an');
    await a.locator('#startphase-formular button[type=submit]').click();
    await a.locator('#startphase-formular .meldung.ok').waitFor({ timeout: 10000 });
    const sp = JSON.parse(sql(`select wert from einstellung where schluessel = 'plaene_startphase'`) || '{}');
    pruef(sp.bis === '2027-06-30' && sp.an === true, 'Enddatum gespeichert: ' + JSON.stringify(sp));
    await a.reload();
    const stand = await a.locator('#startphase-stand').innerText();
    pruef(/Läuft noch \d+ Tage/.test(stand) && stand.includes('30.6.2027'), 'Stand: ' + stand.trim());

    console.log('3 Grenze von Plus');
    const plus = a.locator('form[data-plan="plus"]');
    await a.fill('#pl-plus-tutor_fragen_tag', '77');
    await plus.locator('button[type=submit]').click();
    await plus.locator('.meldung.ok').waitFor({ timeout: 10000 });
    pruef(sql(`select limits->>'tutor_fragen_tag' from plan where schluessel = 'plus'`) === '77', 'plan.limits.tutor_fragen_tag = 77');
    pruef(sql(`select flags::text from plan where schluessel = 'plus'`) === flagsVorher, 'Funktionen von Plus unverändert');
    pruef(sql(`select count(*) from protokoll where text like 'Plan „Plus“ (plus) geändert%' and zeit > now() - interval '1 minute'`) !== '0', 'Protokoll-Eintrag');

    console.log('4 Einlösecodes');
    await a.selectOption('#cd-plan', plusId);
    await a.fill('#cd-anzahl', '2');
    await a.fill('#cd-laufzeit', '14');
    await a.fill('#cd-vorsilbe', 'P80');
    await a.fill('#cd-notiz', 'p80 Test');
    await a.locator('#codes-formular button[type=submit]').click();
    await a.locator('#neue-codes').waitFor({ timeout: 10000 });
    const neu = (await a.locator('#neue-codes textarea').inputValue()).split('\n').filter(Boolean);
    pruef(neu.length === 2 && neu.every((c) => /^P80[A-Z0-9]-[A-Z0-9]{4}-[A-Z0-9]{3}$/.test(c)), 'zwei Codes angezeigt: ' + neu.join(', '));
    pruef(sql(`select count(*) from einloese_code where notiz = 'p80 Test' and code like 'P80%' and plan_id = ${plusId} and laufzeit_tage = 14 and aktiv`) === '2', '2 Codes in der Datenbank');
    await a.reload();
    pruef((await a.locator('#codes-liste tr[data-code^="P80"]').count()) === 2, 'Codes in der Liste');

    console.log('5 Plus für eine Person, dann beenden');
    const bis = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    await a.selectOption('#zw-plan', plusId);
    await a.locator('#zuweisen-formular input[role=combobox]').fill('schueler.a');
    await a.locator('#zuweisen-formular li[role=option]').first().waitFor({ timeout: 10000 });
    await a.locator('#zuweisen-formular li[role=option]').first().dispatchEvent('mousedown');
    await a.locator('#zw-person-gewaehlt').waitFor({ timeout: 5000 });
    await a.fill('#zw-bis', bis);
    await a.fill('#zw-notiz', 'p80 Zuweisung');
    await a.locator('#zuweisen-formular button:has-text("Plan geben")').click();
    await a.locator('#zuweisen-formular .meldung').waitFor({ timeout: 10000 });
    pruef((await a.locator('#zuweisen-formular .meldung.ok').count()) === 1, 'Meldung: ' + (await a.locator('#zuweisen-formular .meldung').innerText()));
    const zid = sql(`select id from plan_zuweisung where notiz = 'p80 Zuweisung' and ziel_art = 'person' and ziel_id = '${sa}' and plan_id = ${plusId}`);
    pruef(/^\d+$/.test(zid), 'Zuweisung in der Datenbank (#' + zid + ')');
    pruef(sql(`select to_char(bis at time zone 'Europe/Vienna', 'YYYY-MM-DD') from plan_zuweisung where id = ${zid || 0}`) === bis, 'gilt bis ' + bis);
    await a.reload();
    const zeile = a.locator(`#zuweisungen-liste tr[data-zuweisung="${zid}"]`);
    pruef((await zeile.count()) === 1 && (await zeile.innerText()).includes('Plus'), 'Zuweisung in der Liste');
    await zeile.locator('button:has-text("Beenden")').click();
    await zeile.waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    pruef(sql(`select (bis <= now())::text from plan_zuweisung where id = ${zid || 0}`) === 'true', 'beendet: bis ≤ jetzt');
    pruef((await a.locator(`#zuweisungen-liste tr[data-zuweisung="${zid}"]`).count()) === 0, 'nicht mehr in der Liste');

    console.log('6 Schule: KI-Budget und Plan');
    await a.goto(B + '/admin/schulen/' + schuleId);
    pruef((await a.locator('#schul-plan').innerText()).includes('Kein Plan') && (await a.locator(`#schul-plan a[href^="/admin/plaene?schule=${schuleId}"]`).count()) === 1, 'Schule: „Kein Plan“ mit Link zu Pläne');
    await a.fill('#s-ki-budget', '25');
    await a.locator('#ki-budget button[type=submit]').click();
    await a.locator('#ki-budget .meldung.ok').waitFor({ timeout: 10000 });
    pruef(sql(`select einstellungen->>'kiBudgetDollar' from schule where id = ${schuleId}`) === '25', 'kiBudgetDollar = 25');
    await a.fill('#s-ki-budget', '');
    await a.locator('#ki-budget button[type=submit]').click();
    await a.locator('#ki-budget .meldung.ok:has-text("kein eigenes")').waitFor({ timeout: 10000 });
    pruef(sql(`select coalesce(einstellungen->>'kiBudgetDollar', 'null') from schule where id = ${schuleId}`) === 'null', 'leer = kein Budget');

    console.log('7 Grenze zurück (über die Seite, damit der Server-Zwischenspeicher stimmt)');
    await a.goto(B + '/admin/plaene');
    await a.fill('#pl-plus-tutor_fragen_tag', String(plusGrenze));
    await a.locator('form[data-plan="plus"] button[type=submit]').click();
    await a.locator('form[data-plan="plus"] .meldung.ok').waitFor({ timeout: 10000 });
    pruef(sql(`select limits->>'tutor_fragen_tag' from plan where schluessel = 'plus'`) === String(plusGrenze), 'Grenze wieder ' + plusGrenze);

    console.log('8 Nicht-Admin');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    antwort = await l.goto(B + '/admin/plaene');
    pruef(l.url() === B + '/' || antwort.status() === 404, 'lehrerin: keine Admin-Seite (' + l.url() + ', ' + antwort.status() + ')');
    pruef((await l.locator('#startphase-formular').count()) === 0, 'lehrerin sieht kein Startphase-Formular');
    const r = await fetch(B + '/admin/plaene', { redirect: 'manual' });
    pruef(r.status >= 300 && r.status < 400, 'ohne Login: Weiterleitung (' + r.status + ')');

    fehler.push(...a.__fehler, ...l.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
