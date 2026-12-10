// Baukasten anfängerfreundlich: ein Name „Baukasten“ (/baukasten → /unterricht/stoff), Leerzustand mit drei Start-Karten
// (app/unterricht/stoff/BaukastenStart.tsx, aktionen.ts themaUndSeiteNeuAktion), Start-Panel im Editor auf der leeren Seite
// (app/baukasten/[seite]/Baukasten.tsx StartPanel), neue Lehrkräfte starten in „Einfach“ (lib/baukasten-modus.ts
// modusBeimOeffnen), Mini-Tour „baukasten“ (components/SeitenTour.tsx), „Neue Seite“ öffnet den Baukasten.
// Eigene Lehrkraft p125.lehrer (Tester, Einführung gesehen, keine Kurz-Touren gesehen, keine Themen).
// 1 /baukasten leitet um, Kopf „Baukasten“, Leerzustand mit 3 Karten und 3 Schritten, „Oder: nur ein Thema anlegen“,
//   Karte „Stoff hochladen“ verlinkt /unterricht/stoff/hochladen
// 2 Karte „Leere Seite“: Fach + Thema → Thema und Seite angelegt, Baukasten /baukasten/<id> mit Start-Panel, Einfach-Modus
//   (gemerkt), Mini-Tour 1 von 3
// 3 Vorlage im Start-Panel → Bausteine eingesetzt und gespeichert, Panel weg
// 4 Profi: Verlauf, Aufbau, kein „Alter Editor“, lime „Veröffentlichen“, „Entwurf · gespeichert“
// 4b /unterricht/stoff mit Thema: Abschnitt „Stoff hochladen“ ([data-auto-bau]) und Reiter zum KI-Themen-Bauer
// 5 Thema-Seite: „Neue Seite“ → „Selbst bauen“ → landet im Baukasten (nicht im alten Editor)
// Optional (P125_BILDER=1): Bilder nach /mnt/project-files/anfaengerfreundlich/gebaut/baukasten-*.png
// Am Ende: Person, Themen, Seiten weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const BILDER = process.env.P125_BILDER ? '/mnt/project-files/anfaengerfreundlich/gebaut/' : null;
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const ID = 'p125_lehrer-id';
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  // „Event“ im Baukasten: Puck lädt eine Schrift von cdn.puck.run, die CSP blockt das (wie p110)
  p.on('pageerror', (e) => { if (String(e) === 'Event' && p.url().includes('/baukasten/')) return; p.__fehler.push(String(e) + ' @ ' + p.url()); });
  if (process.env.P125_DEBUG) p.on('console', (m) => console.log('    [konsole]', m.type(), m.text().slice(0, 300)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
async function gespeichert(p, ms = 15000) {
  await p.waitForFunction(() => document.querySelector('[data-speichern]')?.getAttribute('data-speichern') === 'gespeichert', null, { timeout: ms }).catch(() => {});
  return p.locator('[data-speichern]').getAttribute('data-speichern');
}
/** zweites Fenster mit derselben Anmeldung (Handy, dunkel) */
async function wieder(b, p, opt) {
  const q = await neu(b, opt);
  await q.context().addCookies(await p.context().cookies());
  return q;
}

function aufraeumen() {
  sql(`delete from stoff_seite_version where seite_id in (select id from stoff_seite where erstellt_von = '${ID}');
    delete from stoff_seite where erstellt_von = '${ID}' or thema_id in (select fach || '/' || slug from stoff_thema where erstellt_von = '${ID}');
    delete from thema_info where besitzer_id = '${ID}';
    delete from stoff_thema where erstellt_von = '${ID}';
    delete from "user" where id = '${ID}';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, tester, mind14, tour_gesehen_am, hinweise_gesehen)
    values ('${ID}', 'p125.lehrer', 'p125.lehrer@example.org', true, 'p125.lehrer', 'p125.lehrer', 'lehrkraft', 'P125', 'Lehrer', true, true, now(), '[]'::jsonb)`);
  sql(`insert into account (id, account_id, provider_id, user_id, password) select '${ID}-acc', '${ID}', 'credential', '${ID}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'lehrerin')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const l = await login(b, 'p125.lehrer', 'lehrerin1234');
    seiten.push(l);

    console.log('1 /baukasten, Kopf und Leerzustand');
    await l.goto(B + '/baukasten');
    pruef(new URL(l.url()).pathname === '/unterricht/stoff', '/baukasten → ' + new URL(l.url()).pathname);
    pruef((await text(l.locator('main h1'))) === 'Baukasten' && (await l.locator('.la-skopf .la-kicker').textContent()).trim() === 'Unterricht', 'Kopf: Unterricht · Baukasten');
    pruef((await l.title()).includes('Baukasten'), 'Titel: ' + (await l.title()));
    const start = l.locator('[data-baukasten-start]');
    pruef((await text(start)).includes('Noch nichts gebaut – bau deine erste Lernseite'), 'Leerzustand-Titel');
    pruef((await start.locator('.bks-weg').count()) === 3 && (await start.locator('.bks-weg .knopf.lime').count()) === 1, '3 Start-Karten, ein Lime-Knopf (Material)');
    pruef((await start.locator('.bks-schritte li').count()) === 3, '3-Schritte-Streifen');
    const matHref = await start.locator('[data-weg="material"] a').getAttribute('href').catch(() => null);
    pruef(!!matHref && matHref.endsWith('/unterricht/stoff/hochladen'), 'Karte „Stoff hochladen“ führt zum KI-Themen-Bauer: ' + matHref);
    pruef((await text(l.locator('#neu h2'))) === 'Oder: nur ein Thema anlegen' && (await l.locator('#nt-titel').count()) === 1, '„Oder: nur ein Thema anlegen“ mit Formular');
    pruef((await text(l.locator('.kopf-nav [data-menue="stoff"] > button'))).startsWith('Baukasten'), 'Menü heißt „Baukasten“');
    if (BILDER) {
      await l.waitForTimeout(1500);
      await l.screenshot({ path: BILDER + 'baukasten-01-start-hell.png', fullPage: true });
      const h = await wieder(b, l, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await h.goto(B + '/unterricht/stoff');
      await h.locator('[data-baukasten-start]').scrollIntoViewIfNeeded();
      await h.waitForTimeout(1500);
      await h.screenshot({ path: BILDER + 'baukasten-02-start-handy.png' });
      await h.context().close();
    }

    console.log('2 Karte „Leere Seite“ → Thema + Seite → Baukasten');
    await start.locator('[data-weg="leer"] button').click();
    await l.locator('#bks-titel-thema').fill('P125 Fotosynthese');
    const fach = await l.locator('#bks-fach').inputValue();
    await l.locator('#bks-formular button[type=submit]').click();
    await l.waitForURL(/\/baukasten\/\d+$/, { timeout: 20000 });
    const SEITE = l.url().split('/').pop();
    pruef(sql(`select count(*) from stoff_thema where erstellt_von = '${ID}' and titel = 'P125 Fotosynthese' and fach = '${fach}'`) === '1', `Thema angelegt (${fach})`);
    pruef(sql(`select titel || '|' || thema_id from stoff_seite where id = ${SEITE}`).startsWith('P125 Fotosynthese|' + fach + '/'), 'Seite im Thema angelegt');
    const panel = l.locator('[data-start-panel]');
    await panel.waitFor({ timeout: 60000 }).catch(async (e) => { await l.screenshot({ path: '/tmp/claude-0/p125-fehler.png' }); console.log('    URL', l.url(), l.__fehler); throw e; });
    pruef((await text(panel)).includes('Womit willst du anfangen?'), 'Start-Panel „Womit willst du anfangen?“');
    pruef((await panel.locator('[data-vorlage]').count()) === 4 && (await panel.locator('.bkx-skizze').count()) === 4, '4 Vorlagen mit Skizze');
    pruef((await panel.locator('[data-weg="ki"]').count()) === 1 && (await panel.locator('[data-weg="leer"]').count()) === 1, 'Mit KI aus Material + Leer starten');
    pruef((await panel.locator('.bkx-start-tipps li').count()) === 3, '3 Tipps');
    pruef((await l.locator('[data-modus-schalter]').getAttribute('data-modus-schalter')) === 'einfach', 'neue Lehrkraft startet in „Einfach“');
    pruef(sql(`select baukasten_modus from "user" where id = '${ID}'`) === 'einfach', 'Einfach ist gemerkt');
    const tourDa = await warte(async () => (await l.locator('.tour-karte').count()) === 1, 5000);
    pruef(tourDa && (await text(l.locator('.tour-karte'))).includes('1 von 3'), 'Mini-Tour 1 von 3: ' + (tourDa ? await text(l.locator('.tour-karte')) : '–'));
    if (BILDER) {
      await l.keyboard.press('Escape');
      const d = await wieder(b, l, { colorScheme: 'dark', deviceScaleFactor: 2, viewport: { width: 1300, height: 900 } });
      await d.goto(B + '/baukasten/' + SEITE);
      await d.locator('[data-start-panel]').waitFor({ timeout: 60000 }).catch(async (e) => { await d.screenshot({ path: '/tmp/claude-0/p125-fehler.png' }); console.log('    URL', d.url()); throw e; });
      await d.waitForTimeout(800);
      await d.screenshot({ path: BILDER + 'baukasten-03-editor-dunkel.png' });
      await d.context().close();
    } else await l.keyboard.press('Escape');
    pruef(await warte(async () => sql(`select hinweise_gesehen::text from "user" where id = '${ID}'`).includes('baukasten'), 5000), 'Mini-Tour gesehen (kommt nicht wieder)');

    console.log('3 Vorlage einsetzen');
    await panel.locator('[data-vorlage="lernseite"]').click();
    pruef(await warte(async () => (await l.locator('[data-start-panel]').count()) === 0, 5000), 'Start-Panel weg');
    pruef(await warte(async () => (await l.locator('.bkx-blatt').innerText()).includes('Worum geht es?'), 5000), 'Vorlage „Lernseite klassisch“ auf der Seite');
    await l.waitForTimeout(1600);
    await gespeichert(l);
    pruef(await warte(() => sql(`select bloecke::text from stoff_seite where id = ${SEITE}`).includes('abschnitt')), 'Bausteine gespeichert');
    pruef(/^\d+ Bausteine$/.test((await text(l.locator('.bkx-leinwand-info'))).split(' · ').pop()), 'Zähler: ' + (await text(l.locator('.bkx-leinwand-info'))));

    console.log('4 Profi: Wörter und Knöpfe');
    await l.locator('[data-modus="profi"]').click();
    await l.waitForTimeout(400);
    pruef((await l.getByRole('button', { name: 'Verlauf' }).count()) === 1 && (await l.getByRole('button', { name: 'Versionen' }).count()) === 0, '„Verlauf“ statt „Versionen“');
    pruef((await l.getByRole('tab', { name: 'Aufbau' }).count()) === 1 && (await l.getByRole('tab', { name: 'Bausteine' }).count()) === 1, 'Reiter Bausteine · Vorlagen · Aufbau');
    pruef((await l.getByRole('link', { name: 'Alter Editor' }).count()) === 0, 'kein „Alter Editor“');
    pruef(await l.locator('[data-veroeffentlichen]').evaluate((e) => e.classList.contains('lime') && e.textContent.trim() === 'Veröffentlichen'), 'Veröffentlichen ist lime');
    pruef((await text(l.locator('[data-speichern]'))).startsWith('Entwurf · gespeichert'), 'Status: ' + (await text(l.locator('[data-speichern]'))));
    pruef((await l.locator('input[placeholder="Baustein suchen"]').count()) === 1, 'Suche „Baustein suchen“');
    await l.waitForTimeout(500);
    pruef(sql(`select baukasten_modus from "user" where id = '${ID}'`) === 'profi', 'Profi gemerkt');

    console.log('4b Mit Themen: „Stoff hochladen“ oben und als Reiter');
    await l.goto(B + '/unterricht/stoff');
    const autoHref = await l.locator('[data-auto-bau] a.knopf').first().getAttribute('href').catch(() => null);
    pruef(!!autoHref && autoHref.endsWith('/unterricht/stoff/hochladen'), '[data-auto-bau] mit Knopf zum KI-Themen-Bauer: ' + autoHref);
    pruef((await l.locator('.la-reiter a[href$="/unterricht/stoff/hochladen"]').count()) === 1, 'Reiter „Stoff hochladen (KI)“');

    console.log('5 Neue Seite → Selbst bauen → Baukasten');
    const themaId = sql(`select thema_id from stoff_seite where id = ${SEITE}`);
    await l.goto(B + '/unterricht/stoff/thema/' + themaId);
    if (await l.locator('.tour-karte').count()) await l.keyboard.press('Escape');
    await l.locator('.ns-karte[data-art="leer"]').click();
    pruef((await l.locator('label[for="ns-titel"]').innerText()).includes('Wie heißt die Seite?') && (await l.locator('label[for="ns-ordner"]').innerText()).includes('Unterpunkt'), 'Labels „Wie heißt die Seite?“, „Unterpunkt“');
    await l.locator('#ns-titel').fill('P125 Lichtreaktion');
    await l.getByRole('button', { name: 'Seite anlegen und im Baukasten öffnen' }).click();
    await l.waitForURL(/\/baukasten\/\d+$/, { timeout: 20000 });
    pruef(sql(`select titel from stoff_seite where id = ${l.url().split('/').pop()}`) === 'P125 Lichtreaktion', 'neue Seite im Baukasten geöffnet');
    await l.locator('[data-start-panel]').waitFor({ timeout: 60000 });
    pruef((await l.locator('[data-modus-schalter]').getAttribute('data-modus-schalter')) === 'profi', 'gewählter Modus bleibt (Profi)');
    pruef((await l.locator('.tour-karte').count()) === 0, 'Mini-Tour kein zweites Mal');
    for (const s of seiten) pruef(s.__fehler.length === 0, 'keine Fehler im Browser ' + s.__fehler.join(' | '));
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
