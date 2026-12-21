// Etappe 4: Schüler-Upload in Gruppen mit KI-Vorprüfung (lib/schueler-upload.ts, lib/vorpruefung.ts, lib/stoff-bau.ts mit
// stoff_bau.klasse_id, app/gruppen/[id]/hochladen, Sichtbarkeit lib/zugang.ts, Gruppe löschen lib/gruppen.ts;
// KI-Antworten: vorpruefungAntwort und „P89 Bruchrechnen“ in klaerenAntwort in mock.js, Prompts in mock-vorpruefung.json):
// 1 Schalter „schueler_upload“ auf „tester“: schueler.a (Tester, Gruppen-Admin) sieht „Unterlagen hochladen“, schueler.c
//   (Mitglied, kein Tester) nicht – und bekommt die Seite auch direkt nicht
// 2 schueler.a lädt ein Heft-Foto hoch: Hinweistext, kein Fach-/Kurs-Feld, Vorprüfung (Haiku) „ok“ und gespeichert,
//   Kosten mitgezählt, Klär-Chat, „Jetzt bauen“, Thema als Entwurf (gehört schon der Gruppe, unsichtbar), Vorschau
// 3 „Für die Gruppe freigeben“: thema_info besitzer = schueler.a, klasse_id = Gruppe, ki = true; Thema sichtbar
// 4 schueler.c (Mitglied) sieht es unter „Lernstoff der Gruppe“ und öffnet es; lehrerin (kein Mitglied) nicht – weder
//   direkt noch in der Suche; der Admin schon
// 5 „p89-selfie“ → Vorprüfung lehnt ab: Status fehler mit freundlichem Grund, zählt nicht zum Monatslimit
// 6 „p89-unsicher“ → geht weiter (Klär-Chat), aber eine Meldung (quelle vorpruefung, thema_id '') liegt im Admin
// 7 Gruppe löschen → Lernstoff der Gruppe ist mit weg
// Testdaten sind erfunden (alles mit „P89“ / „p89-“). Am Ende: Gruppe, Themen, Stapel, Material, Meldungen, Tester weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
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
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };

const A = sql(`select id from "user" where username='schueler.a'`);
const C = sql(`select id from "user" where username='schueler.c'`);
const VORPRUEFUNG = __dirname + '/mock-vorpruefung.json';
const weg = (f) => { try { fs.unlinkSync(f); } catch {} };
const vorpruefungen = () => { try { return JSON.parse(fs.readFileSync(VORPRUEFUNG, 'utf8')); } catch { return []; } };
const letzterBau = () => Number(sql(`select coalesce(max(id),0) from stoff_bau where user_id='${A}'`));
const bauStatus = (id) => sql(`select status from stoff_bau where id=${id}`);
const zaehltImMonat = () => Number(sql(`select count(*) from stoff_bau where user_id='${A}' and status <> 'fehler' and erstellt_am >= date_trunc('month', now())`));

// Testbilder: Kopien von heft.png mit sprechenden Namen (der Mock erkennt sie am Titel)
const ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'p89-'));
const bild = (name) => { const z = path.join(ORDNER, name); fs.copyFileSync(__dirname + '/heft.png', z); return z; };
const HEFT = bild('p89-heft.png'), SELFIE = bild('p89-selfie.png'), UNSICHER = bild('p89-unsicher.png');

