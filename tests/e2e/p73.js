// Etappe 1b · „Checkliste verfeinert“ (docs/plan-mega.md „Etappe 1b“, lib/stile/, public/prepped-inhalt.js):
// - Fachpunkt: kleiner Punkt in der Fachfarbe vor dem Fachnamen (App und Seite im iframe); alle Fachfarben ≥ 4,5:1
// - Leiste mit Reitern Stoff · Lernkarten · Übungen · Probetest
// - Prep-Liste der Seite: Abhaken bleibt nach dem Neuladen (Datei-Seite und Baukasten-Seite)
// - Lernkarten: unter den Bewerten-Knöpfen steht, wann die Karte wiederkommt – und so kommt es auch
// - Übungen: Übungsblatt mit Übersicht und nummerierter Aufgabe
// - Probetest: Prüfungskopf, Punkte pro Aufgabe, Leiste mit Uhr und Aufgaben-Kästchen, „Später ansehen“
// - Matura: „Übung – keine offizielle Matura-Aufgabe“, Umschalter statt Auswahllisten
// - Hell/Dunkel: der Knopf schaltet die Tokens in App und iframe gleich um (lib/stile/checkliste.css = public/prepped-inhalt.css)
// - Handy (390 px): kein waagrechtes Scrollen auf diesen Seiten
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, opt = { viewport: { width: 1300, height: 900 } }) {
  const c = await b.newContext(opt);
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 }); await p.waitForTimeout(400);
  return p;
}
/** wartet, bis public/prepped-inhalt.js in der Seite im iframe fertig ist */
async function rahmen(p) {
  const f = p.frameLocator('iframe.thema-rahmen');
  await f.locator('html[data-p-fertig]').waitFor({ timeout: 15000 });
  await p.waitForTimeout(300);
  return f;
}
const rahmenDoc = (p) => p.frames().find((x) => x.url().includes('/api/inhalt/'));

