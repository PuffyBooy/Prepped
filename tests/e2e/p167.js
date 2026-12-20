// „Bist du mindestens 14?“ ist Pflicht – fast alles in Prepped ist KI (app/registrieren, app/fast-fertig,
//   components/AlterFrageFenster.tsx in app/layout.tsx, components/ElternBereich.tsx, lib/eltern.ts, app/konto/eltern-aktionen.ts).
//   Regel: Schüler:innen ohne mind14 = true zählen für die KI wie unter 14 (kiSperreStreng), außer die Eltern haben zugestimmt.
// 1 Registrieren als Schüler:in: Frage im Schritt „Schule und Klasse“, ohne „optional“; ohne Antwort (Browser-Prüfung
//   umgangen) lehnt die Seite selbst bzw. der Server ab – Fehler im Schritt 2, kein Konto; „Ja“ → mind14 = true
// 2 Registrieren mit „Nein“ + E-Mail der Eltern → mind14 = false, Mail mit Zustimmungs-Link geht gleich (Schalter
//   „eltern_zustimmung“ steht auf „tester“, die neue Person ist keiner)
// 3 Einladungslink als Lehrkraft: keine Frage, Konto ohne Antwort, danach kein Fenster
// 4 Älteres Konto ohne Antwort (schueler.a, mind14 = null): nach dem Anmelden Fenster über der Seite; Escape schließt
//   nicht; nicht auf /datenschutz, /impressum, /nutzungsbedingungen; „Ja“ → zu, mind14 = true, nach Neuladen nichts mehr
// 5 „Nein“ → mind14 = false, Eltern-Schritt im Fenster (Adresse → Mail an die Eltern), „Später“ schließt; danach kein Fenster
// 6 Handy 390 px und dunkel
// 7 Hochladen ohne Antwort: Upload am Server 403 (selbst und Gruppe), Seite zeigt die Sperre mit Link ins Konto
// 8 Lehrkraft (lehrer.b, mind14 null): kein Fenster
// Screenshots nach tests/e2e/shots/p167-*.png (deviceScaleFactor 2). Am Ende: neue Konten, Einladung, Gruppe, Material weg;
// schueler.a (mind14, Eltern-Felder, Tester), KI-Einwilligung und Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warteMs = (ms) => new Promise((r) => setTimeout(r, ms));
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map((m) => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
async function mailAn(adresse, ab) {
  for (let i = 0; i < 40; i++) { const m = mails().slice(ab).find((x) => x.to.includes(adresse)); if (m) return m; await warteMs(250); }
  return null;
}
async function neu(b, opt = {}) {
  const { dunkel, ...rest } = opt;
  // eigene IP für die Registrier-Bremse (10 pro 15 Minuten und IP, lib/versuchsbremse.ts) – andere Tests im selben Lauf
  // registrieren schon von 127.0.0.1 (wie p50)
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, extraHTTPHeaders: { 'x-real-ip': '198.51.100.167' }, ...(dunkel ? { colorScheme: 'dark' } : {}), ...rest });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, ...(dunkel ? [{ name: 'farbmodus', value: 'dark', url: B }] : [])]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const SHOTS = __dirname + '/shots';
const shot = async (p, name, voll = false) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOTS}/p167-${name}.png`, fullPage: voll }); };
const ohneQuerScrollen = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const fenster = (p) => p.locator('dialog[data-test="alter-frage"]');
/** ist das Fenster offen (als Modal im Top-Layer)? */
const offen = (p) => p.evaluate(() => Boolean(document.querySelector('dialog[data-test="alter-frage"]')?.open));

const A = sql(`select id from "user" where username = 'schueler.a'`);
const LB = sql(`select id from "user" where username = 'lehrer.b'`);
const ADMIN = sql(`select id from "user" where username = 'admin'`);
const SCHALTER = ['selbst_bauen', 'schueler_upload', 'eltern_zustimmung'];
const SCHALTER_VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe || '|' || coalesce(schule_id::text, '') from funktion_schalter where schluessel = '${k}'), '')`)]));
const SPALTEN = ['tester', 'mind14', 'eltern_email', 'eltern_token_hash', 'eltern_token_bis', 'eltern_angefragt_am', 'eltern_ok_am', 'eltern_widerruf_hash'];
const NUTZER_VORHER = sql(`select ${SPALTEN.map((s) => `quote_nullable(${s})`).join(" || '§' || ")} from "user" where id = '${A}'`).split('§');
const LB_MIND14 = sql(`select coalesce(mind14::text, 'null') from "user" where id = '${LB}'`);
const EINWILLIGUNG_VORHER = sql(`select coalesce((select version from ki_einwilligung where user_id = '${A}'), '')`);
const ELTERN = 'p167.eltern@example.org';
const ELTERN2 = 'p167.eltern2@example.org';
const LK_TOKEN = 'p167LehrkraftEinladung0123456789';
const HEFT = fs.readFileSync(__dirname + '/heft.png');

