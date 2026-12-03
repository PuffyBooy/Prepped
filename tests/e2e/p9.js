const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map(m => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
async function neu(b, opts = { viewport: { width: 1400, height: 900 } }) { const ctx = await b.newContext(opts); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw, opts) { const p = await neu(b, opts); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

(async () => {
  sql("delete from wunsch where text like 'Bitte mehr%'; delete from lehrer_frage where text like 'Warum ist k%'");
  const b = await chromium.launch();
  console.log('1 Leiste oben (breit)');
  const a = await login(b, 'admin', 'testtest1234');
  const nav = await a.locator('.kopf-nav').innerText();
  for (const n of ['Unterricht', 'Baukasten', 'Abgaben', 'Postfach', 'Tutor', 'Admin']) pruef(nav.includes(n), 'Leiste: ' + n);
  pruef(!nav.includes('Fächer'), 'Admin: keine Fächer oben (Schüler-Sicht steckt in „Stoff“)');
  await a.locator('.kopf-nav [data-menue="unterricht"] > button').click();
  await a.locator('.kopf-nav [data-menue="unterricht"] a', { hasText: 'Meine Kurse' }).click(); await a.waitForURL(/\/unterricht#kurse$/);
  pruef(await a.locator('.kopf-nav [data-menue="unterricht"] > button.hier').count() === 1, 'aktive Seite markiert (Menü „Unterricht“)');
  pruef(await a.locator('.unten-leiste').isHidden(), 'keine Handy-Leiste am Desktop');
  await a.screenshot({ path: S + 'p9-leiste.png' });

  console.log('2 Schnellsuche (Strg+K)');
  await a.keyboard.press('Control+k');
  await a.waitForFunction(() => document.activeElement?.classList.contains('befehle-eingabe'));
  await a.keyboard.type('lineare');
  pruef((await text(a, '.befehle-liste')).includes('Lineare Funktionen'), 'findet das Thema');
  await a.screenshot({ path: S + 'p9-befehle.png' });
  await a.keyboard.press('Enter'); await a.waitForURL(/lineare-funktionen$/, { timeout: 8000 });
  pruef(true, 'Enter öffnet das Thema');
  await a.keyboard.press('Control+k'); await a.waitForFunction(() => document.activeElement?.classList.contains('befehle-eingabe')); await a.keyboard.type('system');
  await a.keyboard.press('Enter'); await a.waitForURL(/\/admin\/system$/, { timeout: 8000 });
  pruef(true, 'Admin findet „System“');
  await a.locator('.kopf-suche').click(); await a.waitForFunction(() => document.activeElement?.classList.contains('befehle-eingabe'));
  await a.keyboard.type('steigung xyz');
  pruef((await text(a, '.befehle-liste')).includes('Im ganzen Stoff suchen'), 'Volltextsuche als letzter Eintrag');
  await a.keyboard.press('Escape'); pruef(await a.locator('.befehle').count() === 0, 'Esc schließt');

  console.log('3 Handy: Leiste unten');
  const h = await login(b, 'schueler.a', 'schueler.apass1', { ...devices['iPhone 13'] });
  pruef(await h.locator('.unten-leiste').isVisible() && await h.locator('.kopf-nav').isHidden(), 'Leiste unten statt oben');
  const unten = await h.locator('.unten-leiste').innerText();
  for (const n of ['Heute', 'Lernen', 'Hochladen', 'Gruppen', 'Tutor']) pruef(unten.includes(n), 'unten: ' + n);
  const offen = Number(sql("select count(*) from aufgabenblatt where kurs_id=2 and not archiviert"));
  pruef(offen === 0 || await h.locator('.unten-leiste [data-menue="lernen"] .zaehler').count() === 1, 'Zahl offener Abgaben bei „Lernen“');
  await h.locator('.unten-leiste [data-menue="lernen"]').click();
  pruef((await text(h, '.unten-blatt')).includes('Merkzettel') && (await text(h, '.unten-blatt')).includes('Prüfungen') && (await text(h, '.unten-blatt')).includes('Abgaben'), '„Lernen“: Fächer, Prüfungen, Abgaben, Merkzettel …');
  await h.screenshot({ path: S + 'p9-handy-mehr.png' });
  await h.locator('.unten-blatt a', { hasText: 'Merkzettel' }).click(); await h.waitForURL(/\/merkzettel$/);
  pruef(await h.locator('.unten-blatt').count() === 0, 'Blatt schließt beim Seitenwechsel');
  pruef(await h.locator('.unten-leiste [data-menue="lernen"].hier').count() === 1, 'unten: „Lernen“ markiert');
  await h.locator('.unten-leiste [data-menue="gruppen"]').click();
  pruef((await text(h, '.unten-blatt')).includes('Meine Kurse') && !(await text(h, '.unten-blatt')).includes('Stoff wünschen'), '„Gruppen“: Meine Kurse, kein „Stoff wünschen“ mehr');
  await h.locator('.unten-blatt button[aria-label="Schließen"]').click();
  await h.locator('.unten-leiste a', { hasText: 'Tutor' }).click(); await h.waitForURL(/\/tutor/);
  pruef(await h.locator('.unten-leiste a[aria-current="page"]', { hasText: 'Tutor' }).count() === 1, 'unten: aktive Seite markiert');
  await h.screenshot({ path: S + 'p9-handy.png' });

  console.log('4 Wünsche und Fragen pro Kurs');
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  const vorher = mails().length;
  await sa.goto(B + '/wuensche');
  await sa.locator('select').first().selectOption('mathematik');
  await sa.locator('textarea').first().fill('Bitte mehr Übungen zu linearen Funktionen');
  await sa.getByRole('button', { name: /abschicken|Wunsch/i }).first().click(); await sa.waitForTimeout(2500);
  pruef(sql("select kurs_id from wunsch where text like 'Bitte mehr%'") === '2', 'Wunsch hängt am Kurs Mathematik 9a');
  pruef(mails().slice(vorher).some(m => m.to.includes('lehrerin@schule.at') && m.msg.includes('Stoff-Wunsch')), 'Lehrerin bekommt Mail');
  await sa.goto(B + '/fragen');
  await sa.locator('select').first().selectOption('mathematik');
  await sa.locator('textarea').first().fill('Warum ist k die Steigung?');
  await sa.getByRole('button', { name: 'Auf die Liste setzen' }).first().click(); await sa.waitForTimeout(2000);
  pruef(sql("select kurs_id from lehrer_frage where text like 'Warum ist k%'") === '2', 'Frage hängt am Kurs');
  const sc = await login(b, 'schueler.c', 'schueler.cpass1');
  await sc.goto(B + '/wuensche'); pruef(!(await text(sc)).includes('Bitte mehr Übungen'), 'schueler.c (anderer Kurs) sieht den Wunsch nicht');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/rueckmeldungen');
  let t = await text(l);
  pruef(t.includes('Bitte mehr Übungen') && t.includes('schueler.a') && t.includes('Warum ist k die Steigung?') && t.includes('Mathematik 9a'), 'Lehrerin sieht Wunsch und Frage mit Namen und Kurs');
  await l.locator('li', { hasText: 'Bitte mehr Übungen' }).locator('input').fill('Kommt diese Woche!');
  await l.locator('li', { hasText: 'Bitte mehr Übungen' }).getByRole('button', { name: /Erledigt/ }).click(); await l.waitForTimeout(1500);
  pruef(sql("select status||'|'||antwort from wunsch where text like 'Bitte mehr%'") === 'erledigt|Kommt diese Woche!', 'Lehrerin erledigt den Wunsch mit Antwort');
  await l.locator('li', { hasText: 'Warum ist k' }).getByRole('button', { name: '✓ Geklärt' }).click(); await l.waitForTimeout(1500);
  pruef(sql("select status from lehrer_frage where text like 'Warum ist k%'") === 'geklaert', 'Lehrerin markiert die Frage als geklärt');
  const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');
  await lb.goto(B + '/unterricht/rueckmeldungen'); pruef(!(await text(lb)).includes('Bitte mehr Übungen'), 'lehrer.b sieht fremde Kurs-Wünsche nicht');
  await sa.goto(B + '/wuensche'); pruef((await text(sa)).includes('Kommt diese Woche!'), 'Schüler sieht die Antwort');

  console.log('5 KI-Einstellungen');
  await a.goto(B + '/admin/ki');
  await a.selectOption('#k-kontext', '400000'); await a.fill('#k-verlauf', '4'); await a.selectOption('#k-effort-seiten', 'high'); await a.selectOption('#k-modell-termine', 'claude-haiku-5-5');
  await a.locator('form', { has: a.locator('#k-verlauf') }).getByRole('button', { name: 'Speichern' }).click(); await a.waitForTimeout(1500);
  const konfig = JSON.parse(sql("select wert from einstellung where schluessel='ki_konfig'"));
  pruef(konfig.kontextZeichen === 400000 && konfig.verlauf === 4 && konfig.effortSeiten === 'high' && konfig.modellTermine === 'claude-haiku-5-5', 'neue KI-Einstellungen gespeichert');

  console.log('6 Tutor: größer, Markdown, Formeln, Verlauf');
  await a.goto(B + '/mathematik/integralrechnung/stoff');
  await a.getByRole('button', { name: /Tutor/ }).first().click();
  const zustimmen = a.locator('.tutor-einwilligung');
  if (await zustimmen.count()) { await zustimmen.locator('input[type=checkbox]').check(); await zustimmen.getByRole('button').click(); await a.waitForTimeout(1000); }
  await a.locator('button[title="Breiter"]').click();
  pruef(await a.locator('.tutor-fenster.breit').count() === 1, 'Tutor breit');
  await a.locator('button[title="Vollbild"]').click();
  pruef(await a.locator('.tutor-fenster.voll').count() === 1, 'Tutor Vollbild');
  for (const f of ['Erste Frage', 'Zweite Frage', 'Dritte Frage']) {
    await a.locator('.tutor-eingabe textarea').fill(f); await a.locator('.tutor-eingabe button[type=submit]').click();
    await a.waitForFunction(() => !document.querySelector('.tutor-eingabe button[type=submit]')?.textContent?.includes('…') && document.querySelectorAll('.blase.assistant .katex').length >= 1, null, { timeout: 15000 });
    await a.waitForTimeout(1200);
  }
  pruef(await a.locator('.blase.assistant strong').count() >= 1 && await a.locator('.blase.assistant .katex').count() >= 1, 'Antwort mit **fett** und Formel gesetzt');
  const tutorReq = JSON.parse(fs.readFileSync(__dirname + '/mock-tutor.json', 'utf8'));
  pruef(tutorReq.n <= 4, `nur die letzten ${tutorReq.n} Nachrichten mitgeschickt (Einstellung 4)`);
  await a.screenshot({ path: S + 'p9-tutor.png' });
  await a.reload(); await a.getByRole('button', { name: /Tutor/ }).first().click();
  pruef(await a.locator('.tutor-fenster.voll').count() === 1, 'Größe wird gemerkt');
  await a.locator('button[title="Wieder klein"]').click();
  sql(`update einstellung set wert = '${JSON.stringify({ ...konfig, verlauf: 12, kontextZeichen: 160000, effortSeiten: 'medium', modellTermine: '' })}' where schluessel='ki_konfig'`);

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
