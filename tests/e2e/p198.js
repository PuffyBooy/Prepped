// p198 · Fokus-Sitzung beim Üben – Schalter „fokus_sitzung“ (Vorgabe „tester“)
//   components/ueben/FokusSitzung.tsx (+ fokus.css, fokus-texte.ts), components/bloecke/ErgebnisSammler.tsx (melden),
//   app/uebungen/[id]/page.tsx + SetAnsicht.tsx (Prüfungsmodus aus), app/[fach]/[thema]/[bereich]/page.tsx (Lernseiten-Quiz),
//   components/mitdenken/TippAngebot.tsx (ein Platz für ungefragte Angebote).
// Eigene Personen in den Klassen von schueler.a: p198.a (Tester), p198.b (kein Tester); je ein Übungsset zur
// Integralrechnung: Lückentext mit 3 Lücken, 3 Lückentexte mit je 1 Lücke, ein Quiz mit 5 Fragen.
// 1 Leiste rechts: Uhr 25:00 „bereit“, Diese Sitzung 0/0; 3 Lücken richtig → 3/3, 3 in Folge, „Noch 2 Aufgaben“
// 2 Drei verschiedene Aufgaben falsch → ruhige Karte (Meist: zwei Buchstaben vertauscht) mit Kurz erklärt / Leichtere
//   Aufgabe / Weiter so; „Weiter so“ schließt sie; Links zeigen auf die Lernseite bzw. ein leichteres neues Set
// 3 Quiz mit 5 richtigen → „Neu sicher: Integralrechnung“, „Geschafft“
// 4 Uhr (Playwright-Uhr): 25 Minuten → Pausen-Vorschlag → Pause 5 Min → Pause vorbei
// 5 Prüfungsmodus: keine Leiste
// 6 Lernseite mit Quiz: Leiste erst nach der ersten Antwort
// 7 Handy (390 px, dunkel): Leiste oben eingeklappt, kein waagrechtes Scrollen; Screenshots (auch für Alex)
// 8 Schalter aus / kein Tester: keine Leiste, Set-Seite wie vorher
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = process.env.P198_BILDER || path.join(__dirname, 'shots');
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
async function shot(p, name, ganz = false) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const datei = path.join(SHOTS, `p198-${name}.png`);
  await p.screenshot({ path: datei, fullPage: ganz });
  bilder.push([datei, name]);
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

const PW = 'schueler.apass1';
const PERSONEN = [['p198.a', true], ['p198.b', false]];
const THEMA = 'mathematik/lineare-funktionen';
const SCHALTER = ['fokus_sitzung'];
const VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${k}'), '')`)]));
const BLOECKE = [
  { id: 'p198-l', typ: 'lueckentext', titel: 'P198 Drei Lücken', text: 'Eins [[Apfel]], zwei [[Birne]], drei [[Kirsche]].' },
  { id: 'p198-f1', typ: 'lueckentext', titel: 'P198 Falsch 1', text: 'Das [[Haus]] steht.' },
  { id: 'p198-f2', typ: 'lueckentext', titel: 'P198 Falsch 2', text: 'Der [[Baum]] wächst.' },
  { id: 'p198-f3', typ: 'lueckentext', titel: 'P198 Falsch 3', text: 'Der [[Tisch]] ist rund.' },
  { id: 'p198-q', typ: 'quiz', titel: 'P198 Quiz', fragen: [1, 2, 3, 4, 5].map((n) => ({ frage: `P198 Was ist ${n}+${n}?`, antworten: [String(n + n), String(n + n + 1)], richtig: 0, erklaerung: '' })) },
];
const QUIZ = [{ id: 'p198-sq', typ: 'quiz', titel: 'P198 Seiten-Quiz', fragen: [{ frage: 'P198 Was ist 1+1?', antworten: ['2', '3'], richtig: 0, erklaerung: '' }] }];
const SETS = {};

