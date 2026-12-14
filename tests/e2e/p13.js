const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map(m => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
async function neu(b, opt = {}) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw, ziel = B + '/') { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(ziel, { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const C = "(select id from \"user\" where username='schueler.c')";

(async () => {
  sql(`delete from rate_limit; delete from einladung where code is not null; delete from klassen_mitglied where klasse_id=15 and user_id in (${C}, (select id from "user" where username='lehrer.b')); update "user" set role='mitglied' where username='schueler.c'; update "user" set role='lehrkraft', vorname='', nachname='' where username='lehrer.b'`);
  sql(`delete from "user" where email in ('mia.neu@x.at','max@x.at','tom@x.at')`);
  sql(`delete from kurs_lehrkraft where kurs_id=2 and user_id=(select id from "user" where username='lehrer.b')`);
  const b = await chromium.launch();
  const a = await login(b, 'admin', 'testtest1234');

  console.log('1 Zugangscodes anlegen');
  await a.goto(B + '/admin/einladungen');
  await a.selectOption('#rolle', 'mitglied');
  await a.selectOption('#klasseId', { label: '9a' });
  await a.selectOption('#maxNutzungen', '0');
  await a.fill('#code', 'mathe-9a');
  await a.getByRole('button', { name: 'Einladung erstellen' }).click();
  await a.waitForSelector('form.panel >> text=MATHE9A', { timeout: 8000 }).catch(() => {});
  pruef((await text(a, 'form.panel')).includes('MATHE9A'), 'eigener Code MATHE9A erstellt (großgeschrieben)');
  await a.reload();
  await a.selectOption('#rolle', 'mitglied');
  await a.fill('#code', 'mathe9a');
  await a.getByRole('button', { name: 'Einladung erstellen' }).click(); await a.waitForTimeout(1200);
  pruef((await text(a, 'form.panel')).includes('gibt es schon'), 'doppelter Code abgelehnt');
  await a.reload();
  await a.fill('#code', 'abc');
  await a.getByRole('button', { name: 'Einladung erstellen' }).click(); await a.waitForTimeout(1200);
  pruef((await text(a, 'form.panel')).includes('mindestens 6'), 'zu kurzer Code abgelehnt');
  await a.reload();
  await a.selectOption('#rolle', 'lehrkraft');
  await a.getByRole('button', { name: 'Einladung erstellen' }).click();
  await a.waitForSelector('text=Code:', { timeout: 8000 });
  const lkCode = (await a.locator('code.code-gross-klein').innerText()).trim();
  pruef(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(lkCode), 'Lehrkraft-Code automatisch: ' + lkCode);
  await a.reload();
  pruef((await text(a)).includes('MATHE9A') && (await text(a)).includes(lkCode), 'Codes stehen in der Liste');

  console.log('2 Registrieren mit Code → sofort in der 9a');
  const r = await neu(b);
  await r.goto(B + '/registrieren');
  await r.fill('#vorname', 'Mia'); await r.fill('#nachname', 'Neumann');
  await r.fill('#benutzername', 'mia.neu'); await r.fill('#email', 'mia.neu@x.at');
  await r.fill('#passwort', 'miapasswort1');
  pruef(await r.locator('#passwort2').count() === 0, 'kein „Passwort wiederholen“ mehr');
  await r.locator('.reg-frei').waitFor({ timeout: 5000 }).catch(() => {});
  pruef((await text(r, 'label[for=benutzername]')).includes('frei'), 'Benutzername beim Tippen geprüft: „✓ frei“');
  await r.click('#weiter');
  await r.locator('#klassenCode').waitFor({ state: 'visible', timeout: 5000 });
  pruef((await text(r, 'h1')) === 'Schule und Klasse' && !(await r.locator('#vorname').isVisible()), 'Schritt 2: Schule und Klasse (Schritt 1 ausgeblendet)');
  await r.fill('#klassenCode', 'Mathe 9a');
  await r.locator('input[name=mind14][value=ja]').check(); await r.locator('input[name=hinweisGelesen]').check();
  const mv = mails().length;
  await r.getByRole('button', { name: /Account anlegen/ }).click();
  await r.waitForURL(/\/registrieren\/bestaetigen\?weiter=%2Fabgaben$/, { timeout: 15000 });
  pruef((await text(r)).includes('mia.neu@x.at'), 'Schritt 3: „Gesendet an“ mit der eigenen Adresse');
  // Willkommens-Mail mit dem 6-stelligen Code (und dem Link als zweitem Weg)
  let willkommen = null;
  for (let i = 0; i < 20 && !willkommen; i++) { willkommen = mails().slice(mv).find(m => m.to.includes('mia.neu@x.at') && m.msg.includes('Willkommen')); if (!willkommen) await r.waitForTimeout(300); }
  const mcode = willkommen?.msg.match(/-Code: (\d{6})/)?.[1];
  pruef(!!mcode && willkommen.msg.includes('email-bestaetigen?token='), 'Willkommens-Mail mit Code und Bestätigungs-Link');
  pruef(sql("select email_verified from \"user\" where username='mia.neu'") === 'f', 'noch nicht bestätigt');
  // 6 Ziffern = gleich abgeschickt (CodeEingabe onVoll)
  await r.locator('#code').fill(mcode === '000000' ? '111111' : '000000');
  await r.locator('.meldung.fehler').waitFor({ timeout: 8000 }).catch(() => {});
  pruef((await text(r)).includes('Der Code stimmt nicht') && (await r.locator('.code-eingabe.falsch').count()) === 1, 'falscher Code: „Der Code stimmt nicht.“, Kästchen rot');
  await r.locator('#code').fill(mcode || '');
  await r.waitForURL(/\/abgaben$/, { timeout: 15000 });
  pruef(sql("select email_verified from \"user\" where username='mia.neu'") === 't', 'Code aus der Mail: E-Mail bestätigt, weiter zu /abgaben');
  pruef(sql("select k.name from klassen_mitglied km join klasse k on k.id=km.klasse_id join \"user\" u on u.id=km.user_id where u.username='mia.neu'") === '9a', 'Mia ist sofort in der 9a');
  pruef(sql("select vorname||' '||nachname||' '||role from \"user\" where username='mia.neu'") === 'Mia Neumann mitglied', 'Name gespeichert, Rolle Schüler');
  pruef(Number(sql("select nummer from \"user\" where username='mia.neu'")) > 1005, 'eigene Nummer vergeben');
  pruef(sql("select nutzungen from einladung where code='MATHE9A'") === '1', 'Nutzung gezählt');

  console.log('3 Code einlösen → sofort Lehrkraft');
  const c = await login(b, 'schueler.c', 'schueler.cpass1');
  await c.goto(B + '/konto/schule');
  await c.locator('#code input[name=code]').fill('falsch12');
  await c.locator('#code').getByRole('button', { name: 'Einlösen' }).click(); await c.waitForTimeout(1200);
  pruef((await text(c, '#code')).includes('gibt es nicht'), 'falscher Code: Fehlermeldung');
  await c.locator('#code input[name=code]').fill(lkCode.toLowerCase());
  await c.locator('#code').getByRole('button', { name: 'Einlösen' }).click();
  await c.waitForSelector('text=Du bist jetzt Lehrkraft', { timeout: 8000 });
  pruef(sql("select role from \"user\" where username='schueler.c'") === 'lehrkraft', 'Carla ist jetzt Lehrkraft');
  await c.goto(B + '/');
  pruef((await text(c, '.kopf-nav')).includes('Unterricht'), 'Leiste zeigt sofort „Unterricht“');
  const d = await login(b, 'schueler.a', 'schueler.apass1');
  await d.goto(B + '/abgaben');
  await d.locator('input[name=code]').fill(lkCode);
  await d.getByRole('button', { name: 'Einlösen' }).click(); await d.waitForTimeout(1200);
  pruef((await text(d)).includes('aufgebraucht') && sql("select role from \"user\" where username='schueler.a'") === 'mitglied', 'Code für 1 Person: zweites Mal aufgebraucht');
  await d.locator('input[name=code]').fill('MATHE9A');
  await d.getByRole('button', { name: 'Einlösen' }).click(); await d.waitForTimeout(1200);
  pruef((await text(d)).includes('schon in der Klasse 9a'), 'schon drin: kein Verbrauch');
  pruef(sql("select nutzungen from einladung where code='MATHE9A'") === '1', 'Nutzung nicht doppelt gezählt');
  sql("update \"user\" set role='mitglied' where username='schueler.c'");

  console.log('4 Name nachtragen (ältere Accounts)');
  const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');
  pruef((await text(lb)).includes('Wie heißt du?') && (await text(lb)).includes('#'), 'ohne Namen: Abfrage mit Nummer');
  await lb.fill('input[aria-label=Vorname]', 'Bernd'); await lb.fill('input[aria-label=Nachname]', 'Berger');
  await lb.getByRole('button', { name: 'Speichern' }).click();
  await lb.waitForSelector('text=Wie heißt du?', { state: 'detached', timeout: 8000 });
  pruef(sql("select vorname||' '||nachname from \"user\" where username='lehrer.b'") === 'Bernd Berger', 'Name gespeichert, weiter zur Seite');

  console.log('5 Suchen statt eintippen (Klasse)');
  await a.goto(B + '/unterricht/15');
  const such = a.locator('input[aria-label^="Schüler suchen"]');
  await such.fill('carla');
  await a.waitForSelector('.nutzer-treffer li[role=option]', { timeout: 8000 });
  let t = await text(a, '.nutzer-treffer');
  pruef(t.includes('Carla Clever') && /#\d+/.test(t) && t.includes('8c'), 'Treffer mit Name, Nummer und Klasse: ' + t.slice(0, 80));
  await such.fill('anna');
  await a.waitForTimeout(700);
  pruef(!(await text(a, '.nutzer-treffer')).includes('Anna Albrecht'), 'wer schon in der Klasse ist, wird nicht angeboten');
  const nr = sql("select nummer from \"user\" where username='schueler.c'");
  await such.fill('#' + nr);
  await a.waitForTimeout(700);
  pruef((await text(a, '.nutzer-treffer')).includes('Carla Clever'), 'Suche nach #Nummer');
  await such.press('Enter');
  await a.waitForSelector('.meldung:has-text("schon ein Konto")', { timeout: 8000 }); // nicht der Hilfetext unter der Suche
  pruef(sql(`select count(*) from klassen_mitglied where klasse_id=15 and user_id=${C}`) === '0' && sql(`select count(*) from einladung where klasse_id=15 and notiz='Einladung an @schueler.c'`) === '1', 'Enter lädt den markierten Treffer ein (erst nach dem Annehmen in der Klasse)');
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (15, ${C}, 'schueler'); delete from einladung where klasse_id=15 and notiz='Einladung an @schueler.c'`); // wie nach dem Annehmen
  await a.reload();
  await a.waitForFunction((n) => document.querySelector('main')?.innerText.includes('#' + n), nr, { timeout: 8000 }).catch(() => {});
  t = await text(a);
  pruef(t.includes('Carla Clever') && t.includes('#' + nr), 'Schülerliste zeigt Name und Nummer');

  console.log('6 Neu anlegen mit Vor- und Nachname');
  const vorher = mails().length;
  await a.fill('input[aria-label=Vorname]', 'Max'); await a.fill('input[aria-label=Nachname]', 'Müßig'); await a.fill('input[aria-label=E-Mail]', 'max@x.at');
  await a.getByRole('button', { name: 'Anlegen', exact: true }).click();
  await a.waitForTimeout(2500);
  pruef(sql("select username||' '||vorname||' '||nachname from \"user\" where email='max@x.at'") === 'max.mussig Max Müßig', 'Account mit Namen, Benutzername aus dem Namen');
  pruef(mails().slice(vorher).some(m => m.to.includes('max@x.at')), 'Mail an den neuen Schüler');
  await a.locator('summary', { hasText: 'Mehrere auf einmal' }).click();
  await a.fill('textarea[aria-label="Mehrere Schüler"]', 'Tom Taler tom@x.at\nnurname@x.at');
  await a.getByRole('button', { name: 'Alle anlegen' }).click();
  await a.waitForTimeout(2500);
  pruef(sql("select vorname from \"user\" where email='tom@x.at'") === 'Tom', 'mehrere: Zeile mit Namen angelegt');
  pruef((await text(a)).includes('bitte Vorname, Nachname und E-Mail'), 'mehrere: Zeile ohne Namen abgelehnt');

  console.log('7 Lehrkraft suchen (Klasse und Kurs)');
  const lks = a.locator('input[aria-label^="Lehrkraft suchen"]').first();
  await lks.fill('bernd');
  await a.waitForSelector('.nutzer-treffer li[role=option]', { timeout: 8000 });
  pruef((await text(a, '.nutzer-treffer')).includes('Bernd Berger'), 'Lehrkraft gefunden');
  await lks.fill('anna'); await a.waitForSelector('.nutzer-treffer >> text=Niemand gefunden', { timeout: 8000 }).catch(() => {});
  pruef((await text(a, '.nutzer-treffer')).includes('Niemand gefunden'), 'Schüler werden bei Lehrkräften nicht angeboten');
  await lks.fill('berger'); await a.waitForSelector('.nutzer-treffer li >> text=Bernd Berger');
  await a.locator('.nutzer-treffer li', { hasText: 'Bernd Berger' }).click();
  await a.waitForTimeout(1500);
  pruef(sql("select rolle from klassen_mitglied where klasse_id=15 and user_id=(select id from \"user\" where username='lehrer.b')") === 'lehrkraft', 'Klick nimmt die Lehrkraft dazu');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/kurs/2');
  const kl = l.locator('input[aria-label^="Lehrkraft suchen"]');
  await kl.fill('bernd');
  await l.waitForSelector('.nutzer-treffer li >> text=Bernd Berger', { timeout: 8000 });
  await l.locator('.nutzer-treffer li', { hasText: 'Bernd Berger' }).click();
  await l.waitForTimeout(1500);
  pruef(sql("select count(*) from kurs_lehrkraft where kurs_id=2 and user_id=(select id from \"user\" where username='lehrer.b')") === '1', 'Kurs: Lehrkraft per Suche dazugenommen');
  // Lehrkräfte sehen in der Suche keine E-Mail-Adressen
  await l.goto(B + '/unterricht/15').catch(() => {});
  const lehrerinKlasse = sql("select count(*) from klassen_mitglied where klasse_id=16 and user_id=(select id from \"user\" where username='lehrerin')");
  if (lehrerinKlasse === '0') sql("insert into klassen_mitglied (klasse_id, user_id, rolle) values (16, (select id from \"user\" where username='lehrerin'), 'lehrkraft')");
  // Suche nur im eigenen Umfeld (Audit K3/SEC-02): max (9a) ist erst zu finden, wenn die Lehrerin auch die 9a unterrichtet
  const lehrerin9a = sql("select count(*) from klassen_mitglied where klasse_id=15 and user_id=(select id from \"user\" where username='lehrerin')");
  if (lehrerin9a === '0') sql("insert into klassen_mitglied (klasse_id, user_id, rolle) values (15, (select id from \"user\" where username='lehrerin'), 'lehrkraft')");
  await l.goto(B + '/unterricht/16');
  await l.locator('input[aria-label^="Schüler suchen"]').fill('max');
  await l.waitForSelector('.nutzer-treffer li[role=option]', { timeout: 8000 });
  t = await text(l, '.nutzer-treffer');
  pruef(t.length > 0 && !t.includes('@x.at') && !t.includes('•••'), 'Lehrkraft sieht in der Suche keine E-Mail-Adressen');
  await l.screenshot({ path: S + 'p13-suche.png' });
  if (lehrerinKlasse === '0') sql("delete from klassen_mitglied where klasse_id=16 and user_id=(select id from \"user\" where username='lehrerin')");
  if (lehrerin9a === '0') sql("delete from klassen_mitglied where klasse_id=15 and user_id=(select id from \"user\" where username='lehrerin')");

  console.log('8 Admin: Nutzer suchen');
  await a.goto(B + '/admin/nutzer?q=%23' + nr);
  pruef(await a.locator('tbody tr').count() === 1 && (await text(a, 'tbody')).includes('Carla Clever'), 'Admin findet per #Nummer');
  await a.goto(B + '/admin/nutzer?q=clev');
  pruef((await text(a, 'tbody')).includes('Carla Clever'), 'Admin findet per Namensteil');

  sql(`delete from klassen_mitglied where klasse_id=15 and user_id in (${C}, (select id from "user" where username='lehrer.b')); delete from kurs_lehrkraft where kurs_id=2 and user_id=(select id from "user" where username='lehrer.b')`);
  sql(`delete from "user" where email in ('mia.neu@x.at','max@x.at','tom@x.at')`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