function aufraeumen() {
  const material = sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where user_id='${A}'`).split(',').filter(Boolean);
  sql(`delete from meldung where stoff_bau_id in (select id from stoff_bau where user_id='${A}') or text like '%P89%' or thema_id like '%/p89-%';
    delete from ki_auftrag where thema_id like '%/p89-%';
    delete from stoff_seite where thema_id like '%/p89-%';
    delete from thema_info where thema_id like '%/p89-%';
    delete from stoff_thema where slug like 'p89-%';
    delete from stoff_bau where user_id='${A}';
    delete from ki_nutzung where user_id='${A}' and zweck in ('vorpruefung', 'stoff_chat', 'stoff_plan');
    delete from klasse where name like 'p89-%';
    delete from rate_limit`);
  if (material.length) try { sql(`delete from material where id in (${material.join(',')})`); } catch (e) { console.log('  (Material nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
  sql(`delete from material where besitzer_id='${A}' and titel like 'p89-%'`);
}

/** Datei wählen, Haken, Hinweis, „Mach daraus Stoff“ → id des neuen Stapels */
async function hochladen(p, datei, hinweis) {
  await p.locator('main label.haken input[type=checkbox]:not(#h-gleich)').check();
  await p.setInputFiles('#h-dateien', [datei]);
  await p.waitForSelector('text=1 Datei bereit', { timeout: 20000 });
  await p.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
  await p.fill('#h-hinweis', hinweis);
  const vorher = letzterBau();
  await p.getByRole('button', { name: 'Mach daraus Stoff' }).click();
  pruef(await warte(() => letzterBau() > vorher, 15000), `Stapel angelegt (${path.basename(datei)})`);
  return letzterBau();
}

(async () => {
  aufraeumen();
  weg(VORPRUEFUNG);
  const b = await chromium.launch();
  const seiten = [];
  try {
    // Schalter auf „tester“ (wie in den Grunddaten), nur schueler.a ist Tester
    sql(`insert into funktion_schalter (schluessel, stufe) values ('schueler_upload', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`update "user" set tester = (username = 'schueler.a') where username in ('schueler.a', 'schueler.c')`);
    // Tester sehen auch die Eltern-Zustimmung (eltern_zustimmung, in den Grunddaten auf tester): schueler.a ist mindestens 14
    sql(`update "user" set mind14 = true where username = 'schueler.a'`);
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p89-Lerngruppe', '2026/27', 'P89T-ESTG', 'gruppe', '${A}') returning id`).split('\n')[0]);
    // Etappe 8: Gruppen-Links /gruppen/<name>-<kurzid>
    const GP = '/gruppen/p89-lerngruppe-' + sql(`select lower(kurz_id) from klasse where id = ${G}`);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${C}', 'schueler')`);

    console.log('1 Schalter und Recht: nur Tester mit „beitragen“ sehen „Unterlagen hochladen“');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);
    // der Server merkt sich die Schalter bis zu 30 Sekunden
    pruef(await warte(async () => { await a.goto(B + `/gruppen/${G}`); return (await a.locator('[data-test=unterlagen-hochladen]').count()) === 1; }, 40000), 'schueler.a (Tester): Link „Unterlagen hochladen“');
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.locator('[data-test=unterlagen-hochladen]').count()) === 0, 'schueler.c (kein Tester): kein Link');
    const direkt = await c.goto(B + `/gruppen/${G}/hochladen`);
    pruef(direkt.status() === 404, `schueler.c: Seite direkt → 404 (${direkt.status()})`);
    const api = await c.request.put(B + `/api/material/hochladen?name=p89-x.png&urheberrecht=1&gruppe=${G}`, { data: fs.readFileSync(HEFT), headers: { 'content-type': 'application/octet-stream' } });
    pruef(api.status() === 403, `schueler.c: Upload am Server abgelehnt (${api.status()})`);
    const ohneGruppe = await a.request.put(B + `/api/material/hochladen?name=p89-x.png&urheberrecht=1`, { data: fs.readFileSync(HEFT), headers: { 'content-type': 'application/octet-stream' } });
    pruef(ohneGruppe.status() === 403, `schueler.a ohne Gruppe: weiterhin nur für Lehrkräfte (${ohneGruppe.status()})`);

    console.log('2 Hochladen, Vorprüfung ok, Klären, bauen');
    await a.click('[data-test=unterlagen-hochladen]');
    await a.waitForURL(B + GP + '/hochladen');
    const kopf = await text(a);
    pruef(kopf.includes('Keine Fotos von Personen') && kopf.includes('KI') && kopf.includes('Fehler enthalten'), 'Hinweistext (eigene Unterlagen, keine Personen, KI kann Fehler machen)');
    pruef((await a.locator('#h-fach').count()) === 0 && (await a.locator('#h-kurs').count()) === 0 && (await a.locator('#h-stufe').count()) === 0, 'kein Fach-, Kurs- oder Stufen-Feld');
    const bau1 = await hochladen(a, HEFT, 'P89 Bruchrechnen bitte');
    pruef(sql(`select klasse_id from stoff_bau where id=${bau1}`) === String(G), 'stoff_bau.klasse_id = Gruppe');
    pruef(await warte(() => bauStatus(bau1) === 'klaert', 60000), `Vorprüfung + Klär-Chat fertig (Status ${bauStatus(bau1)})`);
    const vp = JSON.parse(sql(`select coalesce(vorpruefung, 'null'::jsonb) from stoff_bau where id=${bau1}`) || 'null');
    pruef(vp && vp.ok === true && vp.unsicher === false, 'Vorprüfung gespeichert: ok');
    const anfrage = vorpruefungen().at(-1) || {};
    pruef(String(anfrage.model).includes('haiku') && anfrage.hatFormat, `Vorprüfung mit Haiku und strukturierter Ausgabe (${anfrage.model})`);
    pruef(Number(sql(`select count(*) from ki_nutzung where user_id='${A}' and zweck='vorpruefung'`)) >= 1, 'Kosten der Vorprüfung in ki_nutzung');
    pruef(Number(sql(`select kosten_mikro from stoff_bau where id=${bau1}`)) > 0, 'Kosten beim Stapel mitgezählt');
    pruef(sql(`select count(*) from meldung where stoff_bau_id=${bau1}`) === '0', 'keine Meldung bei „ok“');
    await a.reload();
    const karte = a.locator('.bau-karte').first();
    pruef((await karte.innerText()).includes('P89 Ich sehe Bruchrechnen.'), 'Klär-Chat zeigt die KI-Nachricht');
    pruef((await karte.innerText()).includes('KI-Kosten') === false, 'keine Kosten-Zeile für Schüler');
    await karte.getByRole('button', { name: 'Jetzt bauen' }).click();
    pruef(await warte(() => bauStatus(bau1) === 'fertig', 90000), `gebaut (Status ${bauStatus(bau1)})`);
    const themaId = sql(`select thema_id from thema_info where klasse_id=${G} and thema_id like '%/p89-%' limit 1`);
    pruef(/^mathematik\/p89-bruchrechnen/.test(themaId), `Thema angelegt und gehört schon der Gruppe (${themaId})`);
    const slug = themaId.split('/')[1];
    pruef(sql(`select sichtbar from stoff_thema where fach='mathematik' and slug='${slug}'`) === 'f', 'Entwurf: Thema noch unsichtbar');
    const vorC = await c.goto(B + `/${themaId}`);
    pruef(vorC.status() === 404, `vor der Freigabe sieht schueler.c es nicht (${vorC.status()})`);
    await a.reload();
    const link = a.locator('.bau-karte').first().locator(`a[href^="${GP}/hochladen/vorschau/"]`).first();
    pruef((await link.count()) === 1, 'Seite verlinkt die Vorschau der Gruppe');
    await link.click();
    await a.waitForURL(new RegExp(`${GP}/hochladen/vorschau/\\d+`));
    pruef(((await a.locator('main').first().textContent()) ?? '').includes('Entwurf') && (await a.locator('.bk-seite').count()) === 1, 'Vorschau zeigt den Entwurf');
    await a.goBack();

    console.log('3 Für die Gruppe freigeben');
    await a.goto(B + `/gruppen/${G}/hochladen`);
    await a.locator('.bau-karte').first().getByRole('button', { name: 'Für die Gruppe freigeben', exact: true }).click();
    pruef(await warte(() => sql(`select ki from thema_info where thema_id='${themaId}'`) === 't', 20000), 'thema_info.ki = true');
    pruef(sql(`select besitzer_id from thema_info where thema_id='${themaId}'`) === A, 'Besitzer = schueler.a');
    pruef(sql(`select klasse_id from thema_info where thema_id='${themaId}'`) === String(G), 'klasse_id = Gruppe');
    pruef(sql(`select sichtbar from stoff_thema where fach='mathematik' and slug='${slug}'`) === 't', 'Thema jetzt sichtbar');

    console.log('4 Mitglied sieht es, Lehrkraft (kein Mitglied) nicht, Admin schon');
    await c.goto(B + `/gruppen/${G}`);
    const lern = await text(c, '#lernstoff');
    pruef(lern.includes('P89 Bruchrechnen'), '„Lernstoff der Gruppe“ zeigt das Thema');
    await c.locator(`#lernstoff a[href="/${themaId}"]`).click();
    await c.waitForURL(B + `/${themaId}`);
    pruef((await text(c)).includes('P89 Bruchrechnen'), 'schueler.c öffnet das Thema');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    const lt = await l.goto(B + `/${themaId}`);
    pruef(lt.status() === 404, `lehrerin: Thema nicht gefunden (${lt.status()})`);
    await l.goto(B + '/suche?q=' + encodeURIComponent('P89 Bruchrechnen'));
    pruef((await l.locator(`main a[href^="/${themaId}"]`).count()) === 0, 'lehrerin: nicht in der Suche');
    await c.goto(B + '/suche?q=' + encodeURIComponent('P89 Bruchrechnen'));
    pruef((await c.locator(`main a[href^="/${themaId}"]`).count()) > 0, 'schueler.c: in der Suche');
    const adm = await login(b, 'admin', 'testtest1234');
    seiten.push(adm);
    const at = await adm.goto(B + `/${themaId}`);
    pruef(at.status() === 200, `Admin sieht das Thema (${at.status()})`);

    console.log('5 Selfie: Vorprüfung lehnt ab');
    const monatVorher = zaehltImMonat();
    await a.goto(B + `/gruppen/${G}/hochladen`);
    const bau2 = await hochladen(a, SELFIE, 'P89 Bruchrechnen');
    pruef(await warte(() => bauStatus(bau2) === 'fehler', 60000), `abgelehnt (Status ${bauStatus(bau2)})`);
    const grund = sql(`select coalesce(fehler, '') from stoff_bau where id=${bau2}`);
    pruef(grund.includes('Personen') && grund.includes('p89-selfie'), `freundlicher Grund mit Datei („${grund.slice(0, 120)}“)`);
    pruef(JSON.parse(sql(`select vorpruefung from stoff_bau where id=${bau2}`)).ok === false, 'vorpruefung.ok = false');
    pruef(zaehltImMonat() === monatVorher, 'zählt nicht zum Monatslimit');
    pruef(sql(`select coalesce(jsonb_array_length(chat), 0) from stoff_bau where id=${bau2}`) === '0', 'kein Klär-Chat');
    await a.reload();
    pruef((await a.locator('.bau-karte').first().innerText()).includes('Personen'), 'Karte zeigt den Grund');

    console.log('6 Unsicher: geht weiter, Meldung für den Admin');
    const bau3 = await hochladen(a, UNSICHER, 'P89 Bruchrechnen');
    pruef(await warte(() => bauStatus(bau3) === 'klaert', 60000), `geht weiter zum Klären (Status ${bauStatus(bau3)})`);
    const m = sql(`select quelle || '|' || grund || '|' || status || '|' || thema_id || '|' || coalesce(klasse_id::text, '') from meldung where stoff_bau_id=${bau3}`);
    pruef(m === `vorpruefung|vorpruefung|neu||${G}`, `Meldung angelegt (${m})`);
    await a.reload();
    await a.locator('.bau-karte').first().getByRole('button', { name: 'Abbrechen' }).click();
    pruef(await warte(() => bauStatus(bau3) === 'verworfen', 15000), 'abgebrochen');

    console.log('7 Gruppe löschen: Lernstoff ist mit weg');
    await a.goto(B + `/gruppen/${G}`);
    await a.getByRole('button', { name: /Gruppe löschen/ }).click();
    await a.getByLabel('Name zur Bestätigung').fill('p89-Lerngruppe');
    await a.getByRole('button', { name: 'Endgültig löschen' }).click();
    await a.waitForURL(B + '/gruppen');
    pruef(sql(`select count(*) from stoff_thema where slug like 'p89-%'`) === '0', 'Themen der Gruppe gelöscht');
    pruef(sql(`select count(*) from thema_info where thema_id like '%/p89-%'`) === '0', 'thema_info weg');
    pruef(sql(`select count(*) from stoff_seite where thema_id like '%/p89-%'`) === '0', 'Seiten weg');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    aufraeumen();
    // mind14 = true wie in den Grunddaten (ohne Antwort käme nach dem Anmelden das Fenster „Bist du mindestens 14?“)
    sql(`update "user" set tester = false, mind14 = true where username in ('schueler.a', 'schueler.c')`);
    sql(`insert into funktion_schalter (schluessel, stufe) values ('schueler_upload', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    weg(VORPRUEFUNG);
    fs.rmSync(ORDNER, { recursive: true, force: true });
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
