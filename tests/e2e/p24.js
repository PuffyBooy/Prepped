// Verschlüsselung im Ruhezustand: was in der Datenbank steht – und ob die Abläufe trotzdem gehen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.on('dialog', d => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const mails = () => fs.existsSync(__dirname + '/mails.log') ? fs.readFileSync(__dirname + '/mails.log', 'utf8') : '';

(async () => {
  sql('delete from rate_limit');
  const b = await chromium.launch();

  console.log('1 Kalender-Abo');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  await s.goto(B + '/konto/benachrichtigungen');
  const neu = s.getByRole('button', { name: /Link erstellen|Neuen Link/ }).first();
  await neu.click(); await s.waitForTimeout(1500);
  const feld = await s.locator('input[aria-label="Kalender-Link"]').inputValue().catch(() => '');
  const url = feld.match(/\/api\/kalender\/([A-Za-z0-9_-]+)\.ics/);
  pruef(!!url, 'Link wird angezeigt');
  const tok = url?.[1] ?? '';
  const zeile = sql(`select token || '|' || token_hash from kalender_token k join "user" u on u.id=k.user_id where u.username='schueler.a'`);
  pruef(zeile.startsWith('v1:') && !zeile.includes(tok), 'in der Datenbank: Token verschlüsselt, Klartext kommt nicht vor');
  pruef(zeile.split('|')[1] === require('crypto').createHash('sha256').update(tok).digest('hex'), 'Nachschlage-Spalte = SHA-256 des Tokens');
  const ics = await (await b.newContext()).request.get(B + `/api/kalender/${tok}.ics`);
  pruef(ics.status() === 200 && (await ics.text()).includes('BEGIN:VCALENDAR'), 'Kalender-Abo funktioniert weiter');
  await s.reload();
  pruef(!!tok && (await s.locator('input[aria-label="Kalender-Link"]').inputValue()).includes(tok), 'Konto zeigt den Link nach dem Neuladen wieder an (entschlüsselt)');

  console.log('2 Einladungslink');
  const a = await login(b, 'admin', 'testtest1234');
  await a.goto(B + '/admin/einladungen');
  const vorher = Number(sql('select coalesce(max(id),0) from einladung'));
  await a.locator('form').filter({ hasText: /Link erstellen|Einladung/ }).first().getByRole('button', { name: /erstellen/i }).first().click();
  await a.waitForTimeout(2000);
  const e = sql(`select token || '|' || token_hash from einladung where id > ${vorher} order by id desc limit 1`);
  pruef(e.startsWith('v1:'), 'neue Einladung: Token verschlüsselt gespeichert');
  const link = (await a.locator('main').innerText()).match(/\/einladung\/([A-Za-z0-9_-]{16,})/)?.[1];
  pruef(!!link && !e.includes(link), 'Link angezeigt, Klartext nicht in der Datenbank');
  if (link) { const r = await (await b.newContext()).request.get(B + '/einladung/' + link); pruef(r.status() === 200 && (await r.text()).includes('Einladung'), 'Einladungsseite öffnet mit dem Link'); }

  console.log('3 Passwort vergessen');
  const m0 = mails().length;
  const v = await (await b.newContext()).newPage();
  await v.goto(B + '/passwort-vergessen');
  await v.fill('#wer', 'schueler.a');
  await v.locator('button[type=submit]').click(); await v.waitForTimeout(3000);
  // Mails sind quoted-printable: weiche Umbrüche (=\r\n) entfernen, =3D → =
  const neueMails = mails().slice(m0).split('\n').map((z) => { try { return JSON.parse(z).msg; } catch { return ''; } }).join('\n').replace(/=\r?\n/g, '').replace(/=3D/g, '=');
  const reset = neueMails.match(/passwort-neu\?token=([A-Za-z0-9_-]+)/)?.[1];
  pruef(!!reset, 'Mail mit Link kam an (unverschlüsselt beim Empfänger)');
  pruef(sql(`select count(*) from verification where identifier like '%${reset}%'`) === '0' && sql(`select count(*) from verification where identifier like 'reset-password:%'`) === '0', 'Reset-Token steht nicht im Klartext in der Datenbank');
  pruef(sql(`select count(*) from mail_ausgang where html not like 'v1:%' or text not like 'v1:%'`) === '0', 'Mail-Warteschlange: Inhalte nur verschlüsselt');
  if (reset) {
    await v.goto(B + '/passwort-neu?token=' + reset);
    await v.fill('#passwort', 'schueler.apass1'); const z = v.locator('#passwort2'); if (await z.count()) await z.fill('schueler.apass1');
    await v.locator('button[type=submit]').click(); await v.waitForTimeout(2500);
    pruef(/geändert|gespeichert|anmelden|Login/i.test(await v.locator('main').innerText()), 'Link aus der Mail setzt das Passwort (Token per Hash gefunden)');
  }

  console.log('4 Demo');
  const d = await (await b.newContext()).newPage();
  await d.goto(B + '/demo'); await d.getByRole('button', { name: /Schüler/ }).first().click(); await d.waitForURL(/\/($|\?)/, { timeout: 20000 }).catch(() => {});
  pruef(sql(`select count(*) from demo_welt where passwort not like 'v1:%'`) === '0', 'Demo-Passwort verschlüsselt');
  await d.waitForTimeout(2000);
  const w = d.getByRole('button', { name: 'Als Lehrkraft ansehen' });
  if (await w.count()) { await w.click(); await d.waitForTimeout(3000); pruef((await d.getByRole('button', { name: 'Als Schüler:in ansehen' }).count()) === 1, 'Rollenwechsel in der Demo klappt (Passwort entschlüsselt)'); }

  console.log('5 Altlasten');
  pruef(sql(`select (select count(*) from kalender_token where token not like 'v1:%') + (select count(*) from einladung where token not like 'v1:%') + (select count(*) from demo_welt where passwort not like 'v1:%') + (select count(*) from mail_ausgang where html not like 'v1:%')`) === '0', 'keine Klartext-Zeilen mehr (Aufräum-Job hat alte umgestellt)');
  pruef(sql(`select count(*) from account where password is not null and password not like '$argon2id$%'`) === '0', 'Passwörter: nur argon2id-Hashes');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
