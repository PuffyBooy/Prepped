// p223 – „Deine erste Seite“: KI-Hinweis VOR dem Upload und Stand über Neuladen hinweg (Audit 16.12.2026, PA-001/PA-002)
//   app/erste-seite (Assistent.tsx, aktionen.ts, page.tsx, ElternHinweis.tsx), lib/erste-seite.ts (Entwurf in
//   hinweise_gesehen), components/KiZustimmen.tsx, app/ki-hinweis, app/hochladen/page.tsx, app/Heute.tsx.
// 1 Neues Konto ab 14 (schueler.a frisch: mind14, KEINE KI-Einwilligung) → Start-Fenster → „Ja, erste Seite bauen“ →
//   Fach → Stoff: der KI-Hinweis steht VOR dem Dateiwähler, Foto/Text erst nach „Einverstanden“
// 2 Neuladen mitten im Assistenten (Schritt 2): gleicher Schritt, Fach noch gewählt
// 3 „Einverstanden“ → Einwilligung gespeichert (dieselbe Tabelle wie im Tutor) → Foto (tests/e2e/heft.png) hoch: 200,
//   kein 403 → Weiter → Schritt 3
// 4 Neuladen in Schritt 3: gleicher Schritt; Zurück zeigt das hochgeladene Foto noch; Heute zeigt kein Start-Fenster,
//   sondern die Karte „Weitermachen“ → wieder Schritt 3
// 5 /hochladen ohne Einwilligung: Hinweis zum Zustimmen direkt auf der Seite statt nur Meldung; /ki-hinweis?zurueck=…
//   stimmt zu und springt zurück
// 6 Unter 14 ohne Eltern-OK: /erste-seite zeigt den ehrlichen Hinweis mit dem Weg über Alter und Eltern (kein 404),
//   Upload bleibt gesperrt (403)
// Keine Fehler im Browser. Gebaut wird nichts. Screenshots nach tests/e2e/shots/p223-*.png. Am Ende: Material weg;
// Schalter, tour_gesehen_am, hinweise_gesehen, mind14, eltern_ok_am und KI-Einwilligung wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const q = (s) => String(s).replace(/'/g, "''");
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login');
  await p.fill('#benutzername', n);
  const feld = p.locator('#passwort');
  if (!((await feld.count()) && (await feld.isVisible()))) await p.click('#mit-passwort');
  await p.fill('#passwort', pw);
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const da = async (p, sel) => (await p.locator(sel).count()) > 0 && (await p.locator(sel).first().isVisible());
const SHOTS = __dirname + '/shots';
const shot = async (p, name, voll = false) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/p223-${name}.png`, fullPage: voll }); };
const HEFT = fs.readFileSync(__dirname + '/heft.png');

const K = 'erste_seite';
const schalterVorher = (k) => sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`);
const STUFE_VORHER = schalterVorher(K);
const SB_VORHER = schalterVorher('selbst_bauen');
const A = sql(`select id from "user" where username = 'schueler.a'`);
const VORHER = {
  tour: sql(`select coalesce(tour_gesehen_am::text, '') from "user" where id = '${A}'`),
  hinweise: sql(`select coalesce(hinweise_gesehen::text, '[]') from "user" where id = '${A}'`),
  mind14: sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`),
  okAm: sql(`select coalesce(eltern_ok_am::text, '') from "user" where id = '${A}'`),
};
const EINWILLIGUNG_VORHER = sql(`select version from ki_einwilligung where user_id = '${A}'`);
const MATERIAL_START = Number(sql(`select coalesce(max(id), 0) from material`));
const einwilligung = () => sql(`select coalesce((select version from ki_einwilligung where user_id = '${A}'), '')`);
const entwurf = () => sql(`select coalesce((select x from "user", jsonb_array_elements_text(hinweise_gesehen) x where id = '${A}' and x like 'erste-seite-entwurf:%' limit 1), '')`);

/** Wie beim ersten Login: Tour offen, kein Tutorial-Stand, keine KI-Einwilligung, mindestens 14 */
function frisch() {
  sql(`update "user" set tour_gesehen_am = null, mind14 = true,
    hinweise_gesehen = coalesce((select jsonb_agg(x) from jsonb_array_elements_text(hinweise_gesehen) as x where x not like 'erste-seite%'), '[]'::jsonb)
    where id = '${A}'; delete from ki_einwilligung where user_id = '${A}'; delete from rate_limit; delete from login_fehlversuch`);
}

/** Stufe eines Schalters über die Admin-Seite setzen (wie p190) */
async function stufe(admin, k, wert) {
  await admin.goto(B + '/admin/tester');
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${k}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator(`select[name="stufe-${k}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${k}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** Upload direkt an die Adresse (wie p167), Status zurück */
const upload = (p) => p.evaluate(async ({ bytes }) => {
  const r = await fetch('/api/material/hochladen?name=p223-heft.png&urheberrecht=1&selbst=1', { method: 'PUT', body: new Uint8Array(bytes) });
  return r.status;
}, { bytes: [...HEFT] });

const fort = async (p) => text(p.locator('[data-test="es-fort"]'));

(async () => {
  frisch();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    if (SB_VORHER === 'aus' || SB_VORHER === 'tester' || SB_VORHER === 'schule') await stufe(admin, 'selbst_bauen', 'alle');
    await stufe(admin, K, 'alle');

    console.log('1 Neues Konto ab 14 → Assistent → KI-Hinweis vor dem Dateiwähler');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    const antworten = [];
    s.on('response', (r) => { if (r.url().includes('/api/material/hochladen')) antworten.push(r.status()); });
    pruef(await warte(async () => da(s, '[data-test="es-start"]'), 10000), 'Heute: Start-Fenster');
    await s.locator('[data-test="es-start-bauen"]').click();
    await s.waitForURL((u) => u.pathname === '/erste-seite', { timeout: 15000 });
    await s.locator('[data-test="es-fach"]').waitFor({ timeout: 15000 });
    pruef((await fort(s)).includes('1 von 5'), `Schritt 1 („${await fort(s)}“)`);
    const mathe = s.locator('.ers-chip', { hasText: /^\s*Mathematik\s*$/ });
    const fachChip = (await mathe.count()) ? mathe.first() : s.locator('.ers-chip').first();
    const fachName = await text(fachChip);
    await fachChip.click();
    await s.locator('[data-test="es-weiter"]').click();
    await s.locator('[data-test="es-stoff"]').waitFor({ timeout: 10000 });
    const hinweis = s.locator('[data-test="es-ki-zustimmen"]');
    pruef(await da(s, '[data-test="es-ki-zustimmen"]'), 'ohne Einwilligung: KI-Hinweis im Schritt „Stoff“');
    const h = await text(hinweis);
    pruef(h.includes('Claude') && h.includes('Anthropic') && h.includes('keine Fotos von Personen') && h.includes('Fehler'), `Hinweis nennt KI, Schulstoff/keine Personen, Fehler („${h.slice(0, 120)}…“)`);
    pruef((await hinweis.locator('a[href="/datenschutz#ki"]', { hasText: 'Mehr lesen' }).count()) === 1, '„Mehr lesen“ führt zur ausführlichen Erklärung');
    pruef(await s.locator('#es-dateien').evaluate((input, box) => Boolean(box.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING), await hinweis.elementHandle()), 'Hinweis steht vor dem Dateiwähler');
    await s.check('#es-recht');
    pruef(await s.locator('#es-dateien').isDisabled(), 'Dateiwähler erst nach „Einverstanden“');
    pruef(await s.locator('button.ers-kachel', { hasText: 'Text einfügen' }).isDisabled(), 'Text einfügen erst nach „Einverstanden“');
    await shot(s, 'hinweis');

    console.log('2 Neuladen in Schritt 2');
    pruef(await warte(async () => entwurf().includes('"schritt":1') && entwurf().includes('"erlaubt":true'), 10000), 'Stand am Server gemerkt (Entwurf in hinweise_gesehen)');
    await s.reload();
    await s.locator('[data-test="es-stoff"]').waitFor({ timeout: 15000 });
    pruef((await fort(s)).includes('2 von 5'), `nach dem Neuladen wieder Schritt 2 („${await fort(s)}“)`);
    pruef(await s.locator('#es-recht').isChecked(), '„Ich darf …“-Haken ist noch gesetzt');

    console.log('3 Einverstanden → Foto hoch → Weiter');
    await s.locator('[data-test="es-ki-zustimmen-ja"]').click();
    pruef(await warte(async () => !(await da(s, '[data-test="es-ki-zustimmen"]')), 10000), 'Hinweis ist nach „Einverstanden“ weg');
    pruef(await warte(async () => einwilligung() !== '', 5000), `Einwilligung gespeichert wie im Tutor (ki_einwilligung ${einwilligung()})`);
    pruef(await s.locator('#es-dateien').isEnabled(), 'Dateiwähler ist jetzt frei');
    await s.setInputFiles('#es-dateien', { name: 'p223-heft.png', mimeType: 'image/png', buffer: HEFT });
    pruef(await warte(async () => (await text(s.locator('[data-test="es-dateiliste"]'))).includes('ist da'), 30000), `Foto hochgeladen („${await text(s.locator('[data-test="es-dateiliste"]'))}“)`);
    pruef(antworten.length > 0 && antworten.every((x) => x === 200) && !antworten.includes(403), `Upload ohne 403 (${antworten.join(', ')})`);
    pruef(!(await text(s.locator('[data-test="es-dateiliste"]'))).includes('stimme zuerst'), 'keine Meldung „Bitte stimme zuerst …“');
    await shot(s, 'foto');
    pruef(await s.locator('[data-test="es-weiter"]').isEnabled(), 'Weiter geht');
    await s.locator('[data-test="es-weiter"]').click();
    await s.locator('[data-test="es-wofuer"]').waitFor({ timeout: 10000 });
    pruef((await fort(s)).includes('3 von 5'), `Schritt 3 („${await fort(s)}“)`);
    pruef((await s.locator('#es-ki').count()) === 0 && (await s.locator('[data-test="es-ki-zustimmen"]').count()) === 0, 'kein zweites Mal gefragt');

    console.log('4 Neuladen in Schritt 3, Heute, Weitermachen');
    pruef(await warte(async () => entwurf().includes('"schritt":2'), 10000), 'Schritt 3 gemerkt');
    await s.reload();
    await s.locator('[data-test="es-wofuer"]').waitFor({ timeout: 15000 });
    pruef((await fort(s)).includes('3 von 5'), `nach dem Neuladen wieder Schritt 3 („${await fort(s)}“)`);
    pruef(await s.locator('[data-test="es-bauen"]').isEnabled(), '„Jetzt bauen“ geht gleich (Stoff und Einwilligung da)');
    await s.locator('.ers-knoepfe button', { hasText: 'Zurück' }).click();
    await s.locator('[data-test="es-stoff"]').waitFor({ timeout: 10000 });
    pruef((await text(s.locator('[data-test="es-dateiliste"]'))).includes('p223-heft'), 'Zurück: das Foto ist noch da');
    await s.locator('.ers-knoepfe button', { hasText: 'Zurück' }).click();
    await s.locator('[data-test="es-fach"]').waitFor({ timeout: 10000 });
    pruef((await s.locator('.ers-chip[aria-pressed="true"]').count()) === 1 && (await text(s.locator('.ers-chip[aria-pressed="true"]'))) === fachName, `Fach noch gewählt (${fachName})`);
    await s.locator('[data-test="es-weiter"]').click();
    await s.locator('[data-test="es-stoff"]').waitFor({ timeout: 10000 });
    await s.locator('[data-test="es-weiter"]').click();
    await s.locator('[data-test="es-wofuer"]').waitFor({ timeout: 10000 });
    pruef(await warte(async () => entwurf().includes('"schritt":2'), 10000), 'wieder Schritt 3 gemerkt');
    await s.goto(B + '/');
    await s.waitForTimeout(800);
    pruef(!(await da(s, '[data-test="es-start"]')), 'Heute: Start-Fenster beginnt nicht von vorn');
    pruef(await warte(async () => da(s, '[data-test="es-karte"]'), 10000), 'Heute: Karte „Weitermachen“');
    await s.locator('[data-test="es-karte-weiter"]').click();
    await s.waitForURL((u) => u.pathname === '/erste-seite', { timeout: 15000 });
    await s.locator('[data-test="es-wofuer"]').waitFor({ timeout: 15000 });
    pruef((await fort(s)).includes('3 von 5'), 'Weitermachen → Schritt 3');

    console.log('5 /hochladen und /ki-hinweis ohne Einwilligung');
    sql(`delete from ki_einwilligung where user_id = '${A}'`);
    await s.goto(B + '/hochladen');
    const hier = s.locator('[data-test="ki-zustimmen"]');
    pruef(await warte(async () => da(s, '[data-test="ki-zustimmen"]'), 10000), '/hochladen: Hinweis zum Zustimmen direkt auf der Seite');
    pruef((await s.locator('[data-test="upload-gesperrt"]').count()) === 0, 'statt der Meldung „Bitte stimme zuerst im Tutor …“');
    await shot(s, 'hochladen');
    await hier.locator('[data-test="ki-zustimmen-ja"]').click();
    pruef(await warte(async () => einwilligung() !== '' && !(await da(s, '[data-test="ki-zustimmen"]')), 10000), '/hochladen: zugestimmt, Hinweis weg');
    pruef((await upload(s)) === 200, '/hochladen: Upload jetzt erlaubt');
    sql(`delete from ki_einwilligung where user_id = '${A}'`);
    await s.goto(B + '/ki-hinweis?zurueck=' + encodeURIComponent('/uebungen?p223=1'));
    await s.locator('[data-test="ki-zustimmen-ja"]').click();
    await s.waitForURL((u) => u.pathname === '/uebungen' && u.search.includes('p223=1'), { timeout: 15000 });
    pruef(einwilligung() !== '', '/ki-hinweis: zugestimmt und zurück zur Ausgangsseite');
    await s.goto(B + '/ki-hinweis?zurueck=' + encodeURIComponent('//example.com'));
    pruef(new URL(s.url()).pathname === '/' && new URL(s.url()).host === new URL(B).host, '/ki-hinweis: fremde Rücksprung-Adresse wird nicht genommen');

    console.log('6 Unter 14 ohne Eltern-OK');
    sql(`update "user" set mind14 = false, eltern_ok_am = null where id = '${A}'`);
    const r = await s.goto(B + '/erste-seite');
    pruef(r.status() === 200, `/erste-seite: kein 404 (${r.status()})`);
    pruef(await warte(async () => da(s, '[data-test="es-eltern"]'), 10000), 'ehrlicher Hinweis statt Assistent');
    pruef((await s.locator('[data-test="es-eltern"] .eltern-bereich').count()) === 1, 'mit dem Weg über Alter und Eltern');
    pruef((await s.locator('[data-test="es-fach"], [data-test="es-stoff"], [data-test="es-wofuer"]').count()) === 0, 'kein Assistent');
    pruef((await upload(s)) === 403, 'Kinderschutz bleibt: Upload 403');
    await shot(s, 'unter14');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    try {
      try { sql(`delete from material where besitzer_id = '${A}' and id > ${MATERIAL_START}`); } catch (e) { console.log('  (Material nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
      sql(`update "user" set tour_gesehen_am = ${VORHER.tour ? `'${q(VORHER.tour)}'::timestamptz` : 'null'}, hinweise_gesehen = '${q(VORHER.hinweise)}'::jsonb,
        mind14 = ${VORHER.mind14}, eltern_ok_am = ${VORHER.okAm ? `'${q(VORHER.okAm)}'::timestamptz` : 'null'} where id = '${A}'`);
      if (EINWILLIGUNG_VORHER) sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '${q(EINWILLIGUNG_VORHER)}') on conflict (user_id) do update set version = excluded.version`);
      else sql(`delete from ki_einwilligung where user_id = '${A}'`);
      for (const [k, v] of [[K, STUFE_VORHER], ['selbst_bauen', SB_VORHER]]) {
        if (v) sql(`update funktion_schalter set stufe = '${q(v)}' where schluessel = '${k}'`);
        else sql(`delete from funktion_schalter where schluessel = '${k}'`);
      }
      sql(`delete from rate_limit; delete from login_fehlversuch`);
    } catch (e) { console.log('  (Aufräumen:', String(e.message).split('\n')[0], ')'); fail++; }
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
