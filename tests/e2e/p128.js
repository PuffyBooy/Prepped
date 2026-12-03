// Anfängerfreundlich · Gruppen & Hilfen (app/gruppen/page.tsx, app/gruppen/[id]/page.tsx, components/SeitenHinweis.tsx,
// components/SeitenTour.tsx „gruppen“/„uebungen“, lib/navigation.ts gruppen()):
// Zwei eigene Personen: p128.a (leer, keine Klasse, alle Seiten-Hinweise offen), p128.b (in den Klassen von schueler.a).
// 1 /gruppen leer: oben „Gruppe gründen“ und „Mit Code beitreten“, darunter „Gruppe, Klasse, Kurs – was ist was?“
// 2 „Neu hier? Kurz zeigen“ startet die Tour (nicht von selbst), danach ist die Zeile weg – auch nach dem Neuladen (am Konto gespeichert)
// 3 /uebungen: Hinweis-Zeile, × blendet sie für immer aus
// 4 Gruppe über die obere Karte gründen → Gruppendetail: „Erste Schritte“ (0 von 3), Leerzustände mit Knöpfen, keine Suche;
//   „Prüfung eintragen“ klappt das Formular auf, nach dem Eintragen 1 von 3 und die Suche ist da; /gruppen zeigt jetzt die Liste zuerst
// 5 Menü „Gruppen“: Abschnitte „Zusammen lernen“ und „Schule“ mit Untertiteln; „Meine Klasse“ nur mit Klasse; ⓘ an „Meine Klassen“
// 6 Handy: Blatt „Gruppen“ mit beiden Abschnitten
// Am Ende: Personen, Gruppe und Prüfung weg. Mit SHOTS=1 Bilder nach /mnt/project-files/anfaengerfreundlich/gebaut/gruppen-*.png
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const BILDER = '/mnt/project-files/anfaengerfreundlich/gebaut/';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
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
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const A = 'p128_a-id';
const gesehen = (id) => sql(`select hinweise_gesehen::text from "user" where id = '${id}'`);

