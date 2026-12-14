// Einführungs-Tour: nur neue Accounts, Schüler/Lehrkraft getrennt, Handy/Desktop, überspringen, nochmal ansehen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, opt = { viewport: { width: 1200, height: 900 } }) { const c = await b.newContext(opt); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(600); return p; }
const neuMachen = (n) => sql(`update "user" set tour_gesehen_am = null where username='${n}'`);
const gesehen = (n) => sql(`select tour_gesehen_am is not null from "user" where username='${n}'`) === 't';
const titel = (p) => p.locator('#tour-titel').innerText();
/** neue Funktionen (in der Test-Welt auf „tester“, tests/e2e/basis/daten.sql) für alle an oder aus – die Tour zeigt nur, was an ist */
const NEU = ['sprachen_trainer','probeschularbeit','notenrechner','tagesziel','mathe_interaktiv','faecher_bausteine','baukasten_modi','app_installieren','einladen_programm','avatar','pruefungskalender','challenges'];
const neueFunktionen = (stufe) => sql(`delete from funktion_schalter where schluessel in (${NEU.map((k) => `'${k}'`).join(',')}); insert into funktion_schalter (schluessel, stufe) values ${NEU.map((k) => `('${k}','${stufe}')`).join(',')}`);
/** Die App merkt sich die Schalter 30 Sekunden – Speichern im Admin leert den Speicher. Gespeichert wird „google_login“
 *  (Vorgabe „tester“, steht immer unter „Im Test“ mit Auswahlfeld) auf denselben Stand: die NEU-Schalter selbst haben die
 *  Vorgabe „fertig“, mit Zeile „aus“ stehen sie unter „Dauerhaft freigegeben“ ohne Auswahlfeld. */
