// Kinderschutz bei Lehrkräften (Audit K3/SEC-02, Rechts-Check 5.4/5.5; lib/nutzer-suche.ts lehrkraftUmfeldSql,
// lib/kurse.ts klassenDerLehrkraftSql, lib/klassen.ts schuelerAnlegen, lib/einladungen.ts, app/unterricht/aktionen.ts):
// - Lehrkraft (lehrer.b) mit eigener Klasse „P157 Klasse“ sucht eine Schülerin außerhalb ihrer Klassen/Kurse und ohne
//   gemeinsame bestätigte Schule → niemand gefunden
// - Beide an derselben Schule, die Lehrkraft dort BESTÄTIGT → gefunden; nur selbst angegeben (nicht bestätigt) → nicht
// - Bestehendes Konto eintragen („Mehrere auf einmal“) → NICHT in der Klasse, Einladung (1 Nutzung) per Mail;
//   die Schülerin öffnet den Link und nimmt an → erst dann in der Klasse
// - Neues Schülerkonto anlegen geht weiter (gleich in der Klasse)
// - Einladungen-Seite der Lehrkraft: keine Rolle „Lehrkraft“; ein alter Lehrkraft-Code einer Lehrkraft gilt nicht mehr
//   (Rolle bleibt Schüler), ein Lehrkraft-Code des Admins schon
// - Klasse „9a“ (gehört anderen) anlegen → abgelehnt, keine Mitgliedschaft; „Kurs anlegen“ bietet fremde Klassen nicht an
// Am Ende: alles Angelegte wieder gelöscht.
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

const KLASSE = 'P157 Klasse';
const KCODE = 'P157KLAS1';
const SCHULE = 'p157-schule';
const NEU = 'p157.neu@example.org';
const LB = `(select id from "user" where username = 'lehrer.b')`;
const SA = `(select id from "user" where username = 'schueler.a')`;
const KID = `(select id from klasse where code = '${KCODE}')`;
const SID = `(select id from schule where slug = '${SCHULE}')`;

async function neu(b, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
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
  await p.waitForURL(B + '/', { timeout: 15000 });
  return p;
}

function aufraeumen() {
  sql(`delete from einladung where klasse_id = ${KID} or code in ('P157LKALT', 'P157LKADM')`);
  sql(`delete from klasse where code = '${KCODE}'`);
  sql(`delete from schule where slug = '${SCHULE}'`);
  sql(`delete from "user" where email = '${NEU}'`);
  sql(`update "user" set role = 'mitglied' where username = 'schueler.a'`);
  sql(`delete from rate_limit; delete from login_fehlversuch`);
}

/** Sucht in der eigenen Klasse nach Schüler:innen und gibt den Text der Trefferliste zurück */
async function suchen(p, q) {
  await p.goto(B + '/unterricht/' + sql(`select id from klasse where code = '${KCODE}'`));
  const f = p.locator('input[aria-label^="Schüler suchen"]');
  await f.fill(q);
  await p.waitForSelector('.nutzer-treffer', { timeout: 8000 }).catch(() => {});
  await warte(900);
  return (await p.locator('.nutzer-treffer').count()) ? text(p, '.nutzer-treffer') : '';
}