function aufraeumen() {
  sql(`delete from material where besitzer_id = '${A}' and titel like 'p167-%';
    delete from klasse where name like 'p167-%';
    delete from "user" where username like 'p167.%';
    delete from einladung where notiz = 'p167';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Upload am Server (dieselbe Adresse wie das Formular): Status */
const upload = async (p, extra) => (await p.request.put(`${B}/api/material/hochladen?name=p167-heft.png&titel=p167-heft&urheberrecht=1&${extra}`, { data: HEFT, headers: { 'content-type': 'application/octet-stream' } })).status();

/** Schritt 1 des Registrierens ausfüllen und zu Schritt 2 */
async function schritt1(p, name) {
  await p.fill('#vorname', 'Pia'); await p.fill('#nachname', 'Test');
  await p.fill('#benutzername', name); await p.fill('#email', `${name}@example.org`);
  await p.fill('#passwort', 'p167passwort1');
  await p.click('#weiter');
  await p.locator('[data-schritt="2"]').waitFor({ state: 'visible', timeout: 8000 });
}

(async () => {
  aufraeumen();
  const klassenCode = sql(`select code from klasse where code is not null and demo_welt is null order by id limit 1`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    sql(`insert into funktion_schalter (schluessel, stufe) values ('selbst_bauen', 'alle'), ('schueler_upload', 'alle'), ('eltern_zustimmung', 'tester')
      on conflict (schluessel) do update set stufe = excluded.stufe, schule_id = null`);

    console.log('1 Registrieren: Frage ist Pflicht');
    const r = await neu(b);
    seiten.push(r);
    await r.goto(B + '/registrieren');
    await schritt1(r, 'p167.ja');
    if (klassenCode) await r.fill('#klassenCode', klassenCode);
    const frage = r.locator('[data-test="reg-alter"]');
    // Erklärung steht aufgeklappt unter „Warum fragen wir?“
    await r.evaluate(() => document.querySelectorAll('[data-test="reg-alter"] details').forEach((d) => (d.open = true)));
    const frageText = await text(frage);
    pruef(frageText.includes('Bist du mindestens 14 Jahre alt?') && frageText.includes('fast überall KI') && !/optional|für Schüler/.test(frageText), `Frage mit Erklärung, nicht „optional“ („${frageText.slice(0, 120)}“)`);
    pruef((await r.locator('input[name=mind14][required]').count()) === 2, 'Ja/Nein sind Pflichtfelder im Browser');
    await r.locator('input[name=hinweisGelesen]').check();
    await shot(r, 'registrieren', true);
    // Browser-Prüfung umgehen: der Server lehnt trotzdem ab
    await r.evaluate(() => document.querySelectorAll('input[name=mind14]').forEach((e) => e.removeAttribute('required')));
    await r.getByRole('button', { name: /Account anlegen/ }).click();
    const fehler1 = r.locator('[data-schritt="2"] .meldung.fehler');
    await fehler1.waitFor({ timeout: 15000 }).catch(() => {});
    pruef(/ob du mindestens 14|Frage zu deinem Alter/.test(await text(fehler1)), `ohne Antwort: Fehler im Schritt 2 (Browser oder Server) („${await text(fehler1)}“)`);
    pruef(sql(`select count(*) from "user" where username = 'p167.ja'`) === '0', 'kein Konto angelegt');
    await r.locator('input[name=mind14][value=ja]').check();
    await r.getByRole('button', { name: /Account anlegen/ }).click();
    await r.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    pruef(sql(`select coalesce(mind14::text, 'null') from "user" where username = 'p167.ja'`) === 'true', '„Ja“ → mind14 = true');
    await r.click('#spaeter');
    await r.waitForURL((u) => !u.pathname.startsWith('/registrieren'), { timeout: 15000 });
    await r.waitForTimeout(800);
    pruef((await fenster(r).count()) === 0, 'neues Konto mit Antwort: kein Fenster');
    await r.context().close();

    console.log('2 Registrieren mit „Nein“ und E-Mail der Eltern');
    const n = await neu(b);
    seiten.push(n);
    await n.goto(B + '/registrieren');
    await schritt1(n, 'p167.nein');
    if (klassenCode) await n.fill('#klassenCode', klassenCode);
    await n.locator('input[name=mind14][value=nein]').check();
    await n.locator('#elternEmail').waitFor({ timeout: 4000 });
    pruef((await text(n.locator('label[for=elternEmail]'))).includes('optional'), 'E-Mail der Eltern bleibt optional');
    await n.fill('#elternEmail', ELTERN);
    await n.locator('input[name=hinweisGelesen]').check();
    const mv = mails().length;
    await n.getByRole('button', { name: /Account anlegen/ }).click();
    await n.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    const [m14, el, angefragt] = sql(`select coalesce(mind14::text, 'null'), coalesce(eltern_email, ''), coalesce(eltern_angefragt_am::text, '') from "user" where username = 'p167.nein'`).split('|');
    pruef(m14 === 'false' && el === ELTERN && angefragt !== '', `mind14 = ${m14}, Eltern-Adresse ${el}, angefragt`);
    const mail = await mailAn(ELTERN, mv);
    pruef(Boolean(mail) && /eltern\/bestaetigen\?token=/.test(mail.msg), 'Mail an die Eltern mit Zustimmungs-Link (Schalter für die Person aus)');
    await n.context().close();

    console.log('3 Einladungslink als Lehrkraft: keine Frage');
    const hash = crypto.createHash('sha256').update(LK_TOKEN, 'utf8').digest('hex');
    sql(`insert into einladung (token, token_hash, rolle, notiz, max_nutzungen, gueltig_bis, erstellt_von) values ('x', '${hash}', 'lehrkraft', 'p167', 1, now() + interval '1 day', '${ADMIN}')`);
    const lk = await neu(b);
    seiten.push(lk);
    await lk.goto(B + '/einladung/' + LK_TOKEN);
    await schritt1(lk, 'p167.lena');
    pruef((await lk.locator('[data-test="reg-alter"]').count()) === 0 && (await lk.locator('input[name=mind14]').count()) === 0, 'Lehrkraft-Einladung: keine Altersfrage');
    await lk.locator('input[name=hinweisGelesen]').check();
    await lk.getByRole('button', { name: /Account anlegen/ }).click();
    await lk.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    pruef(sql(`select role || '|' || coalesce(mind14::text, 'null') from "user" where username = 'p167.lena'`) === 'lehrkraft|null', 'Konto als Lehrkraft, ohne Altersangabe');
    await lk.click('#spaeter');
    await lk.waitForURL((u) => !u.pathname.startsWith('/registrieren'), { timeout: 15000 });
    await lk.waitForTimeout(800);
    pruef((await fenster(lk).count()) === 0, 'Lehrkraft: kein Fenster');
    await lk.context().close();

    console.log('4 Älteres Konto ohne Antwort: Fenster nach dem Anmelden, „Ja“');
    sql(`update "user" set tester = false, mind14 = null, eltern_ok_am = null, eltern_email = null, eltern_token_hash = null, eltern_token_bis = null, eltern_angefragt_am = null where id = '${A}'`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(a);
    await fenster(a).waitFor({ timeout: 10000 });
    pruef(await offen(a), 'Fenster ist offen (Modal)');
    const ft = await text(fenster(a));
    pruef(ft.includes('mindestens 14') && ft.includes('fast überall KI') && (await a.locator('#alterfrage-ja').count()) === 1 && (await a.locator('#alterfrage-nein').count()) === 1, `Frage, kurze Erklärung, Ja/Nein („${ft.slice(0, 100)}“)`);
    pruef((await fenster(a).locator('#alterfrage-spaeter').count()) === 0, 'vor der Antwort kein „Später“/Schließen');
    await shot(a, 'fenster');
    await a.keyboard.press('Escape');
    await a.waitForTimeout(400);
    await a.keyboard.press('Escape');
    await a.waitForTimeout(400);
    pruef(await offen(a), 'Escape schließt nicht');
    for (const u of ['/datenschutz', '/impressum', '/nutzungsbedingungen']) {
      await a.goto(B + u);
      await a.waitForTimeout(500);
      pruef((await fenster(a).count()) === 0, `${u}: kein Fenster`);
    }
    await a.goto(B + '/uebungen');
    await fenster(a).waitFor({ timeout: 10000 });
    pruef(await offen(a), 'zurück in der App: Fenster wieder da');
    await a.click('#alterfrage-ja');
    await fenster(a).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    pruef((await fenster(a).count()) === 0, '„Ja“ → Fenster zu');
    pruef(sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`) === 'true', 'mind14 = true gespeichert');
    await a.reload();
    await a.waitForTimeout(800);
    pruef((await fenster(a).count()) === 0, 'nach Neuladen: kein Fenster mehr');

    console.log('5 „Nein“ → Eltern-Schritt, „Später“');
    sql(`update "user" set mind14 = null where id = '${A}'`);
    await a.goto(B + '/uebungen');
    await fenster(a).waitFor({ timeout: 10000 });
    await a.click('#alterfrage-nein');
    await fenster(a).locator('[data-schritt="eltern"], [data-eltern]').first().waitFor({ timeout: 10000 });
    await a.waitForFunction(() => document.querySelector('dialog[data-test="alter-frage"]')?.dataset.schritt === 'eltern', null, { timeout: 10000 });
    pruef(sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`) === 'false', 'mind14 = false gespeichert');
    pruef((await fenster(a).locator('#eltern-email').count()) === 1 && (await fenster(a).locator('#alterfrage-ja').count()) === 0, 'Eltern-Schritt: Adresse eintragen, kein „Ja“ mehr');
    pruef((await fenster(a).locator('#alterfrage-spaeter').count()) === 1, 'Knopf „Später“');
    await fenster(a).locator('#eltern-email').fill(ELTERN2);
    const mv2 = mails().length;
    await fenster(a).locator('#eltern-senden').click();
    await fenster(a).locator('.meldung').first().waitFor({ timeout: 10000 });
    pruef((await text(fenster(a).locator('.meldung'))).includes('unterwegs'), `Meldung: ${await text(fenster(a).locator('.meldung'))}`);
    pruef(Boolean(await mailAn(ELTERN2, mv2)), 'Mail an die Eltern aus dem Fenster');
    await shot(a, 'fenster-eltern');
    await a.click('#alterfrage-spaeter');
    await fenster(a).waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    pruef((await fenster(a).count()) === 0, '„Später“ schließt');
    await a.reload();
    await a.waitForTimeout(800);
    pruef((await fenster(a).count()) === 0, 'mind14 = false: kein Fenster mehr (Eltern-Weg im Konto)');

    console.log('6 Handy 390 px und dunkel');
    sql(`update "user" set mind14 = null, eltern_email = null, eltern_token_hash = null, eltern_token_bis = null, eltern_angefragt_am = null where id = '${A}'`);
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
    seiten.push(h);
    await fenster(h).waitFor({ timeout: 10000 });
    const box = await fenster(h).boundingBox();
    pruef(box && box.x >= 0 && box.x + box.width <= 390 && box.height <= 844, `Fenster passt aufs Handy (${box && Math.round(box.width)}×${box && Math.round(box.height)})`);
    pruef(await ohneQuerScrollen(h), 'Handy: kein seitliches Scrollen');
    await shot(h, 'fenster-handy');
    await h.click('#alterfrage-nein');
    await h.waitForFunction(() => document.querySelector('dialog[data-test="alter-frage"]')?.dataset.schritt === 'eltern', null, { timeout: 10000 });
    const box2 = await fenster(h).boundingBox();
    pruef(box2 && box2.x + box2.width <= 390, 'Eltern-Schritt passt aufs Handy');
    await shot(h, 'fenster-handy-eltern');
    sql(`update "user" set mind14 = null where id = '${A}'`);
    const d = await login(b, 'schueler.a', 'schueler.apass1', { dunkel: true });
    seiten.push(d);
    await fenster(d).waitFor({ timeout: 10000 });
    const farben = await fenster(d).evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.color]; });
    const hell = (c) => { const z = (c.match(/[\d.]+/g) || []).map(Number); return (z[0] + z[1] + z[2]) / 3; };
    pruef(hell(farben[0]) < 90 && hell(farben[1]) > 160, `dunkel: dunkler Grund, heller Text (${farben.join(' / ')})`);
    await shot(d, 'fenster-dunkel');

    console.log('7 Hochladen ohne Antwort: Server sperrt, Seite zeigt die Sperre');
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p167-Lerngruppe', '2026/27', 'P167-TSTG', 'gruppe', '${A}') returning id`).split('\n')[0]);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${LB}', 'gruppen_admin')`);
    // die Schalter-Stufen merkt sich der Server bis zu 30 s – so lange warten, bis die Seite da ist
    const sperre = d.locator('[data-test="upload-gesperrt"]');
    for (let i = 0; i < 12 && !(await sperre.count()); i++) { await d.goto(B + '/hochladen'); if (!(await sperre.count())) await d.waitForTimeout(3000); }
    await sperre.waitFor({ timeout: 10000 });
    pruef((await upload(d, 'selbst=1')) === 403 && (await upload(d, `gruppe=${G}`)) === 403, 'mind14 = null: Upload am Server abgelehnt (403)');
    pruef((await text(sperre)).includes('ab 14') && (await sperre.locator('a[href="/konto/daten#eltern"]').count()) === 1, `Sperre mit Link ins Konto („${(await text(sperre)).slice(0, 80)}…“)`);
    pruef((await d.locator('[data-test="alter-fenster"]').count()) === 0, 'kein altes Fenster auf der Upload-Seite');
    sql(`update "user" set mind14 = true where id = '${A}'`);
    pruef((await upload(d, 'selbst=1')) === 200, 'mind14 = true: Upload erlaubt');

    console.log('8 Lehrkraft: nie ein Fenster');
    sql(`update "user" set mind14 = null where id = '${LB}'`);
    const l = await login(b, 'lehrer.b', 'lehrer.bpass1');
    seiten.push(l);
    await l.waitForTimeout(800);
    pruef((await fenster(l).count()) === 0, 'Lehrkraft (mind14 null): kein Fenster');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    aufraeumen();
    sql(`update "user" set ${SPALTEN.map((s, i) => `${s} = ${NUTZER_VORHER[i] === 'NULL' ? 'null' : NUTZER_VORHER[i]}`).join(', ')} where id = '${A}'`);
    sql(`update "user" set mind14 = ${LB_MIND14} where id = '${LB}'`);
    if (EINWILLIGUNG_VORHER) sql(`update ki_einwilligung set version = '${EINWILLIGUNG_VORHER}' where user_id = '${A}'`);
    else sql(`delete from ki_einwilligung where user_id = '${A}'`);
    for (const k of SCHALTER) {
      const v = SCHALTER_VORHER[k];
      if (!v) sql(`delete from funktion_schalter where schluessel = '${k}'`);
      else { const [stufe, schule] = v.split('|'); sql(`update funktion_schalter set stufe = '${stufe}', schule_id = ${schule || 'null'} where schluessel = '${k}'`); }
    }
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
