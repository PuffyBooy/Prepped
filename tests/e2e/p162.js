// „Erklär's mir zurück“ (Schalter „erklaer_zurueck“) · /uebungen/erklaeren, lib/erklaer-zurueck.ts, app/uebungen/erklaeren/
//   KI-Antworten von tests/e2e/mock.js („P162“, erkannt an „mit dem Lernstoff (Feynman-Methode)“, Prompt nach mock-erklaer.json)
// 1 Einstieg: Knopf auf der Themenseite, Kachel unter Üben; ohne ?thema= erst Thema wählen (nur sichtbare Themen)
// 2 mind14 = null (Test-Personen): KI gesperrt – freundlicher Hinweis, Abschicken aus, auch die Server-Aktion lehnt ab
// 3 mind14 = true: zu kurzer Text abgelehnt (Wortzähler), Erklärung → Ergebnis mit Ring/Prozent und allen drei Teilen,
//   Prompt enthält Lernstoff, Erklärung und strukturierte Ausgabe
// 4 Nachfrage beantworten → zweite Runde (Antwort mitbewertet, neue Abdeckung, „vorher 58 %“), dieselbe Zeile in der DB
// 5 „Mit dem Tutor klären“ → /tutor?frage=… (Frage steht im Eingabefeld)
// 6 Verlauf mit Prozent und Datum, zweiter Versuch, „Ansehen“, Löschen (eigene Versuche)
// 7 Handy (390 px) und dunkel; Screenshots: Schreiben, Ergebnis, Verlauf, Handy, dunkel
// 8 Schalter aus: kein Knopf, keine Kachel, Seite abgeschaltet – wie vorher
// Am Ende: eigene Versuche weg, mind14 wie vorher, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (p, name, opt = {}) => { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); return p.screenshot({ path: path.join(SHOTS, `p162-${name}.png`), ...opt }); };
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const K = 'erklaer_zurueck';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const A = sql(`select id from "user" where username = 'schueler.a'`);
const MIND14_VORHER = sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`);
const THEMA = 'mathematik/integralrechnung';
const SEITE = '/uebungen/erklaeren?thema=' + encodeURIComponent(THEMA);
const MOCK = __dirname + '/mock-erklaer.json';
const versucheWeg = () => sql(`delete from erklaer_versuch where user_id = '${A}'`);
const anzahl = () => Number(sql(`select count(*) from erklaer_versuch where user_id = '${A}'`));

const ERKLAERUNG = 'Also stell dir vor, eine lineare Funktion ist wie ein Handytarif. Du zahlst jeden Monat eine Grundgebühr, das ist d, '
  + 'und für jede Minute kommt gleich viel dazu, das ist k, die Steigung. Darum ist der Graph eine gerade Linie. Wenn k größer ist, '
  + 'wird es pro Minute teurer und die Gerade steigt schneller. Je größer d, desto steiler die Gerade. Ist k negativ, dann fällt die '
  + 'Gerade nach rechts hin ab, zum Beispiel wenn ein Akku langsam leer wird.';
const ANTWORT = 'P162 Antwort: Ich nehme zwei Punkte und rechne den Höhenunterschied durch den Seitenunterschied, also Delta y durch Delta x.';

async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${K}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

const feld = (p) => p.locator('[data-test="erklaer-feld"]');
const ergebnis = (p) => p.locator('[data-test="erklaer-ergebnis"]').first();
async function abschicken(p) {
  await feld(p).fill(ERKLAERUNG);
  await p.locator('[data-test="erklaer-abschicken"]').click();
  await ergebnis(p).waitFor({ timeout: 30000 });
  await p.waitForTimeout(1100); // Ring fertig gefüllt
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  versucheWeg();
  try { fs.unlinkSync(MOCK); } catch {}
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Einstieg und Thema wählen');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/' + THEMA);
    const knopf = s.locator('[data-test="einstieg-erklaer-zurueck"]');
    pruef((await knopf.count()) === 1, 'Themenseite: Knopf „Erklär\'s mir zurück“');
    pruef(((await knopf.getAttribute('href')) || '').includes('thema=mathematik%2Fintegralrechnung'), 'Knopf führt zum Thema');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-erklaer-zurueck"]').count()) === 1, 'Üben: Kachel „Erklär\'s mir zurück“');
    await s.goto(B + '/uebungen/erklaeren');
    const wahl = s.locator('[data-test="erklaer-wahl"]');
    await wahl.waitFor({ timeout: 10000 });
    const werte = await wahl.locator('select[name="thema"] option').evaluateAll((os) => os.map((o) => o.value));
    pruef(werte.includes(THEMA), `Auswahl enthält ${THEMA} (${werte.length - 1} Themen)`);
    pruef(werte.every((w) => w === '' || /^[a-z0-9-]+\/[a-z0-9-]+$/.test(w)), 'nur Themen als fach/thema');
    await wahl.locator('select[name="thema"]').selectOption(THEMA, { force: true });
    await wahl.locator('button[type=submit]').click();
    await s.waitForURL((u) => u.searchParams.get('thema') === THEMA, { timeout: 10000 });
    await feld(s).waitFor({ timeout: 10000 });
    pruef((await s.locator('h2.ez-aufforderung').innerText()).includes('als hätte eine Freundin'), 'Aufforderung „als hätte eine Freundin die Stunde verpasst“');
    await s.goto(B + '/uebungen/erklaeren?thema=mathematik/gibtsnicht');
    pruef((await s.locator('.meldung.fehler').innerText()).includes('gibt es nicht'), 'unbekanntes Thema: freundlicher Hinweis und Auswahl');

    console.log('2 mind14 = null: KI gesperrt');
    // erst jetzt ohne Antwort (dann liegt das Fenster „Bist du mindestens 14?“ über der Seite – hier wird nur gelesen)
    sql(`update "user" set mind14 = null where id = '${A}'`);
    await s.goto(B + SEITE);
    const sperre = s.locator('[data-test="erklaer-sperre"]');
    await sperre.waitFor({ timeout: 10000 });
    pruef((await sperre.innerText()).includes('ab 14'), `Hinweis: „${(await sperre.innerText()).slice(0, 80)}“`);
    pruef(await s.locator('[data-test="erklaer-abschicken"]').isDisabled(), 'Abschicken ist aus');

    console.log('3 mind14 = true: zu kurz, dann Ergebnis');
    sql(`update "user" set mind14 = true where id = '${A}'`);
    await s.goto(B + SEITE);
    await feld(s).waitFor({ timeout: 10000 });
    pruef((await sperre.count()) === 0, 'kein Sperr-Hinweis mehr');
    await feld(s).fill('Eine lineare Funktion ist eine Gerade mit k und d.');
    pruef((await s.locator('[data-test="erklaer-zaehler"]').innerText()).includes('von mindestens 40'), `Wortzähler: „${await s.locator('[data-test="erklaer-zaehler"]').innerText()}“`);
    await s.locator('[data-test="erklaer-abschicken"]').click();
    const m = s.locator('[data-test="erklaer-meldung"]');
    await m.waitFor({ timeout: 5000 });
    pruef((await m.innerText()).includes('mindestens 40 Wörter'), 'zu kurzer Text abgelehnt');
    pruef(!fs.existsSync(MOCK) && anzahl() === 0, 'keine KI-Anfrage, nichts gespeichert');
    await feld(s).fill(ERKLAERUNG);
    pruef(/^\d+ Wörter$/.test(await s.locator('[data-test="erklaer-zaehler"]').innerText()), `genug Wörter: „${await s.locator('[data-test="erklaer-zaehler"]').innerText()}“`);
    await shot(s, 'schreiben', { fullPage: true });
    await s.locator('[data-test="erklaer-abschicken"]').click();
    await ergebnis(s).waitFor({ timeout: 30000 });
    await s.waitForTimeout(1100);
    const e = ergebnis(s);
    const eText = (await e.innerText()).replace(/\s+/g, ' ');
    pruef(eText.includes('58 %'), 'Abdeckung 58 %' + (eText.includes('58 %') ? '' : `: ${eText.slice(0, 400)}`));
    pruef((await e.locator('.ez-ring svg').count()) === 1, 'Ring mit Prozent');
    pruef((await e.locator('[data-teil="sitzt"] li').count()) === 2, 'grün „Das sitzt“: 2 Punkte');
    pruef((await e.locator('[data-teil="luecken"] li').count()) === 2, 'orange „Da fehlt noch was“: 2 Lücken');
    pruef((await e.locator('[data-teil="fehler"] li').innerText()).includes('nur k'), 'rot „Das stimmt so nicht“ mit richtiger Fassung');
    pruef((await e.locator('[data-teil="luecken"] [data-test="tutor-klaeren"]').count()) === 2, 'je Lücke „Mit dem Tutor klären“');
    pruef((await e.locator('[data-test="erklaer-nachfrage"]').innerText()).includes('nur zwei Punkte der Geraden'), 'Nachfrage steht da');
    const farbe = async (teil) => e.locator(`[data-teil="${teil}"] h3`).evaluate((x) => getComputedStyle(x).color);
    const fs3 = [await farbe('sitzt'), await farbe('luecken'), await farbe('fehler')];
    pruef(new Set(fs3).size === 3, `drei verschiedene Farben: ${fs3.join(' / ')}`);
    let mk = null;
    try { mk = JSON.parse(fs.readFileSync(MOCK, 'utf8')); } catch {}
    pruef(mk && mk.texte.includes('<lernmaterial') && mk.texte.includes('<erklaerung>') && mk.texte.includes('Handytarif') && mk.hatFormat, 'Prompt: Lernstoff, Erklärung, strukturierte Ausgabe');
    pruef(mk && mk.texte.includes('Bewerte NUR gegen den Lernstoff'), 'Prompt: nur gegen den Lernstoff');
    pruef(anzahl() === 1 && sql(`select abdeckung || '|' || thema_id || '|' || fach from erklaer_versuch where user_id = '${A}'`) === `58|${THEMA}|mathematik`, 'gespeichert: 58, Thema, Fach');
    await shot(s, 'ergebnis', { fullPage: true });

    console.log('4 Nachfrage: zweite Runde');
    try { fs.unlinkSync(MOCK); } catch {}
    await e.locator('[data-test="nachfrage-oeffnen"]').click();
    await s.locator('[data-test="nachfrage-feld"]').fill(ANTWORT);
    await s.getByRole('button', { name: 'Antwort prüfen lassen' }).click();
    pruef(await warte(async () => (await s.locator('[data-test="erklaer-prozent"]').first().innerText()).includes('82 %'), 20000), 'neue Abdeckung 82 %');
    pruef((await s.locator('[data-test="erklaer-prozent"]').first().innerText()).includes('vorher 58 %'), '„vorher 58 %“');
    pruef((await ergebnis(s).innerText()).includes('Jetzt erklärst du auch'), 'Ergebnis der zweiten Runde');
    pruef((await s.locator('[data-test="nachfrage-oeffnen"]').count()) === 0, 'keine weitere Nachfrage-Runde');
    try { mk = JSON.parse(fs.readFileSync(MOCK, 'utf8')); } catch { mk = null; }
    pruef(mk && mk.texte.includes('Zweite Runde: Die Abdeckung nach der ersten Runde war 58') && mk.texte.includes('P162 Antwort') && mk.texte.includes('Handytarif'), 'Prompt Runde 2: Erklärung, Nachfrage und Antwort');
    pruef(anzahl() === 1 && sql(`select abdeckung from erklaer_versuch where user_id = '${A}'`) === '82', 'dieselbe Zeile, Abdeckung 82');
    pruef(sql(`select (text like '%P162 Antwort%')::text || (ergebnis->>'runde') from erklaer_versuch where user_id = '${A}'`) === 'true2', 'Antwort im Text, runde = 2');

    console.log('5 Mit dem Tutor klären');
    const tk = ergebnis(s).locator('[data-test="tutor-klaeren"]').first();
    const href = await tk.getAttribute('href');
    pruef(href.startsWith('/tutor?neu=1&fach=mathematik&frage='), `Link: ${href.slice(0, 60)}…`);
    await tk.click();
    await s.waitForURL((u) => u.pathname === '/tutor', { timeout: 10000 });
    const tf = s.locator('.tutor-seite-chat-bereich textarea:not([hidden])');
    pruef(await warte(async () => (await tf.count()) > 0 && (await tf.first().inputValue()).includes('negatives d'), 10000), 'Frage steht im Eingabefeld des Tutors');

    console.log('6 Verlauf und Löschen');
    await s.goto(B + SEITE);
    const verlauf = s.locator('[data-test="erklaer-verlauf"] li.ez-versuch');
    await verlauf.first().waitFor({ timeout: 10000 });
    pruef((await verlauf.count()) === 1 && (await verlauf.first().innerText()).includes('82 %') && (await verlauf.first().innerText()).includes('2. Runde'), 'Verlauf: 82 %, 2. Runde, mit Datum');
    await abschicken(s);
    pruef((await verlauf.count()) === 2 && (await verlauf.first().innerText()).includes('58 %'), 'zweiter Versuch steht oben im Verlauf');
    await s.locator('[data-test="erklaer-nochmal"]').click();
    await feld(s).waitFor({ timeout: 5000 });
    await verlauf.nth(1).getByRole('button', { name: 'Ansehen' }).click();
    pruef((await verlauf.nth(1).locator('[data-test="erklaer-ergebnis"]').count()) === 1, '„Ansehen“ zeigt die frühere Rückmeldung');
    await verlauf.nth(1).scrollIntoViewIfNeeded();
    await shot(s, 'verlauf', { fullPage: true });
    await verlauf.first().locator('[data-test="versuch-loeschen"]').click();
    pruef(await warte(async () => (await verlauf.count()) === 1, 5000), 'gelöscht: ein Versuch weniger');
    pruef(anzahl() === 1, 'auch in der Datenbank gelöscht');
    // fremden Versuch kann niemand löschen (RLS): Versuch von schueler.b anlegen, schueler.a sieht ihn nicht
    const Bid = sql(`select id from "user" where username = 'schueler.b'`);
    if (Bid) {
      sql(`insert into erklaer_versuch (user_id, thema_id, fach, text, abdeckung, ergebnis) values ('${Bid}', '${THEMA}', 'mathematik', 'P162 fremd', 99, '{}')`);
      await s.goto(B + SEITE);
      await verlauf.first().waitFor({ timeout: 10000 });
      pruef((await verlauf.count()) === 1 && !(await s.locator('[data-test="erklaer-verlauf"]').innerText()).includes('99 %'), 'fremde Versuche sind nicht zu sehen');
      sql(`delete from erklaer_versuch where user_id = '${Bid}' and text = 'P162 fremd'`);
    }

    console.log('7 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + SEITE);
    await feld(h).waitFor({ timeout: 10000 });
    await feld(h).fill(ERKLAERUNG);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen (Schreiben)');
    await shot(h, 'handy-schreiben', { fullPage: true });
    await h.locator('[data-test="erklaer-abschicken"]').click();
    await ergebnis(h).waitFor({ timeout: 30000 });
    await h.waitForTimeout(1100);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen (Ergebnis)');
    const kn = await ergebnis(h).locator('[data-test="tutor-klaeren"]').first().boundingBox();
    pruef(kn && kn.x >= 0 && kn.x + kn.width <= 391, 'Handy: Tutor-Knopf passt in die Breite');
    await shot(h, 'handy-ergebnis', { fullPage: true });

    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + SEITE);
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await feld(d).waitFor({ timeout: 10000 });
    await d.locator('[data-test="erklaer-verlauf"] li.ez-versuch').first().getByRole('button', { name: 'Ansehen' }).click();
    const de = d.locator('[data-test="erklaer-verlauf"] [data-test="erklaer-ergebnis"]');
    await de.waitFor({ timeout: 5000 });
    await d.waitForTimeout(1100);
    const df = await de.locator('[data-teil="luecken"] li').first().evaluate((x) => { const c = getComputedStyle(x); return [c.color, getComputedStyle(x.closest('.ez-teil')).backgroundColor]; });
    pruef(df[0] !== df[1] && /rgb\((2[0-9]{2}|1[5-9][0-9])/.test(df[0]), `dunkel: heller Text ${df[0]} auf ${df[1]}`);
    await de.scrollIntoViewIfNeeded();
    await shot(d, 'dunkel', { fullPage: true });

    console.log('8 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + '/' + THEMA);
    pruef((await s.locator('[data-test="einstieg-erklaer-zurueck"]').count()) === 0, 'aus: kein Knopf auf der Themenseite');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-erklaer-zurueck"]').count()) === 0, 'aus: keine Kachel unter Üben');
    await s.goto(B + SEITE);
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1 && (await feld(s).count()) === 0, 'aus: Seite abgeschaltet');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    versucheWeg();
    sql(`update "user" set mind14 = ${MIND14_VORHER} where id = '${A}'`);
    try { fs.unlinkSync(MOCK); } catch {}
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
