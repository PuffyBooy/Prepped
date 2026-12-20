// Etappe 2 · Schulwahl (docs/plan-mega.md „Etappe 2“: „Registrierung: Schule suchen (Name/Ort) oder ‚ohne Schule‘;
// Bestätigung per Schul-Mail-Domain oder Code“) – app/api/schulen/suche, components/SchulWahl.tsx,
// app/registrieren, app/konto/MeineSchulen.tsx, lib/schulwahl.ts:
// - Suche ohne Login: höchstens 15 Schulen, nur id/slug/name/ort/plz/schultyp/offiziell (keine Codes, keine Mail-Domains)
// - Registrieren ohne Code (offene Registrierung), mit Schule aus der Suche (Klick und Tastatur); Schul-Mail → bestätigt
// - falscher Schul-Code: Fehlermeldung, kein Account; gleicher Benutzername (auch anders geschrieben): abgelehnt
// - offene Registrierung aus: Code-Feld wieder Pflicht
// - Klassen-Code einer Klasse mit Schule → auch an der Schule, bestätigt durch die Lehrkraft
// - Konto: Schulen mit Rolle und Bestätigung, Schule mit Code hinzufügen, „Code eingeben“, Hauptschule, Verlassen
// - Handy (390 px): Schulwahl ohne waagrechtes Scrollen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 8000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { if (await f()) return true; } catch {} await new Promise((r) => setTimeout(r, 200)); } return false; };
const haupt = async (z) => (await z.locator('.abzeichen', { hasText: 'Hauptschule' }).count()) === 1;
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const fehler = [];

async function neu(b, opt = { viewport: { width: 1300, height: 900 } }) {
  const c = await b.newContext(opt);
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.on('pageerror', (e) => fehler.push(String(e)));
  return p;
}

/** Schule im Suchfeld suchen und wählen – per Klick oder mit ↓/Enter */
async function schuleWaehlen(p, feld, suche, name, tastatur = false) {
  await p.fill(feld, suche);
  const option = p.locator('[role=listbox] [role=option]', { hasText: name });
  await option.first().waitFor({ timeout: 8000 });
  if (tastatur) {
    const alle = await p.locator('[role=listbox] [role=option]').allInnerTexts();
    const i = alle.findIndex((t) => t.includes(name));
    for (let k = 0; k < i; k++) await p.press(feld, 'ArrowDown');
    await p.press(feld, 'Enter');
  } else {
    await option.first().click();
  }
  await p.locator('.schulwahl-gewaehlt', { hasText: name }).first().waitFor({ timeout: 4000 });
}

/** Registrieren, Schritt 1 (Konto) ausfüllen und „Weiter“ */
async function schritt1(p, d) {
  await p.fill('#vorname', d.vorname); await p.fill('#nachname', 'Test');
  await p.fill('#benutzername', d.benutzername); await p.fill('#email', d.email);
  await p.fill('#passwort', 'p74passwort1');
  await p.click('#weiter');
}

/** Registrierungsformular ausfüllen (beide Schritte) und abschicken (ohne Klassen-Code, wenn code leer) */
async function registrieren(b, d) {
  const p = await neu(b);
  await p.goto(B + '/registrieren');
  await schritt1(p, d);
  await p.locator('#schulSuche').waitFor({ state: 'visible', timeout: 8000 });
  if (d.code) await p.fill('#klassenCode', d.code);
  if (d.schule) await schuleWaehlen(p, '#schulSuche', d.suche, d.schule, d.tastatur);
  if (d.schulCode) await p.fill('#schulCode', d.schulCode);
  await p.locator('input[name=mind14][value=ja]').check(); await p.locator('input[name=hinweisGelesen]').check();
  await p.getByRole('button', { name: 'Account anlegen' }).click();
  return p;
}
/** registriert? Dann kommt Schritt 3 (E-Mail bestätigen) – „Später bestätigen“ und weiter */
const weg = async (p) => {
  if (!(await p.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 }).then(() => true, () => false))) return false;
  await p.click('#spaeter');
  return p.waitForURL((u) => !u.pathname.startsWith('/registrieren'), { timeout: 15000 }).then(() => true, () => false);
};
const fehlerText = async (p) => { await p.locator('.meldung.fehler').first().waitFor({ timeout: 10000 }).catch(() => {}); return (await p.locator('.meldung.fehler').count()) ? text(p, '.meldung.fehler') : ''; };

