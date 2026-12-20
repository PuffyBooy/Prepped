// p143 – Selbst bauen: „+ Hochladen“ baut gleich Lernseiten (Schalter „selbst_bauen“, lib/selbst-bauen.ts, app/hochladen,
// lib/stoff-bau.ts autoFreigabe/privatThemaFreigeben, Sichtbarkeit lib/zugang.ts, Baukasten lib/baukasten-schueler.ts)
// 1 Schalter auf „tester“: schueler.a (Tester) – „+ Hochladen“ → /hochladen, „Mein Stoff“ im Menü Lernen; schueler.c
//   (kein Tester) – „+ Hochladen“ → /mitschriften wie bisher, /hochladen 404, Upload ?selbst=1 → 403
// 2 schueler.a: Fach Mathematik (nur für mich), „Wofür?“, eigene Prüfung (Schularbeit, Datum, 10:00), ohne Rückfragen →
//   Vorprüfung, Plan, Seiten – und ohne Klick freigegeben: thema_info.privat, besitzer = schueler.a, Thema sichtbar,
//   Prüfung nur_fuer = schueler.a mit dem Thema und der Uhrzeit im Titel; Thema ohne Seite bleibt Entwurf
// 3 Sichtbarkeit: schueler.a und Admin öffnen das Thema, lehrerin (Kurs Mathematik mit der 9a) auch; schueler.c und
//   lehrer.b (Mathematik nur mit der 8c) nicht. „Mein Stoff“ listet es mit „Nur für dich“ und Prüfung. Baukasten geht.
// 4 Lerngruppe: Ziel „p143-Lerngruppe“ → Themen gleich für die Gruppe freigegeben (thema_info.klasse_id, nicht privat),
//   schueler.c (Mitglied) sieht es
// 4b Ohne Fach: Vorgabe „Nur für mich – die KI erkennt das Fach“ → privat, Fach aus den bestehenden (kein neues Fach)
// 5 Admin gibt für die Klasse frei (per SQL wie sb-admin: privat = false, klasse_id = 9a) → schueler.a sieht es weiter,
//   schueler.c (8c) nicht; lehrer.b als Lehrkraft schon
// Mit P143_BILDER=<ordner>/ macht der Test Bildschirmfotos der neuen Seiten. Am Ende ist alles wieder weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const B = process.env.TEST_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const BILDER = process.env.P143_BILDER || '';
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 });
  return p;
}
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
const status = async (p, url) => (await p.goto(B + url)).status();

const A = sql(`select id from "user" where username='schueler.a'`);
const C = sql(`select id from "user" where username='schueler.c'`);
const K9A = sql(`select id from klasse where name='9a' and art='klasse' limit 1`);
const START = Number(sql(`select coalesce(max(id),0) from stoff_bau`));
const ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'p143-'));
const HEFT = path.join(ORDNER, 'p143-heft.png');
fs.copyFileSync(__dirname + '/heft.png', HEFT);
const letzterBau = () => Number(sql(`select coalesce(max(id),0) from stoff_bau where user_id='${A}'`));
const bauStatus = (id) => sql(`select status from stoff_bau where id=${id}`);
const themenVon = (id) => sql(`select string_agg(t->>'themaId', ',') from stoff_bau, jsonb_array_elements(coalesce(plan->'themen','[]'::jsonb)) t where id=${id}`).split(',').filter(Boolean);
const heutePlus = (tage) => new Date(Date.now() + tage * 86_400_000).toISOString().slice(0, 10);

