// Zu lange Seite: 128k Ausgabe-Rahmen; abgeschnitten → fertige Bausteine behalten, KI setzt fort; immer zu lang → Teilseite mit Hinweis
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 400)); } return false; };
const THEMA = 'mathematik/lineare-funktionen';
const P53 = __dirname + '/mock-p53.json';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const vorSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorAuftrag = sql(`select coalesce(max(id),0) from ki_auftrag`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const b = await chromium.launch();
  const bauen = async (l, wort) => {
    try { fs.unlinkSync(P53); } catch {}
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    await l.locator('#ki-vorlage').selectOption('stoff');
    for (const box of await l.locator('.material-wahl').first().locator('input[name=material]').all()) if (await box.isChecked()) await box.uncheck();
    for (const box of await l.locator('input[name=dazu]').all()) if (await box.isChecked()) await box.uncheck();
    await l.fill('#ki-auftrag', `${wort} Bitte alles ausführlich.`);
    const vor = sql(`select coalesce(max(id),0) from ki_auftrag`);
    await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
    await warte(() => Number(sql(`select coalesce(max(id),0) from ki_auftrag`)) > Number(vor), 10000);
    const id = sql(`select max(id) from ki_auftrag`);
    await warte(() => ['uebernommen', 'fehler', 'fertig'].includes(sql(`select status from ki_auftrag where id=${id}`)), 60000);
    return id;
  };
  try {
    const l = await login(b, 'lehrerin', 'lehrerin1234');

    console.log('1 Seite zu lang → Fortsetzung');
    const a1 = await bauen(l, 'P53LANG');
    pruef(sql(`select status from ki_auftrag where id=${a1}`) === 'uebernommen', `Seite gebaut (${sql(`select coalesce(fehler,'') from ki_auftrag where id=${a1}`)})`);
    const r1 = JSON.parse(fs.readFileSync(P53, 'utf8')).runden;
    pruef(r1.length === 2 && r1[0].maxTokens === 128000 && r1[1].maxTokens === 128000, `2 Anfragen mit je 128k Ausgabe-Rahmen (${r1.map((r) => r.maxTokens).join(', ')})`);
    pruef(!r1[0].fortsetzung && r1[1].fortsetzung, 'zweite Anfrage ist eine Fortsetzung');
    pruef(r1[1].liste.includes('1. ueberschrift – P53 Teil 1 Kapitel A') && r1[1].liste.includes('2. text – P53 Teil 1') && !r1[1].liste.includes('3.'), `Fortsetzung kennt die 2 fertigen Bausteine (${r1[1].liste.replace(/\n/g, ' | ')})`);
    const s1 = sql(`select seite_id from ki_auftrag where id=${a1}`);
    const bl = JSON.parse(sql(`select bloecke from stoff_seite where id=${s1}`));
    const texte = bl.map((x) => x.text || x.md || '');
    pruef(sql(`select titel from stoff_seite where id=${s1}`) === 'P53 Lange Seite', 'Titel aus dem ersten Teil');
    pruef(texte.length === 4 && texte[0] === 'P53 Teil 1 Kapitel A' && texte[2] === 'P53 Kapitel B' && texte[3] === 'P53 Schluss der Seite.', `alle Bausteine in richtiger Reihenfolge (${texte.join(' / ')})`);
    pruef(texte[1].includes('$\\frac{1}{2}$') && texte[1].includes('"Zitat"') && texte[1].includes('{Klammern}'), 'Formel, Anführungszeichen und Klammern im geretteten Text heil');
    pruef(!texte.some((t) => t.includes('abgeschnitten mitten')), 'angefangener Baustein fällt weg');
    const h1 = sql(`select ergebnis->>'hinweis' from ki_auftrag where id=${a1}`);
    pruef(h1.includes('P53 Rest fertig.') && h1.includes('in 2 Teilen'), `Hinweis an die Lehrkraft (${h1})`);
    pruef(sql(`select count(*) from ki_nutzung where id > ${vorKosten} and zweck='seite_neu'`) === '2', 'beide Anfragen als Kosten gebucht');

    console.log('2 Immer zu lang → Teilseite mit Hinweis statt Fehler');
    const k2 = sql(`select coalesce(max(id),0) from ki_nutzung`);
    const a2 = await bauen(l, 'P53IMMER');
    pruef(sql(`select status from ki_auftrag where id=${a2}`) === 'uebernommen', 'trotzdem eine Seite');
    const r2 = JSON.parse(fs.readFileSync(P53, 'utf8')).runden;
    pruef(r2.length === 3, `höchstens 3 Anfragen (${r2.length})`);
    pruef(r2[2].liste.includes('4. text – P53 Teil 2'), 'dritte Anfrage kennt alle 4 fertigen Bausteine');
    const bl2 = JSON.parse(sql(`select bloecke from stoff_seite where id=(select seite_id from ki_auftrag where id=${a2})`));
    pruef(bl2.length === 6, `6 gerettete Bausteine (${bl2.length})`);
    const h2 = sql(`select ergebnis->>'hinweis' from ki_auftrag where id=${a2}`);
    pruef(h2.includes('am Ende fehlt eventuell etwas'), `Hinweis: am Ende fehlt eventuell etwas (${h2})`);
    pruef(sql(`select count(*) from ki_nutzung where id > ${k2}`) === '3', '3 Anfragen gebucht');

    console.log('3 Lehrkraft sieht den Hinweis');
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    await l.waitForTimeout(800);
    const seite = await l.locator('body').innerText();
    pruef(!seite.includes('Die Seite wurde zu lang'), 'keine Fehlermeldung „zu lang“');
    pruef(l.__fehler.length === 0, 'keine Fehler im Browser' + (l.__fehler.length ? ': ' + l.__fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from ki_auftrag where id > ${vorAuftrag}`);
    sql(`delete from stoff_seite where id > ${vorSeiten}`);
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
