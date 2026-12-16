// „Schritt für Schritt selbst lösen“ (Schalter „schritt_loesen“) · /uebungen/schritte
//   app/uebungen/schritte (Seite, Loesen.tsx, aktionen.ts), lib/schritt-loesen.ts, lib/schritt-loesen-server.ts,
//   components/schritt-loesen/SchrittLoesenKnopf.tsx (an Rechnen- und Übungsaufgaben). KI: tests/e2e/mock.js, „P161“.
// 1 Freie Aufgabe (schueler.a, mind14 = true): Kachel unter „Üben“ → Aufgabe eintippen → Schritt 1 und 2 richtig (grün),
//   jede Prüfung zählt als Tutor-Frage, Prompt strukturiert mit Aufgabe und bisherigen Schritten
// 2 Tipp-Stufen: Tipp 1 → 2 → 3, dann keiner mehr; Tipp 3 verrät das Ergebnis im Mock – der Filter macht „…“ daraus
// 3 Schritt 3 falsch → rot, Rückmeldung ohne Lösung, Zeile bleibt zum Korrigieren; korrigiert → fertig:
//   „Geschafft in 3 Schritten mit 3 Tipps“, die falsche Fassung bleibt durchgestrichen; „Nächste Aufgabe“ fängt neu an
// 4 Lernseite: Knopf an einer Rechen-Aufgabe (Zufallszahlen) → Seite mit derselben Aufgabe; Lösung nicht in Adresse
//   und Seite, der Server rechnet das Ergebnis selbst (steht im Prompt); falsche Zahlen in der Adresse zählen nicht;
//   auch an Übungsaufgaben; „Zurück zur Übung“
// 5 Tageslimit erreicht → freundlicher Satz; ohne KI-Einwilligung → Hinweis mit „Jetzt zustimmen“ (/ki-hinweis)
// 6 mind14 = null → freundliche Sperre (Kinderschutz, kiSperreStreng)
// 7 Handy (390 px) und dunkel: kein waagrechtes Scrollen, lesbare Farben; Screenshots nach tests/e2e/shots/p161-*.png
// 8 Schalter aus: kein Knopf, keine Kachel, Seite gesperrt
// Am Ende: Bausteine, mind14, Einwilligung, Limit und Schalter wie vorher, Mock-Log weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const SHOTS = path.join(__dirname, 'shots');
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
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
const bild = async (p, name, opt = {}) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, `p161-${name}.png`), ...opt }); };

const K = 'schritt_loesen';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);
const SEITE = '/mathematik/integralrechnung/lineare-funktionen';
const SEITE_SQL = `slug = 'lineare-funktionen' and thema_id = 'mathematik/integralrechnung'`;
const SEITE_ID = sql(`select id from stoff_seite where ${SEITE_SQL}`);
const A = sql(`select id from "user" where username = 'schueler.a'`);
const MIND14_VORHER = sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`);
const EINW_VORHER = sql(`select coalesce((select version from ki_einwilligung where user_id = '${A}'), '')`);
const FREI_VORHER = sql(`select coalesce((select coalesce(eigenes_limit::text, 'null') from tutor_freischaltung where user_id = '${A}'), 'keine')`);
const FRAGE_MAX = sql(`select coalesce(max(id), 0) from tutor_frage`);
const MOCK_LOG = __dirname + '/mock-schritt.log';
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const fragenHeute = () => Number(sql(`select count(*) from tutor_frage where user_id = '${A}' and tag = ${HEUTE}`));
const mockLetzt = () => { try { const z = fs.readFileSync(MOCK_LOG, 'utf8').trim().split('\n'); return JSON.parse(z[z.length - 1]); } catch { return null; } };

const P161_BLOECKE = JSON.stringify([
  { id: 'p161r', typ: 'rechnen', titel: 'P161 Rechnen', aufgaben: [{ frage: 'P161 Berechne {a} · {b} + 3.', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 3, max: 7, schritt: 1 }], ergebnis: 'a*b+3', einheit: '', stellen: 0, loesung: 'P161 Lösungsweg: erst {a} mal {b}, dann plus 3.', tipps: [] }] },
  { id: 'p161a', typ: 'aufgaben', titel: 'P161 Aufgaben', aufgaben: [{ frage: 'P161 Löse die Gleichung 5x − 2 = 13.', loesung: 'P161GEHEIM x = 3', tipps: [] }] },
]).replace(/'/g, "''");
const bloeckeWeg = () => sql(`update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'id' not like 'p161%'), '[]'::jsonb) where ${SEITE_SQL}`);
const einwilligungDa = () => sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '${EINW_VORHER || '2026-12-03'}') on conflict (user_id) do update set version = excluded.version`);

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

