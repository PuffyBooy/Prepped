// Neue Übungsarten auf einer Lernseite: Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Rechnen, Fehler finden, In eigenen Worten, Vokabeln
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const lit = (t) => `$P36$${t}$P36$`;
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1100, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }

const BLOECKE = [
  { id: 'lt', typ: 'lueckentext', titel: 'P36 Lücken', text: 'Bei der [[Photosynthese]] entsteht aus Wasser und [[Kohlendioxid|CO2]] Traubenzucker.' },
  { id: 'zu', typ: 'zuordnen', titel: 'P36 Zuordnen', paare: [{ links: 'H2O', rechts: 'Wasser' }, { links: 'NaCl', rechts: 'Kochsalz' }, { links: 'CO2', rechts: 'Kohlendioxid' }] },
  { id: 'rf', typ: 'reihenfolge', titel: 'P36 Reihenfolge', schritte: ['Eins', 'Zwei', 'Drei', 'Vier'] },
  { id: 'rw', typ: 'richtigfalsch', titel: 'P36 RF', aussagen: [{ aussage: 'Die Erde ist rund.', richtig: true, erklaerung: 'Ja.' }, { aussage: 'Wale sind Fische.', richtig: false, erklaerung: 'Säugetiere!' }] },
  { id: 're', typ: 'rechnen', titel: 'P36 Rechnen', aufgaben: [{ frage: 'Berechne {a} · {b}.', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 2, max: 9, schritt: 1 }], ergebnis: 'a*b', einheit: '', stellen: 0, loesung: '{a} · {b} = {=a*b}' }] },
  { id: 'fs', typ: 'fehlersuche', titel: 'P36 Fehler', aufgaben: [{ angabe: 'Löse 2x = 8', schritte: ['2x = 8', 'x = 8 − 2', 'x = 6'], fehler: 1, erklaerung: 'Man muss durch 2 dividieren.' }] },
  { id: 'er', typ: 'erklaeren', titel: 'P36 Erklären', fragen: [{ frage: 'Was ist Osmose?', muster: 'Wasser wandert durch eine halbdurchlässige Membran zur höheren Konzentration.' }] },
  { id: 'vo', typ: 'vokabeln', titel: 'P36 Vokabeln', links: 'Latein', rechts: 'Deutsch', paare: [{ wort: 'villa', bedeutung: 'Landhaus, Villa' }, { wort: 'servus', bedeutung: 'Sklave' }] },
];