async function schalterNeuLaden(admin) {
  const G = 'google_login';
  const wert = sql(`select coalesce((select stufe from funktion_schalter where schluessel='${G}'), '')`);
  const ziel = wert || 'tester';
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${G}"]`);
  if ((await sel.inputValue()) === ziel) {
    await sel.selectOption(ziel === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${G}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${G}"]`).selectOption(ziel);
  await admin.locator(`tr[data-schalter="${G}"] .meldung.ok`).waitFor({ timeout: 10000 });
  // ohne Zeile = Vorgabe „tester“: Zeile wieder weg (der Speicher ist trotzdem geleert)
  if (!wert) sql(`delete from funktion_schalter where schluessel='${G}'`);
}
/** markiert die Tour gerade (ungefähr) dieses Element? */
async function markiert(p, sel) {
  const l = await p.locator('.tour-licht').boundingBox().catch(() => null);
  const z = await p.locator(sel).first().boundingBox().catch(() => null);
  return Boolean(l && z && l.x <= z.x + 1 && l.y <= z.y + 1 && l.x + l.width >= z.x + z.width - 1 && l.y + l.height >= z.y + z.height - 1);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  neueFunktionen('aus');
  const b = await chromium.launch();
  const fehler = [];
  try {
    // Schalter-Zwischenspeicher der App leeren (sonst gilt bis zu 30 s der alte Stand)
    const vorher = await login(b, 'admin', 'testtest1234');
    await schalterNeuLaden(vorher);
    await vorher.context().close();
    console.log('1 Bestehende Accounts: keine Tour');
    pruef(sql(`select count(*) from "user" where tour_gesehen_am is null and demo_welt is null and username in ('schueler.a','lehrerin','admin')`) === '0', 'bestehende Accounts sind als „gesehen“ markiert');
    pruef(sql(`select column_default is null from information_schema.columns where table_name='user' and column_name='tour_gesehen_am'`) === 't', 'neue Accounts starten ohne „gesehen“');
    const alt = await login(b, 'schueler.a', 'schueler.apass1');
    pruef((await alt.locator('.tour').count()) === 0, 'schueler.a sieht keine Tour');
    fehler.push(...alt.__fehler);
    await alt.context().close();

    console.log('2 Neue Schülerin: ganze Tour');
    neuMachen('schueler.c');
    const s = await login(b, 'schueler.c', 'schueler.cpass1');
    pruef(await s.locator('.tour-karte').isVisible(), 'Tour startet auf der Startseite');
    pruef((await titel(s)).startsWith('Willkommen bei Prepped'), 'Begrüßung');
    pruef((await s.locator('.tour-karte').innerText()).includes('1 von 11'), 'Schüler-Tour: 11 Schritte');
    await s.getByRole('button', { name: "Zeig mir's" }).click();
    await s.waitForTimeout(400);
    pruef((await titel(s)) === 'Heute' && (await markiert(s, '.kopf-nav a[href="/"]')), 'Schritt „Heute“ markiert die Leiste');
    const gesehenTitel = [];
    const ohneMarke = [];
    for (let i = 0; i < 9; i++) {
      gesehenTitel.push(await titel(s));
      if (!(await s.locator('.tour-licht').count())) ohneMarke.push(await titel(s));
      await s.getByRole('button', { name: 'Weiter' }).click();
      await s.waitForTimeout(350);
    }
    pruef(JSON.stringify(gesehenTitel) === JSON.stringify(['Heute', 'Frag den Tutor', 'Lernen', 'Hochladen', 'Gruppen', 'Üben', 'Postfach', 'Suchen', 'Dein Konto']), 'Reihenfolge: ' + gesehenTitel.join(' · '));
    pruef(ohneMarke.length === 0, 'am Computer hat jeder Schritt eine Markierung' + (ohneMarke.length ? ': fehlt bei ' + ohneMarke.join(', ') : ''));
    pruef((await titel(s)) === 'Du bist startklar!', 'letzter Schritt');
    pruef((await s.locator('.tour-karte.ende .tour-link').count()) === 2, 'Abschluss: Knöpfe zum Loslegen (ohne „Freunde einladen“, Schalter aus)');
    await s.getByRole('button', { name: 'Zurück' }).click();
    pruef((await titel(s)) === 'Dein Konto', '„Zurück“ geht');
    await s.keyboard.press('ArrowRight');
    await s.getByRole('button', { name: "Los geht's" }).click();
    await s.waitForTimeout(800);
    pruef((await s.locator('.tour').count()) === 0 && gesehen('schueler.c'), 'fertig: Tour weg, als gesehen gespeichert');
    await s.reload();
    await s.waitForTimeout(600);
    pruef((await s.locator('.tour').count()) === 0, 'nach Neuladen keine Tour mehr');

    console.log('3 Nochmal ansehen');
    await s.goto(B + '/konto/darstellung');
    await s.getByRole('link', { name: 'Tour nochmal ansehen' }).click();
    await s.waitForURL(B + '/?tour=1');
    await s.locator('.tour-karte').waitFor();
    pruef(true, '„Mein Konto → Darstellung & Hilfe → Tour nochmal ansehen“ startet sie');
    await s.keyboard.press('Escape');
    await s.waitForURL(B + '/');
    pruef((await s.locator('.tour').count()) === 0, 'Esc beendet, Adresse wieder „/“');
    fehler.push(...s.__fehler);

    console.log('4 Lehrkraft: eigene Schritte, überspringen, Seite bleibt bedienbar');
    neuMachen('lehrerin');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    pruef((await l.locator('.tour-karte').innerText()).includes('1 von 10'), 'Lehrkraft-Tour: 10 Schritte');
    await l.getByRole('button', { name: "Zeig mir's" }).click();
    await l.waitForTimeout(400);
    pruef((await titel(l)) === 'Unterricht' && (await markiert(l, '.kopf-nav [data-menue="unterricht"] > button')), 'Schritt „Unterricht“ markiert das Menü');
    await l.getByRole('button', { name: 'Weiter' }).click();
    await l.waitForTimeout(350);
    pruef((await titel(l)) === 'Baukasten' && (await markiert(l, '.kopf-nav [data-menue="stoff"] > button')), 'dann „Baukasten“');
    await l.getByRole('button', { name: 'Weiter' }).click();
    await l.waitForTimeout(350);
    pruef((await titel(l)) === 'Abgaben' && (await markiert(l, '.kopf-nav a[href="/unterricht/texte"]')), 'dann „Abgaben“');
    await l.locator('.kopf-nav a[href="/tutor"]').first().click();
    await l.waitForURL(/\/tutor/);
    pruef(true, 'während der Tour kann man normal klicken');
    await l.goto(B + '/');
    await l.waitForTimeout(500);
    pruef(await l.locator('.tour-karte').isVisible(), 'noch nicht fertig → beim nächsten Mal wieder da');
    await l.getByRole('button', { name: 'Überspringen' }).click();
    await l.waitForTimeout(800);
    pruef((await l.locator('.tour').count()) === 0 && gesehen('lehrerin'), 'Überspringen: weg und gespeichert');
    fehler.push(...l.__fehler);

    console.log('5 Admin');
    neuMachen('admin');
    const a = await login(b, 'admin', 'testtest1234');
    const aText = await a.locator('.tour-karte').innerText();
    // Admin ist Tester: sieht dazu „Neu im Unterricht“ und „Neu im Baukasten“ (neue Schalter stehen auf tester)
    pruef(aText.includes('1 von 13'), 'Admin-Tour mit Schritt „Admin“: ' + aText.split('\n')[0]);
    await a.getByRole('button', { name: 'Überspringen' }).click();
    await a.waitForTimeout(600);
    fehler.push(...a.__fehler);

    console.log('5b Neue Funktionen an: eigener Schritt „Neu dabei“');
    neueFunktionen('alle');
    await schalterNeuLaden(a);
    neuMachen('schueler.c');
    // „Freunde einladen“ gibt es für Schüler:innen nur mit „mindestens 14“ (Kinderschutz, lib/schalter.ts UNTER14_AUS)
    sql(`update "user" set mind14 = true where username = 'schueler.c'`);
    const n = await login(b, 'schueler.c', 'schueler.cpass1');
    await n.locator('.tour-karte').waitFor();
    const nTitel = [];
    for (let i = 0; i < 15; i++) {
      nTitel.push(await titel(n));
      if (nTitel[i] === 'Neu dabei') {
        const t = await n.locator('.tour-karte').innerText();
        pruef(t.includes('Vokabeltrainer') && t.includes('Probeschularbeit') && t.includes('Notenrechner') && t.includes('Dranbleiben'), '„Neu dabei“ nennt die eingeschalteten neuen Funktionen');
        pruef(await markiert(n, '.kopf-nav [data-menue="lernen"] > button'), '„Neu dabei“ markiert „Lernen“');
      }
      const k = n.locator('.tour-karte button.knopf:not(.geist)');
      if ((await k.innerText()).includes('Los geht')) break;
      await k.click();
      await n.waitForTimeout(300);
    }
    pruef(nTitel[4] === 'Neu dabei', '„Neu dabei“ kommt nach „Lernen“: ' + nTitel.join(' · '));
    pruef(nTitel.includes('Üben') && (await n.locator('.tour-karte').innerText()).includes('Freunde einladen'), 'Abschluss mit „Freunde einladen“ (Schalter an)');
    await n.keyboard.press('Escape');
    fehler.push(...n.__fehler);
    await n.context().close();
    neuMachen('lehrerin');
    const ln = await login(b, 'lehrerin', 'lehrerin1234');
    await ln.locator('.tour-karte').waitFor();
    pruef((await ln.locator('.tour-karte').innerText()).includes('1 von 11'), 'Lehrkraft mit neuen Funktionen: 11 Schritte');
    for (let i = 0; i < 3; i++) { await ln.locator('.tour-karte button.knopf:not(.geist)').click(); await ln.waitForTimeout(300); }
    pruef((await titel(ln)) === 'Neu im Baukasten' && (await ln.locator('.tour-karte').innerText()).includes('Einfach'), 'Lehrkraft: „Neu im Baukasten“ nach „Stoff“');
    await ln.getByRole('button', { name: 'Überspringen' }).click();
    await ln.waitForTimeout(500);
    fehler.push(...ln.__fehler);
    await ln.context().close();
    neueFunktionen('aus');
    await schalterNeuLaden(a);

    console.log('6 Handy');
    neuMachen('schueler.c');
    const h = await login(b, 'schueler.c', 'schueler.cpass1', { ...devices['iPhone 13'] });
    await h.getByRole('button', { name: "Zeig mir's" }).click();
    await h.waitForTimeout(400);
    pruef(await markiert(h, '.unten-leiste a[href="/"]'), 'Handy: „Heute“ in der Leiste unten');
    for (let i = 0; i < 2; i++) { await h.getByRole('button', { name: 'Weiter' }).click(); await h.waitForTimeout(350); }
    pruef((await titel(h)) === 'Lernen' && (await markiert(h, '.unten-leiste [data-menue="lernen"]')), 'Handy: „Lernen“ in der Leiste unten markiert');
    await h.getByRole('button', { name: 'Weiter' }).click(); await h.waitForTimeout(350);
    pruef((await titel(h)) === 'Hochladen' && (await markiert(h, '.unten-leiste a[href="/mitschriften"]')), 'Handy: „+“ markiert');
    const k = await h.locator('.tour-karte').boundingBox();
    const vp = h.viewportSize();
    pruef(k.x >= 0 && k.x + k.width <= vp.width && k.y >= 0 && k.y + k.height <= vp.height, 'Karte passt aufs Handy');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'kein seitliches Scrollen');
    await h.getByRole('button', { name: 'Überspringen' }).click();
    fehler.push(...h.__fehler);

    pruef(fehler.length === 0, 'keine JS-Fehler ' + fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`update "user" set tour_gesehen_am = now() where username in ('schueler.a','schueler.c','lehrerin','admin')`);
    // Grunddaten: mind14 = true (sonst käme nach dem Anmelden das Fenster „Bist du mindestens 14?“)
    sql(`update "user" set mind14 = true where username = 'schueler.c'`);
    // zurück auf „tester“ wie in den Grunddaten (tests/e2e/basis/daten.sql; Vorgabe ist „fertig“)
    neueFunktionen('tester');
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