function aufraeumen() {
  const themen = sql(`select string_agg(distinct t->>'themaId', ',') from stoff_bau, jsonb_array_elements(coalesce(plan->'themen','[]'::jsonb)) t where user_id='${A}' and id > ${START}`).split(',').filter(Boolean);
  const liste = themen.map((t) => `'${t.replace(/'/g, "''")}'`).join(',');
  const material = sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where user_id='${A}' and id > ${START}`).split(',').filter(Boolean);
  if (liste) {
    sql(`delete from ki_auftrag where thema_id in (${liste});
      delete from stoff_seite where thema_id in (${liste});
      delete from kurs_thema where thema_id in (${liste});
      delete from thema_info where thema_id in (${liste})`);
    for (const t of themen) { const [f, s] = t.split('/'); sql(`delete from stoff_thema where fach='${f}' and slug='${s}'`); }
  }
  sql(`delete from meldung where stoff_bau_id in (select id from stoff_bau where user_id='${A}' and id > ${START});
    delete from pruefung where nur_fuer='${A}' and notiz like '%selbst gebaut%';
    delete from stoff_bau where user_id='${A}' and id > ${START};
    delete from klasse where name like 'p143-%';
    delete from rate_limit`);
  if (material.length) try { sql(`delete from material where id in (${material.join(',')})`); } catch (e) { console.log('  (Material nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
  sql(`delete from material where besitzer_id='${A}' and titel like 'p143-%'`);
}

/** Ziel wählen, Haken, Datei, ohne Rückfragen → id des neuen Stapels */
async function bauen(p, ziel, extra = async () => {}) {
  await p.selectOption('#h-ziel', ziel);
  await p.locator('main label.haken input[type=checkbox]:not(#h-gleich):not(#h-mit-pruefung)').check();
  await p.setInputFiles('#h-dateien', [HEFT]);
  await p.waitForSelector('text=1 Datei bereit', { timeout: 20000 });
  await extra();
  await p.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
  await p.check('#h-gleich');
  const vorher = letzterBau();
  await p.getByRole('button', { name: 'Lernseiten bauen' }).click();
  pruef(await warte(() => letzterBau() > vorher, 15000), `Stapel angelegt (${ziel})`);
  return letzterBau();
}

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const seiten = [];
  const vorher = sql(`select username || '|' || tester || '|' || coalesce(mind14::text, '') from "user" where username in ('schueler.a', 'schueler.c')`).split('\n');
  const einwilligungVorher = sql(`select version from ki_einwilligung where user_id='${A}'`);
  try {
    sql(`insert into funktion_schalter (schluessel, stufe) values ('selbst_bauen', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`update "user" set tester = (username = 'schueler.a') where username in ('schueler.a', 'schueler.c')`);
    sql(`update "user" set mind14 = true where username = 'schueler.a'`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p143-Lerngruppe', '2026/27', 'P143-TSTG', 'gruppe', '${A}') returning id`).split('\n')[0]);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${C}', 'schueler')`);

    console.log('1 Schalter: „+ Hochladen“ führt Tester zu /hochladen');
    const a = await login(b, 'schueler.a', 'schueler.apass1', BILDER ? { deviceScaleFactor: 2 } : undefined);
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);
    // der Server merkt sich die Schalter bis zu 30 Sekunden
    pruef(await warte(async () => { await a.goto(B + '/'); return (await a.locator('.kopf-nav a.kopf-hochladen').getAttribute('href')) === '/hochladen'; }, 40000), 'schueler.a: „+ Hochladen“ → /hochladen');
    pruef((await a.content()).includes('href="/hochladen/meins"'), 'schueler.a: „Mein Stoff“ im Menü Lernen');
    await c.goto(B + '/');
    pruef((await c.locator('.kopf-nav a.kopf-hochladen').getAttribute('href')) === '/mitschriften', 'schueler.c (kein Tester): „+ Hochladen“ → /mitschriften wie bisher');
    pruef((await status(c, '/hochladen')) === 404, 'schueler.c: /hochladen → 404');
    const api = await c.request.put(B + '/api/material/hochladen?name=p143-x.png&urheberrecht=1&selbst=1', { data: fs.readFileSync(HEFT), headers: { 'content-type': 'application/octet-stream' } });
    pruef(api.status() === 403, `schueler.c: Upload mit selbst=1 abgelehnt (${api.status()})`);
    pruef((await status(a, '/mitschriften')) === 200, 'die alte Mitschriften-Seite bleibt erreichbar');

    console.log('2 Fach „nur für mich“ mit eigener Prüfung – ohne Freigabe-Klick');
    await a.goto(B + '/hochladen');
    const kopf = (await a.locator('main').textContent()).replace(/\s+/g, ' ');
    pruef(kopf.includes('Lernseiten bauen') && kopf.includes('eigene Verantwortung') && kopf.includes('Keine Fotos von Personen'), 'Seite mit Hinweisen (keine Personen, eigene Verantwortung)');
    pruef((await a.locator('#h-fach').count()) === 0 && (await a.locator('#h-ziel').count()) === 1, 'nur „Wofür baust du?“ statt Fach/Stufe/Prüfung');
    const datum = heutePlus(14);
    const bau1 = await bauen(a, 'f:mathematik', async () => {
      await a.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
      await a.fill('#h-wofuer', 'P143 Schularbeit');
      await a.check('#h-mit-pruefung');
      await a.selectOption('#h-p-art', 'Schularbeit');
      await a.fill('#h-p-datum', datum);
      await a.fill('#h-p-zeit', '10:00');
      if (BILDER) { await a.waitForTimeout(800); await a.screenshot({ path: BILDER + '1-hochladen-formular.png', fullPage: true }); }
    });
    pruef(sql(`select privat::text || '|' || coalesce(fach,'') || '|' || (klasse_id is null)::text from stoff_bau where id=${bau1}`) === 'true|mathematik|true', 'stoff_bau: privat, Fach Mathematik, ohne Gruppe');
    const P = sql(`select pruefung_id from stoff_bau where id=${bau1}`);
    pruef(sql(`select nur_fuer || '|' || art || '|' || datum from pruefung where id=${Number(P) || 0}`) === `${A}|Schularbeit|${datum}`, 'eigene Prüfung angelegt (nur für schueler.a, Schularbeit, Datum)');
    pruef(sql(`select titel from pruefung where id=${Number(P) || 0}`).includes('(10:00 Uhr)'), 'Uhrzeit im Titel');
    pruef(await warte(() => ['fertig', 'erledigt'].includes(bauStatus(bau1)), 120000), `gebaut (Status ${bauStatus(bau1)})`);
    const vp = JSON.parse(sql(`select coalesce(vorpruefung, 'null'::jsonb) from stoff_bau where id=${bau1}`) || 'null');
    pruef(vp && vp.ok === true, 'Vorprüfung lief (ok)');
    const themen = themenVon(bau1);
    const mitSeite = themen.find((t) => Number(sql(`select count(*) from stoff_seite where thema_id='${t}'`)) > 0);
    pruef(Boolean(mitSeite), `Thema mit Seite gebaut (${mitSeite})`);
    const T = mitSeite || 'x/x';
    const [fach, slug] = T.split('/');
    pruef(sql(`select privat::text || '|' || coalesce(besitzer_id,'') || '|' || ki::text || '|' || (klasse_id is null)::text from thema_info where thema_id='${T}'`) === `true|${A}|true|true`, 'thema_info: privat, gehört schueler.a, von KI');
    pruef(sql(`select sichtbar from stoff_thema where fach='${fach}' and slug='${slug}'`) === 't', 'ohne Klick freigegeben: Thema sichtbar');
    pruef(sql(`select bool_and(sichtbar) from stoff_seite where thema_id='${T}'`) === 't', 'Seiten sichtbar');
    pruef(sql(`select t->>'status' from stoff_bau, jsonb_array_elements(plan->'themen') t where id=${bau1} and t->>'themaId'='${T}'`) === 'freigegeben', 'im Plan: freigegeben');
    pruef(sql(`select themen::text from pruefung where id=${Number(P) || 0}`).includes(`"${slug}"`), 'Prüfung enthält das Thema');
    const ohne = themen.filter((t) => t !== T && Number(sql(`select count(*) from stoff_seite where thema_id='${t}'`)) === 0);
    if (ohne.length) pruef(sql(`select t->>'status' from stoff_bau, jsonb_array_elements(plan->'themen') t where id=${bau1} and t->>'themaId'='${ohne[0]}'`) === 'entwurf', 'Thema ohne Seite bleibt Entwurf (Verwerfen möglich)');
    await a.reload();
    const karte = a.locator('.bau-karte').first();
    const kText = await karte.innerText();
    pruef(kText.includes('nur für dich') && !kText.includes('KI-Kosten'), 'Karte: „nur für dich“, keine Kosten');
    pruef((await karte.locator('a[href^="/hochladen/vorschau/"]').count()) >= 1, 'Seiten verlinken die Vorschau');
    if (BILDER) { await a.evaluate(() => document.querySelector('.bau-karte')?.scrollIntoView()); await a.waitForTimeout(800); await a.screenshot({ path: BILDER + '2-hochladen-fertig.png' }); }
    await karte.locator('a[href^="/hochladen/vorschau/"]').first().click();
    await a.waitForURL(/\/hochladen\/vorschau\/\d+/);
    pruef((await a.locator('.bk-seite').count()) === 1, 'Vorschau zeigt die Seite');

    console.log('3 Sichtbarkeit und „Mein Stoff“');
    pruef((await status(a, `/${T}`)) === 200, 'schueler.a öffnet das Thema');
    pruef((await status(c, `/${T}`)) === 404, 'schueler.c (andere Klasse) nicht');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');
    const adm = await login(b, 'admin', 'testtest1234');
    seiten.push(l, lb, adm);
    pruef((await status(l, `/${T}`)) === 200, 'lehrerin (Kurs Mathematik mit der 9a) sieht es');
    pruef((await status(lb, `/${T}`)) === 404, 'lehrer.b (Mathematik nur mit der 8c) nicht');
    pruef((await status(adm, `/${T}`)) === 200, 'Admin sieht es');
    await a.goto(B + '/hochladen/meins');
    const zeile = a.locator(`[data-thema="${T}"]`);
    pruef((await zeile.count()) === 1 && (await zeile.innerText()).includes('Nur für dich') && (await zeile.innerText()).includes('Prüfung'), '„Mein Stoff“: Thema mit „Nur für dich“ und Prüfung');
    if (BILDER) {
      const h = await login(b, 'schueler.a', 'schueler.apass1', { ...devices['iPhone 13'], deviceScaleFactor: 2 });
      await h.goto(B + '/hochladen/meins');
      await h.waitForTimeout(1200);
      await h.screenshot({ path: BILDER + '3-mein-stoff-handy.png', fullPage: true });
      await h.goto(B + '/hochladen');
      await h.waitForTimeout(1200);
      await h.screenshot({ path: BILDER + '4-hochladen-handy.png', fullPage: false });
      await h.context().close();
    }
    const seiteId = sql(`select id from stoff_seite where thema_id='${T}' limit 1`);
    await a.goto(B + `/baukasten/${seiteId}`);
    pruef(new URL(a.url()).pathname === `/baukasten/${seiteId}`, 'Baukasten: eigene Seite bearbeiten geht');
    await c.goto(B + `/baukasten/${seiteId}`);
    pruef(new URL(c.url()).pathname !== `/baukasten/${seiteId}`, 'Baukasten: schueler.c nicht');

    console.log('4 Lerngruppe: gleich für die Gruppe freigegeben');
    await a.goto(B + '/hochladen');
    const bau2 = await bauen(a, `g:${G}`);
    pruef(sql(`select privat::text || '|' || coalesce(klasse_id::text,'') || '|' || coalesce(plan->>'sofort','') from stoff_bau where id=${bau2}`) === `false|${G}|true`, 'stoff_bau: Gruppe, nicht privat, sofort');
    pruef(await warte(() => ['fertig', 'erledigt'].includes(bauStatus(bau2)), 120000), `gebaut (Status ${bauStatus(bau2)})`);
    const T2 = themenVon(bau2).find((t) => Number(sql(`select count(*) from stoff_seite where thema_id='${t}'`)) > 0) || 'x/x';
    pruef(sql(`select privat::text || '|' || coalesce(klasse_id::text,'') from thema_info where thema_id='${T2}'`) === `false|${G}`, `Thema gehört der Gruppe (${T2})`);
    pruef(sql(`select t->>'status' from stoff_bau, jsonb_array_elements(plan->'themen') t where id=${bau2} and t->>'themaId'='${T2}'`) === 'freigegeben', 'ohne Klick für die Gruppe freigegeben');
    pruef((await status(c, `/${T2}`)) === 200, 'schueler.c (Mitglied) sieht es');
    pruef((await status(lb, `/${T2}`)) === 404, 'lehrer.b (kein Mitglied) nicht');

    console.log('4b Ohne Fach: „Nur für mich – die KI erkennt das Fach“ ist vorgewählt, kein eigenes Fach nötig');
    sql(`delete from rate_limit`);
    await a.goto(B + '/hochladen');
    pruef((await a.locator('#h-ziel').inputValue()) === 'ki', 'Vorgabe: „Nur für mich – die KI erkennt das Fach“');
    pruef(await a.locator('#h-mit-pruefung').isDisabled(), 'eigene Prüfung erst mit einem Fach');
    const bau3 = await bauen(a, 'ki');
    pruef(sql(`select privat::text || '|' || coalesce(fach,'-') || '|' || (klasse_id is null)::text from stoff_bau where id=${bau3}`) === 'true|-|true', 'stoff_bau: privat, ohne Fach, ohne Gruppe');
    pruef(await warte(() => ['fertig', 'erledigt'].includes(bauStatus(bau3)), 120000), `gebaut (Status ${bauStatus(bau3)})`);
    const T3 = themenVon(bau3).find((t) => Number(sql(`select count(*) from stoff_seite where thema_id='${t}'`)) > 0) || 'x/x';
    pruef(T3.startsWith('mathematik/'), `KI hat das Fach erkannt (${T3})`);
    pruef(sql(`select privat::text || '|' || coalesce(besitzer_id,'') from thema_info where thema_id='${T3}'`) === `true|${A}`, 'Thema privat, gehört schueler.a');
    pruef(sql(`select count(*) from fach_info where name like 'P74 Astronomie%'`) === '0', 'kein neues Fach für die ganze Plattform angelegt');
    pruef((await status(c, `/${T3}`)) === 404, 'schueler.c sieht es nicht');

    console.log('5 Für die Klasse freigegeben (wie im Admin)');
    sql(`update thema_info set privat = false, klasse_id = ${K9A} where thema_id = '${T}'`);
    await new Promise((r) => setTimeout(r, 1500));
    pruef((await status(a, `/${T}`)) === 200, 'schueler.a (9a) sieht es weiter');
    pruef((await status(c, `/${T}`)) === 404, 'schueler.c (8c) nicht');
    pruef((await status(lb, `/${T}`)) === 200, 'Lehrkräfte sehen Klassen-Stoff');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    aufraeumen();
    for (const z of vorher) { const [n, t, m] = z.split('|'); sql(`update "user" set tester = ${t === 't' || t === 'true'}, mind14 = ${m === '' ? 'null' : m === 'true' || m === 't'} where username = '${n}'`); }
    sql(`insert into funktion_schalter (schluessel, stufe) values ('selbst_bauen', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    if (einwilligungVorher) sql(`update ki_einwilligung set version = '${einwilligungVorher}' where user_id='${A}'`);
    else sql(`delete from ki_einwilligung where user_id='${A}'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
