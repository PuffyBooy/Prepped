// Etappe 3c · Änderungsprotokoll „wer hat wann was geändert/freigegeben“ (lib/protokoll.ts Bezug + protokollKurz/bezugNamen,
// app/admin/protokoll/page.tsx, Liste.tsx, BezugWahl.tsx, export/route.ts, app/admin/schulen/[id]/page.tsx):
// - Admin ändert die Rolle von schueler.c über Admin → Nutzer (→ Lehrkraft und zurück) → Einträge mit ziel_id = schueler.c
// - Admin macht eine Test-Schule offiziell und setzt ihr KI-Budget über die UI → Einträge mit schule_id (Bereich schulen/ki)
// - /admin/protokoll?person=<id> zeigt genau die Einträge der Person (getan ODER betroffen), Hinweis „Nur Einträge zu …“
//   mit „× Person entfernen“; Spalte „Betrifft“ verlinkt die Person (/admin/nutzer?q=#<nummer>), „Wer“ filtert auf den Admin
// - /admin/protokoll?schule=<id> ebenso (Link /admin/schulen/<id>), Filter „nur System“/„nur Admin-Aktionen“, CSV-Export
// - Personen- und Schulsuche über dem Protokoll setzen ?person= bzw. ?schule=
// - Detailseite der Schule: „Protokoll zu dieser Schule →“ und die letzten Einträge; Nutzerliste: „Protokoll zu dieser Person →“
// Am Ende: Rolle wieder Schüler, Test-Schule und die Test-Einträge im Protokoll gelöscht.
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
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
/** wartet, bis die Abfrage etwas anderes als '' / '0' liefert */
async function warteAuf(q, ms = 8000) {
  const ende = Date.now() + ms;
  let r = '';
  while (Date.now() < ende) {
    r = sql(q);
    if (r && r !== '0') return r;
    await new Promise((x) => setTimeout(x, 200));
  }
  return r;
}
const idsAufSeite = async (p) => (await p.locator('table.protokoll tbody tr').evaluateAll((z) => z.map((t) => t.getAttribute('data-eintrag')))).sort().join(',');
const idsAusDb = (bed) => sql(`select string_agg(id::text, ',' order by id::text) from (select id from protokoll where ${bed} order by zeit desc, id desc limit 100) x`);