const zeilen = (p) => p.locator('li.schritt-zeile');
const aktivFeld = (p) => p.locator('input.schritt-eingabe');
/** Schritt eintippen, prüfen und warten, bis die Zeile ein Ergebnis hat */
async function schritt(p, text) {
  const n = await zeilen(p).count();
  const z = zeilen(p).nth(n - 1);
  const vorher = (await z.locator('.schritt-rueckmeldung').count()) ? await z.locator('.schritt-rueckmeldung').innerText() : '';
  await aktivFeld(p).fill(text);
  await p.getByRole('button', { name: 'Schritt prüfen' }).click();
  await warte(async () => ((await z.locator('.schritt-rueckmeldung').count()) && (await z.locator('.schritt-rueckmeldung').innerText()) !== vorher) || (await p.locator('[data-test="schritte-hinweis"]').count()) > 0, 15000);
  await p.waitForTimeout(200);
  return zeilen(p).nth(n - 1);
}
async function tipp(p) {
  const vor = await p.locator('.schritt-tipp').count();
  await p.locator('.schritt-knoepfe button', { hasText: /Tipp/ }).click();
  await warte(async () => (await p.locator('.schritt-tipp').count()) > vor || (await p.locator('[data-test="schritte-hinweis"]').count()) > 0, 15000);
  return p.locator('.schritt-tipp').nth(vor);
}
async function freieAufgabe(p, text) {
  await p.goto(B + '/uebungen/schritte');
  await p.locator('[data-test="schritte-aufgabe"]').fill(text);
  await p.getByRole('button', { name: "Los geht's" }).click();
  await aktivFeld(p).waitFor({ timeout: 10000 });
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  bloeckeWeg();
  try { fs.unlinkSync(MOCK_LOG); } catch {}
  sql(`update stoff_seite set bloecke = bloecke || '${P161_BLOECKE}'::jsonb where ${SEITE_SQL}`);
  sql(`update "user" set mind14 = true where id = '${A}'`);
  einwilligungDa();
  // genug Tutor-Fragen für den ganzen Test (das Limit selbst prüft Schritt 5)
  sql(`insert into tutor_freischaltung (user_id, eigenes_limit) values ('${A}', 500) on conflict (user_id) do update set eigenes_limit = 500`);
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Freie Aufgabe: zwei richtige Schritte');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);
    await s.goto(B + '/uebungen');
    const kachel = s.locator('[data-test="einstieg-schritte"]');
    pruef((await kachel.count()) === 1 && (await kachel.innerText()).includes('Schritt für Schritt lösen'), 'Kachel „Schritt für Schritt lösen“ unter Üben (mit Beta)');
    await kachel.click();
    await s.waitForURL((u) => u.pathname === '/uebungen/schritte');
    await s.locator('[data-test="schritte-aufgabe"]').fill('P161 Löse 2x + 3 = 11.');
    await s.getByRole('button', { name: "Los geht's" }).click();
    await aktivFeld(s).waitFor({ timeout: 10000 });
    pruef((await s.locator('[data-test="schritte-angabe"]').innerText()).includes('P161 Löse 2x + 3 = 11'), 'die Aufgabe steht oben');
    const f0 = fragenHeute();
    const z1 = await schritt(s, '2x + 3 - 3 = 11 - 3');
    pruef((await z1.getAttribute('data-stimmt')) === 'ja' && (await z1.getAttribute('class')).includes('ok'), 'Schritt 1 stimmt (grün)');
    pruef((await z1.innerText()).includes('P161 Richtig'), 'Rückmeldung bei Schritt 1');
    pruef(fragenHeute() === f0 + 1, 'die Prüfung zählt als eine Tutor-Frage');
    let m = mockLetzt();
    pruef(m && m.hatFormat && m.texte.includes('<aufgabe>\nP161 Löse 2x + 3 = 11.\n</aufgabe>') && m.texte.includes('<neuer_schritt>\n2x + 3 - 3 = 11 - 3\n</neuer_schritt>') && !m.texte.includes('<musterloesung nur_fuer_dich'), 'KI-Anfrage: strukturiert, Aufgabe und neuer Schritt, ohne Musterlösung (freie Aufgabe)');
    const z2 = await schritt(s, '2x = 8');
    pruef((await z2.getAttribute('data-stimmt')) === 'ja' && (await zeilen(s).count()) === 3, 'Schritt 2 stimmt, Zeile 3 ist offen');
    m = mockLetzt();
    pruef(m && m.texte.includes('1. 2x + 3 - 3 = 11 - 3'), 'bisherige Schritte gehen mit');

    console.log('2 Tipp-Stufen');
    const t1 = await tipp(s);
    pruef((await t1.innerText()).includes('Tipp 1:') && (await t1.innerText()).includes('P161 Tipp 1'), 'Tipp 1 (allgemein)');
    pruef(mockLetzt().texte.includes('<tipp_stufe>1</tipp_stufe>'), 'Stufe 1 geht an die KI');
    pruef((await s.locator('.schritt-knoepfe button', { hasText: 'Noch ein Tipp' }).count()) === 1, 'Knopf heißt jetzt „Noch ein Tipp“');
    const t2 = await tipp(s);
    pruef((await t2.innerText()).includes('P161 Tipp 2') && mockLetzt().texte.includes('<tipp_stufe>2</tipp_stufe>'), 'Tipp 2 (konkreter)');
    const t3 = await tipp(s);
    const t3Text = await t3.innerText();
    pruef(t3Text.includes('P161 Tipp 3') && t3Text.includes('…') && !/x\s*=\s*4/.test(t3Text), `Tipp 3 verrät die Lösung nicht: „${t3Text}“`);
    pruef((await s.locator('.schritt-knoepfe button', { hasText: /Tipp/ }).count()) === 0 && (await s.locator('.schritt-knoepfe', { hasText: 'Mehr Tipps gibt es' }).count()) === 1, 'nach 3 Tipps: keiner mehr');
    pruef(fragenHeute() === f0 + 5, 'jeder Tipp zählt als Tutor-Frage');

    console.log('3 Falscher Schritt, korrigiert, fertig');
    const z3 = await schritt(s, 'x = 5');
    pruef((await z3.getAttribute('data-stimmt')) === 'nein' && (await z3.getAttribute('class')).includes('falsch'), 'Schritt 3 stimmt nicht (rot)');
    const r3 = await z3.locator('.schritt-rueckmeldung').innerText();
    pruef(r3.includes('stimmt nicht') && r3.includes('P161 Hier hat sich ein Fehler') && !/x\s*=\s*4/.test(r3), `Rückmeldung ohne Lösung: „${r3}“`);
    pruef((await aktivFeld(s).inputValue()) === 'x = 5' && (await aktivFeld(s).getAttribute('aria-invalid')) === 'true', 'die falsche Zeile bleibt zum Korrigieren stehen');
    pruef(!/x\s*=\s*4/.test(await s.locator('main').innerText()), 'nirgends auf der Seite steht die Lösung');
    await bild(s, '1-mitten', { fullPage: true });
    const z3b = await schritt(s, 'x = 4');
    pruef((await z3b.getAttribute('data-stimmt')) === 'ja', 'korrigiert: stimmt');
    pruef((await z3b.locator('.schritt-vorher s').innerText()) === 'x = 5', 'die falsche Fassung bleibt durchgestrichen sichtbar');
    const fertig = s.locator('[data-test="schritte-fertig"]');
    pruef(await warte(async () => (await fertig.count()) === 1, 5000), 'fertig');
    pruef((await fertig.innerText()).includes('Geschafft in 3 Schritten mit 3 Tipps!'), `Zusammenfassung: „${(await fertig.innerText()).split('\n')[0]}“`);
    pruef((await aktivFeld(s).count()) === 0 && (await s.locator('.schritt-knoepfe').count()) === 0, 'nach dem Ende kein Eingabefeld mehr');
    pruef(fragenHeute() === f0 + 7, 'insgesamt 7 Tutor-Fragen (4 Prüfungen, 3 Tipps)');
    await bild(s, '3-fertig', { fullPage: true });
    await fertig.getByRole('button', { name: 'Nächste Aufgabe' }).click();
    pruef(await warte(async () => (await s.locator('[data-test="schritte-aufgabe"]').count()) === 1, 5000), '„Nächste Aufgabe“: neue, leere Aufgabe');
    pruef((await s.locator('[data-test="schritte-aufgabe"]').inputValue()) === '' && (await zeilen(s).count()) === 0, 'alles zurückgesetzt');

    console.log('4 Knopf an Aufgaben einer Lernseite');
    await s.goto(B + SEITE);
    const rechnen = s.locator('section.bk-rechnen', { hasText: 'P161 Rechnen' });
    await rechnen.waitFor({ timeout: 15000 });
    const angabe = (await rechnen.locator('ol > li').first().innerText()).match(/P161 Berechne (\d) · (\d) \+ 3\./);
    pruef(Boolean(angabe), `Rechen-Aufgabe mit Zufallszahlen: „${angabe && angabe[0]}“`);
    const knopf = rechnen.locator('[data-test="schritt-loesen-knopf"]');
    pruef(await warte(async () => (await knopf.count()) === 1, 8000), 'Knopf „Schritt für Schritt lösen“ an der Rechen-Aufgabe');
    const href = await knopf.getAttribute('href');
    const a = Number(angabe[1]), bb = Number(angabe[2]);
    pruef(href.startsWith('/uebungen/schritte?') && href.includes(`quelle=seite%3A${SEITE_ID}`) && href.includes('block=p161r') && href.includes('nr=0') && href.includes(`werte=a%3A${a}%2Cb%3A${bb}`), `Adresse mit Referenz und Zahlen: ${href}`);
    pruef(!href.includes('L%C3%B6sungsweg') && !href.includes('Lösungsweg') && !href.includes(String(a * bb + 3)), 'keine Lösung in der Adresse');
    const aufgKnopf = s.locator('section.bk-aufgaben', { hasText: 'P161 Löse die Gleichung' }).locator('[data-test="schritt-loesen-knopf"]');
    pruef((await aufgKnopf.count()) === 1 && !(await aufgKnopf.getAttribute('href')).includes('GEHEIM'), 'Knopf auch an Übungsaufgaben (ohne Lösung in der Adresse)');
    await knopf.click();
    await s.waitForURL((u) => u.pathname === '/uebungen/schritte');
    await aktivFeld(s).waitFor({ timeout: 10000 });
    pruef((await s.locator('[data-test="schritte-angabe"]').innerText()).includes(`P161 Berechne ${a} · ${bb} + 3.`), 'die Seite zeigt dieselbe Aufgabe mit denselben Zahlen');
    // frisch geladen (nach dem Klick hängen noch Daten der Lernseite im Dokument)
    await s.goto(B + href);
    await aktivFeld(s).waitFor({ timeout: 10000 });
    const html = await s.content();
    pruef(!html.includes('P161 Lösungsweg') && !html.includes('Ergebnis: '), 'Musterlösung steht nicht in der Seite' + (html.includes('P161 Lösungsweg') ? ' [Lösungsweg: ' + html.slice(html.indexOf('P161 Lösungsweg') - 300, html.indexOf('P161 Lösungsweg') + 80) + ']' : '') + (html.includes('Ergebnis: ') ? ' [Ergebnis: ' + html.slice(html.indexOf('Ergebnis: ') - 200, html.indexOf('Ergebnis: ') + 50) + ']' : ''));
    pruef((await s.locator('a', { hasText: 'Zurück zur Übung' }).first().getAttribute('href')) === SEITE, '„Zurück zur Übung“ führt zur Lernseite');
    await schritt(s, `${a}·${bb} = ${a * bb}`);
    m = mockLetzt();
    pruef(m && m.texte.includes(`Ergebnis: ${a * bb + 3}`) && m.texte.includes(`P161 Lösungsweg: erst ${a} mal ${bb}`) && m.texte.includes('<musterloesung nur_fuer_dich="ja">'), 'der Server lädt die Lösung und rechnet das Ergebnis selbst (nur im Prompt)' + (m ? '' : ' [kein Mock-Log]'));
    if (m && !m.texte.includes(`Ergebnis: ${a * bb + 3}`)) console.log(m.texte.slice(0, 800));
    // Zahlen außerhalb des Bereichs: der Server nimmt eigene
    await s.goto(B + `/uebungen/schritte?quelle=seite:${SEITE_ID}&block=p161r&nr=0&werte=a:999,b:5`);
    await aktivFeld(s).waitFor({ timeout: 10000 });
    pruef(!(await s.locator('[data-test="schritte-angabe"]').innerText()).includes('999'), 'Zahlen außerhalb des erlaubten Bereichs zählen nicht');
    await s.goto(B + `/uebungen/schritte?quelle=seite:${SEITE_ID}&block=p161a&nr=0`);
    await aktivFeld(s).waitFor({ timeout: 10000 });
    pruef((await s.locator('[data-test="schritte-angabe"]').innerText()).includes('P161 Löse die Gleichung 5x − 2 = 13.') && !(await s.content()).includes('GEHEIM'), 'Übungsaufgabe: Angabe ja, Lösung nein');
    await s.goto(B + `/uebungen/schritte?quelle=seite:${SEITE_ID}&block=gibtsnicht&nr=0`);
    pruef((await s.locator('.meldung.fehler').innerText()).includes('gibt es nicht mehr') && (await s.locator('[data-test="schritte-aufgabe"]').count()) === 1, 'unbekannte Aufgabe: freundlicher Hinweis, eigene Aufgabe geht');

    console.log('5 Tageslimit und Einwilligung');
    await freieAufgabe(s, 'P161 Löse 2x + 3 = 11.');
    sql(`insert into tutor_freischaltung (user_id, eigenes_limit) values ('${A}', ${fragenHeute()}) on conflict (user_id) do update set eigenes_limit = excluded.eigenes_limit`);
    const fl = fragenHeute();
    await aktivFeld(s).fill('2x = 8');
    await s.getByRole('button', { name: 'Schritt prüfen' }).click();
    const hinweis = s.locator('[data-test="schritte-hinweis"]');
    pruef(await warte(async () => (await hinweis.count()) === 1, 10000) && (await hinweis.innerText()).includes('schon alle'), `Tageslimit: „${(await hinweis.innerText().catch(() => '')).slice(0, 90)}“`);
    pruef(fragenHeute() === fl && (await zeilen(s).first().getAttribute('data-stimmt')) === '', 'nichts gebucht, die Zeile bleibt offen');
    sql(`update tutor_freischaltung set eigenes_limit = 500 where user_id = '${A}'`);
    sql(`delete from ki_einwilligung where user_id = '${A}'`);
    await s.goto(B + '/uebungen/schritte');
    const sperreE = s.locator('[data-schritte-sperre="einwilligung"]');
    pruef((await sperreE.count()) === 1 && (await sperreE.innerText()).includes('stimme zuerst im Tutor') && (await sperreE.locator('a[href^="/ki-hinweis?zurueck="]', { hasText: 'Jetzt zustimmen' }).count()) === 1, 'ohne KI-Einwilligung: Hinweis mit „Jetzt zustimmen“ (Rücksprung)');
    einwilligungDa();

    console.log('6 mind14 = null: Kinderschutz');
    sql(`update "user" set mind14 = null where id = '${A}'`);
    await s.goto(B + `/uebungen/schritte?aufgabe=${encodeURIComponent('P161 Löse 2x + 3 = 11.')}`);
    const sperreK = s.locator('[data-schritte-sperre="eltern"]');
    pruef((await sperreK.count()) === 1 && (await sperreK.innerText()).includes('erst ab 14') && (await sperreK.innerText()).includes('P161 Löse 2x + 3 = 11.'), 'mind14 = null: freundliche Sperre (Aufgabe bleibt sichtbar)');
    pruef((await aktivFeld(s).count()) === 0, 'kein Eingabefeld, keine KI');
    sql(`update "user" set mind14 = true where id = '${A}'`);

    console.log('7 Handy und dunkel');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    seiten.push(h);
    await freieAufgabe(h, 'P161 Löse 2x + 3 = 11.');
    await schritt(h, '2x = 8');
    await schritt(h, 'x = 5');
    await tipp(h);
    pruef((await h.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'Handy: kein waagrechtes Scrollen');
    const kn = await h.locator('.schritt-knoepfe .knopf').evaluateAll((bs) => bs.map((x) => x.getBoundingClientRect().height));
    pruef(kn.length >= 1 && kn.every((x) => x >= 28), `Handy: Knöpfe groß genug (${kn.map(Math.round).join(', ')} px)`);
    await bild(h, '4-handy', { fullPage: true });
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await freieAufgabe(d, 'P161 Löse 2x + 3 = 11.');
    await d.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await schritt(d, '2x + 3 - 3 = 11 - 3');
    await schritt(d, 'x = 5');
    await tipp(d);
    const farben = async (sel) => d.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; });
    const fo = await farben('li.schritt-zeile.ok');
    const ff = await farben('li.schritt-zeile.falsch');
    pruef(fo[0] !== fo[1] && ff[0] !== ff[1] && fo[1] !== ff[1], `dunkel: grün ${fo[1]} / rot ${ff[1]}, Text ${fo[0]}`);
    await bild(d, '5-dunkel', { fullPage: true });
    // Tipp offen (hell, Desktop): Zeile 1 grün, Tipps beim nächsten Schritt
    await freieAufgabe(s, 'P161 Löse 2x + 3 = 11.');
    await schritt(s, '2x + 3 - 3 = 11 - 3');
    await tipp(s);
    await tipp(s);
    await bild(s, '2-tipp', { fullPage: true });

    console.log('8 Schalter aus');
    await stufe(admin, 'aus');
    await s.goto(B + SEITE);
    await s.locator('section.bk-rechnen', { hasText: 'P161 Rechnen' }).waitFor({ timeout: 15000 });
    await s.waitForTimeout(2000);
    pruef((await s.locator('[data-test="schritt-loesen-knopf"]').count()) === 0, 'aus: kein Knopf an den Aufgaben');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('[data-test="einstieg-schritte"]').count()) === 0, 'aus: keine Kachel unter Üben');
    await s.goto(B + '/uebungen/schritte');
    pruef((await s.locator('[data-abgeschaltet]').count()) === 1 && (await s.locator('[data-test="schritte-aufgabe"]').count()) === 0, 'aus: Seite gesperrt');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    bloeckeWeg();
    try { fs.unlinkSync(MOCK_LOG); } catch {}
    sql(`update "user" set mind14 = ${MIND14_VORHER} where id = '${A}'`);
    if (EINW_VORHER) einwilligungDa(); else sql(`delete from ki_einwilligung where user_id = '${A}'`);
    if (FREI_VORHER === 'keine') sql(`delete from tutor_freischaltung where user_id = '${A}'`);
    else sql(`update tutor_freischaltung set eigenes_limit = ${FREI_VORHER} where user_id = '${A}'`);
    sql(`delete from tutor_frage where user_id = '${A}' and id > ${FRAGE_MAX}`);
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`delete from funktion_schalter where schluessel = '${K}'`);
    sql(`delete from rate_limit`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
