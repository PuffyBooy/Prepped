// Etappe 17 · Prepped als App (PWA): app/manifest.ts, public/sw.js, public/offline.html, lib/app-dienst.ts,
// components/AppHinweis.tsx, components/OfflineMerken.tsx, Schalter „app_installieren“ (in den Grunddaten auf „tester“):
// 1 Manifest ohne Login: name, icons (192/512, abrufbar), start_url, display standalone; /offline.html ohne Login
// 2 Tester (iPhone-Größe, ohne „Schneller laden“): Service Worker mit Offline-Teil registriert, „Du bist offline“ gespeichert
// 3 Hinweis „Prepped als App“ auf der Startseite (iPhone-Anleitung), wegklicken → bleibt weg (auch nach dem Neuladen);
//   Konto → Darstellung: Abschnitt „Prepped als App“
// 4 Lernseiten öffnen (Seite aus dem Baukasten, Seite aus Datei im Rahmen) → gespeichert; alte Fassung von
//   prepped-inhalt.css wird ersetzt, Teil-Anfragen (Range, Video/Ton) gehen durch
// 5 offline (context.setOffline): andere Seite → „Du bist offline“ mit Liste; Lernseiten lesbar (auch der Rahmen)
// 6 Abmelden → gespeicherte Seiten weg
// 7 ohne Schalter (kein Tester): kein Hinweis, kein Abschnitt, kein Service Worker
// 8 360 px breit: keine waagrechte Scrollleiste auf Startseite, Lernseite, Gruppen, Konto
// Am Ende: Personen, Gruppe, Thema und Seite weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
// iPhone (Safari-Kennung, Handy-Größe) – im Chromium, damit Service Worker und Offline-Schalter gehen
const IPHONE = {
  viewport: { width: 390, height: 844 },
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
};

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  // nur nötige Cookies: ohne „Schneller laden“ gäbe es sonst keinen Service Worker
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
const swAnzahl = (p) => p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
const swAdresse = (p) => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r?.active?.scriptURL ?? r?.installing?.scriptURL ?? r?.waiting?.scriptURL ?? ''; });
const gespeichert = (p, pfad) => p.evaluate(async (u) => Boolean(await caches.match(u)), pfad);
const speicher = (p) => p.evaluate(async () => caches.keys());
const breiteOk = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = ['p111.app', 'p111.ohne'];
const THEMA = 'mathematik/p111-gruppe';
const LERNSEITE = `/${THEMA}/p111-stoff`;
const DATEI_SEITE = '/biologie/genetik/grundlagen';
const START = [{ id: 'p111-text', typ: 'text', md: 'P111 Inhalt zum Lesen ohne Netz' }];
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

function aufraeumen() {
  sql(`delete from seitenaufruf where thema_id like '%/p111-%';
    delete from stoff_seite_version where seite_id in (select id from stoff_seite where slug like 'p111-%');
    delete from stoff_seite where slug like 'p111-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p111-gruppe';
    delete from klasse where name = 'p111-Lerngruppe';
    delete from "user" where username like 'p111.%'`);
}

