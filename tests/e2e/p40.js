// Teams-Aufgaben (Aufgabenblatt), zurück nach Login, „Erklär's mir“, Impressum & Datenschutz
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const MOCK = __dirname + '/mock-tutor.json';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b, opt = { viewport: { width: 1200, height: 900 } }) { const c = await b.newContext(opt); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function anmelden(p, n, pw) { await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await anmelden(p, n, pw); await p.waitForURL(B + '/'); return p; }

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`insert into ki_einwilligung (user_id, version) select id, '2026-12-03' from "user" where username='schueler.a' on conflict (user_id) do update set version=excluded.version`);
  const sicherung = sql(`select coalesce(json_agg(json_build_object('s', schluessel, 'w', wert)), '[]') from einstellung where schluessel like 'betreiber_%'`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Aufgabenblatt in Teams-Aufgaben');
    const blatt = sql(`select id from aufgabenblatt where titel='HÜ Funktionen' order by id limit 1`);
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(`${B}/unterricht/blatt/${blatt}`);
    const kasten = l.locator('section[aria-label="In Teams-Aufgaben einbinden"]');
    pruef(await kasten.isVisible(), `Kasten „In Teams-Aufgaben einbinden“ (Blatt ${blatt})`);
    const link = await kasten.locator('input[readonly]').inputValue();
    pruef(link.endsWith(`/abgaben/${blatt}`), 'Link zum Blatt: ' + link);
    const teilen = new URL(await kasten.getByRole('link', { name: 'Als Teams-Aufgabe anlegen' }).getAttribute('href'));
    pruef(teilen.origin === 'https://teams.microsoft.com' && teilen.pathname === '/share', 'Teilen-Dialog von Teams');
    pruef(teilen.searchParams.get('href') === link && teilen.searchParams.get('assignTitle') === 'HÜ Funktionen', 'Link und Titel übergeben');
    pruef(/hake jedes Beispiel ab/.test(teilen.searchParams.get('assignInstr') || ''), 'Anleitung für die Aufgabe vorausgefüllt');
    await kasten.locator('summary', { hasText: 'So geht' }).click();
    pruef((await kasten.innerText()).includes('Aufgaben → Erstellen → Aufgabe'), 'Anleitung für Teams');
    fehler.push(...l.__fehler);

    console.log('2 Aus Teams: nach dem Login direkt zum Blatt');
    const s = await neu(b);
    await s.goto(`${B}/abgaben/${blatt}`);
    pruef(s.url() === `${B}/login?weiter=${encodeURIComponent('/abgaben/' + blatt)}`, 'nicht angemeldet → Login mit Rückweg');
    pruef((await s.locator('main').innerText()).includes('danach geht es direkt weiter'), 'Hinweis beim Login');
    await anmelden(s, 'schueler.a', 'schueler.apass1');
    await s.waitForURL(`${B}/abgaben/${blatt}`, { timeout: 15000 });
    pruef((await s.locator('main').innerText()).includes('HÜ Funktionen'), 'nach dem Login auf dem Blatt');
    for (const boese of ['//boese.example/x', 'https://boese.example', '/\\boese.example', '/api/konto/daten']) {
      const g = await neu(b);
      await g.goto(`${B}/login?weiter=${encodeURIComponent(boese)}`);
      await anmelden(g, 'schueler.a', 'schueler.apass1');
      await g.waitForURL((u) => !String(u).includes('/login'), { timeout: 15000 });
      pruef(g.url() === B + '/', `fremdes Ziel ${boese} → Startseite`);
      await g.context().close();
    }

    console.log("3 Erklär's mir");
    sql(`delete from rate_limit`);
    await s.goto(B + '/mathematik/integralrechnung');
    pruef((await s.getByRole('button', { name: "Erklär's mir", exact: true }).count()) === 1, 'Knopf auf der Themenseite');
    await s.getByRole('button', { name: "Erklär's mir", exact: true }).click();
    await s.waitForURL(/\/tutor\?neu=1&fach=mathematik/);
    await s.locator('.tutor-verlauf').getByText("🗣️ Erklär's mir: Ich erkläre dir jetzt das Thema „Integralrechnung“").waitFor({ timeout: 10000 });
    pruef(true, 'Startnachricht im Tutor abgeschickt');
    await s.locator('.tutor-verlauf .blase.assistant').getByText(/Antwort Nr\./).first().waitFor({ timeout: 15000 });
    const sys = JSON.parse(fs.readFileSync(MOCK, 'utf8')).systemText;
    pruef(sys.includes('Du spielst dann Mia') && sys.includes('Das hat noch gefehlt'), 'Rolle „Mia“ und Rückmeldung im Systemprompt');
    pruef((await s.locator('.tutor-erklaer-ende').count()) === 0, 'noch kein „Fertig“ vor der ersten Erklärung');
    await s.fill('.tutor-eingabe textarea', 'Integrieren ist das Gegenteil von Ableiten, man sucht eine Stammfunktion.');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    await s.locator('.tutor-erklaer-ende').waitFor({ timeout: 15000 });
    pruef(true, '„Fertig – wie war ich?“ erscheint');
    await s.getByRole('button', { name: 'Fertig – wie war ich?' }).click();
    await s.locator('.tutor-verlauf').getByText('🗣️ Fertig – wie gut war meine Erklärung?').waitFor({ timeout: 10000 });
    await s.waitForTimeout(2500);
    pruef((await s.locator('.tutor-erklaer-ende').count()) === 0, 'nach der Rückmeldung kein „Fertig“ mehr');
    pruef((await s.locator('.tutor-verlauf .tutor-merken').count()) === 0, 'kein „Für den Lehrer merken“ mehr im Tutor');
    await s.goto(B + '/mathematik/integralrechnung/stoff');
    await s.locator('.tutor-knopf, button[aria-label*="Tutor"]').first().click().catch(() => {});
    await s.waitForTimeout(800);
    pruef((await s.locator('.tutor-schnell').getByRole('button', { name: "Erklär's mir", exact: true }).count()) === 1, 'Schnellknopf im Tutor der Lernseite');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('section[aria-label="Erklär\'s mir"] button').count()) > 0, '„Üben“: Erklär\'s mir mit den letzten Themen');
    await s.goto(B + '/');
    pruef((await s.locator('section[aria-label="Üben"]').getByText("Erklär's mir").count()) === 1, 'Startseite: Erklär\'s mir im Üben-Kasten');
    await s.goto(B + '/tutor');
    pruef((await s.locator('.tutor-einwilligung').count()) === 0, 'neue Fassung der Datenschutzerklärung fragt nicht erneut um KI-Einwilligung');
    fehler.push(...s.__fehler);

    console.log('4 Impressum je nach Betreiber');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/rechtliches');
    const f = a.locator('form', { has: a.locator('#r-art') });
    await f.locator('#r-art').selectOption('verein');
    await f.locator('#r-name').fill('Lernverein P40');
    await f.locator('#r-adresse').fill('Schulgasse 1, 1010 Wien, Österreich');
    await f.locator('#r-email').fill('kontakt@p40.example');
    await f.locator('#r-zvr').fill('12345');
    await f.getByRole('button', { name: 'Speichern' }).click();
    await f.locator('.meldung').waitFor();
    pruef((await f.locator('.meldung').innerText()).includes('ZVR-Zahl'), 'falsche ZVR-Zahl: klare Meldung');
    await f.locator('#r-zvr').fill('123456789');
    await f.locator('#r-vertretung').fill('Obfrau Maria Muster');
    await f.locator('#r-dsb').fill('Datenschutz P40, dsb@p40.example');
    await f.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(1200);
    pruef((await f.locator('.meldung').innerText()).includes('Gespeichert'), 'Verein gespeichert');
    await a.goto(B + '/impressum');
    let imp = await a.locator('main').innerText();
    pruef(imp.includes('Lernverein P40') && imp.includes('ZVR-Zahl') && imp.includes('123456789') && imp.includes('Obfrau Maria Muster'), 'Impressum: Verein mit ZVR und Vertretung');
    pruef(imp.includes('Offenlegung nach § 25 Mediengesetz') && imp.includes('Grundlegende Richtung') && imp.includes('Urheberrecht'), 'Offenlegung, Blattlinie, Urheberrecht');
    pruef(!imp.includes('fehlt – bitte'), 'keine Platzhalter mehr');
    await a.goto(B + '/admin/rechtliches');
    await f.locator('#r-art').selectOption('schule');
    pruef((await f.locator('#r-zvr').count()) === 0 && (await f.locator('#r-schulerhalter').count()) === 1, 'Schule: andere Felder');
    await f.locator('#r-schulerhalter').fill('Republik Österreich (Bund)');
    await f.locator('#r-schulkennzahl').fill('abc');
    await f.getByRole('button', { name: 'Speichern' }).click();
    await f.locator('.meldung').waitFor();
    pruef((await f.locator('.meldung').innerText()).includes('Schulkennzahl'), 'falsche Schulkennzahl: klare Meldung');
    await f.locator('#r-schulkennzahl').fill('901234');
    await f.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(1200);
    pruef(sql(`select wert from einstellung where schluessel='betreiber_zvr'`) === '123456789', 'ausgeblendete ZVR-Zahl bleibt gespeichert');
    await a.goto(B + '/impressum');
    imp = await a.locator('main').innerText();
    pruef(imp.includes('Schulerhalter') && imp.includes('901234') && !imp.includes('ZVR-Zahl'), 'Impressum: Schule mit Schulkennzahl und Schulerhalter');

    console.log('5 Datenschutz');
    const d = await neu(b);
    await d.goto(B + '/datenschutz');
    const ids = await d.locator('nav.o-toc ol li:not(.o-kurz) a').evaluateAll((as) => as.map((x) => x.getAttribute('href').slice(1)));
    pruef(ids.length === 15, `Inhaltsverzeichnis mit ${ids.length} Punkten`);
    const nummern = await d.locator('main h2 .o-n').evaluateAll((ns) => ns.map((n) => parseInt(n.textContent, 10)));
    pruef(JSON.stringify(nummern) === JSON.stringify([...Array(15)].map((_, i) => i + 1)), 'Überschriften 1–15 passen zum Inhaltsverzeichnis');
    let alle = true;
    for (const id of ids) if (!(await d.locator(`#${id}`).count())) alle = false;
    pruef(alle, 'jeder Punkt hat sein Ziel');
    const ds = await d.locator('main').innerText();
    pruef(ds.includes('Datenschutz P40, dsb@p40.example'), 'Datenschutzbeauftragte:r aus dem Admin');
    pruef(ds.includes('lit. e DSGVO i. V. m. dem Schulrecht'), 'Schule: Rechtsgrundlage öffentliches Interesse');
    pruef(ds.includes('Teams-Aufgabe') && ds.includes("Erklär's mir"), 'Teams und „Erklär\'s mir“ beschrieben');
    pruef(ds.includes('Art. 22') && ds.includes('Art. 15') && ds.includes('Barichgasse 40–42'), 'Rechte, keine automatisierten Entscheidungen, Datenschutzbehörde');
    pruef(/Stand: 14\. Dezember 2026/.test(ds), 'neuer Stand');
    pruef(ds.includes('über „+ Hochladen“ nur für dich') && ds.includes('von niemandem vorher geprüft'), 'Selbst bauen (+ Hochladen) beschrieben');
    pruef(ds.includes('Mit Google weiter') && ds.includes('Data Privacy Framework'), 'Anmelden mit Google/Apple beschrieben');
    pruef(ds.includes('Eltern') && ds.includes('prepped_geraet') && ds.includes('Vorprüfung') && ds.includes('Notenrechner'), 'neue Funktionen beschrieben (Eltern, Gerät merken, Vorprüfung, Notenrechner)');

    console.log('6 Nutzungsbedingungen');
    await d.goto(B + '/nutzungsbedingungen');
    const nb = await d.locator('main').innerText();
    pruef(nb.includes('Kontaktstelle') && nb.includes('Inhalte melden') && nb.includes('Art. 17 Digital Services Act'), 'Nutzungsbedingungen mit Meldeverfahren und Kontaktstelle');
    pruef((await d.locator('nav.o-reiter a[aria-current=page]').innerText()).includes('Nutzungsbedingungen'), 'Reiter Nutzungsbedingungen aktiv');
    await d.goto(B + '/impressum');
    const imp2 = await d.locator('main').innerText();
    pruef(imp2.includes('Quellen und Lizenzen') && imp2.includes('Statistik Austria') && imp2.includes('Art. 11 und 12'), 'Impressum: Quellen und DSA-Kontaktstelle');
    await d.goto(B + '/registrieren');
    pruef((await d.locator('a[href="/nutzungsbedingungen"]').count()) >= 1, 'Registrieren verlinkt die Nutzungsbedingungen');
    const h = await neu(b, { viewport: { width: 390, height: 844 } });
    for (const u of ['/datenschutz', '/impressum', '/nutzungsbedingungen']) {
      await h.goto(B + u);
      pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Handy ${u}: nichts ragt raus`);
    }
    fehler.push(...a.__fehler, ...d.__fehler, ...h.__fehler);
    pruef(fehler.length === 0, 'keine JS-Fehler ' + fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from einstellung where schluessel like 'betreiber_%'`);
    for (const z of JSON.parse(sicherung)) sql(`insert into einstellung (schluessel, wert) values ('${z.s}', $X$${z.w}$X$)`);
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