function aufraeumen() {
  sql(`delete from pruefung where titel like 'P128%';
    delete from klasse where name like 'p128-%';
    delete from "user" where username like 'p128.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const n of ['p128.a', 'p128.b']) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P128', '${n.split('.')[1]}', haupt_schule_id, true, now(), '[]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  // p128.b: dieselben Klassen wie schueler.a (für „Meine Klasse“ im Menü)
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select m.klasse_id, 'p128_b-id', m.rolle from klassen_mitglied m join klasse k on k.id = m.klasse_id where k.art = 'klasse' and m.user_id = (select id from "user" where username = 'schueler.a')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const a = await login(b, 'p128.a', PW);
    seiten.push(a);

    console.log('1 /gruppen ohne Gruppe');
    await a.goto(B + '/gruppen');
    pruef((await a.locator('[data-test=gruppen-start] #neue-gruppe').count()) === 1 && (await a.locator('[data-test=gruppen-start] #code-einloesen').count()) === 1, 'oben zwei Karten: Gruppe gründen, Mit Code beitreten');
    pruef((await text(a.locator('#neue-gruppe'))).includes('Gruppe gründen') && (await a.locator('#neue-gruppe button.knopf.lime').count()) === 1, '„Gruppe gründen“ mit lime Knopf');
    pruef((await text(a.locator('#code-einloesen'))).includes('Mit Code beitreten'), '„Mit Code beitreten“ mit Codefeld');
    pruef((await a.locator('#was-ist-was .begriff').count()) === 3 && (await text(a.locator('#was-ist-was h2'))) === 'Gruppe, Klasse, Kurs – was ist was?', '„Was ist was?“ mit 3 Karten');
    pruef((await a.locator('[data-test=gruppen-liste]').count()) === 0 && (await a.locator('.formular-raster #neue-gruppe').count()) === 0, 'keine leere Liste, Formulare nicht doppelt');
    const startY = await a.locator('[data-test=gruppen-start]').evaluate((e) => e.getBoundingClientRect().top);
    const wasY = await a.locator('#was-ist-was').evaluate((e) => e.getBoundingClientRect().top);
    pruef(startY < wasY, 'Karten stehen über „Was ist was?“');

    console.log('2 Hinweis „Neu hier?“ auf /gruppen');
    const hinweis = a.locator('[data-test=seiten-hinweis][data-hinweis=gruppen]');
    pruef(await hinweis.isVisible(), 'Hinweis-Zeile sichtbar');
    await a.waitForTimeout(800);
    pruef((await a.locator('.tour-karte').count()) === 0, 'die Tour poppt nicht von selbst auf');
    if (process.env.SHOTS) await a.waitForTimeout(700), await a.screenshot({ path: BILDER + 'gruppen-01-leer.png', fullPage: true });
    await hinweis.getByRole('button', { name: 'Kurz zeigen' }).click();
    pruef(await warte(async () => (await a.locator('.tour-karte').count()) === 1), '„Kurz zeigen“ startet die Tour');
    pruef((await text(a.locator('#tour-titel'))) === 'Gruppe gründen', 'erster Schritt: Gruppe gründen (ohne Liste fällt „Deine Gruppen“ weg): ' + (await text(a.locator('#tour-titel'))));
    pruef((await text(a.locator('.tour-zaehler'))) === '1 von 3', 'drei Schritte: ' + (await text(a.locator('.tour-zaehler'))));
    for (let i = 0; i < 3; i++) await a.locator('.tour-karte button', { hasText: /Weiter|Verstanden/ }).last().click();
    pruef(await warte(async () => (await a.locator('.tour-karte').count()) === 0), 'Tour zu Ende');
    pruef((await hinweis.count()) === 0, 'Hinweis-Zeile nach der Tour weg');
    pruef(await warte(async () => gesehen(A).includes('"gruppen"')), 'am Konto gespeichert (hinweise_gesehen)');
    await a.reload();
    pruef((await a.locator('[data-test=seiten-hinweis]').count()) === 0, 'nach dem Neuladen bleibt sie weg');

    console.log('3 Hinweis auf /uebungen');
    await a.goto(B + '/uebungen');
    const hu = a.locator('[data-test=seiten-hinweis][data-hinweis=uebungen]');
    pruef(await hu.isVisible() && (await text(hu)).includes('Neues Übungsset'), 'Hinweis-Zeile auf /uebungen');
    await hu.getByRole('button', { name: 'Hinweis ausblenden' }).click();
    pruef((await hu.count()) === 0, '× blendet sie aus');
    pruef(await warte(async () => gesehen(A).includes('"uebungen"')), 'am Konto gespeichert');
    await a.reload();
    pruef((await a.locator('[data-test=seiten-hinweis]').count()) === 0 && (await a.locator('.tour-karte').count()) === 0, 'nach dem Neuladen weg, keine Tour');

    console.log('4 Gruppe aus der oberen Karte gründen');
    await a.goto(B + '/gruppen');
    await a.locator('[data-test=gruppen-start] #neue-gruppe input[name=name]').fill('p128-Lerngruppe');
    await a.locator('[data-test=gruppen-start] #neue-gruppe button[type=submit]').click();
    pruef(await warte(async () => /\/gruppen\/p128/i.test(a.url())), 'weiter in die neue Gruppe: ' + a.url());
    const G = sql(`select id from klasse where name = 'p128-Lerngruppe'`);
    pruef(sql(`select rolle from klassen_mitglied where klasse_id = ${G} and user_id = '${A}'`) === 'gruppen_admin', 'p128.a ist Gruppen-Admin');
    await a.waitForSelector('[data-test=erste-schritte]');
    const schritte = await text(a.locator('[data-test=erste-schritte]'));
    pruef(schritte.includes('Erste Schritte in deiner Gruppe') && schritte.includes('0 von 3 erledigt'), '„Erste Schritte“: 0 von 3');
    const code = sql(`select code from klasse where id = ${G}`);
    pruef(schritte.includes('Leute einladen') && schritte.includes(code) && schritte.includes('Prüfung eintragen'), 'Leute einladen (mit Code), Prüfung eintragen …');
    pruef((await a.locator('form[role=search]').count()) === 0, 'keine Suchleiste in der leeren Gruppe');
    pruef((await a.locator('[data-test=wer-lernt-was]').count()) === 0, 'kein „Wer lernt was“');
    const leer = await a.locator('.leer-zustand b').allTextContents();
    pruef(['Noch keine Fächer', 'Noch keine Termine', 'Noch keine Dateien'].every((t) => leer.includes(t)), 'Leerzustände: ' + leer.join(', '));
    pruef((await a.locator('#dateien .leer-zustand a.knopf.lime').count()) === 1 && (await a.locator('#dateien h2 + a.knopf').count()) === 0, 'Dateien: lime Knopf im Leerzustand, keiner doppelt in der Überschrift');
    if (process.env.SHOTS) await a.waitForTimeout(700), await a.screenshot({ path: BILDER + 'gruppen-02-detail-leer.png', fullPage: true });
    await a.locator('[data-test=erste-schritte] a', { hasText: 'Prüfung eintragen' }).click();
    pruef(await warte(async () => a.locator('#pruefung-eintragen').evaluate((d) => d.open)), '„Prüfung eintragen“ klappt das Formular auf');
    await a.selectOption('#gp-fach', 'mathematik');
    await a.fill('#gp-titel', 'P128 Test');
    const in5 = sql(`select to_char((now() at time zone 'Europe/Vienna')::date + 5, 'YYYY-MM-DD')`);
    await a.fill('#gp-datum', in5);
    await a.locator('#pruefung-eintragen button[type=submit]').click();
    pruef(await warte(async () => sql(`select count(*) from pruefung_klasse pk join pruefung p on p.id = pk.pruefung_id where pk.klasse_id = ${G} and p.titel = 'P128 Test'`) === '1'), 'Prüfung eingetragen');
    await a.reload();
    pruef((await text(a.locator('[data-test=erste-schritte]'))).includes('1 von 3 erledigt') && (await a.locator('[data-test=erste-schritte] [data-fertig]').count()) === 1, 'jetzt 1 von 3 erledigt');
    pruef((await a.locator('form[role=search]').count()) === 1, 'Suche wieder da');
    await a.goto(B + '/gruppen');
    pruef((await a.locator('[data-test=gruppen-liste]').count()) === 1 && (await a.locator('[data-test=gruppen-start]').count()) === 0, 'mit Gruppe: Liste zuerst, keine großen Karten');
    pruef((await a.locator('main a[href="/gruppen/neu"]').count()) === 1 && (await a.locator('main a[href="/gruppen/beitreten"]').count()) === 1, 'beide Wege klein daneben');

    console.log('5 Menü „Gruppen“');
    await a.locator('.kopf-nav [data-menue="gruppen"] > button').click();
    const menue = a.locator('.kopf-nav [data-menue="gruppen"] .menue-liste');
    const titel = await menue.locator('.menue-titel').allTextContents();
    pruef(titel.join('|') === 'Zusammen lernen|Schule', 'Abschnitte: ' + titel.join(', '));
    const links = await menue.locator('a').evaluateAll((as) => as.map((x) => x.getAttribute('href')));
    pruef(['/gruppen', '/gruppen/neu', '/gruppen/beitreten', '/kurse'].every((h) => links.includes(h)), 'Meine Gruppen, Gruppe gründen, Mit Code beitreten, Meine Kurse: ' + links.join(' '));
    pruef((await menue.locator('small').count()) >= 4 && (await text(menue)).includes('Du lädst die anderen ein'), 'mit Untertiteln');
    pruef(!(await text(menue)).includes('Meine Klasse'), 'ohne Klasse kein „Meine Klasse“');
    if (process.env.SHOTS) await a.waitForTimeout(700), await a.screenshot({ path: BILDER + 'gruppen-07-menue.png', clip: { x: 0, y: 0, width: 1300, height: 560 } });
    await a.keyboard.press('Escape');
    fehler.push(...a.__fehler);

    const bb = await login(b, 'p128.b', PW);
    seiten.push(bb);
    await bb.locator('.kopf-nav [data-menue="gruppen"] > button').click();
    const mb = bb.locator('.kopf-nav [data-menue="gruppen"] .menue-liste');
    pruef(await mb.locator('a', { hasText: 'Meine Klasse' }).count() === 1, 'mit Klasse: „Meine Klasse“ unter „Schule“');
    await bb.keyboard.press('Escape');
    await bb.goto(B + '/gruppen');
    pruef((await bb.locator('[data-test=gruppen-start]').count()) === 1 && (await bb.locator('[data-test=klassen-liste]').count()) === 1, 'Klasse, aber keine Gruppe: Karten oben, Klasse darunter');
    await bb.locator('#klassen .info-knopf').click();
    pruef((await text(bb.locator('#klassen .info-text'))).includes('Schulklasse'), 'ⓘ an „Meine Klassen“ erklärt die Klasse');
    if (process.env.SHOTS) await bb.waitForTimeout(700), await bb.screenshot({ path: BILDER + 'gruppen-05-hinweis.png' });
    fehler.push(...bb.__fehler);

    console.log('6 Handy');
    const h = await login(b, 'p128.b', PW, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + '/gruppen');
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 390, 'kein waagrechtes Scrollen: ' + breit);
    if (process.env.SHOTS) await h.waitForTimeout(700), await h.screenshot({ path: BILDER + 'gruppen-01b-leer-handy.png', fullPage: true });
    await h.locator('.unten-leiste [data-menue="gruppen"]').click();
    const blatt = (await text(h.locator('.unten-blatt'))).toLowerCase();
    pruef(['zusammen lernen', 'schule', 'gründen', 'mit code', 'meine kurse'].every((x) => blatt.includes(x)), 'Blatt: ' + blatt);
    await h.keyboard.press('Escape');
    fehler.push(...h.__fehler);

    if (process.env.SHOTS) {
      const d = await login(b, 'p128.a', PW, { colorScheme: 'dark', deviceScaleFactor: 2 });
      seiten.push(d);
      await d.goto(B + `/gruppen/${G}`);
      await d.waitForTimeout(900), await d.screenshot({ path: BILDER + 'gruppen-02c-detail-dunkel.png' });
      sql(`update "user" set hinweise_gesehen = '[]'::jsonb where id = '${A}'`);
      sql(`delete from klassen_mitglied where user_id = '${A}'`);
      await d.goto(B + '/gruppen');
      await d.waitForTimeout(900), await d.screenshot({ path: BILDER + 'gruppen-01c-leer-dunkel.png', fullPage: true });
      const l = await login(b, 'p128.a', PW, { deviceScaleFactor: 2 });
      seiten.push(l);
      await l.goto(B + '/uebungen');
      await l.waitForTimeout(900), await l.screenshot({ path: BILDER + 'gruppen-06-hinweis-uebungen.png' });
    }
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  } finally {
    await b.close();
    aufraeumen();
  }
  for (const f of fehler) { fail++; console.log('  ✗ Fehler im Browser:', f); }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