(async () => {
  aufraeumen();
  // Personen: Kopie der Grunddaten-Zeile von schueler.a (Schule, Passwort), mindestens 14, Tour gesehen; p111.app ist Tester
  for (const n of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P111', '${n.split('.')[1]}', haupt_schule_id, ${n === 'p111.app'}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const APP = uid('p111.app'), OHNE = uid('p111.ohne');
  // Gruppen-Lernstoff mit einer Seite aus dem Baukasten (wie p97)
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p111-Lerngruppe', '2026/27', 'P111-APPG', 'gruppe', '${APP}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${APP}', 'gruppen_admin'), (${G}, '${OHNE}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p111-gruppe', 'P111 Gruppenstoff', '2026-12-01', '', true, '${APP}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${APP}', ${G}, false)`);
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p111-stoff', 'P111 Stoff', '', '', '${JSON.stringify(START)}'::jsonb, true, 10, '${APP}', '${APP}')`);
  const stufe = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'app_installieren'), 'fertig')`); // ohne Zeile: Vorgabe „fertig“
  if (stufe !== 'tester') console.log(`  (Schalter app_installieren steht auf „${stufe}“ – Prüfungen ohne Schalter unsicher)`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 Manifest und Offline-Seite ohne Login');
    let r = await fetch(B + '/manifest.webmanifest');
    const mf = await r.json().catch(() => ({}));
    pruef(r.status === 200 && mf.name === 'Prepped' && mf.short_name === 'Prepped', `Manifest: name ${mf.name}`);
    pruef(mf.start_url === '/' && mf.display === 'standalone' && mf.scope === '/', `start_url ${mf.start_url}, display ${mf.display}`);
    pruef(/^#[0-9a-f]{6}$/i.test(mf.theme_color || '') && /^#[0-9a-f]{6}$/i.test(mf.background_color || ''), 'theme_color und background_color');
    const icons = mf.icons || [];
    pruef(icons.some((i) => i.sizes === '192x192') && icons.some((i) => i.sizes === '512x512') && icons.some((i) => i.purpose === 'maskable'), 'Symbole 192, 512 und maskable');
    for (const i of icons) {
      const a = await fetch(B + i.src);
      pruef(a.status === 200 && (a.headers.get('content-type') || '').startsWith(i.type || 'image/'), `Symbol ${i.src} abrufbar (${a.headers.get('content-type')})`);
    }
    r = await fetch(B + '/offline.html', { redirect: 'manual' });
    pruef(r.status === 200 && (await r.text()).includes('Du bist'), '/offline.html ohne Login abrufbar');
    const sw = await (await fetch(B + '/sw.js')).text();
    pruef(sw.includes('"prepped-v4"') && sw.includes('prepped-seiten-'), 'sw.js mit beiden Speichern');

    console.log('2 Tester: Service Worker mit Offline-Teil');
    const a = await login(b, 'p111.app', PW, IPHONE);
    seiten.push(a);
    await a.goto(B + '/');
    pruef(await warte(async () => (await swAdresse(a)).includes('seiten=1')), `Service Worker registriert (${await swAdresse(a)})`);
    await a.evaluate(() => navigator.serviceWorker.ready);
    pruef(await warte(async () => gespeichert(a, '/offline.html')), '„Du bist offline“ ist gespeichert');
    pruef(!(await speicher(a)).includes('prepped-v4'), 'ohne „Schneller laden“ kein Speicher prepped-v4');

    console.log('3 Hinweis „Prepped als App“');
    await a.reload();
    const hinweis = a.locator('[data-app-hinweis]');
    pruef(await warte(async () => (await hinweis.count()) === 1), 'Hinweis auf der Startseite');
    pruef((await hinweis.getAttribute('data-app-hinweis')) === 'iphone' && (await hinweis.innerText()).includes('Zum Home-Bildschirm'), 'iPhone: Anleitung Teilen → „Zum Home-Bildschirm“');
    await a.locator('[data-test="app-hinweis-weg"]').click();
    pruef(await warte(async () => (await hinweis.count()) === 0, 3000), 'weggeklickt');
    await a.reload(); await a.waitForTimeout(1200);
    pruef((await hinweis.count()) === 0, 'bleibt nach dem Neuladen weg');
    await a.goto(B + '/konto/darstellung');
    pruef(await warte(async () => (await a.locator('#app[data-app-abschnitt], #app [data-app-abschnitt]').count()) === 1 || (await a.locator('#app').innerText()).includes('Prepped als App')), 'Konto → Darstellung: Abschnitt „Prepped als App“');
    pruef((await a.locator('#app').innerText()).includes('Zum Home-Bildschirm'), 'Abschnitt mit Anleitung');

    console.log('4 Lernseiten öffnen → gespeichert');
    await a.goto(B + LERNSEITE);
    pruef((await a.locator('main').innerText()).includes('P111 Inhalt zum Lesen ohne Netz'), 'Lernseite (Baukasten) geladen');
    pruef(await warte(async () => gespeichert(a, LERNSEITE)), 'Lernseite (Baukasten) gespeichert');
    const aufrufe = sql(`select count(*) from seitenaufruf where user_id = '${APP}' and thema_id like '%/p111-stoff'`);
    pruef(aufrufe === '1', `Speichern zählt nicht als Besuch (${aufrufe} Aufruf)`);
    await a.goto(B + DATEI_SEITE);
    const rahmen = a.frameLocator('iframe.thema-rahmen');
    pruef(await warte(async () => (await rahmen.locator('body').innerText()).trim().length > 20), 'Lernseite (Datei im Rahmen) geladen');
    pruef(await warte(async () => gespeichert(a, DATEI_SEITE)), 'Lernseite (Datei) gespeichert');
    pruef(await warte(async () => gespeichert(a, `/api/inhalt${DATEI_SEITE}/index.html`)), 'Inhalt im Rahmen gespeichert');
    pruef(!(await gespeichert(a, '/konto/darstellung')) && !(await gespeichert(a, '/')), 'Konto und Startseite nicht gespeichert');

    console.log('4b Neue Fassungen und Teil-Anfragen');
    // Dateien ohne Inhalt im Namen (prepped-inhalt.css, Symbole, Schriften): eine alte Fassung im Speicher wird ersetzt
    const ersetzt = await a.evaluate(async () => {
      const c = await caches.open((await caches.keys()).find((k) => k.startsWith('prepped-seiten-')));
      await c.put('/prepped-inhalt.css', new Response('/* alt */', { headers: { 'content-type': 'text/css' } }));
      await fetch('/prepped-inhalt.css');
      for (let i = 0; i < 40; i++) {
        const t = await (await c.match('/prepped-inhalt.css'))?.text();
        if (t && t !== '/* alt */') return true;
        await new Promise((r) => setTimeout(r, 200));
      }
      return false;
    });
    pruef(ersetzt, 'alte Fassung von prepped-inhalt.css wird im Hintergrund ersetzt');
    const teil = await a.evaluate(async (u) => (await fetch(u, { headers: { range: 'bytes=0-9' } })).status, `/api/inhalt${DATEI_SEITE}/index.html`);
    pruef(teil === 206 || teil === 200, `Teil-Anfrage (Video/Ton) geht am Speicher vorbei durch (${teil})`);

    console.log('5 Offline');
    const rahmenText = (await rahmen.locator('body').innerText()).trim().slice(0, 40);
    await a.context().setOffline(true);
    await a.goto(B + '/gruppen').catch(() => {});
    pruef(await warte(async () => (await a.locator('[data-offline]').count()) === 1, 5000), '„Du bist offline“ statt Fehlerseite');
    pruef((await a.locator('h1').innerText()).replace(/\s+/g, ' ').includes('Du bist offline'), 'Überschrift „Du bist offline.“');
    pruef(await warte(async () => (await a.locator('#gespeichert a', { hasText: 'P111 Stoff' }).count()) === 1, 5000), 'Liste „Ohne Netz lesbar“ mit der Lernseite');
    await a.goto(B + LERNSEITE).catch(() => {});
    pruef(await warte(async () => (await a.locator('main').innerText()).includes('P111 Inhalt zum Lesen ohne Netz'), 5000), 'Lernseite (Baukasten) offline lesbar');
    await a.goto(B + DATEI_SEITE).catch(() => {});
    pruef(await warte(async () => (await a.frameLocator('iframe.thema-rahmen').locator('body').innerText()).trim().startsWith(rahmenText), 8000), 'Lernseite (Datei im Rahmen) offline lesbar');
    await a.context().setOffline(false);

    console.log('6 Abmelden → Speicher leer');
    await a.setViewportSize({ width: 1300, height: 900 });
    await a.goto(B + '/');
    await a.locator('.kopf [data-menue="konto"] > button').click();
    await a.locator('.kopf [data-menue="konto"] button', { hasText: 'Abmelden' }).click();
    await a.waitForURL((u) => u.pathname.startsWith('/login'), { timeout: 15000 });
    pruef(await warte(async () => !(await gespeichert(a, LERNSEITE)) && !(await gespeichert(a, DATEI_SEITE)) && !(await speicher(a)).some((k) => k.startsWith('prepped-seiten-'))), `gespeicherte Seiten gelöscht (${JSON.stringify(await speicher(a))})`);
    pruef(await warte(async () => (await swAnzahl(a)) === 0), 'Service Worker abgemeldet (ohne „Schneller laden“)');

    console.log('7 Ohne Schalter (kein Tester)');
    const o = await login(b, 'p111.ohne', PW, IPHONE);
    seiten.push(o);
    await o.goto(B + '/'); await o.waitForTimeout(1500);
    pruef((await o.locator('[data-app-hinweis]').count()) === 0, 'kein Hinweis');
    pruef((await swAnzahl(o)) === 0, 'kein Service Worker');
    await o.goto(B + '/konto/darstellung');
    pruef((await o.locator('#app').count()) === 0, 'kein Abschnitt „Prepped als App“');

    console.log('8 360 px: keine waagrechte Scrollleiste');
    const s = await login(b, 'p111.app', PW, { ...IPHONE, viewport: { width: 360, height: 760 } });
    seiten.push(s);
    for (const pfad of ['/', LERNSEITE, '/gruppen', '/konto']) {
      await s.goto(B + pfad); await s.waitForTimeout(600);
      pruef(await breiteOk(s), `${pfad}: Breite ${await s.evaluate(() => document.documentElement.scrollWidth)} ≤ 360`);
    }

    const fehler = seiten.flatMap((p) => p.__fehler).filter((f) => !/Failed to fetch|NetworkError|ERR_INTERNET_DISCONNECTED|Load failed/.test(f));
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
