// p196 · Dranbleiben auf „Heute“ – Schalter „zeit_plan“ und „bereit_tests“ (beide Vorgabe „tester“)
//   app/heute-dran-laden.tsx, app/ZeitPlan.tsx, app/HeuteDranKarten.tsx, lib/zeit-plan.ts, lib/dranbleiben-heute.ts,
//   lib/bereit-tests.ts. Reine Regeln: tests/einheit/dranbleiben-heute.ts.
// Eigene Personen in den Klassen von schueler.a: p196.a (Tester), p196.b (kein Tester). Daten per SQL für p196.a:
//   Prüfung „P196 Integral“ (Mathematik, Integralrechnung, in 2 Tagen), zwei fällige Fehler (Chemie zuerst, dann
//   Integralrechnung), gestern Kohlenwasserstoffe/Stoff offen (→ Wiederholen mit den Lernkarten), heute einmal der
//   Probetest der Integralrechnung offen, ein Übungsset zur Integralrechnung mit 8 von 10 im Prüfungsmodus.
// 1 Plan für 25 Minuten: 4 Schritte (Chemie · 1 Frage 2 Min → Chemie · Wiederholen 8 Min → Mathematik · Lernseite (neu)
//   10 Min → Mathematik · Abschluss 5 Min), 0 von 4 erledigt, Links; Zeitwahl 10 → 3 Schritte = 10 Min, 60 → 60 Min;
//   die Wahl bleibt nach dem Neuladen (Cookie)
// 2 Abhaken: 1 von 4, Balken, bleibt nach dem Neuladen; zurücknehmen
// 3 Bereit für die Tests: P196 Integral = 51 % (Aufruf 12 + Quote 0,8 × 55 − 5 für den offenen Fehler), die Prüfung ohne
//   Themen „Themen fehlen“, höchstens 3 Zeilen
// 4 Dunkel + Handy (390 px): kein waagrechtes Scrollen; Screenshots (auch für Alex)
// 5 Schalter aus: zeit_plan „aus“ → kein Plan, Bereitschaft bleibt; p196.b (kein Tester) sieht nichts davon
// Am Ende: Personen, Prüfung, Set weg, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P196_BILDER || path.join(__dirname, 'shots');
const ALEX = '/mnt/project-files/zusammen-lernen/gebaut/dran/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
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
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const keinScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const bilder = [];
async function shot(p, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const datei = path.join(SHOTS, `p196-${name}.png`);
  await p.screenshot({ path: datei, fullPage: true });
  bilder.push([datei, name]);
}

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert
const PERSONEN = [['p196.a', true], ['p196.b', false]];
const A = 'p196_a-id';
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const wien = (tage, zeit = '12:00') => `((${HEUTE} + ${tage}) + time '${zeit}') at time zone 'Europe/Vienna'`;
const SCHALTER = ['zeit_plan', 'bereit_tests'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const quiz = (id, frage) => JSON.stringify({ id, typ: 'quiz', titel: '', fragen: [{ frage, antworten: ['a', 'b'], richtig: 0, erklaerung: '' }] }).replace(/'/g, "''");

function aufraeumen() {
  sql(`delete from pruefung where titel like 'P196%';
    delete from seitenaufruf where user_id like 'p196_%';
    delete from "user" where username like 'p196.%';
    delete from rate_limit; delete from login_fehlversuch`);
}
function datenAnlegen() {
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen, neuigkeiten_gesehen_am)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'Pia', 'P196', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb, now() from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, '${id}-id', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);
  }
  sql(`insert into pruefung (fach, art, titel, datum, themen) values ('mathematik', 'Test', 'P196 Integral', ${HEUTE} + 2, '["integralrechnung"]'::jsonb)`);
  for (const id of ['p196_a-id', 'p196_b-id']) {
    sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, thema_id, titel, frage, deine, loesung, block) values ('${id}', 'p196:1', 'p196', 'chemie', 'chemie/kohlenwasserstoffe', 'P196 Alkane', 'P196 Frage 1', 'b', 'a', '${quiz('p196-q1', 'P196 Frage 1')}'::jsonb)`);
    sql(`insert into fehlerheft (user_id, schluessel, quelle, fach, thema_id, titel, frage, deine, loesung, block) values ('${id}', 'p196:2', 'p196', 'mathematik', 'mathematik/integralrechnung', 'P196 Integral', 'P196 Frage 2', 'b', 'a', '${quiz('p196-q2', 'P196 Frage 2')}'::jsonb)`);
    sql(`insert into seitenaufruf (user_id, thema_id, erstellt_am) values ('${id}', 'chemie/kohlenwasserstoffe/stoff', ${wien(-1)}), ('${id}', 'mathematik/integralrechnung/probetest', ${wien(0, '00:05')})`);
    const set = sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, bloecke, status) values ('${id}', 'P196 Integral-Set', 'mathematik', '["mathematik/integralrechnung"]', '["quiz"]', 'gemischt', 10, '[]', 'fertig') returning id`).split('\n')[0];
    sql(`insert into uebungs_versuch (set_id, user_id, modus, richtig, gesamt, note, erstellt_am) values (${set}, '${id}', 'pruefung', 8, 10, 2, ${wien(-2)})`);
  }
}

