// Kinderschutz unter 14 (rechtliche Prüfung 12/2026, lib/eltern.ts kiSperre/mind14Setzen/elternWiderrufenPerLink,
// components/Tutor.tsx, components/ElternBereich.tsx, app/eltern/widerrufen, Admin → Personen):
// 1 „unter 14“ ohne Eltern-OK, Schalter „eltern_zustimmung“ für die Person AUS (kein Tester): KI trotzdem gesperrt –
//   Tutor zeigt den Eltern-Bereich statt des Einwilligungs-Häkchens, API 403 (kiSperre = eltern); auch mit gespeicherter
//   KI-Einwilligung. Das Häkchen heißt nicht mehr „… oder meine Eltern sind einverstanden“.
// 2 Konto: „unter 14“ → „mindestens 14“ selbst nicht möglich (kein „Ändern“, Hinweis); der Admin kann es (mit Protokoll)
// 3 Eltern-Mail mit Widerrufs-Link (nur Hash in der Datenbank) → zustimmen → Tutor frei → Widerrufs-Link öffnen
//   (öffnen allein widerruft nicht) → Knopf → KI wieder gesperrt, mind14 = false, eltern_widerrufen_am, Protokoll;
//   derselbe Link danach ungültig; Datenexport enthält eltern_widerrufen_am
// Am Ende: Person p150.kind gelöscht.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map((m) => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

