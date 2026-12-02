// Etappe 3c · Medienablage für den Admin (app/admin/medien, lib/medienablage.ts, lib/mediathek.ts materialFundorte):
// - Lehrerin (kein Admin) kommt nicht auf /admin/medien (Weiterleitung, keine Liste)
// - Kopf: Anzahl der Einträge und Speicher (jede Datei einmal gezählt) passen zur Datenbank, ebenso der Ordner „Alle“
// - Suche „tafelbild“ findet genau die bekannte Datei (Anzahl wie in der DB)
// - Ordner „Mathematik“ (nach Fach) und „Person“ (lehrer.b) liefern passende Zeilen, „Große Dateien“ zeigt die 60-MB-Zeile
// - „wo verwendet“ beim Tafelbild klappt auf und zeigt Thema (Link) und Seite
// - Umbenennen klappt (DB + Protokoll „medien“ mit Bezug auf die Besitzerin), Löschen mit Rückfrage (DB + Protokoll)
// - Handy: Ordner zugeklappt, kein seitliches Scrollen
// Eigene Material-Zeilen (Titel „P85 …“) werden per SQL angelegt und am Ende wieder entfernt.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-q', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, viewport = { width: 1300, height: 900 }) {
  const c = await b.newContext({ viewport });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
/** Wartet, bis die Trefferzahl der Liste stimmt (die Seite lädt nach jedem Filter neu) – gibt die angezeigte Zahl zurück */
async function treffer(p, soll) {
  await p.waitForFunction((n) => document.querySelector('[data-treffer]')?.getAttribute('data-treffer') === String(n), soll, { timeout: 10000 }).catch(() => {});
  return Number(await p.locator('[data-treffer]').getAttribute('data-treffer'));
}