async function stufe(admin, K, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p110)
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

const schritte = (p) => p.locator('[data-test="zeit-schritt"]');
async function planLesen(p) {
  const n = await schritte(p).count();
  const liste = [];
  for (let i = 0; i < n; i++) {
    const s = schritte(p).nth(i);
    liste.push({ art: await s.getAttribute('data-art'), titel: await text(s.locator('.zp-titel')), min: Number((await text(s.locator('[data-test="zeit-minuten"]'))).replace(/\D/g, '')), href: await s.locator('.zp-titel').getAttribute('href'), unter: await text(s.locator('.zp-unter')) });
  }
  return liste;
}

(async () => {
  aufraeumen();
  datenAnlegen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'p196.a');
    seiten.push(a);
    await a.goto(B + '/');

    console.log('1 Plan für 25 Minuten');
    pruef((await a.locator('[data-test="zeit-plan"]').getAttribute('data-zeit')) === '25', 'Vorgabe 25 Minuten');
    let plan = await planLesen(a);
    console.log('   ', JSON.stringify(plan.map((x) => [x.titel, x.min])));
    pruef(plan.length === 4, '4 Schritte');
    pruef(plan.map((x) => x.art).join(',') === 'fehler,wiederholen,lesen,quiz', 'Reihenfolge Fehler → Wiederholen → Lernseite → Abschluss');
    pruef(plan.map((x) => x.min).join(',') === '2,8,10,5', 'Minuten 2 + 8 + 10 + 5');
    pruef(plan[0].titel === 'Chemie · 1 Frage' && /P196 Alkane/.test(plan[0].unter) && /fehlerheft/.test(plan[0].href), `Fehler: ${plan[0].titel} → ${plan[0].href}`);
    pruef(plan[1].titel === 'Chemie · Wiederholen' && plan[1].href === '/chemie/kohlenwasserstoffe/lernkarten', `Wiederholen: Lernkarten Kohlenwasserstoffe (${plan[1].href})`);
    pruef(plan[2].titel === 'Mathematik · Lernseite' && plan[2].href.startsWith('/mathematik/integralrechnung/') && /\(neu\)/.test(plan[2].unter), `Lernseite zur nächsten Prüfung, neu (${plan[2].href})`);
    pruef(plan[3].titel === 'Mathematik · Abschluss' && /\/mathematik\/integralrechnung\/(uebungen|probetest)/.test(plan[3].href), `Abschluss: Übungen (${plan[3].href})`);
    pruef((await text(a.locator('[data-test="zeit-plan-stand"]'))) === '0 von 4 erledigt', '0 von 4 erledigt');
    pruef((await a.locator('[data-test="zeit-los"]').count()) === 1, 'genau ein „Los“ (beim ersten offenen Schritt)');
    await shot(a, '01-heute-hell');

    await a.click('[data-test="zeit-10"]');
    plan = await planLesen(a);
    pruef(plan.length === 3 && plan.reduce((s, x) => s + x.min, 0) === 10 && !plan.some((x) => x.art === 'quiz'), `10 Min: 3 Schritte, zusammen 10 (${plan.map((x) => x.min).join('+')})`);
    pruef(/Dein Plan für 10 Minuten/.test(await text(a.locator('.zp-kopf h2'))), 'Titel „Dein Plan für 10 Minuten“');
    await a.click('[data-test="zeit-60"]');
    plan = await planLesen(a);
    pruef(plan.length >= 4 && plan.reduce((s, x) => s + x.min, 0) === 60, `60 Min: ${plan.length} Schritte, zusammen 60`);
    await a.reload();
    pruef((await a.locator('[data-test="zeit-plan"]').getAttribute('data-zeit')) === '60' && (await a.locator('[data-test="zeit-60"]').getAttribute('aria-pressed')) === 'true', 'Wahl bleibt nach dem Neuladen (60)');
    await a.click('[data-test="zeit-25"]');

    console.log('2 Abhaken');
    await schritte(a).nth(0).locator('input[type=checkbox]').check();
    pruef((await text(a.locator('[data-test="zeit-plan-stand"]'))) === '1 von 4 erledigt', '1 von 4 erledigt');
    const breite = await a.locator('.zp-karte .dran-balken i').evaluate((e) => e.style.width);
    pruef(breite === '25%', `Balken 25 % (${breite})`);
    pruef((await schritte(a).nth(0).getAttribute('data-erledigt')) !== null && (await schritte(a).nth(1).locator('[data-test="zeit-los"]').count()) === 1, '„Los“ wandert zum nächsten Schritt');
    await a.reload();
    pruef(await warte(async () => (await text(a.locator('[data-test="zeit-plan-stand"]'))) === '1 von 4 erledigt'), 'abgehakt bleibt nach dem Neuladen');
    await schritte(a).nth(0).locator('input[type=checkbox]').uncheck();
    pruef((await text(a.locator('[data-test="zeit-plan-stand"]'))) === '0 von 4 erledigt', 'zurücknehmen geht');

    console.log('3 Bereit für die Tests');
    const zeilen = a.locator('[data-test="bereit-zeile"]');
    const n = await zeilen.count();
    const werte = [];
    for (let i = 0; i < n; i++) werte.push([await text(zeilen.nth(i).locator('.bt-name')), await zeilen.nth(i).getAttribute('data-prozent')]);
    console.log('   ', JSON.stringify(werte));
    pruef(n >= 2 && n <= 3, `${n} Zeilen (höchstens 3)`);
    pruef(werte[0][0].startsWith('P196 Integral') && werte[0][1] === '51', `P196 Integral = 51 % (${werte[0][1]})`);
    pruef(werte.some(([, w]) => w === ''), 'Prüfung ohne Themen: kein Wert („Themen fehlen“)');
    pruef(/51 %/.test(await text(zeilen.first())), 'Zahl sichtbar');

    console.log('4 Dunkel und Handy');
    const d = await login(b, 'p196.a', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + '/');
    await d.waitForTimeout(400);
    const farben = await d.locator('.zp-karte').evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
    pruef(farben[0] !== farben[1] && (await keinScroll(d)), `dunkel lesbar (${farben.join(' auf ')})`);
    await shot(d, '02-heute-dunkel');
    const h = await login(b, 'p196.a', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + '/');
    await h.waitForTimeout(400);
    pruef(await keinScroll(h), 'Handy: kein waagrechtes Scrollen');
    const spalten = await h.locator('.zp-schritte').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
    pruef(spalten === 1, 'Handy: Schritte untereinander');
    await shot(h, '03-heute-handy');

    console.log('5 Schalter aus');
    const admin = await login(b, 'admin', {}, 'testtest1234');
    await stufe(admin, 'zeit_plan', 'aus');
    await a.goto(B + '/');
    pruef((await a.locator('[data-test="zeit-plan"]').count()) === 0 && (await a.locator('[data-test="bereit-tests"]').count()) === 1, 'zeit_plan aus: kein Plan, Bereitschaft bleibt');
    await stufe(admin, 'zeit_plan', 'tester');
    const nb = await login(b, 'p196.b');
    seiten.push(nb);
    await nb.goto(B + '/');
    pruef((await nb.locator('[data-test="zeit-plan"], [data-test="bereit-tests"], [data-test="wochenziel"]').count()) === 0, 'kein Tester: nichts davon');
    pruef((await nb.locator('.heute-raster').count()) === 1, 'kein Tester: „Heute“ wie vorher');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    aufraeumen();
    for (const k of SCHALTER) {
      if (VORHER[k]) sql(`update funktion_schalter set stufe = '${VORHER[k]}' where schluessel = '${k}'`);
      else sql(`delete from funktion_schalter where schluessel = '${k}'`);
    }
    await b.close();
    try {
      fs.mkdirSync(ALEX, { recursive: true });
      for (const [datei, name] of bilder) fs.copyFileSync(datei, path.join(ALEX, `heute-${name.replace(/^\d+-heute-/, '')}.png`));
    } catch { /* Netzlaufwerk nicht da (CI) – egal */ }
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