const SLUG = 'p86-protokoll';
let START = 0;
function aufraeumen(sc) {
  const sid = sql(`select id from schule where slug = '${SLUG}'`);
  if (sc) sql(`update "user" set role = 'mitglied' where id = '${sc}'`);
  if (START) sql(`delete from protokoll where id > ${START} and (${sc ? `ziel_id = '${sc}' or ` : ''}text like '%P86%'${sid ? ` or schule_id = ${sid}` : ''})`);
  if (sid) sql(`delete from protokoll where schule_id = ${sid}`);
  sql(`delete from schule where slug = '${SLUG}'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const sc = uid('schueler.c');
  const scNr = sql(`select nummer from "user" where id = '${sc}'`);
  const adminId = uid('admin');
  aufraeumen(sc);
  START = Number(sql(`select coalesce(max(id), 0) from protokoll`));
  const sid = sql(`insert into schule (slug, name, ort, plz, schultyp, status) values ('${SLUG}', 'P86 Protokollschule', 'Teststadt', '1010', 'AHS', 'inoffiziell') returning id`).split('\n')[0];
  const b = await chromium.launch();
  const fehler = [];
  try {
    const a = await login(b, 'admin', 'testtest1234');

    console.log('1 Rolle von schueler.c über Admin → Nutzer ändern → Eintrag mit ziel_id');
    await a.goto(B + '/admin/nutzer?q=schueler.c');
    const zeile = a.locator(`tr:has([data-protokoll-person="${sc}"])`);
    pruef((await zeile.count()) === 1, 'Nutzerliste: Zeile von schueler.c mit „Protokoll zu dieser Person →“');
    pruef((await zeile.locator(`[data-protokoll-person="${sc}"]`).getAttribute('href')) === `/admin/protokoll?person=${encodeURIComponent(sc)}`, 'Link → /admin/protokoll?person=<id>');
    await zeile.locator('select[aria-label="Rolle"]').selectOption('lehrkraft');
    const e1 = await warteAuf(`select id from protokoll where id > ${START} and ziel_id = '${sc}' and bereich = 'konten' and text like 'Rolle von %Lehrkraft%' order by id desc limit 1`);
    pruef(Boolean(e1), 'Protokoll: „Rolle von … → Lehrkraft“ mit ziel_id = schueler.c');
    pruef(sql(`select wer_id from protokoll where id = ${e1 || 0}`) === adminId, 'wer_id = Admin');
    await a.waitForTimeout(400);
    await a.goto(B + '/admin/nutzer?q=schueler.c');
    await a.locator(`tr:has([data-protokoll-person="${sc}"]) select[aria-label="Rolle"]`).selectOption('mitglied');
    const e2 = await warteAuf(`select id from protokoll where id > ${e1 || START} and ziel_id = '${sc}' and text like 'Rolle von %' order by id desc limit 1`);
    pruef(Boolean(e2) && sql(`select role from "user" where id = '${sc}'`) === 'mitglied', 'Rolle zurück auf Schüler, zweiter Eintrag');

    console.log('2 Test-Schule offiziell machen und KI-Budget setzen → Einträge mit schule_id');
    await a.goto(B + `/admin/schulen/${sid}`);
    const sf = a.locator('form:has(#s-offiziell)');
    await sf.locator('#s-offiziell').check();
    await sf.locator('button[type=submit]').click();
    const e3 = await warteAuf(`select id from protokoll where id > ${START} and schule_id = ${sid} and bereich = 'schulen' order by id desc limit 1`);
    pruef(Boolean(e3), 'Protokoll: „Schule … bearbeitet“ mit schule_id (Bereich Schulen)');
    pruef(/jetzt offiziell/.test(sql(`select text from protokoll where id = ${e3 || 0}`)), 'Text nennt die Änderung („jetzt offiziell“)');
    await a.goto(B + `/admin/schulen/${sid}`);
    await a.fill('#s-ki-budget', '12.5');
    await a.locator('#ki-budget button[type=submit]').click();
    const e4 = await warteAuf(`select id from protokoll where id > ${START} and schule_id = ${sid} and text like 'KI-Budget%' limit 1`);
    pruef(Boolean(e4), 'Protokoll: „KI-Budget von …“ mit schule_id');

    console.log('3 ?person=<id>: nur Einträge der Person, Hinweis, Links');
    await a.goto(B + `/admin/protokoll?person=${encodeURIComponent(sc)}`);
    const hinweis = a.locator('.protokoll-filter-hinweis');
    pruef(await hinweis.isVisible(), 'Hinweis „Nur Einträge zu …“ sichtbar');
    pruef((await hinweis.innerText()).includes('Nur Einträge zu') && (await hinweis.locator('[data-hinweis="person"]').innerText()).includes(`#${scNr}`), 'Hinweis nennt die Person mit Nummer');
    pruef((await hinweis.locator('a', { hasText: 'Person entfernen' }).getAttribute('href')) === '/admin/protokoll', '„× Person entfernen“ → /admin/protokoll');
    pruef((await idsAufSeite(a)) === idsAusDb(`wer_id = '${sc}' or ziel_id = '${sc}'`), 'Tabelle = genau die Einträge, die schueler.c getan hat oder betreffen');
    const r1 = a.locator(`table.protokoll tr[data-eintrag="${e1}"]`);
    pruef((await r1.locator('a[data-betrifft="person"]').getAttribute('href')) === `/admin/nutzer?q=${encodeURIComponent('#' + scNr)}`, 'Spalte „Betrifft“: Link zur Person (/admin/nutzer?q=#<nummer>)');
    const werHref = await r1.locator('a[data-wer]').getAttribute('href');
    pruef(werHref.startsWith('/admin/protokoll?') && werHref.includes(`person=${adminId}`), 'Spalte „Wer“: Link auf ?person=<Admin>');
    await a.goto(B + `/admin/protokoll?person=${encodeURIComponent(sc)}&art=system`);
    pruef((await a.locator(`table.protokoll tr[data-eintrag="${e1}"]`).count()) === 0, '„nur System“ blendet die Admin-Änderung aus');
    await a.goto(B + `/admin/protokoll?person=${encodeURIComponent(sc)}&art=admin`);
    pruef((await a.locator(`table.protokoll tr[data-eintrag="${e1}"]`).count()) === 1, '„nur Admin-Aktionen“ zeigt sie');

    console.log('4 ?schule=<id>: nur Einträge der Schule, Hinweis, Links, CSV');
    await a.goto(B + `/admin/protokoll?schule=${sid}`);
    pruef((await a.locator('.protokoll-filter-hinweis [data-hinweis="schule"]').innerText()).includes('P86 Protokollschule'), 'Hinweis nennt die Schule');
    pruef((await a.locator('.protokoll-filter-hinweis a', { hasText: 'Schule entfernen' }).getAttribute('href')) === '/admin/protokoll', '„× Schule entfernen“ → /admin/protokoll');
    pruef((await idsAufSeite(a)) === idsAusDb(`schule_id = ${sid}`) && (await a.locator('table.protokoll tbody tr').count()) === 2, 'Tabelle = genau die 2 Einträge der Schule');
    pruef((await a.locator('table.protokoll a[data-betrifft="schule"]').first().getAttribute('href')) === `/admin/schulen/${sid}`, 'Spalte „Betrifft“: Link zur Schule');
    const csv = await a.request.get(B + `/admin/protokoll/export?schule=${sid}`);
    const csvText = await csv.text();
    pruef(csv.status() === 200 && (csv.headers()['content-type'] ?? '').includes('text/csv') && csvText.includes('KI-Budget') && csvText.includes('P86 Protokollschule') && csvText.trim().split('\r\n').length === 3, 'CSV-Export: Kopf + 2 Einträge der Schule');

    console.log('5 Schul- und Personensuche setzen den Filter');
    await a.goto(B + '/admin/protokoll?bereich=ki');
    await a.locator('[data-filter="schule"] input[role="combobox"]').fill('P86 Protokoll');
    await a.locator('[data-filter="schule"] li[role="option"]', { hasText: 'P86 Protokollschule' }).click({ timeout: 8000 });
    await a.waitForURL((u) => u.searchParams.get('schule') === sid, { timeout: 8000 });
    pruef(new URL(a.url()).searchParams.get('bereich') === 'ki', 'Schulsuche: ?schule=<id>, andere Filter bleiben (bereich=ki)');
    pruef((await a.locator('table.protokoll tbody tr').count()) === 1, 'Schule + Bereich KI: nur der KI-Budget-Eintrag');
    await a.goto(B + '/admin/protokoll');
    await a.locator('[data-filter="person"] input[role="combobox"]').fill('schueler.c');
    await a.locator('[data-filter="person"] li[role="option"]', { hasText: 'schueler.c' }).first().click({ timeout: 8000 });
    await a.waitForURL((u) => u.searchParams.get('person') === sc, { timeout: 8000 });
    pruef(await a.locator('.protokoll-filter-hinweis [data-hinweis="person"]').isVisible(), 'Personensuche: ?person=<id> mit Hinweis');

    console.log('6 Detailseite der Schule: Link und letzte Einträge');
    await a.goto(B + `/admin/schulen/${sid}`);
    const sek = a.locator('#protokoll');
    pruef((await sek.locator(`a[href="/admin/protokoll?schule=${sid}"]`).innerText()).includes('Protokoll zu dieser Schule'), '„Protokoll zu dieser Schule →“');
    pruef((await sek.locator('table.protokoll tbody tr').count()) === 2, 'die letzten Einträge (2) direkt auf der Seite');

    fehler.push(...a.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen(sc);
  pruef(sql(`select count(*) from schule where slug = '${SLUG}'`) === '0' && sql(`select role from "user" where id = '${sc}'`) === 'mitglied'
    && sql(`select count(*) from protokoll where id > ${START} and ziel_id = '${sc}'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