function aufraeumen() {
  sql(`delete from stoff_seite where slug like 'p198-%';
    delete from "user" where username like 'p198.%';
    delete from rate_limit; delete from login_fehlversuch`);
}
function datenAnlegen() {
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen, neuigkeiten_gesehen_am)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'Pia', 'P198', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb, now() from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, '${id}-id', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);
    SETS[n] = sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, bloecke, status) values ('${id}-id', 'P198 Fokus-Set', 'mathematik', '["mathematik/integralrechnung"]', '["lueckentext","quiz"]', 'gemischt', 12, '${JSON.stringify(BLOECKE).replace(/'/g, "''")}'::jsonb, 'fertig') returning id`).split('\n')[0];
  }
  sql(`insert into stoff_seite (thema_id, slug, titel, bloecke, sichtbar) values ('${THEMA}', 'p198-quiz', 'P198 Quiz', '${JSON.stringify(QUIZ)}'::jsonb, true)`);
}

const L = (p, sel) => p.locator(`[data-test="fokus-leiste"] [data-test="${sel}"]`);
const luecke = (p, i) => p.locator('.bk-lueckentext').nth(i);
async function lueckePruefen(p, i, werte) {
  const b = luecke(p, i);
  // erst nach dem Hydrieren tippen (sonst setzt React die Eingabe zurück)
  await b.page().waitForLoadState('networkidle').catch(() => {});
  for (let j = 0; j < werte.length; j++) {
    const feld = b.locator('input').nth(j);
    await warte(async () => { await feld.fill(werte[j]); await b.page().waitForTimeout(100); return (await feld.inputValue()) === werte[j]; });
  }
  await b.getByRole('button', { name: 'Prüfen', exact: true }).click();
}
async function quizRichtig(p, quiz, n) {
  for (let i = 0; i < n; i++) await quiz.getByRole('radiogroup').nth(i).getByRole('radio').first().click(); // richtig ist immer A
  await quiz.getByRole('button', { name: 'Auswerten' }).click();
}

