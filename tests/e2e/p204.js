// Öffentlicher Notenrechner (app/notenrechner) und Ratgeber nach Themen (app/ratgeber, Feld `thema` in lib/ratgeber)
// 1 /notenrechner ohne Login: 200, index/follow, canonical, eine h1, Hinweis „kein gesetzlicher Notenschlüssel“,
//   37 von 48 Punkten → Note 2 (Standard-Beispiel), Schlüssel ändern → Note 1, falscher Schlüssel → Fehlermeldung,
//   Vorlage wählen setzt die Grenzen, Tabelle markiert die Note, „In Prepped speichern“ → /registrieren
// 2 Schnitt: Noten dazu → Satz „Für den …“, Ziel-Knöpfe (aria-pressed), nach Neuladen noch da (localStorage),
//   kein Aufruf an den Server beim Rechnen, Zurücksetzen leert alles; Knöpfe und Felder mindestens 44 px hoch
// 3 Handy 390 dunkel: kein waagrechtes Scrollen; Tastatur: Punkte-Feld per Tab erreichbar
// 4 /ratgeber: Gruppen Matura, Schularbeit & Tests, Lernmethoden, Eltern & Schule, Nach Fach (in dieser Reihenfolge),
//   Sprung-Chips zeigen auf die Gruppen, jede Gruppe hat Artikel, Werkzeug-Karte Notenrechner → /notenrechner;
//   Artikel Notenschlüssel hat den Kasten → /notenrechner
// 5 Englisch: /en/grade-calculator 200 (canonical, Hinweis), /en/guides mit Themen-Gruppen und Karte → /en/grade-calculator
// Keine Fehler in der Browser-Konsole.
const { chromium } = require('playwright');
const path = require('path');
const B = process.env.PREPPED_URL || 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const meta = (p, sel) => p.locator(sel).first().getAttribute('content').catch(() => null);

