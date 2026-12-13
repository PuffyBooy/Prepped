// P159: Rechtstexte und Cookie-Banner nach dem Rechts-Check (BERICHT Punkte 5–7)
//  - „Auswählen“ im Cookie-Banner: Statistik und Schneller laden NICHT vorab angehakt; nur „Auswahl speichern“ = nur nötige
//  - Impressum: vollständige Anschrift mit Postleitzahl und Ort, eine Kontakt-Mail
//  - Datenschutzerklärung: nennt World4You (Mail) und die echte Backup-Frist (bis 60 Tage)
const { chromium } = require('playwright');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
async function neu(b) { const ctx = await b.newContext({ viewport: { width: 1300, height: 850 }, userAgent: UA }); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

(async () => {
  const b = await chromium.launch();

  console.log('1 Cookie-Banner ohne Vorab-Häkchen');
  const g = await neu(b);
  await g.goto(B + '/');
  const k = g.locator('.cookie-banner');
  pruef(await k.isVisible(), 'Banner erscheint beim ersten Besuch');
  await k.getByRole('button', { name: 'Auswählen' }).click();
  pruef((await k.locator('input[type=checkbox]').count()) === 3, '„Auswählen“ zeigt drei Kästchen');
  pruef(!(await k.locator('label', { hasText: 'Statistik' }).locator('input').isChecked()), 'Statistik nicht vorab angehakt');
  pruef(!(await k.locator('label', { hasText: 'Schneller laden' }).locator('input').isChecked()), 'Schneller laden nicht vorab angehakt');
  await k.getByRole('button', { name: 'Auswahl speichern' }).click();
  await g.waitForTimeout(800);
  pruef((await g.context().cookies()).find(c => c.name === 'prepped_cookies')?.value === '3.s0.c0', 'nur „Auswahl speichern“ = nur nötige (3.s0.c0)');
  pruef(!(await g.context().cookies()).some(c => c.name === 'prepped_einlader'), 'kein Einlader-Cookie ohne Einladungslink');

  console.log('2 Impressum');
  await g.goto(B + '/impressum');
  const imp = await text(g);
  pruef(/\b\d{4}\s+Wien\b/.test(imp), 'Anschrift mit Postleitzahl und Ort');
  pruef(imp.includes('hallo@prepped.at') && !imp.includes('hello@prepped.at'), 'eine Kontakt-Mail (hallo@prepped.at)');
  pruef(imp.includes('CC BY 4.0') && imp.includes('Keine offizielle Fassung'), 'Formelsammlung mit Lizenzhinweis');

  console.log('3 Datenschutzerklärung');
  await g.goto(B + '/datenschutz');
  const ds = await text(g);
  pruef(ds.includes('World4You'), 'nennt World4You');
  pruef(ds.includes('bis zu 8 Wochen') && ds.includes('60 Tage'), 'echte Backup-Frist (8 Wochen, 60 Tage)');
  pruef(!ds.includes('14 Tage – gelöschte Daten verschwinden'), 'alte Angabe „14 Tage“ für Backups weg');
  pruef(ds.includes('Wenn du Prepped über deine Schule nutzt') && ds.includes('Auftragsverarbeitungsvertrag'), 'Abschnitt zur Schule mit AVV');
  pruef(ds.includes('Mia · KI-Tutor') && ds.includes('147'), 'KI-Kennzeichnung und Krisenhinweis');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