(async () => {
  aufraeumen();
  datenAnlegen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'p198.a');
    seiten.push(a);
    await a.goto(`${B}/uebungen/${SETS['p198.a']}`);

    console.log('1 Leiste');
    await L(a, 'fokus-uhr').waitFor({ timeout: 15000 });
    pruef((await L(a, 'fokus-uhr').getAttribute('data-phase')) === 'bereit' && (await text(L(a, 'fokus-zeit'))) === '25:00', 'Uhr: 25:00, startet mit der ersten Antwort');
    pruef((await text(L(a, 'fokus-richtig'))) === '0 / 0', 'Diese Sitzung: 0 / 0');
    pruef((await a.locator('[data-test="fokus-leiste"] .beta-abzeichen').count()) === 1, 'Beta-Abzeichen');
    pruef(await a.locator('[data-test="fokus-mobil"]').isHidden(), 'Desktop: mobile Leiste versteckt');
    await lueckePruefen(a, 0, ['Apfel', 'Birne', 'Kirsche']);
    pruef(await warte(async () => (await text(L(a, 'fokus-richtig'))) === '3 / 3'), `3 Lücken richtig: ${await text(L(a, 'fokus-richtig'))}`);
    pruef((await text(L(a, 'fokus-folge'))) === '3', '3 in Folge');
    pruef((await L(a, 'fokus-uhr').getAttribute('data-phase')) === 'fokus', 'Uhr läuft');
    const fast = L(a, 'fokus-fast');
    pruef((await fast.getAttribute('data-noch')) === '2' && /Noch 2 Aufgaben/.test(await text(fast)) && /Integralrechnung/.test(await text(fast)), `Fast geschafft: ${await text(fast)}`);

    console.log('2 Fehlerserie');
    await lueckePruefen(a, 1, ['Hasu']);
    await a.locator('.bk-lueckentext').nth(1).getByRole('button', { name: 'Nochmal', exact: true }).click({ timeout: 5000 });
    await lueckePruefen(a, 1, ['Hsau']); // dieselbe Aufgabe nochmal falsch zählt nicht doppelt
    await lueckePruefen(a, 2, ['Buam']);
    await a.waitForTimeout(400);
    pruef((await a.locator('[data-test="fokus-serie"]').count()) === 0, 'nach 2 verschiedenen Fehlern: noch keine Karte');
    await lueckePruefen(a, 3, ['Tsich']);
    const serie = a.locator('[data-test="fokus-serie"]');
    await serie.waitFor({ timeout: 5000 });
    pruef((await serie.getAttribute('data-art')) === 'buchstaben_vertauscht' && /zwei Buchstaben vertauscht/.test(await text(serie)), `Karte: ${await text(serie)}`);
    pruef((await serie.getByRole('link', { name: /Kurz erklärt/ }).getAttribute('href')) === '/mathematik/integralrechnung', 'Kurz erklärt → Lernseite');
    const leichter = await serie.getByRole('link', { name: 'Leichtere Aufgabe' }).getAttribute('href');
    pruef(/^\/uebungen\/neu\?/.test(leichter) && /schwierigkeit=leicht/.test(leichter) && /thema=/.test(leichter), `Leichtere Aufgabe → ${leichter}`);
    pruef((await text(L(a, 'fokus-folge'))) === '0' && (await L(a, 'fokus-fast').count()) === 0, 'in Folge 0, „Fast geschafft“ weg');
    const box = await serie.boundingBox();
    pruef(box && box.y + box.height <= 900 + 1, 'Karte unten im Bild');
    await shot(a, '01-ueben-hell');
    await a.click('[data-test="fokus-serie-weiter"]');
    pruef(await warte(async () => (await serie.count()) === 0), 'Weiter so: Karte weg');

    console.log('3 Sicher');
    await quizRichtig(a, a.locator('.bk-quiz').first(), 5);
    pruef(await warte(async () => (await text(L(a, 'fokus-sicher'))) === 'Integralrechnung'), `Neu sicher: ${await text(L(a, 'fokus-sicher'))}`);
    pruef((await L(a, 'fokus-fast').getAttribute('data-noch')) === '0' && /Geschafft/i.test(await text(L(a, 'fokus-fast'))), `Geschafft: ${await text(L(a, 'fokus-fast'))}`);
    pruef((await text(L(a, 'fokus-richtig'))) === '8 / 12', `Diese Sitzung (dieselbe Aufgabe zweimal falsch zählt hier zweimal): ${await text(L(a, 'fokus-richtig'))}`);
    await a.reload();
    pruef(await warte(async () => (await text(L(a, 'fokus-sicher'))) === 'Integralrechnung'), 'nach dem Neuladen: Sitzung bleibt (sessionStorage)');
    const dunkel = await login(b, 'p198.a', { colorScheme: 'dark' });
    seiten.push(dunkel);
    await dunkel.goto(`${B}/uebungen/${SETS['p198.a']}`);
    await lueckePruefen(dunkel, 0, ['Apfel', 'Birne', 'Kirsche']);
    await warte(async () => (await text(L(dunkel, 'fokus-richtig'))) === '3 / 3');
    await dunkel.waitForTimeout(1500);
    await shot(dunkel, '02-ueben-dunkel');

    console.log('4 Uhr');
    const u = await login(b, 'p198.a');
    seiten.push(u);
    await u.clock.install();
    await u.goto(`${B}/uebungen/${SETS['p198.a']}`);
    await L(u, 'fokus-uhr').waitFor();
    await lueckePruefen(u, 0, ['Apfel', 'x', 'Kirsche']);
    pruef(await warte(async () => (await L(u, 'fokus-uhr').getAttribute('data-phase')) === 'fokus'), 'Fokus läuft');
    await u.clock.fastForward('10:00');
    pruef(await warte(async () => /^1[45]:\d\d$/.test(await text(L(u, 'fokus-zeit')))), `nach 10 Minuten: ${await text(L(u, 'fokus-zeit'))}`);
    await u.clock.fastForward('15:01');
    pruef(await warte(async () => (await L(u, 'fokus-uhr').getAttribute('data-phase')) === 'pauseVorschlag'), 'nach 25 Minuten: Pausen-Vorschlag');
    await L(u, 'fokus-pause-starten').click();
    pruef(await warte(async () => (await L(u, 'fokus-uhr').getAttribute('data-phase')) === 'pause' && /^[45]:\d\d$/.test(await text(L(u, 'fokus-zeit')))), `Pause: ${await text(L(u, 'fokus-zeit'))}`);
    await u.clock.fastForward('05:01');
    pruef(await warte(async () => (await L(u, 'fokus-uhr').getAttribute('data-phase')) === 'pauseVorbei'), 'Pause vorbei');

    console.log('5 Prüfungsmodus');
    await a.locator('span.reihe:has(select[aria-label="Zeit für den Prüfungsmodus"]) > button.knopf').click();
    pruef(await warte(async () => (await a.locator('[data-test="fokus-leiste"]').count()) === 0), 'Prüfungsmodus: keine Leiste');
    pruef((await a.locator('.uebung-uhr').count()) === 1, 'Prüfungsuhr da');

    console.log('6 Lernseite');
    await a.goto(`${B}/${THEMA}/p198-quiz`);
    await a.locator('.bk-quiz').waitFor();
    await a.evaluate(() => sessionStorage.removeItem('prepped-fokus'));
    await a.reload();
    await a.locator('.bk-quiz').waitFor();
    await a.waitForTimeout(500);
    pruef((await a.locator('[data-test="fokus-leiste"]').count()) === 0, 'beim Lesen: keine Leiste');
    await a.locator('.bk-quiz').getByRole('radio').first().click();
    await a.locator('.bk-quiz').getByRole('button', { name: 'Auswerten' }).click();
    pruef(await warte(async () => (await text(L(a, 'fokus-richtig'))) === '1 / 1'), `nach der ersten Antwort: Leiste, 1 / 1 (${await text(L(a, 'fokus-richtig'))})`);

    console.log('7 Handy');
    const h = await login(b, 'p198.a', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(`${B}/uebungen/${SETS['p198.a']}`);
    const mobil = h.locator('[data-test="fokus-mobil"]');
    await mobil.waitFor();
    pruef((await mobil.isVisible()) && (await h.locator('[data-test="fokus-leiste"]').isHidden()), 'Handy: Leiste oben, rechte Spalte weg');
    await lueckePruefen(h, 0, ['Apfel', 'Birne', 'Kirsche']);
    pruef(await warte(async () => /3\s*\/\s*3/.test(await text(mobil.locator('summary')))), `eingeklappt: ${await text(mobil.locator('summary'))}`);
    await mobil.locator('summary').click();
    pruef(await mobil.locator('[data-test="fokus-richtig"]').isVisible(), 'aufgeklappt: Diese Sitzung');
    pruef(await keinScroll(h), 'kein waagrechtes Scrollen');
    await h.evaluate(() => window.scrollTo(0, 0));
    await h.waitForTimeout(600); // Aufklapp-Animation
    await shot(h, '03-ueben-handy');

    console.log('8 Schalter aus / kein Tester');
    const admin = await login(b, 'admin', {}, 'testtest1234');
    await stufe(admin, 'fokus_sitzung', 'aus');
    await a.goto(`${B}/uebungen/${SETS['p198.a']}`);
    await a.locator('.bk-lueckentext').first().waitFor();
    pruef((await a.locator('[data-test="fokus-leiste"], [data-test="fokus-mobil"]').count()) === 0 && (await a.locator('.fokus-seite').count()) === 0, 'aus: keine Leiste, Set-Seite wie vorher');
    await stufe(admin, 'fokus_sitzung', 'tester');
    const nb = await login(b, 'p198.b');
    seiten.push(nb);
    await nb.goto(`${B}/uebungen/${SETS['p198.b']}`);
    await nb.locator('.bk-lueckentext').first().waitFor();
    await lueckePruefen(nb, 1, ['x']); await lueckePruefen(nb, 2, ['x']); await lueckePruefen(nb, 3, ['x']);
    await nb.waitForTimeout(500);
    pruef((await nb.locator('[data-test="fokus-leiste"], [data-test="fokus-mobil"], [data-test="fokus-serie"]').count()) === 0, 'kein Tester: keine Leiste, keine Fehlerserie');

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
      for (const [datei, name] of bilder) fs.copyFileSync(datei, path.join(ALEX, `${name.replace(/^\d+-/, '')}.png`));
    } catch { /* Netzlaufwerk nicht da (CI) – egal */ }
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