const EMAILS = "'p74.mia@testschule.at','p74.ben@example.org','p74.falsch@example.org','p74.dup@example.org','p74.klasse@example.org','p74.zu@example.org'";
const UID = (name) => `(select id from "user" where username='${name}')`;

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from "user" where email in (${EMAILS}) or username in ('p74.mia','p74.ben','p74.falsch','p74.klasse','p74.zu')`);
  sql(`delete from schule where slug like 'p74-%'`);
  sql(`delete from einstellung where schluessel='registrierung_offen'`);
  sql(`insert into schule (slug, name, ort, plz, schultyp, status, mail_domains, code) values
    ('p74-testschule', 'P74 Testschule Gymnasium', 'Teststadt', '1234', 'AHS', 'inoffiziell', '{testschule.at}', 's-test1234'),
    ('p74-zweite', 'P74 Zweite Mittelschule', 'Anderort', '5678', 'MS', 'verzeichnis', '{}', 's-p74zweite')`);
  const S1 = sql(`select id from schule where slug='p74-testschule'`);
  const S2 = sql(`select id from schule where slug='p74-zweite'`);
  // eine Klasse mit Code, die für den Test zur zweiten Schule gehört (danach wieder wie vorher)
  const [klasseId, klassenCode, klasseSchuleVorher] = sql(`select id, code, coalesce(schule_id::text, '') from klasse where code is not null order by id limit 1`).split('|');
  const b = await chromium.launch();
  try {
    console.log('1 Suche ohne Login');
    const api = await (await b.newContext()).request.get(B + '/api/schulen/suche?q=' + encodeURIComponent('P74'));
    const j = api.status() === 200 ? await api.json() : { schulen: [] };
    pruef(api.status() === 200 && j.schulen.length === 2, `GET /api/schulen/suche ohne Login: 200, 2 Schulen (${api.status()}, ${j.schulen.length})`);
    const schluessel = Object.keys(j.schulen[0] ?? {}).sort().join(',');
    pruef(schluessel === 'id,name,offiziell,ort,plz,schultyp,slug,strasse', 'nur das Nötigste: ' + schluessel);
    pruef(!JSON.stringify(j).includes('s-test1234') && !JSON.stringify(j).includes('testschule.at'), 'kein Schul-Code, keine Mail-Domain in der Antwort');
    pruef(/private/.test(api.headers()['cache-control'] ?? ''), 'cache-control: ' + api.headers()['cache-control']);
    const ort = await (await (await b.newContext()).request.get(B + '/api/schulen/suche?q=Anderort')).json();
    pruef(ort.schulen.some((s) => s.slug === 'p74-zweite'), 'Suche nach dem Ort findet die Schule');
    const kurz = await (await (await b.newContext()).request.get(B + '/api/schulen/suche?q=P')).json();
    pruef(kurz.schulen.length === 0, 'ein Zeichen: keine Treffer');

    console.log('2 Falscher Schul-Code: Fehler, kein Account');
    const f = await registrieren(b, { vorname: 'Falk', benutzername: 'p74.falsch', email: 'p74.falsch@example.org', schule: 'P74 Testschule Gymnasium', suche: 'P74 Testschule', schulCode: 'falsch999' });
    pruef((await fehlerText(f)).includes('Schul-Code stimmt nicht'), 'Fehlermeldung „Der Schul-Code stimmt nicht.“');
    pruef(sql(`select count(*) from "user" where username='p74.falsch' or email='p74.falsch@example.org'`) === '0', 'kein Account angelegt');

    console.log('3 Gleicher Benutzername (auch anders geschrieben): schon beim Tippen „schon vergeben“');
    const d = await neu(b);
    await d.goto(B + '/registrieren');
    await d.fill('#benutzername', 'Schueler.A');
    await d.locator('.reg-vergeben').waitFor({ timeout: 5000 }).catch(() => {});
    pruef((await text(d, 'label[for=benutzername]')).includes('schon vergeben') && (await text(d, '#benutzername-hilfe')).includes('Diesen Benutzernamen gibt es schon'), '„Schueler.A“: „schon vergeben“ hinter dem Label');
    await schritt1(d, { vorname: 'Dora', benutzername: 'Schueler.A', email: 'p74.dup@example.org' });
    await d.waitForTimeout(800);
    pruef(await d.locator('#vorname').isVisible() && !(await d.locator('#schulSuche').isVisible()), '„Weiter“ bleibt in Schritt 1');
    await d.fill('#benutzername', 'p74.frei');
    await d.locator('.reg-frei').waitFor({ timeout: 5000 }).catch(() => {});
    pruef((await text(d, 'label[for=benutzername]')).includes('frei'), 'anderer Name: „✓ frei“');
    pruef(sql(`select count(*) from "user" where email='p74.dup@example.org'`) === '0', 'kein Account angelegt');

    console.log('4 Registrieren ohne Code, Schule per Klick, Schul-Mail → bestätigt');
    const m = await registrieren(b, { vorname: 'Mia', benutzername: 'p74.mia', email: 'p74.mia@testschule.at', schule: 'P74 Testschule Gymnasium', suche: 'Testschule Teststadt' });
    pruef(await weg(m), 'ohne Code registriert (weiter auf ' + new URL(m.url()).pathname + ')');
    pruef(sql(`select role from "user" where username='p74.mia'`) === 'mitglied', 'Rolle: Schüler');
    pruef(sql(`select count(*) from klassen_mitglied where user_id=${UID('p74.mia')}`) === '0', 'in keiner Klasse');
    pruef(sql(`select rolle||' '||coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${S1} and user_id=${UID('p74.mia')}`) === 'schueler mail_domain', 'schul_mitglied: Schüler, bestätigt per Mail-Domain');
    pruef(sql(`select haupt_schule_id from "user" where username='p74.mia'`) === S1, 'Hauptschule gesetzt');
    pruef(sql(`select status from schule where id=${S1}`) === 'inoffiziell', 'Schule bleibt inoffiziell');

    console.log('5 Konto: Schule ansehen, zweite Schule mit Code, Hauptschule, Verlassen');
    await m.goto(B + '/konto/schule');
    const z1 = m.locator('#schulen li[data-schule="p74-testschule"]');
    pruef((await z1.innerText()).includes('P74 Testschule Gymnasium') && (await z1.innerText()).includes('Schüler:in'), 'Schule mit Rolle „Schüler:in“');
    pruef((await z1.innerText()).includes('bestätigt (per Schul-Mail)') && (await haupt(z1)), 'bestätigt (per Schul-Mail), Hauptschule');
    pruef((await z1.locator('a').first().getAttribute('href')) === '/schule/p74-testschule', 'Link auf /schule/p74-testschule');
    await m.fill('#schule-hinzu-suche', 'P74');
    await m.locator('#schulen [role=option]', { hasText: 'P74 Zweite' }).first().waitFor({ timeout: 8000 });
    pruef((await m.locator('#schulen [role=option]', { hasText: 'P74 Testschule' }).count()) === 0, 'eigene Schule wird nicht nochmal angeboten');
    await schuleWaehlen(m, '#schule-hinzu-suche', 'P74', 'P74 Zweite Mittelschule');
    await m.fill('#schule-hinzu-code', 'falsch999');
    await m.getByRole('button', { name: 'Schule hinzufügen' }).click();
    pruef(await warte(async () => (await text(m, '#schulen')).includes('Schul-Code stimmt nicht')), 'falscher Code: Fehlermeldung');
    pruef(sql(`select count(*) from schul_mitglied where schule_id=${S2} and user_id=${UID('p74.mia')}`) === '0', 'nicht hinzugefügt');
    await m.fill('#schule-hinzu-code', 'S-P74ZWEITE');
    await m.getByRole('button', { name: 'Schule hinzufügen' }).click();
    pruef(await warte(async () => (await text(m, '#schulen')).includes('Hinzugefügt und bestätigt')), 'mit Code (groß geschrieben) hinzugefügt und bestätigt');
    pruef(sql(`select coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${S2} and user_id=${UID('p74.mia')}`) === 'code', 'schul_mitglied: bestätigt per Code');
    const z2 = m.locator('#schulen li[data-schule="p74-zweite"]');
    await z2.waitFor({ timeout: 8000 });
    pruef((await z2.innerText()).includes('bestätigt (per Code)') && !(await haupt(z2)), 'zweite Schule: bestätigt (per Code), nicht Hauptschule');
    await z2.getByRole('button', { name: 'Als Hauptschule' }).click();
    pruef(await warte(() => sql(`select haupt_schule_id from "user" where username='p74.mia'`) === S2), 'Hauptschule gewechselt');
    pruef(await warte(async () => (await haupt(z2)) && !(await haupt(z1))), 'Markierung „Hauptschule“ gewandert');
    await z1.getByRole('button', { name: 'Verlassen' }).click();
    pruef((await z1.innerText()).includes('wirklich verlassen'), 'Verlassen fragt erst nach');
    await m.waitForTimeout(500);
    pruef(sql(`select count(*) from schul_mitglied where schule_id=${S1} and user_id=${UID('p74.mia')}`) === '1', 'noch nichts passiert');
    await z1.getByRole('button', { name: 'Ja, verlassen' }).click();
    pruef(await warte(() => sql(`select count(*) from schul_mitglied where schule_id=${S1} and user_id=${UID('p74.mia')}`) === '0'), 'Schule verlassen');
    pruef(await warte(async () => (await m.locator('#schulen li[data-schule="p74-testschule"]').count()) === 0), 'aus der Liste verschwunden');
    pruef(sql(`select haupt_schule_id from "user" where username='p74.mia'`) === S2, 'Hauptschule bleibt die zweite');

    console.log('6 Schule per Tastatur, ohne Bestätigung → im Konto mit „Code eingeben“ bestätigen');
    const n = await registrieren(b, { vorname: 'Ben', benutzername: 'p74.ben', email: 'p74.ben@example.org', schule: 'P74 Testschule Gymnasium', suche: 'P74', tastatur: true });
    pruef(await weg(n), 'registriert (Schule mit ↓/Enter gewählt)');
    pruef(sql(`select coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${S1} and user_id=${UID('p74.ben')}`) === '-', 'schul_mitglied: noch nicht bestätigt');
    await n.goto(B + '/konto/schule');
    const zb = n.locator('#schulen li[data-schule="p74-testschule"]');
    pruef((await zb.innerText()).includes('noch nicht bestätigt') && (await zb.innerText()).includes('@testschule.at'), '„noch nicht bestätigt“ mit Hinweis auf die Schul-Mail');
    await zb.getByRole('button', { name: 'Code eingeben' }).click();
    await zb.locator('input').fill('falsch999');
    await zb.getByRole('button', { name: 'Bestätigen' }).click();
    pruef(await warte(async () => (await zb.innerText()).includes('Schul-Code stimmt nicht')), 'falscher Code: Fehlermeldung');
    await zb.locator('input').fill('s-test1234');
    await zb.getByRole('button', { name: 'Bestätigen' }).click();
    pruef(await warte(() => sql(`select coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${S1} and user_id=${UID('p74.ben')}`) === 'code'), 'mit Code bestätigt');
    pruef(await warte(async () => (await zb.innerText()).includes('bestätigt (per Code)')), 'Konto zeigt „bestätigt (per Code)“');

    console.log('7 Klassen-Code einer Klasse mit Schule → bestätigt durch die Lehrkraft');
    sql(`update klasse set schule_id=${S2} where id=${klasseId}`);
    const k = await registrieren(b, { vorname: 'Kai', benutzername: 'p74.klasse', email: 'p74.klasse@example.org', code: klassenCode });
    pruef(await weg(k), 'mit Klassen-Code registriert');
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${klasseId} and user_id=${UID('p74.klasse')}`) === '1', 'in der Klasse');
    pruef(sql(`select rolle||' '||coalesce(bestaetigt_durch,'-') from schul_mitglied where schule_id=${S2} and user_id=${UID('p74.klasse')}`) === 'schueler lehrkraft', 'an der Schule der Klasse, bestätigt durch die Lehrkraft');
    sql(`update klasse set schule_id=${klasseSchuleVorher || 'null'} where id=${klasseId}`);

    console.log('8 Offene Registrierung aus: Code ist Pflicht');
    sql(`insert into einstellung (schluessel, wert) values ('registrierung_offen', 'nein') on conflict (schluessel) do update set wert='nein'`);
    const zu = await neu(b);
    await zu.goto(B + '/registrieren');
    pruef((await zu.locator('#klassenCode').getAttribute('required')) !== null, 'Code-Feld ist Pflicht');
    // die Browser-Prüfung umgehen: der Server lehnt trotzdem ab
    await zu.evaluate(() => document.querySelector('#klassenCode').removeAttribute('required'));
    await schritt1(zu, { vorname: 'Zoe', benutzername: 'p74.zu', email: 'p74.zu@example.org' });
    await zu.locator('input[name=mind14][value=ja]').check(); await zu.locator('input[name=hinweisGelesen]').check();
    await zu.getByRole('button', { name: 'Account anlegen' }).click();
    pruef((await fehlerText(zu)).includes('Code'), 'ohne Code abgelehnt');
    pruef(sql(`select count(*) from "user" where username='p74.zu'`) === '0', 'kein Account');
    sql(`delete from einstellung where schluessel='registrierung_offen'`);
    const auf = await neu(b);
    await auf.goto(B + '/registrieren');
    pruef((await auf.locator('#klassenCode').getAttribute('required')) === null && (await auf.locator('form').first().textContent()).includes('später ergänzen'), 'wieder offen: Code optional');

    console.log('9 Handy (390 px)');
    const h = await neu(b, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await h.goto(B + '/registrieren');
    await schritt1(h, { vorname: 'Hanna', benutzername: 'p74.handy', email: 'p74.handy@example.org' });
    // wie registrieren(): erst Schritt 2 abwarten; klappt es nicht, steht im Log, was die Seite zeigt
    if (!(await h.locator('#schulSuche').waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)))
      console.log('      Seite nach Schritt 1:', (await h.locator('main').textContent().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600));
    await h.fill('#schulSuche', 'P74');
    if (!(await h.locator('[role=listbox] [role=option]', { hasText: 'P74' }).first().waitFor({ timeout: 8000 }).then(() => true, () => false)))
      console.log('      Liste:', (await h.locator('[role=listbox]').textContent().catch(() => '(keine)')), '| API:', (await h.request.get(B + '/api/schulen/suche?q=P74').then((r) => r.status() + ' ' + r.statusText(), (e) => String(e))));
    // auf echte Treffer warten: „Ohne Schule“ steht schon während „Sucht …“ in der Liste und rutscht nach unten,
    // sobald die Antwort kommt – ein Klick genau dann trifft ein Element, das sich bewegt (CI: Timeout)
    await h.locator('[role=listbox] [role=option]', { hasText: 'P74' }).first().waitFor({ timeout: 8000 });
    pruef((await h.locator('#schulSuche').getAttribute('aria-expanded')) === 'true', 'combobox: aria-expanded');
    pruef((await h.locator('[role=listbox] [role=option]', { hasText: 'Ohne Schule' }).count()) === 1, '„Ohne Schule“ in der Liste');
    pruef((await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'kein waagrechtes Scrollen mit offener Liste');
    await h.locator('[role=listbox] [role=option]', { hasText: 'Ohne Schule' }).click();
    pruef((await h.locator('input[name=schuleId]').inputValue()) === '' && (await text(h, '.schulwahl-gewaehlt')).includes('Ohne Schule'), '„Ohne Schule“ gewählt (Feld leer)');
    await h.getByRole('button', { name: 'Ändern' }).click();
    await schuleWaehlen(h, '#schulSuche', 'P74 Zweite', 'P74 Zweite Mittelschule');
    pruef((await h.locator('input[name=schuleId]').inputValue()) === S2, 'Schule gewählt: verstecktes Feld schuleId = ' + S2);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'kein waagrechtes Scrollen mit gewählter Schule');

    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  sql(`delete from einstellung where schluessel='registrierung_offen'`);
  if (klasseSchuleVorher !== undefined) sql(`update klasse set schule_id=${klasseSchuleVorher || 'null'} where id=${klasseId}`);
  sql(`delete from "user" where email in (${EMAILS}) or username in ('p74.mia','p74.ben','p74.falsch','p74.klasse','p74.zu')`);
  sql(`delete from schule where slug like 'p74-%'`);
  await b.close();
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