(async () => {
  const b = await chromium.launch();
  const fehler = [];
  const seite = async (breite = 1280, hoehe = 900, modus = 'light') => {
    const c = await b.newContext({ viewport: { width: breite, height: hoehe }, colorScheme: modus, reducedMotion: 'reduce' });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, { name: 'farbmodus', value: modus, url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    return p;
  };
  const note = (p) => p.locator('[data-test=nr-note]').innerText();
  try {
    console.log('1 /notenrechner ohne Login');
    const p = await seite();
    const u = await p.goto(B + '/notenrechner');
    pruef(u.status() === 200, `200 (${u.status()})`);
    pruef((await meta(p, 'meta[name=robots]')) === 'index, follow', 'index, follow');
    pruef(((await p.locator('link[rel=canonical]').getAttribute('href')) || '').endsWith('/notenrechner'), 'canonical = /notenrechner');
    pruef(/Notenrechner/.test(await p.title()), `Titel („${await p.title()}“)`);
    pruef((await p.locator('h1').count()) === 1, 'genau eine h1');
    pruef(/keinen gesetzlichen Notenschlüssel/.test(await p.locator('.o-nr-gesetz').innerText()), 'Hinweis: kein gesetzlicher Notenschlüssel');
    await p.waitForSelector('[data-test=oeffentlicher-notenrechner]');
    await p.locator('#nr-max').fill('48');
    await p.locator('#nr-punkte').fill('37');
    pruef(/2/.test(await note(p)) && /Gut/.test(await note(p)), `37 von 48 → Note 2 („${await note(p)}“)`);
    pruef((await p.locator('[data-test=nr-note]').getAttribute('aria-live')) !== null || (await p.locator('[data-test=nr-note]').locator('xpath=ancestor-or-self::*[@aria-live]').count()) > 0, 'Ergebnis in aria-live');
    pruef(/^2/.test(await p.locator('tr[aria-current=true] th').innerText()), 'Tabelle markiert die Note 2');
    await p.locator('#nr-ab-1').fill('77');
    pruef(/1/.test(await note(p)) && /Sehr gut/.test(await note(p)), `Schlüssel „Sehr gut ab 77 %“ → Note 1 („${await note(p)}“)`);
    await p.locator('#nr-ab-1').fill('40');
    pruef((await p.locator('#nr-falsch').count()) === 1 && (await p.locator('#nr-ab-1').getAttribute('aria-invalid')) === 'true', 'falscher Schlüssel → Fehlermeldung, aria-invalid');
    const werte = await p.locator('#nr-vorlage option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
    await p.locator('#nr-vorlage').selectOption(werte[1]);
    pruef((await p.locator('#nr-ab-1').inputValue()) === '90' && (await p.locator('#nr-falsch').count()) === 0, `Vorlage B setzt die Grenzen (Sehr gut ab ${await p.locator('#nr-ab-1').inputValue()} %)`);
    pruef(/Beispiel/i.test(await p.locator('[data-test=oeffentlicher-notenrechner]').innerText()), 'Vorlagen als Beispiele gekennzeichnet');
    pruef((await p.locator('[data-test=nr-speichern]').getAttribute('href')) === '/registrieren', '„In Prepped speichern“ → /registrieren');

    console.log('2 Schnitt und Speichern im Browser');
    const anfragen = [];
    p.on('request', (q) => { if (q.method() !== 'GET') anfragen.push(q.method() + ' ' + q.url()); });
    await p.locator('#nr-art').selectOption('sa');
    await p.locator('#nr-note').selectOption('2');
    await p.locator('form.o-nr-neu button[type=submit]').click();
    await p.locator('#nr-art').selectOption('sa');
    await p.locator('#nr-note').selectOption('3');
    await p.locator('form.o-nr-neu button[type=submit]').click();
    pruef((await p.locator('[data-test=nr-eintrag]').count()) === 2, 'zwei Noten eingetragen');
    const satz = await p.locator('[data-test=nr-satz]').innerText();
    pruef(/Für den|Eine? |Schon|nicht/.test(satz) && satz.length > 10, `Satz zum Ziel („${satz}“)`);
    await p.locator('.o-nr-ziel button', { hasText: '1' }).click();
    pruef((await p.locator('.o-nr-ziel button[aria-pressed=true]').innerText()) === '1', 'Ziel 1 gewählt (aria-pressed)');
    const satz1 = await p.locator('[data-test=nr-satz]').innerText();
    pruef(satz1 !== satz, 'Satz ändert sich mit dem Ziel');
    const hoehen = await p.locator('[data-test=oeffentlicher-notenrechner] button, [data-test=oeffentlicher-notenrechner] input, [data-test=oeffentlicher-notenrechner] select')
      .evaluateAll((es) => es.filter((e) => e.offsetParent && !e.classList.contains('o-nr-link') && !e.closest('.o-nr-chips')).map((e) => Math.round(e.getBoundingClientRect().height)));
    pruef(hoehen.length > 8 && hoehen.every((h) => h >= 44), `Knöpfe und Felder mind. 44 px (${Math.min(...hoehen)} px)`);
    pruef(anfragen.length === 0, `kein Aufruf an den Server beim Rechnen (${anfragen.join(', ') || 'keiner'})`);
    const gespeichert = await p.evaluate(() => localStorage.getItem('prepped_notenrechner_oeffentlich'));
    pruef(!!gespeichert && JSON.parse(gespeichert).eintraege.length === 2, 'im Browser gespeichert (localStorage)');
    await p.reload();
    await p.waitForSelector('[data-test=nr-eintrag]');
    pruef((await p.locator('[data-test=nr-eintrag]').count()) === 2 && (await p.locator('#nr-punkte').inputValue()) === '37', 'nach Neuladen noch da (Noten und Punkte)');
    await p.locator('.o-nr-link').click();
    pruef((await p.locator('[data-test=nr-eintrag]').count()) === 0 && (await p.locator('#nr-punkte').inputValue()) === '', 'Zurücksetzen leert alles');
    await p.screenshot({ path: S + 'p204-notenrechner.png', fullPage: true });
    await p.context().close();

    console.log('3 Handy dunkel, Tastatur');
    const h = await seite(390, 844, 'dark');
    await h.goto(B + '/notenrechner');
    await h.waitForSelector('[data-test=oeffentlicher-notenrechner]');
    await h.locator('#nr-punkte').fill('30');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Handy 390: kein waagrechtes Scrollen');
    let erreicht = false;
    await h.locator('h1').click();
    for (let i = 0; i < 40 && !erreicht; i++) { await h.keyboard.press('Tab'); erreicht = await h.evaluate(() => document.activeElement?.id === 'nr-punkte'); }
    pruef(erreicht, 'Punkte-Feld per Tab erreichbar');
    await h.screenshot({ path: S + 'p204-notenrechner-handy-dunkel.png', fullPage: true });
    await h.context().close();

    console.log('4 Ratgeber nach Themen');
    const r = await seite();
    await r.goto(B + '/ratgeber');
    const titel = await r.locator('.o-rg-gruppe h2').allInnerTexts();
    pruef(['Matura', 'Schularbeit & Tests', 'Lernmethoden', 'Eltern & Schule', 'Nach Fach'].every((g, i) => (titel[i] || '').includes(g)) && titel.length === 5, `Gruppen in Reihenfolge (${titel.join(' | ')})`);
    const ids = await r.locator('.o-rg-gruppe').evaluateAll((gs) => gs.map((g) => g.id));
    const chips = await r.locator('.o-rg-sprung a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(ids.every((id) => chips.includes('#' + id)), `Sprung-Chips → Gruppen (${chips.join(' ')})`);
    const zahlen = await r.locator('.o-rg-gruppe').evaluateAll((gs) => gs.map((g) => g.querySelectorAll('.o-rg-karte').length));
    pruef(zahlen.every((z) => z > 0), `jede Gruppe hat Artikel (${zahlen.join(', ')})`);
    pruef((await r.locator('#matura .o-rg-karte[href="/ratgeber/matura-lernplan"]').count()) === 1 && (await r.locator('#eltern-schule .o-rg-karte[href="/ratgeber/nachhilfe-kosten"]').count()) === 1, 'Artikel in der richtigen Gruppe');
    pruef((await r.locator('[data-test=rg-notenrechner]').getAttribute('href')) === '/notenrechner', 'Werkzeug-Karte → /notenrechner');
    await r.goto(B + '/ratgeber/notenschluessel-schularbeit');
    pruef((await r.locator('[data-test=rg-werkzeug]').getAttribute('href')) === '/notenrechner', 'Artikel Notenschlüssel: Kasten → /notenrechner');
    await r.context().close();

    console.log('5 Englisch');
    const e = await seite();
    const ue = await e.goto(B + '/en/grade-calculator');
    pruef(ue.status() === 200, `/en/grade-calculator 200 (${ue.status()})`);
    pruef(((await e.locator('link[rel=canonical]').getAttribute('href')) || '').endsWith('/en/grade-calculator'), 'canonical = /en/grade-calculator');
    pruef(/no official percentage scale/.test(await e.locator('.o-nr-gesetz').innerText()), 'Hinweis auf Englisch');
    await e.goto(B + '/en/guides');
    const etitel = await e.locator('.o-rg-gruppe h2').allInnerTexts();
    pruef(etitel.includes('Tests & exams') && etitel.includes('Study methods'), `englische Gruppen (${etitel.join(' | ')})`);
    pruef((await e.locator('[data-test=rg-notenrechner]').getAttribute('href')) === '/en/grade-calculator', 'Karte → /en/grade-calculator');
    await e.context().close();

    pruef(fehler.length === 0, `keine Konsolen-Fehler (${fehler.slice(0, 3).join(' | ')})`);
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
