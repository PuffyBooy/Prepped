// p211 · Nach Schulform vorsortieren – Schalter „schulform“ (Vorgabe „tester“, in der Test-Welt „aus“: tests/e2e/basis/daten.sql)
//   lib/schulform.ts (Ableitung aus der Schule, Vorsortieren), lib/schulform-server.ts, Spalte user.schulform (0080),
//   app/registrieren (Frage ohne Schule), app/konto/SchulformWahl.tsx (Mein Konto → Schule), lib/inhalte.ts faecherLesen,
//   lib/matura.ts maturaReihenfolge.
// Eigene Personen: p211.a (Tester, ohne Schule), p211.b (Tester, Hauptschule „P211 HTL“ = BHS Technik), p211.c (kein Tester).
// Das letzte Fach, das die Personen sehen, bekommt für den Test den Fach-Typ „informatik“ (Tabelle fach_typ),
// damit es ein Informatik-Fach gibt, das ohne Vorsortieren nicht vorn steht.
// 1 Registrieren: Frage „Welche Schulform?“ (freiwillig) → user.schulform = htl; Schalter aus → keine Frage
// 2 Konto → Schule: p211.a wählt HTL → gespeichert; „Weiß ich nicht“ setzt zurück
// 3 Vorsortieren: HTL → das Informatik-Fach zuerst unter /faecher, Matura: Angewandte Mathematik (BHS) zuerst;
//   nichts fällt weg (gleich viele Fächer); p211.c (kein Tester) neutral
// 4 Schulform aus der Schule: p211.b sieht „Automatisch: HTL“ und Informatik zuerst
// 5 Handy dunkel: Konto-Abschnitt ohne waagrechtes Scrollen; Schalter aus: kein Abschnitt, neutrale Reihenfolge
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  // eigene IP für die Registrier-Bremse (lib/versuchsbremse.ts) – andere Tests registrieren von 127.0.0.1
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, extraHTTPHeaders: { 'x-real-ip': '198.51.100.211' }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, opt, pw = PW) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const keinScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function stufe(admin, K, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p190)
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${K}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) return;
  await sel.selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 30000 });
  await admin.waitForTimeout(300);
}
/** Fächer unter /faecher in der angezeigten Reihenfolge (Slugs) */
const faecher = async (p) => {
  await p.goto(B + '/faecher');
  return (await p.locator('a.fach-karte').evaluateAll((as) => as.map((a) => new URL(a.href).pathname.slice(1))));
};
const ersteMatura = async (p) => {
  await p.goto(B + '/uebungen/matura');
  const f = p.locator('.matura-fach');
  return (await f.count()) ? (await f.first().innerText()).trim() : '';
};