// Kontrast nach WCAG
function leucht(hex) {
  const n = parseInt(hex.slice(1), 16);
  const k = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * k((n >> 16) & 255) + 0.7152 * k((n >> 8) & 255) + 0.0722 * k(n & 255);
}
const kontrast = (a, b) => { const [x, y] = [leucht(a), leucht(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`; };

const TOKENS = ['--paper', '--paper-2', '--ink', '--muted', '--card', '--line', '--lime', '--accent', '--good', '--warn'];
const tokensVon = (frame) => frame.evaluate((t) => { const s = getComputedStyle(document.documentElement); return t.map((n) => s.getPropertyValue(n).trim().toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, '#$1$1$2$2$3$3')); }, TOKENS);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Fachfarben: ≥ 4,5:1 in Hell und Dunkel');
    const farben = [...fs.readFileSync(__dirname + '/../../lib/stile/faecher.ts', 'utf8').matchAll(/(\w+): \{ hell: "(#[0-9a-f]{6})", dunkel: "(#[0-9a-f]{6})" \}/g)];
    const schwach = farben.filter((m) => kontrast(m[2], '#ffffff') < 4.5 || kontrast(m[2], '#f2f2ec') < 4.5 || kontrast(m[3], '#1a1b17') < 4.5 || kontrast(m[3], '#0e0f0c') < 4.5).map((m) => m[1]);
    pruef(farben.length >= 7 && schwach.length === 0, `${farben.length} Fachfarben, alle ≥ 4,5:1` + (schwach.length ? ': zu schwach ' + schwach.join(', ') : ''));
    const mathe = farben.find((m) => m[1] === 'mathematik');

    console.log('2 Stoff (Datei-Seite): Leiste, Fachpunkt, Prep-Liste');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/mathematik/integralrechnung/stoff');
    let f = await rahmen(s);
    const reiter = await s.locator('.typ-reiter a').allInnerTexts();
    pruef(['Stoff', 'Lernkarten', 'Übungen', 'Probetest'].every((r) => reiter.includes(r)), 'Reiter: ' + reiter.join(' · '));
    pruef((await s.locator('.typ-reiter a[aria-current="page"]').innerText()) === 'Stoff', 'aktueller Reiter markiert');
    pruef((await s.locator('.leiste-weg').innerText()).includes('Mathematik') && (await s.locator('.leiste-weg a[href="/mathematik/integralrechnung"]').count()) === 1, 'Weg: Mathematik / Integralrechnung');
    const punkt = f.locator('header .kicker .p-fachpunkt');
    pruef((await punkt.count()) === 1, 'Fachpunkt vor dem Fachnamen');
    pruef((await punkt.evaluate((e) => getComputedStyle(e).backgroundColor)) === rgb(mathe[2]), 'Fachpunkt in der Mathe-Farbe ' + mathe[2]);
    pruef((await punkt.evaluate((e) => { const r = e.getBoundingClientRect(); return r.width <= 12 && r.height <= 12; })), 'nur ein kleiner Punkt (≤ 12 px)');
    const prep = f.locator('.p-prep li');
    const n = await prep.count();
    pruef(n >= 5 && n === (await f.locator('section.ch .ch-head .p-haken').count()), `Prep-Liste mit ${n} Abschnitten, jeder Abschnitt hat ein Kästchen`);
    await f.locator('.p-prep li input').nth(1).check();
    pruef((await f.locator('.p-prep-kopf b').innerText()).replace(/\s/g, '') === `1/${n}`, 'abgehakt: 1 / ' + n);
    await s.reload();
    f = await rahmen(s);
    pruef(await f.locator('.p-prep li input').nth(1).isChecked(), 'nach dem Neuladen noch abgehakt');
    pruef((await f.locator('section.ch .p-haken').nth(1).getAttribute('aria-pressed')) === 'true', 'Kästchen vor dem Abschnitt hat das Häkchen');
    await f.locator('section.ch .p-haken').nth(1).click();
    pruef(!(await f.locator('.p-prep li input').nth(1).isChecked()), 'Kästchen am Abschnitt hakt auch wieder ab');
    pruef((await f.locator('.p-rand .p-lern-link[target="_top"]').count()) >= 3, '„Gleich üben“ mit Lernkarten, Übungen, Probetest');
    await f.locator('.p-tutor-karte button').click();
    await s.locator('.tutor-start, .tutor-kacheln').first().waitFor({ timeout: 5000 }).then(() => pruef(true, '„Frag den Tutor“ öffnet den Tutor'), () => pruef(false, '„Frag den Tutor“ öffnet den Tutor'));

    console.log('3 Baukasten-Seite: Magazin-Kopf und Prep-Liste');
    await s.goto(B + '/mathematik/integralrechnung/lineare-funktionen');
    await s.locator('.seiten-prep').waitFor({ timeout: 10000 });
    pruef((await s.locator('.lern-seite .kicker .fach-punkt').evaluate((e) => getComputedStyle(e).backgroundColor)) === rgb(mathe[2]), 'Fachpunkt in der Mathe-Farbe');
    pruef((await s.locator('.kopfteil h1').count()) === 1, 'Magazin-Kopf mit Titel');
    await s.locator('.seiten-prep input').first().check();
    await s.reload();
    await s.locator('.seiten-prep').waitFor();
    await s.waitForTimeout(300);
    pruef(await s.locator('.seiten-prep input').first().isChecked(), 'Abhaken bleibt nach dem Neuladen');
    pruef((await s.locator('.bk-seite > h2.bk-ueberschrift[data-erledigt]').count()) === 1, 'Überschrift zeigt das Häkchen');
    await s.locator('.seiten-prep input').first().uncheck();

    console.log('4 Lernkarten: wann kommt die Karte wieder?');
    await s.goto(B + '/mathematik/integralrechnung/lernkarten');
    f = await rahmen(s);
    pruef((await f.locator('header .p-kasten-faecher #faecher li').count()) === 5, 'Karteikasten (5 Fächer) klein im Kopf');
    await f.locator('#karte').click();
    const wann = await Promise.all(['#wannNochmal', '#wannWackelig', '#wannGewusst'].map((x) => f.locator(x).innerText()));
    pruef(wann[0] === 'heute nochmal' && /^bleibt in Fach 1$/.test(wann[1]) && wann[2] === 'morgen wieder', 'neue Karte: ' + wann.join(' · '));
    await f.locator('#gewusst').click();
    pruef(/Fach 2, wieder dran morgen/.test(await f.locator('#fachInfo').innerText()), 'nach „Wusste ich“: Fach 2, wieder dran morgen – wie angekündigt');

    console.log('5 Übungen: Arbeitsblatt');
    await s.goto(B + '/mathematik/integralrechnung/uebungen');
    f = await rahmen(s);
    const arten = await f.locator('.wrap > .p-raster section.p-blatt').count();
    pruef(arten >= 6 && (await f.locator('.p-blatt-nav a').count()) === arten, `Übersicht links: ${arten} Aufgabenarten`);
    const a = f.locator('.panel.uebung[data-art="A"]');
    pruef((await a.locator('.p-anr').innerText()) === '1', 'Aufgabe nummeriert (1)');
    await a.locator('.felder input').first().fill('x');
    await a.locator('button[data-k="pruefen"]').click();
    pruef((await a.locator('.felder + .fbx').count()) === 1 && /Noch nicht|Teilweise/.test(await a.locator('.fbx').innerText()), 'Rückmeldung direkt unter der Eingabe');
    pruef((await f.locator('.p-blatt-nav a').first().locator('em').innerText()) === '0/1', 'Stand in der Übersicht: 0/1');
    pruef((await f.locator('.p-rand .p-rand-karte').count()) === 2, 'Spickzettel rechts');

    console.log('6 Probetest: Prüfungskopf, Punkte, Uhr mit Aufgaben-Kästchen');
    await s.goto(B + '/mathematik/integralrechnung/probetest');
    f = await rahmen(s);
    await f.locator('#los').click();
    await f.locator('.p-testkopf h1').waitFor();
    const kopf = await f.locator('.p-testkopf').innerText();
    pruef(/Probetest Integralrechnung/.test(kopf) && /ZEIT\s*50 Minuten/i.test(kopf) && /HILFSMITTEL\s*Taschenrechner/i.test(kopf) && /NAME\s*Anna A\./i.test(kopf), 'Kopf: Titel, Zeit, Hilfsmittel, Name');
    const auf = await f.locator('#aufgaben article.aufgabe').count();
    const summe = (await f.locator('#aufgaben .aufgabe .pkt').allInnerTexts()).reduce((x, t) => x + Number(/\d+/.exec(t)[0]), 0);
    pruef(new RegExp(`PUNKTE\\s*${summe} \\(`, 'i').test(kopf), `Punkte im Kopf = Summe der Aufgaben (${summe})`);
    pruef((await f.locator('.p-notenschluessel tr').count()) >= 4, 'Notenschlüssel');
    pruef((await f.locator('.leiste .p-nummern .p-nr').count()) === auf && (await f.locator('.leiste .p-nummern .p-teil').count()) === 2, `Leiste: ${auf} Aufgaben-Kästchen, Teil 1 und Teil 2`);
    pruef(/\d+:\d\d/.test(await f.locator('#uhr').innerText()), 'Uhr läuft');
    await f.locator('#aufgaben article.aufgabe').first().locator('fieldset label').first().click();
    pruef(await f.locator('.p-nummern .p-nr').first().evaluate((e) => e.classList.contains('da')), 'bearbeitete Aufgabe: Kästchen gefüllt');
    await f.locator('#aufgaben article.aufgabe').nth(1).locator('.p-spaeter').click();
    pruef((await f.locator('#aufgaben article.aufgabe').nth(1).locator('.p-spaeter').getAttribute('aria-pressed')) === 'true' && (await f.locator('.p-nummern .p-nr.markiert').count()) === 1, '„Später ansehen“ markiert Aufgabe 2');
    pruef(/Zum Ansehen markiert\s*1/.test(await f.locator('.p-stand').innerText()), 'Stand: 1 zum Ansehen markiert');

    console.log('7 Matura-Training');
    await s.goto(B + '/uebungen/matura');
    pruef((await s.locator('main').innerText()).includes('keine offizielle Matura-Aufgabe'), '„Übung – keine offizielle Matura-Aufgabe“');
    pruef((await s.locator('main select').count()) === 0 && (await s.locator('#m-teil input[type=radio]').count()) >= 2, 'Umschalter statt Auswahllisten');
    pruef((await s.locator('.matura-fach.aktiv .haken-box.an').count()) === 1, 'gewähltes Fach mit Häkchen');
    pruef(/dein set/i.test(await s.locator('.matura-set').innerText()), 'Zusammenfassung „Dein Set“');

    console.log('8 Hell/Dunkel: gleiche Tokens in App und iframe');
    await s.goto(B + '/mathematik/integralrechnung/stoff');
    f = await rahmen(s);
    const knopf = s.locator('button[aria-label^="Farbmodus"]').first();
    async function modus(ziel) {
      for (let i = 0; i < 3 && (await s.evaluate(() => document.documentElement.getAttribute('data-theme'))) !== ziel; i++) { await knopf.click(); await s.waitForTimeout(200); }
      await s.waitForTimeout(300);
    }
    await modus('light');
    const hellApp = await tokensVon(s.mainFrame());
    const hellRahmen = await tokensVon(rahmenDoc(s));
    pruef(hellApp[0] === '#f2f2ec' && JSON.stringify(hellApp) === JSON.stringify(hellRahmen), 'hell: App = iframe (' + hellApp.slice(0, 3).join(' ') + ' …)' + (JSON.stringify(hellApp) !== JSON.stringify(hellRahmen) ? ' iframe: ' + hellRahmen.join(' ') : ''));
    await modus('dark');
    const dunkelApp = await tokensVon(s.mainFrame());
    const dunkelRahmen = await tokensVon(rahmenDoc(s));
    pruef(dunkelApp[0] === '#0e0f0c' && JSON.stringify(dunkelApp) === JSON.stringify(dunkelRahmen), 'dunkel: App = iframe (' + dunkelApp.slice(0, 3).join(' ') + ' …)' + (JSON.stringify(dunkelApp) !== JSON.stringify(dunkelRahmen) ? ' iframe: ' + dunkelRahmen.join(' ') : ''));
    pruef((await f.locator('header .kicker .p-fachpunkt').evaluate((e) => getComputedStyle(e).backgroundColor)) === rgb(mathe[3]), 'dunkel: Fachpunkt hell genug (' + mathe[3] + ')');
    pruef((await f.locator('h1 .p-mark').evaluate((e) => getComputedStyle(e).color)) === 'rgb(198, 244, 50)', 'dunkel: Titel-Markierung leuchtet limettengrün');
    await modus('auto');
    fehler.push(...s.__fehler);

    console.log('9 Handy (390 px): kein waagrechtes Scrollen');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    for (const pfad of ['/mathematik/integralrechnung/stoff', '/mathematik/integralrechnung/lernkarten', '/mathematik/integralrechnung/uebungen', '/mathematik/integralrechnung/probetest']) {
      await h.goto(B + pfad);
      const hf = await rahmen(h);
      if (pfad.endsWith('probetest')) { await hf.locator('#los').click(); await h.waitForTimeout(800); }
      const app = await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const innen = await rahmenDoc(h).evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      pruef(app <= 0 && innen <= 0, `${pfad}: kein waagrechtes Scrollen (App ${app}, Seite ${innen})`);
    }
    await h.goto(B + '/mathematik/integralrechnung/stoff');
    const hf = await rahmen(h);
    pruef((await hf.locator('.p-prep li:visible').count()) === 3, 'Handy: Prep-Liste zeigt die nächsten 3 Punkte');
    for (const pfad of ['/mathematik/integralrechnung/lineare-funktionen', '/uebungen/matura']) {
      await h.goto(B + pfad); await h.waitForTimeout(800);
      const app = await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      pruef(app <= 0, `${pfad}: kein waagrechtes Scrollen (${app})`);
    }
    fehler.push(...h.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