const NAME = 'p150.kind';
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const ELTERN = 'p150.eltern@example.org';
const UID = `(select id from "user" where username = '${NAME}')`;
const FASSUNG = '2026-12-03'; // lib/rechtliches.ts EINWILLIGUNG_FASSUNG

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  return p;
}
const tutorFragen = (p) =>
  p.evaluate(async () => {
    const a = await fetch('/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bereich: 'allgemein/alle', verlauf: [{ rolle: 'user', text: 'P150 Hallo' }] }) });
    const t = await a.text();
    let j = {};
    try { j = JSON.parse(t); } catch { /* Antwort als Strom */ }
    return { st: a.status, j };
  });
const feld = (spalte) => sql(`select coalesce(${spalte}::text, '') from "user" where username = '${NAME}'`);

function aufraeumen() {
  sql(`delete from "user" where username = '${NAME}'`);
  sql(`delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  const id = 'p150_kind-id';
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
    select '${id}', '${NAME}', '${NAME}@example.org', true, '${NAME}', '${NAME}', 'mitglied', 'Pia', 'P150', haupt_schule_id, false, false, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
  sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}', 'credential', '${id}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    const k = await login(b, NAME, PW);

    console.log('1 unter 14, Schalter für die Person aus: KI trotzdem gesperrt');
    await k.goto(B + '/tutor');
    const sperre = k.locator('.tutor-ki-sperre');
    await sperre.waitFor({ timeout: 15000 }).catch(() => {});
    pruef((await sperre.count()) === 1, 'Tutor zeigt den Eltern-Bereich (.tutor-ki-sperre)');
    pruef(!/oder meine Eltern sind einverstanden/.test(await text(k, 'body')), 'kein Häkchen „… oder meine Eltern sind einverstanden“');
    pruef((await k.locator('.tutor-eingabe textarea').count()) === 0, 'kein Eingabefeld');
    let r = await tutorFragen(k);
    pruef(r.st === 403 && r.j.kiSperre === 'eltern', `API: ${r.st} ${r.j.kiSperre}`);
    // auch mit gespeicherter KI-Einwilligung (z. B. aus der Zeit vor der Änderung) bleibt es gesperrt
    sql(`insert into ki_einwilligung (user_id, version) values ('${id}', '${FASSUNG}') on conflict (user_id) do update set version = excluded.version`);
    r = await tutorFragen(k);
    pruef(r.st === 403 && r.j.kiSperre === 'eltern', `mit KI-Einwilligung: weiter ${r.st} ${r.j.kiSperre}`);

    console.log('2 Konto: „unter 14“ → „mindestens 14“ nicht selbst; Admin kann es');
    await k.goto(B + '/konto/daten#eltern');
    await k.locator('#eltern').waitFor({ timeout: 10000 });
    pruef((await text(k, '#eltern')).includes('unter 14'), 'Bereich „Alter und Eltern“: unter 14');
    pruef((await k.locator('#alter-aendern').count()) === 0, 'kein „Ändern“');
    pruef((await k.locator('#alter-gesperrt').count()) === 1, 'Hinweis: erst nach Zustimmung der Eltern');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/nutzer?q=' + NAME);
    const freigeben = a.locator(`[data-alter-freigeben="${id}"]`);
    await freigeben.waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await freigeben.count()) === 1, 'Admin → Personen: Knopf „ist 14+“');
    await freigeben.click();
    for (let i = 0; i < 40 && feld('mind14') !== 'true'; i++) await warte(250);
    pruef(feld('mind14') === 'true', 'Admin: mind14 = true');
    pruef(sql(`select count(*) from protokoll where text like 'Admin: Altersangabe von ${NAME}%mindestens 14%' and ziel_id = ${UID}`) === '1', 'Protokoll: Admin hat die Altersangabe geändert');
    r = await tutorFragen(k);
    pruef(r.st !== 403, `danach KI frei (${r.st})`);
    fehler.push(...a.__fehler);
    await a.context().close();
    sql(`update "user" set mind14 = false where username = '${NAME}'`);

    console.log('3 Eltern-Mail mit Widerrufs-Link, zustimmen, widerrufen');
    await k.goto(B + '/konto/daten#eltern');
    await k.locator('#eltern-email').waitFor({ timeout: 10000 });
    await k.fill('#eltern-email', ELTERN);
    const mv = mails().length;
    await k.click('#eltern-senden');
    await k.locator('#eltern .meldung').waitFor({ timeout: 10000 });
    let mail = null;
    for (let i = 0; i < 40 && !mail; i++) { mail = mails().slice(mv).find((m) => m.to.includes(ELTERN)); if (!mail) await warte(250); }
    const ok1 = mail?.msg.match(/eltern\/bestaetigen\?token=([A-Za-z0-9_-]{20,})/)?.[1];
    const wid = mail?.msg.match(/eltern\/widerrufen\?token=([A-Za-z0-9_-]{20,})/)?.[1];
    pruef(Boolean(ok1) && Boolean(wid) && ok1 !== wid, 'Mail mit Zustimmungs- und eigenem Widerrufs-Link');
    const wHash = feld('eltern_widerruf_hash');
    pruef(/^[0-9a-f]{64}$/.test(wHash) && wHash !== wid, 'Widerrufs-Token nur als Hash gespeichert');

    const e = await neu(b);
    await e.goto(B + '/eltern/bestaetigen?token=' + ok1);
    await e.click('#eltern-ja');
    await e.waitForURL(/fertig=ja/, { timeout: 10000 });
    pruef(feld('eltern_ok_am') !== '', 'Eltern haben zugestimmt');
    r = await tutorFragen(k);
    pruef(r.st !== 403, `Tutor frei nach Zustimmung (${r.st})`);

    await e.goto(B + '/eltern/widerrufen?token=' + wid);
    pruef(e.url().includes('/eltern/widerrufen'), 'Widerrufs-Seite ohne Login erreichbar');
    pruef((await e.locator('[data-eltern-widerruf="frage"]').count()) === 1 && (await e.locator('#eltern-widerrufen').count()) === 1, 'Erklärung und Knopf „Zustimmung widerrufen“');
    pruef(feld('eltern_ok_am') !== '', 'Öffnen allein widerruft nicht');
    await e.click('#eltern-widerrufen');
    await e.waitForURL(/fertig=ja/, { timeout: 10000 });
    pruef((await e.locator('[data-eltern-widerruf="ja"]').count()) === 1, 'Bestätigung: widerrufen');
    pruef(feld('eltern_ok_am') === '' && feld('mind14') === 'false' && feld('eltern_widerrufen_am') !== '' && feld('eltern_widerruf_hash') === '', 'eltern_ok_am weg, mind14 = false, eltern_widerrufen_am gesetzt, Hash weg');
    pruef(sql(`select count(*) from protokoll where text like 'Eltern von ${NAME} haben die Zustimmung zur KI-Nutzung widerrufen%' and ziel_id = ${UID}`) === '1', 'Protokoll: Eltern haben widerrufen');
    r = await tutorFragen(k);
    pruef(r.st === 403 && r.j.kiSperre === 'eltern', `KI wieder gesperrt (${r.st} ${r.j.kiSperre})`);
    await e.goto(B + '/eltern/widerrufen?token=' + wid);
    pruef((await e.locator('[data-eltern-widerruf="ungueltig"]').count()) === 1, 'derselbe Link danach ungültig');
    await e.goto(B + '/eltern/bestaetigen?token=' + ok1);
    pruef((await text(e)).includes('Link ungültig'), 'Zustimmungs-Link danach ungültig');
    fehler.push(...e.__fehler);
    await e.context().close();

    console.log('4 Datenexport enthält den Widerruf');
    const exp = await k.evaluate(async () => (await fetch('/api/konto/daten')).text().catch(() => ''));
    pruef(/elternWiderrufenAm/.test(exp), 'meine Daten: elternWiderrufenAm');

    fehler.push(...k.__fehler);
    await k.context().close();
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