(async () => {
  sql(`delete from rate_limit`);
  const SEITE = sql(`select id from stoff_seite where thema_id='mathematik/integralrechnung' and slug='lineare-funktionen'`);
  const alt = sql(`select bloecke::text from stoff_seite where id=${SEITE}`);
  sql(`update stoff_seite set bloecke = ${lit(JSON.stringify(BLOECKE))}::jsonb where id=${SEITE}`);
  const b = await chromium.launch();
  try {
    const p = await login(b, 'admin', 'testtest1234');
    await p.goto(B + '/mathematik/integralrechnung/lineare-funktionen');
    const main = p.locator('main');
    await main.getByText('P36 Lücken').waitFor();
    pruef(BLOECKE.every((x) => true) && (await main.locator('.bk-uebung').count()) === 8, `alle 8 Übungen werden angezeigt (${await main.locator('.bk-uebung').count()})`);

    console.log('1 Lückentext');
    const lt = main.locator('.bk-lueckentext');
    await lt.locator('input').nth(0).fill('photosynthese');
    await lt.locator('input').nth(1).fill('co2');
    await lt.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await lt.innerText()).includes('2 von 2 richtig'), 'Groß/klein egal, Alternative „CO2“ zählt');

    console.log('2 Zuordnen');
    const zu = main.locator('.bk-zuordnen');
    await zu.locator('select').nth(0).selectOption('Wasser');
    await zu.locator('select').nth(1).selectOption('Kohlendioxid');
    await zu.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await zu.innerText()).includes('1 von 3 richtig') && (await zu.locator('li.falsch').count()) === 2, 'eins richtig, zwei falsch markiert, Lösung gezeigt');

    console.log('3 Reihenfolge');
    const rf = main.locator('.bk-reihenfolge');
    // sortieren: so lange tauschen, bis die Reihenfolge stimmt
    for (let runde = 0; runde < 12; runde++) {
      const texte = await rf.locator('.bk-ordnen-text').allInnerTexts();
      const soll = ['Eins', 'Zwei', 'Drei', 'Vier'];
      const pos = texte.findIndex((t, i) => t.trim() !== soll[i]);
      if (pos < 0) break;
      const von = texte.findIndex((t) => t.trim() === soll[pos]);
      await rf.locator('li').nth(von).getByRole('button', { name: 'nach oben' }).click();
    }
    await rf.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await rf.innerText()).includes('Alles richtig'), 'mit ↑ sortiert → „Alles richtig!“');

    console.log('4 Richtig/Falsch');
    const rw = main.locator('.bk-richtigfalsch');
    await rw.locator('li').nth(0).getByRole('radio', { name: 'Richtig' }).click();
    await rw.locator('li').nth(1).getByRole('radio', { name: 'Richtig' }).click();
    await rw.getByRole('button', { name: 'Prüfen' }).click();
    pruef((await rw.innerText()).includes('1 von 2 richtig') && (await rw.innerText()).includes('Säugetiere'), '1 von 2, Erklärung sichtbar');

    console.log('5 Rechnen');
    const re = main.locator('.bk-rechnen');
    const angabe = await re.locator('li').first().innerText();
    const [, a, bb] = angabe.match(/Berechne (\d+) · (\d+)/) || [];
    pruef(!!a && !angabe.includes('{a}'), `Zufallszahlen eingesetzt („${angabe.split('\n')[0]}“)`);
    await re.locator('input.bk-zahl').fill(String(Number(a) * Number(bb)));
    await re.getByRole('button', { name: 'Prüfen', exact: true }).click();
    pruef((await re.innerText()).includes('1 von 1 richtig') && (await re.innerText()).includes(`= ${Number(a) * Number(bb)}`), 'richtiges Ergebnis erkannt, Lösungsweg mit eingesetzten Zahlen');
    await re.getByRole('button', { name: 'Nochmal' }).click();
    await re.locator('input.bk-zahl').fill('99999');
    await re.getByRole('button', { name: 'Prüfen', exact: true }).click();
    pruef((await re.innerText()).includes('0 von 1 richtig') && (await re.innerText()).includes('Richtig:'), 'falsches Ergebnis: richtige Zahl wird gezeigt');

    console.log('6 Fehler finden');
    const fs = main.locator('.bk-fehlersuche');
    await fs.getByRole('button', { name: /x = 8 − 2/ }).click();
    pruef((await fs.innerText()).includes('Richtig gefunden') && (await fs.innerText()).includes('dividieren'), 'richtigen Schritt angetippt → aufgelöst mit Erklärung');

    console.log('7 In eigenen Worten');
    const fragenVorher = Number(sql(`select count(*) from tutor_frage where user_id=(select id from "user" where username='admin') and thema_id='uebung/bewerten'`));
    const er = main.locator('.bk-erklaeren');
    await er.locator('textarea').fill('Wasser geht durch eine Membran.');
    await er.getByRole('button', { name: /Rückmeldung/ }).click();
    await er.locator('[role=status]').waitFor({ timeout: 20000 });
    const rueck = await er.locator('[role=status]').innerText();
    pruef(rueck.includes('Fast (2 von 3)') && rueck.includes('Membran'), `Rückmeldung der KI mit Punkten („${rueck.slice(0, 60).replace(/\n/g, ' ')}…“)`);
    pruef(Number(sql(`select count(*) from tutor_frage where user_id=(select id from "user" where username='admin') and thema_id='uebung/bewerten'`)) === fragenVorher + 1, 'zählt als 1 Tutor-Frage');
    await er.locator('summary', { hasText: 'Musterlösung' }).click();
    pruef((await er.innerText()).includes('halbdurchlässige'), 'Musterlösung aufklappbar');

    console.log('8 Vokabeln');
    const vo = main.locator('.bk-vokabeln');
    for (let i = 0; i < 4; i++) {
      const wort = (await vo.locator('.bk-vokabel-wort').innerText().catch(() => '')).trim();
      if (!wort) break;
      const antw = wort === 'villa' ? 'landhaus' : 'Sklavin';
      await vo.locator('input').fill(antw);
      await vo.getByRole('button', { name: 'Prüfen' }).click();
      await vo.getByRole('button', { name: 'Weiter' }).click();
      if (wort === 'servus') {
        // kommt nochmal: jetzt richtig
        const w2 = (await vo.locator('.bk-vokabel-wort').innerText()).trim();
        if (w2 === 'servus') { await vo.locator('input').fill('Sklave'); await vo.getByRole('button', { name: 'Prüfen' }).click(); await vo.getByRole('button', { name: 'Weiter' }).click(); }
      }
    }
    const vt = await vo.innerText();
    pruef(vt.includes('Geschafft') && vt.includes('servus') && vt.includes('2 von 2 gekonnt'), '„landhaus“ zählt (eine von mehreren Bedeutungen), Falsches kommt nochmal, Ende mit Übungsliste');

    pruef(p.__fehler.length === 0, `keine Fehler im Browser (${p.__fehler.join(' | ')})`);

    console.log('9 Editor: neue Bausteine wählbar');
    const s = sql(`select id from stoff_seite where id=${SEITE}`);
    await p.goto(`${B}/unterricht/stoff/seite/${s}`);
    const editor = await p.locator('main').innerText();
    pruef(['Lückentext', 'Zuordnen', 'Reihenfolge', 'Fehler finden', 'Vokabeltrainer'].every((x) => editor.includes(x)), 'Editor zeigt die neuen Bausteine');
    pruef(p.__fehler.length === 0, 'Editor ohne Fehler');
  } finally {
    sql(`update stoff_seite set bloecke = ${lit(alt)}::jsonb where id=${SEITE}`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
})().catch((e) => { console.error(e); process.exit(1); });