function aufraeumen() {
  sql(`delete from material where titel like 'P85%'`);
  sql(`delete from protokoll where bereich = 'medien' and text like '%P85%'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const lehrerin = uid('lehrerin');
  const lehrerB = uid('lehrer.b');
  const neu = (werte) => sql(`insert into material (besitzer_id, thema_id, art, titel, dateiname, datei, typ, groesse, url, urheberrecht_bestaetigt)
    values (${werte}, true) returning id`);
  const idLoeschen = neu(`'${lehrerin}', null, 'datei', 'P85 Löschtest', 'p85-loeschen.pdf', 'p85-loeschen-gibt-es-nicht.pdf', 'application/pdf', 1234, ''`);
  const idUmbenennen = neu(`'${lehrerin}', 'mathematik/lineare-funktionen', 'link', 'P85 Umbenennen', '', '', '', 0, 'https://example.org/p85'`);
  const idGross = neu(`'${lehrerB}', null, 'video', 'P85 Riesig', 'p85-riesig.mp4', 'p85-riesig-gibt-es-nicht.mp4', 'video/mp4', ${60 * 1024 * 1024}, ''`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Nicht-Admin: kein Zugriff');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/admin/medien');
    pruef(!new URL(l.url()).pathname.startsWith('/admin'), `Lehrerin wird weitergeleitet (${new URL(l.url()).pathname})`);
    pruef((await l.locator('[data-medien-liste]').count()) === 0, 'Lehrerin sieht keine Medienliste');

    console.log('2 Kopf: Anzahl und Speicher wie in der DB');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/medien');
    await a.locator('[data-medien-liste]').waitFor();
    const nDb = Number(sql(`select count(*) from material`));
    const bytesDb = Number(sql(`select coalesce(sum(g), 0) from (select datei, max(groesse) g from material where datei <> '' group by datei) x`));
    pruef(Number(await a.locator('[data-kopf="eintraege"]').getAttribute('data-anzahl')) === nDb, `Kopf: ${nDb} Einträge`);
    pruef(Number(await a.locator('[data-kopf="speicher"]').getAttribute('data-bytes')) === bytesDb, `Kopf: Speicher ${bytesDb} Bytes (jede Datei einmal)`);
    pruef(Number(await a.locator('[data-ordner="alle"]').getAttribute('data-anzahl')) === nDb, 'Ordner „Alle“: gleiche Anzahl');
    pruef((await treffer(a, nDb)) === nDb, 'Liste: Trefferzahl = alle Einträge');
    pruef((await a.locator('[data-material-id]').count()) === Math.min(50, nDb), 'Liste: höchstens 50 Zeilen pro Seite');
    pruef(await a.locator(`[data-material-id="${idGross}"]`).isVisible(), 'neue Zeile „P85 Riesig“ in der Liste (neueste zuerst)');

    console.log('3 Suche');
    const nTafel = Number(sql(`select count(*) from material m left join "user" u on u.id = m.besitzer_id where m.titel ilike '%tafelbild%' or m.dateiname ilike '%tafelbild%' or m.url ilike '%tafelbild%' or coalesce(m.thema_id, '') ilike '%tafelbild%' or coalesce(u.username, '') ilike '%tafelbild%'`));
    const idTafel = sql(`select id from material where dateiname = 'tafelbild.png' order by id limit 1`);
    await a.fill('[data-medien-suche]', 'tafelbild');
    await a.waitForURL(/q=tafelbild/, { timeout: 10000 });
    pruef(nTafel >= 1 && (await treffer(a, nTafel)) === nTafel, `Suche „tafelbild“: ${nTafel} Treffer wie in der DB`);
    pruef(await a.locator(`[data-material-id="${idTafel}"]`).isVisible(), 'die bekannte Datei tafelbild.png ist dabei');
    pruef((await a.locator(`[data-material-id="${idGross}"]`).count()) === 0, 'andere Einträge nicht');

    console.log('4 Ordner: Fach, Person, Große Dateien');
    await a.goto(B + '/admin/medien');
    await a.locator('[data-ordner="fach:mathematik"]').click();
    await a.waitForURL(/o=fach%3Amathematik/, { timeout: 10000 });
    const nMathe = Number(sql(`select count(*) from material where thema_id like 'mathematik/%'`));
    pruef((await treffer(a, nMathe)) === nMathe, `Ordner Mathematik: ${nMathe} Einträge wie in der DB`);
    pruef((await a.locator(`[data-material-id="${idUmbenennen}"]`).count()) === 1 && (await a.locator(`[data-material-id="${idGross}"]`).count()) === 0, 'Mathematik: mit P85 Umbenennen, ohne P85 Riesig (ohne Thema)');
    pruef(Number(await a.locator('[data-ordner="fach:mathematik"]').getAttribute('data-anzahl')) === nMathe, 'Ordner-Zahl links passt');

    await a.goto(B + `/admin/medien?o=person:${lehrerB}`);
    const nB = Number(sql(`select count(*) from material where besitzer_id = '${lehrerB}'`));
    pruef((await treffer(a, nB)) === nB, `Ordner Person lehrer.b: ${nB} Einträge wie in der DB`);
    pruef(await a.locator(`[data-material-id="${idGross}"]`).isVisible(), 'lehrer.b: P85 Riesig dabei');
    pruef((await a.locator(`[data-material-id="${idTafel}"]`).count()) === 0, 'lehrer.b: Material der Lehrerin nicht');
    pruef((await a.locator(`[data-material-id="${idGross}"] [data-medien-besitzer]`).getAttribute('href')) === '/admin/nutzer?q=lehrer.b', 'Besitzer verlinkt auf die Person');

    await a.goto(B + '/admin/medien');
    await a.locator('[data-ordner="gross"]').click();
    await a.waitForURL(/o=gross/, { timeout: 10000 });
    const nGross = Number(sql(`select count(*) from material where groesse > ${50 * 1024 * 1024}`));
    pruef((await treffer(a, nGross)) === nGross && (await a.locator(`[data-material-id="${idGross}"]`).isVisible()), `Große Dateien: ${nGross}, P85 Riesig dabei`);

    console.log('5 Wo verwendet');
    const seite = sql(`select id || '|' || thema_id || '|' || titel from stoff_seite where jsonb_path_exists(bloecke, 'strict $.** ? (@.materialId == $m)', jsonb_build_object('m', ${idTafel}::int)) order by id limit 1`);
    if (!seite) pruef(false, 'Grunddaten: tafelbild.png ist auf keiner Seite');
    else {
      const [seiteId, themaId, seiteTitel] = seite.split('|');
      await a.goto(B + '/admin/medien?q=tafelbild.png');
      const wo = a.locator(`[data-material-id="${idTafel}"] details[data-medien-verwendet]`);
      await wo.locator('summary').click();
      pruef(await wo.locator(`a[href="/unterricht/stoff/thema/${themaId}"]`).first().isVisible(), `„wo verwendet“ zeigt das Thema ${themaId}`);
      pruef(await wo.locator(`a[href="/unterricht/stoff/seite/${seiteId}"]`).isVisible() && (await wo.innerText()).includes(seiteTitel), `… und die Seite „${seiteTitel}“`);
      const unben = a.locator(`[data-material-id="${idTafel}"] [data-medien-verwendet="0"]`);
      pruef((await unben.count()) === 0, 'nicht als „nirgends verwendet“ markiert');
    }

    console.log('6 Umbenennen');
    await a.goto(B + '/admin/medien?q=P85');
    const zeileU = a.locator(`[data-material-id="${idUmbenennen}"]`);
    await zeileU.locator('[data-medien-umbenennen]').click();
    await zeileU.locator('[data-medien-titel]').fill('P85 Neuer Name');
    await zeileU.locator('button[type=submit]').click();
    await zeileU.locator('.meldung.ok').waitFor({ timeout: 10000 }).catch(() => {});
    pruef(sql(`select titel from material where id = ${idUmbenennen}`) === 'P85 Neuer Name', 'DB: Titel geändert');
    await a.waitForFunction((id) => document.querySelector(`[data-material-id="${id}"] [data-medien-titel-text]`)?.textContent === 'P85 Neuer Name', idUmbenennen, { timeout: 10000 }).catch(() => {});
    pruef((await zeileU.locator('[data-medien-titel-text]').innerText()) === 'P85 Neuer Name', 'Liste zeigt den neuen Titel');
    pruef(sql(`select count(*) from protokoll where bereich = 'medien' and ziel_id = '${lehrerin}' and text like '%P85 Umbenennen%P85 Neuer Name%'`) === '1', 'Protokoll: Eintrag „medien“ mit Bezug auf die Lehrerin');

    console.log('7 Löschen (mit Rückfrage)');
    const zeileL = a.locator(`[data-material-id="${idLoeschen}"]`);
    await zeileL.locator('[data-medien-loeschen]').click();
    await zeileL.waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    pruef(sql(`select count(*) from material where id = ${idLoeschen}`) === '0', 'DB: Eintrag gelöscht');
    pruef((await a.locator(`[data-material-id="${idLoeschen}"]`).count()) === 0, 'Zeile ist weg');
    pruef(sql(`select count(*) from protokoll where bereich = 'medien' and ziel_id = '${lehrerin}' and text like '%P85 Löschtest%gelöscht%'`) === '1', 'Protokoll: Löschen mit Bezug auf die Lehrerin');

    console.log('8 Handy');
    const h = await login(b, 'admin', 'testtest1234', { width: 390, height: 844 });
    await h.goto(B + '/admin/medien');
    await h.locator('[data-medien-liste]').waitFor();
    await h.waitForTimeout(400);
    pruef((await h.locator('details[data-medien-ordner]').getAttribute('open')) === null, 'Ordner am Handy zugeklappt');
    await h.locator('details[data-medien-ordner] > summary').click();
    pruef(await h.locator('[data-ordner="fach:mathematik"]').isVisible(), 'aufgeklappt: Ordner sichtbar');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'kein seitliches Scrollen');

    fehler.push(...l.__fehler, ...a.__fehler, ...h.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from material where titel like 'P85%'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
