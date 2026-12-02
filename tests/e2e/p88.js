// Passkeys (Face ID, Fingerabdruck, Windows Hello) – app/konto/Passkeys.tsx, lib/passkeys.ts, @better-auth/passkey:
// - virtueller Authenticator über CDP (WebAuthn.addVirtualAuthenticator) – wie ein Handy mit Fingerabdruck
// - schueler.c: /konto/sicherheit → Abschnitt „Passkeys“ mit Erklärung, „Passkey hinzufügen“ → steht in der Liste (Name vom Gerät,
//   „angelegt am“), eine Zeile in der Tabelle passkey, Protokoll „schueler.c: Passkey angelegt“; nochmal → „schon eingetragen“
// - fremde Personen: ohne Login 401, schueler.a kann den Passkey nicht löschen
// - abmelden, /login → „#mit-passkey“ → angemeldet auf „/“
// - Umbenennen, Entfernen (mit Bestätigung) → Tabelle leer, Protokoll „Passkey entfernt“; danach klappt der Passkey-Login nicht mehr
// - Admin → Personen: „Passkeys entfernen“ löscht alle Passkeys, beendet die Sitzungen, Protokoll mit ziel_id
// Am Ende: keine Passkeys von schueler.c übrig.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
/** Login mit Passwort: Benutzername → „Mit Passwort“ → Passwort → Anmelden */
async function passwortLogin(p, n, pw) {
  await p.goto(B + '/login');
  await p.fill('#benutzername', n);
  await p.click('#mit-passwort');
  await p.fill('#passwort', pw);
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForTimeout(300);
}
async function login(b, n, pw) { const p = await neu(b); await passwortLogin(p, n, pw); return p; }
async function abmelden(p) {
  const s = await p.evaluate(async () => (await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status);
  await p.context().clearCookies();
  await p.context().addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  return s;
}
// angemeldet = /konto öffnet sich, ohne zum Login umzuleiten (/api/auth/get-session ist von außen gesperrt)
const angemeldet = async (p) => !(await p.request.get(B + '/konto')).url().includes('/login');

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const sc = uid('schueler.c');
  sql(`delete from passkey where user_id = '${sc}'`);
  const start = sql(`select now()`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Konto: Passkey hinzufügen');
    const p = await login(b, 'schueler.c', 'schueler.cpass1');
    // virtueller Authenticator gehört zu dieser Seite – Login nach dem Abmelden darum auf derselben Seite
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('WebAuthn.enable');
    const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
      options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
    });
    await p.goto(B + '/konto/sicherheit');
    const box = p.locator('#passkeys');
    pruef(await box.isVisible(), 'Abschnitt „Passkeys“ im Konto (Anmeldung & Sicherheit)');
    const txt = await box.innerText();
    pruef(txt.includes('ohne Passwort') && txt.includes('Das Geheimnis bleibt auf deinem Gerät'), 'Erklärung steht da');
    const reihenfolge = await p.evaluate(() => { const a = document.getElementById('passkeys'), z = document.getElementById('zwei-faktor'); return Boolean(a && z && a.compareDocumentPosition(z) & Node.DOCUMENT_POSITION_FOLLOWING); });
    pruef(reihenfolge, 'steht vor der Zwei-Faktor-Anmeldung');
    pruef((await box.locator('.passkey-liste li').count()) === 0, 'noch keine Passkeys');
    await box.locator('#passkey-hinzufuegen:not([disabled])').waitFor({ timeout: 10000 });
    await box.locator('#passkey-hinzufuegen').click();
    await box.locator('.meldung.ok').waitFor({ timeout: 15000 });
    await box.locator('.passkey-liste li').first().waitFor({ timeout: 10000 });
    pruef((await box.locator('.passkey-liste li').count()) === 1, 'Passkey steht in der Liste');
    const zeile = box.locator('.passkey-liste li').first();
    const name = (await zeile.locator('.passkey-name').innerText()).trim();
    pruef(['Linux', 'Windows', 'Mac'].includes(name), `Name vom Gerät erraten („${name}“)`);
    pruef((await zeile.innerText()).includes('angelegt am'), '„angelegt am …“');
    pruef(sql(`select count(*) from passkey where user_id = '${sc}'`) === '1', 'eine Zeile in der Tabelle passkey');
    pruef(sql(`select name from passkey where user_id = '${sc}'`) === name, 'Name gespeichert');
    const pkId = sql(`select id from passkey where user_id = '${sc}'`);
    const { credentials } = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
    pruef(credentials.length === 1 && credentials[0].isResidentCredential, 'Schlüssel liegt im (virtuellen) Gerät, auffindbar ohne Benutzernamen');
    pruef(!sql(`select public_key from passkey where id = '${pkId}'`).includes(credentials[0].privateKey), 'am Server nur der öffentliche Schlüssel');
    pruef(await warte(() => sql(`select count(*) from protokoll where text = 'schueler.c: Passkey angelegt' and zeit >= '${start}'`) === '1'), 'Protokoll: „schueler.c: Passkey angelegt“');

    // dasselbe Gerät nochmal → freundlicher Hinweis, keine zweite Zeile
    await box.locator('#passkey-hinzufuegen').click();
    await box.locator('.meldung.fehler').waitFor({ timeout: 15000 });
    pruef((await box.locator('.meldung.fehler').innerText()).includes('schon als Passkey eingetragen'), 'nochmal dasselbe Gerät → „schon als Passkey eingetragen“');
    pruef(sql(`select count(*) from passkey where user_id = '${sc}'`) === '1', 'keine zweite Zeile');

    console.log('2 Fremde kommen nicht an den Passkey');
    const anon = await b.newContext();
    let r = await anon.request.get(B + '/api/auth/passkey/list-user-passkeys');
    pruef(r.status() === 404, `Liste über /api/auth nicht erreichbar (${r.status()})`);
    await anon.close();
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    r = await a.request.post(B + '/api/auth/passkey/delete-passkey', { headers: { origin: B }, data: { id: pkId } });
    pruef(r.status() >= 400, `schueler.a kann ihn nicht löschen (${r.status()})`);
    pruef(sql(`select count(*) from passkey where id = '${pkId}'`) === '1', 'Passkey noch da');
    r = await a.request.get(B + '/api/auth/passkey/list-user-passkeys');
    pruef(!(await r.text()).includes(pkId), 'schueler.a sieht ihn nicht in der eigenen Liste');

    console.log('3 Abmelden, mit Passkey anmelden');
    const aus = await abmelden(p);
    pruef(aus === 200 && !(await angemeldet(p)), `abgemeldet (${aus})`);
    sql(`delete from rate_limit`);
    await p.goto(B + '/login');
    await p.locator('#mit-passkey').click();
    await p.waitForURL(B + '/', { timeout: 15000 });
    pruef(new URL(p.url()).pathname === '/', 'landet auf „/“');
    pruef(await angemeldet(p), 'angemeldet');
    await p.goto(B + '/konto');
    pruef((await p.locator('.konto-profilkopf').innerText()).includes('@schueler.c'), 'als schueler.c angemeldet');
    pruef(Number(sql(`select count(*) from session where user_id = '${sc}' and created_at >= '${start}'`)) >= 1, 'neue Sitzung angelegt (die alte ist mit dem Abmelden gelöscht)');

    console.log('4 Umbenennen');
    await p.goto(B + '/konto/sicherheit');
    const box2 = p.locator('#passkeys');
    const z2 = box2.locator(`li[data-passkey="${pkId}"]`);
    await z2.locator('button', { hasText: 'Umbenennen' }).click();
    await p.fill(`#pk-name-${pkId}`, 'Test-Laptop');
    await z2.locator('button', { hasText: 'Speichern' }).click();
    pruef(await warte(() => sql(`select name from passkey where id = '${pkId}'`) === 'Test-Laptop'), 'neuer Name gespeichert');
    pruef(await warte(async () => (await z2.locator('.passkey-name').count()) === 1 && (await z2.locator('.passkey-name').innerText()).trim() === 'Test-Laptop'), 'Liste zeigt „Test-Laptop“');

    console.log('5 Entfernen (mit Bestätigung)');
    await z2.locator('button', { hasText: 'Entfernen' }).click();
    pruef((await z2.innerText()).includes('Wirklich entfernen?'), 'fragt nach');
    await z2.locator('button', { hasText: 'Abbrechen' }).click();
    pruef(sql(`select count(*) from passkey where id = '${pkId}'`) === '1', 'Abbrechen: bleibt');
    await z2.locator('button', { hasText: 'Entfernen' }).click();
    await z2.locator('button', { hasText: 'Ja, entfernen' }).click();
    pruef(await warte(() => sql(`select count(*) from passkey where user_id = '${sc}'`) === '0'), 'Tabelle passkey leer');
    pruef(await warte(async () => (await box2.locator('.passkey-liste li').count()) === 0), 'Liste leer');
    pruef(await warte(() => sql(`select count(*) from protokoll where text = 'schueler.c: Passkey entfernt' and zeit >= '${start}'`) === '1'), 'Protokoll: „schueler.c: Passkey entfernt“');
    // der Schlüssel liegt noch im Gerät, der Server kennt ihn aber nicht mehr → kein Login
    await abmelden(p);
    sql(`delete from rate_limit`);
    await p.goto(B + '/login');
    await p.locator('#mit-passkey').click();
    await p.waitForTimeout(3000);
    pruef(new URL(p.url()).pathname.startsWith('/login') && !(await angemeldet(p)), 'entfernter Passkey: kein Login');

    console.log('6 Admin entfernt alle Passkeys');
    await passwortLogin(p, 'schueler.c', 'schueler.cpass1');
    await p.goto(B + '/konto/sicherheit');
    await p.locator('#passkey-hinzufuegen:not([disabled])').waitFor({ timeout: 10000 });
    await p.locator('#passkey-hinzufuegen').click();
    pruef(await warte(() => sql(`select count(*) from passkey where user_id = '${sc}'`) === '1'), 'wieder ein Passkey angelegt');
    const admin = await login(b, 'admin', 'testtest1234');
    await admin.goto(B + '/admin/nutzer?q=' + encodeURIComponent('schueler.c'));
    const zeileC = admin.locator('tr', { hasText: 'schueler.c' }).first();
    const knopf = zeileC.locator('button', { hasText: 'Passkeys entfernen' });
    pruef((await knopf.count()) === 1, 'Admin sieht „Passkeys entfernen“');
    const zeileA = admin.locator('tr', { hasText: 'schueler.a' }).first();
    if (await zeileA.count()) pruef((await zeileA.locator('button', { hasText: 'Passkeys entfernen' }).count()) === 0, 'ohne Passkeys kein Knopf');
    await zeileC.locator('.la-menue > summary').click(); // Aktionen stecken im ⋯-Menü der Zeile
    await knopf.click();
    pruef(await warte(() => sql(`select count(*) from passkey where user_id = '${sc}'`) === '0'), 'alle Passkeys gelöscht');
    pruef(await warte(() => sql(`select count(*) from protokoll where text like 'schueler.c: alle Passkeys vom Admin entfernt%' and ziel_id = '${sc}' and zeit >= '${start}'`) === '1'), 'Protokoll mit ziel_id');
    pruef(sql(`select count(*) from session where user_id = '${sc}'`) === '0', 'Sitzungen von schueler.c beendet');
    await p.goto(B + '/konto');
    pruef(new URL(p.url()).pathname.startsWith('/login'), 'schueler.c muss sich neu anmelden');

    fehler.push(...p.__fehler, ...a.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  sql(`delete from passkey where user_id = '${sc}'`);
  pruef(sql(`select count(*) from passkey where user_id = '${sc}'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