const PW = 'schueler.apass1';
const PERSONEN = [['p211.a', true], ['p211.b', true], ['p211.c', false]];
const SCHALTER = ['schulform'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
let INFO = ''; // Slug des Fachs, das für den Test „informatik“ ist
let INFO_VORHER = '';

function aufraeumen() {
  sql(`delete from "user" where username like 'p211.%';
    delete from schule where slug = 'p211-htl';
    delete from rate_limit; delete from login_fehlversuch`);
}
function datenAnlegen() {
  const schule = sql(`insert into schule (slug, name, ort, schultyp, schulart, status) values ('p211-htl', 'P211 Lehranstalt', 'Wien', 'BHS', 'Berufsbildende Schule (Technik, Gewerbe, Kunst)', 'inoffiziell') returning id`).split('\n')[0];
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen, neuigkeiten_gesehen_am)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'Pia', 'P211', ${n === 'p211.b' ? schule : 'null'}, ${tester}, true, now(), '["*"]'::jsonb, now() from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, '${id}-id', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);
    if (n === 'p211.b') sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${schule}, '${id}-id', 'schueler')`);
  }
}

(async () => {
  aufraeumen();
  datenAnlegen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', {}, 'testtest1234');
    await stufe(admin, 'schulform', 'tester');
    // gleiche Klassen wie p211.a/b, aber kein Tester: so sieht die Reihenfolge ohne Vorsortieren aus
    const c = await login(b, 'p211.c');
    seiten.push(c);
    const neutral = await faecher(c);
    pruef(neutral.length >= 2, `Ausgangslage: mindestens zwei Fächer (${neutral.join(', ')})`);
    INFO = neutral[neutral.length - 1];
    INFO_VORHER = sql(`select coalesce((select typ from fach_typ where slug = '${INFO}'), '')`);
    sql(`insert into fach_typ (slug, typ) values ('${INFO}', 'informatik') on conflict (slug) do update set typ = 'informatik'`);

    console.log('1 Registrieren');
    const klassenCode = sql(`select code from klasse where code is not null and demo_welt is null order by id limit 1`);
    const r = await neu(b);
    seiten.push(r);
    await r.goto(B + '/registrieren');
    await r.fill('#vorname', 'Pia'); await r.fill('#nachname', 'Test');
    await r.fill('#benutzername', 'p211.neu'); await r.fill('#email', 'p211.neu@example.org');
    await r.fill('#passwort', 'p211passwort1');
    await r.click('#weiter');
    await r.locator('[data-schritt="2"]').waitFor({ state: 'visible', timeout: 8000 });
    const frage = r.locator('[data-test="reg-schulform"]');
    pruef(await frage.isVisible(), 'ohne Schule: Frage „Welche Schulform?“');
    pruef((await r.locator('#schulform').inputValue()) === '' && !(await r.locator('#schulform').getAttribute('required')), 'freiwillig, Vorgabe „Weiß ich nicht“');
    pruef((await r.locator('#schulform option').count()) === 7, 'sieben Antworten (6 Schulformen + weiß nicht)');
    await r.selectOption('#schulform', 'htl');
    if (klassenCode) await r.fill('#klassenCode', klassenCode);
    await r.locator('input[name=mind14][value=ja]').check();
    await r.locator('input[name=hinweisGelesen]').check();
    await r.getByRole('button', { name: /Account anlegen/ }).click();
    await r.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    pruef(sql(`select coalesce(schulform, 'null') from "user" where username = 'p211.neu'`) === 'htl', 'gemerkt: user.schulform = htl');
    await r.context().close();

    await stufe(admin, 'schulform', 'aus');
    const r2 = await neu(b);
    await r2.goto(B + '/registrieren');
    pruef((await r2.locator('[data-test="reg-schulform"]').count()) === 0, 'Schalter aus: keine Frage');
    await r2.context().close();
    await stufe(admin, 'schulform', 'tester');

    console.log('2 Konto → Schule');
    const a = await login(b, 'p211.a');
    seiten.push(a);
    await a.goto(B + '/konto/schule');
    const karte = a.locator('[data-test="konto-schulform"]');
    pruef((await karte.count()) === 1, 'Abschnitt „Schulform“');
    pruef((await a.locator('[data-test="schulform-auto"]').getAttribute('aria-checked')) === 'true' && /Weiß ich nicht/.test(await a.locator('[data-test="schulform-auto"]').innerText()), 'ohne Schule: „Weiß ich nicht“ gewählt');
    pruef(await faecher(a).then((f) => JSON.stringify(f) === JSON.stringify(neutral)), 'ohne Schulform: Fächer wie bisher');
    await a.goto(B + '/konto/schule');
    await a.click('[data-test="schulform-htl"]');
    await karte.locator('.meldung.ok').waitFor({ timeout: 10000 });
    pruef(await warte(() => sql(`select coalesce(schulform, 'null') from "user" where username = 'p211.a'`) === 'htl'), 'gespeichert: schulform = htl');
    await a.reload();
    pruef((await a.locator('[data-test="schulform-htl"]').getAttribute('aria-checked')) === 'true', 'nach dem Neuladen: HTL gewählt');

    console.log('3 Vorsortieren');
    const htl = await faecher(a);
    pruef(htl[0] === INFO, `HTL: Informatik-Fach (${INFO}) zuerst (${htl.join(', ')})`);
    pruef(htl.length === neutral.length && [...htl].sort().join() === [...neutral].sort().join(), 'nichts fällt weg');
    const m = await ersteMatura(a);
    pruef(!m || /BHS/.test(m), `Matura: Angewandte Mathematik (BHS) zuerst („${m}“)`);
    sql(`update "user" set schulform = 'htl' where username = 'p211.c'`);
    pruef(JSON.stringify(await faecher(c)) === JSON.stringify(neutral), 'kein Tester: neutral, auch mit Schulform');
    const mc = await ersteMatura(c);
    pruef(!mc || /AHS/.test(mc), `kein Tester: Matura wie bisher („${mc}“)`);
    await a.goto(B + '/konto/schule');
    await a.click('[data-test="schulform-auto"]');
    await karte.locator('.meldung.ok').waitFor({ timeout: 10000 });
    pruef(await warte(() => sql(`select coalesce(schulform, 'null') from "user" where username = 'p211.a'`) === 'null'), '„Weiß ich nicht“ → schulform = null');

    console.log('4 Schulform aus der Schule');
    const sb = await login(b, 'p211.b');
    seiten.push(sb);
    await sb.goto(B + '/konto/schule');
    const auto = sb.locator('[data-test="schulform-auto"]');
    pruef((await auto.getAttribute('aria-checked')) === 'true' && /HTL/.test(await auto.innerText()), `„Automatisch: HTL (aus deiner Schule)“ („${(await auto.innerText()).trim()}“)`);
    pruef((await faecher(sb))[0] === INFO, 'Schule HTL: Informatik-Fach zuerst');

    console.log('5 Handy dunkel, Schalter aus');
    const h = await login(b, 'p211.b', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + '/konto/schule');
    pruef((await h.locator('[data-test="konto-schulform"]').isVisible()) && (await keinScroll(h)), 'Handy: Abschnitt sichtbar, kein waagrechtes Scrollen');
    await stufe(admin, 'schulform', 'aus');
    await sb.goto(B + '/konto/schule');
    pruef((await sb.locator('[data-test="konto-schulform"]').count()) === 0, 'aus: kein Abschnitt im Konto');
    pruef(JSON.stringify(await faecher(sb)) === JSON.stringify(neutral), 'aus: Fächer wie bisher');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    if (INFO && INFO_VORHER) sql(`update fach_typ set typ = '${INFO_VORHER}' where slug = '${INFO}'`);
    else if (INFO) sql(`delete from fach_typ where slug = '${INFO}'`);
    for (const k of SCHALTER) {
      if (VORHER[k]) sql(`update funktion_schalter set stufe = '${VORHER[k]}', schule_id = null where schluessel = '${k}'`);
      else sql(`delete from funktion_schalter where schluessel = '${k}'`);
    }
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