(async () => {
  aufraeumen();
  // Eigene Klasse für lehrer.b (nur sie/er ist Lehrkraft dort)
  sql(`insert into klasse (name, code) values ('${KLASSE}', '${KCODE}')`);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${KID}, ${LB}, 'lehrkraft')`);
  // Ist schueler.a schon im Umfeld von lehrer.b (gemeinsame Klasse oder bestätigte Schule)? Dann taugt sie nicht als „fremd“.
  const umfeld = sql(`select count(*) from klassen_mitglied um where um.user_id = ${SA} and um.klasse_id in (
      select km.klasse_id from klassen_mitglied km where km.user_id = ${LB} and km.rolle = 'lehrkraft'
      union select kk.klasse_id from kurs_klasse kk join kurs_lehrkraft kl on kl.kurs_id = kk.kurs_id where kl.user_id = ${LB})`);
  const schuleGemeinsam = sql(`select count(*) from schul_mitglied us join schul_mitglied ls on ls.schule_id = us.schule_id
      where us.user_id = ${SA} and ls.user_id = ${LB} and ls.rolle in ('lehrkraft','schul_admin') and ls.bestaetigt_am is not null`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');

    console.log('1 Suche nur im eigenen Umfeld');
    if (umfeld === '0' && schuleGemeinsam === '0') {
      let t = await suchen(lb, 'albrecht');
      pruef(!t.includes('Anna'), 'Schülerin außerhalb der eigenen Klassen/Kurse und Schule: nicht gefunden');
      sql(`insert into schule (slug, name) values ('${SCHULE}', 'P157 Schule')`);
      sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${SID}, ${SA}, 'schueler'), (${SID}, ${LB}, 'lehrkraft')`);
      t = await suchen(lb, 'albrecht');
      pruef(!t.includes('Anna'), 'gleiche Schule, Lehrkraft dort aber nicht bestätigt: nicht gefunden');
      sql(`update schul_mitglied set bestaetigt_am = now() where schule_id = ${SID} and user_id = ${LB}`);
      t = await suchen(lb, 'albrecht');
      pruef(t.includes('Anna'), 'gleiche Schule, Lehrkraft bestätigt: gefunden');
      pruef(!t.includes('@'), 'Treffer ohne E-Mail-Adresse');
      sql(`delete from schule where slug = '${SCHULE}'`);
    } else {
      console.log('  (schueler.a ist schon im Umfeld von lehrer.b – Suche nicht prüfbar)');
    }

    console.log('2 Bestehendes Konto: nur mit Zustimmung in die Klasse');
    let vorher = mails().length;
    await lb.goto(B + '/unterricht/' + sql(`select id from klasse where code = '${KCODE}'`));
    await lb.locator('summary', { hasText: 'Mehrere auf einmal' }).click();
    await lb.fill('textarea[aria-label="Mehrere Schüler"]', 'schueler.a');
    await lb.getByRole('button', { name: 'Alle anlegen' }).click();
    // auf die Meldung der Aktion warten – „schon ein Konto“ steht auch im Hilfetext unter der Suche
    await lb.waitForSelector('.meldung:has-text("schon ein Konto")', { timeout: 8000 }).catch(() => {});
    pruef((await lb.locator('.meldung', { hasText: 'schon ein Konto' }).count()) > 0, 'Meldung: hat schon ein Konto');
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id = ${KID} and user_id = ${SA}`) === '0', 'NICHT ohne Zustimmung in der Klasse');
    pruef(sql(`select count(*) from einladung where klasse_id = ${KID} and rolle = 'mitglied' and max_nutzungen = 1`) === '1', 'Einladung für diese Klasse (1 Nutzung)');
    await warte(2500);
    const mail = mails().slice(vorher).find((m) => m.msg.includes('/einladung/'));
    const link = mail && (mail.msg.match(/https?:\/\/[^\s"<>]*\/einladung\/[A-Za-z0-9_-]+/) || [])[0];
    pruef(Boolean(link), 'Einladungslink per Mail an das Konto');
    await lb.goto(B + '/unterricht/' + sql(`select id from klasse where code = '${KCODE}'`));
    await lb.locator('summary', { hasText: 'Mehrere auf einmal' }).click();
    await lb.fill('textarea[aria-label="Mehrere Schüler"]', 'schueler.a');
    await lb.getByRole('button', { name: 'Alle anlegen' }).click(); await warte(1500);
    pruef(sql(`select count(*) from einladung where klasse_id = ${KID}`) === '1', 'nochmal: keine zweite Einladung');
    if (link) {
      const sa = await login(b, 'schueler.a', 'schueler.apass1');
      await sa.goto(B + new URL(link).pathname);
      await sa.getByRole('button', { name: 'Einladung annehmen' }).click();
      await warte(2000);
      pruef(sql(`select count(*) from klassen_mitglied where klasse_id = ${KID} and user_id = ${SA}`) === '1', 'nach dem Annehmen in der Klasse');
      fehler.push(...sa.__fehler);
      await sa.context().close();
    }

    console.log('3 Neues Schülerkonto anlegen geht weiter');
    await lb.goto(B + '/unterricht/' + sql(`select id from klasse where code = '${KCODE}'`));
    await lb.fill('input[aria-label=Vorname]', 'Paul'); await lb.fill('input[aria-label=Nachname]', 'Hundertzwei'); await lb.fill('input[aria-label=E-Mail]', NEU);
    await lb.getByRole('button', { name: 'Anlegen', exact: true }).click();
    await warte(2500);
    pruef(sql(`select count(*) from klassen_mitglied km join "user" u on u.id = km.user_id where u.email = '${NEU}' and km.klasse_id = ${KID}`) === '1', 'neues Konto gleich in der Klasse');

    console.log('4 Lehrkraft-Einladungen nur vom Admin');
    await lb.goto(B + '/unterricht/einladungen');
    const optionen = await lb.locator('#rolle option').evaluateAll((o) => o.map((x) => x.value));
    pruef(!optionen.includes('lehrkraft'), 'Lehrkraft: keine Rolle „Lehrkraft“ zur Auswahl (' + optionen.join(',') + ')');
    sql(`insert into einladung (token, token_hash, code, rolle, max_nutzungen, gueltig_bis, erstellt_von) values
      ('x', 'p157-alt-' || md5(random()::text), 'P157LKALT', 'lehrkraft', 0, now() + interval '7 days', ${LB}),
      ('x', 'p157-adm-' || md5(random()::text), 'P157LKADM', 'lehrkraft', 1, now() + interval '7 days', (select id from "user" where username = 'admin'))`);
    const sa = await login(b, 'schueler.a', 'schueler.apass1');
    await sa.goto(B + '/konto/schule');
    await sa.locator('#code input[name=code]').fill('P157LKALT');
    await sa.locator('#code').getByRole('button', { name: 'Einlösen' }).click(); await warte(1500);
    pruef(sql(`select role from "user" where username = 'schueler.a'`) === 'mitglied', 'alter Lehrkraft-Code einer Lehrkraft: gilt nicht, bleibt Schülerin');
    pruef((await text(sa, '#code')).includes('widerrufen'), 'Meldung: Code widerrufen');
    await sa.locator('#code input[name=code]').fill('P157LKADM');
    await sa.locator('#code').getByRole('button', { name: 'Einlösen' }).click(); await warte(1500);
    pruef(sql(`select role from "user" where username = 'schueler.a'`) === 'lehrkraft', 'Lehrkraft-Code des Admins gilt');
    sql(`update "user" set role = 'mitglied' where username = 'schueler.a'`);
    fehler.push(...sa.__fehler);
    await sa.context().close();

    console.log('5 Fremde Klassen: nicht übernehmen, nicht an Kurse hängen');
    const fremd = sql(`select count(*) from klassen_mitglied where klasse_id = 15 and user_id = ${LB}`);
    const schulKlasse = sql(`select count(*) from klasse k join schul_mitglied sm on sm.schule_id = k.schule_id where k.id = 15 and sm.user_id = ${LB} and sm.bestaetigt_am is not null`);
    if (fremd === '0' && schulKlasse === '0') {
      await lb.goto(B + '/unterricht');
      await lb.locator('summary', { hasText: 'Neue Klasse' }).first().click();
      await lb.fill('#name', '9a');
      await lb.getByRole('button', { name: 'Klasse anlegen' }).click(); await warte(1500);
      pruef((await text(lb)).includes('gehört aber nicht zu dir'), 'Klasse „9a“ einer anderen Lehrkraft: abgelehnt');
      pruef(sql(`select count(*) from klassen_mitglied where klasse_id = 15 and user_id = ${LB}`) === '0', 'keine Mitgliedschaft in der fremden 9a');
      await lb.goto(B + '/unterricht/kurs-neu');
      const t = await text(lb);
      pruef(t.includes(KLASSE) && !/\b9a\b/.test(t), 'Kurs anlegen: eigene Klasse da, fremde 9a nicht');
    } else {
      console.log('  (lehrer.b gehört schon zur 9a – nicht prüfbar)');
    }

    fehler.push(...lb.__fehler);
    await lb.context().close();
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
