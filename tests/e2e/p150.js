// p150 – Freie Bilder aus dem Internet (Schalter „freie_bilder“, lib/freie-bilder.ts, lib/freie-bilder-lizenz.ts).
// Commons, NASA und Openverse antwortet tests/e2e/mock.js (FREIE_BILDER_*_API in lauf.sh), die Bild-Prüfung der KI-Mock.
// 1 Baukasten (lehrerin, Tester): Bild-Baustein → „Bild aus dem Internet suchen“ → Raster mit Lizenz und Quelle; das NC-Bild,
//   das Bild ohne Urheber, NASA mit fremdem Credit und Openverse-NC fehlen; die Commons-Datei aus Openverse kommt nur einmal;
//   Vorschau als data:-URL (nichts von fremden Servern im Browser); gesperrter Suchbegriff → Hinweis
// 2 „P150ABLEHNEN“ nehmen → die KI-Prüfung lehnt ab (Meldung, kein Material); „P150 Pflanzenzelle“ → Material mit Lizenz-Schnappschuss
//   (CC BY-SA 4.0, Mariana Ruiz, Commons), Datei auf dem eigenen Server (PNG, ≤ 1280 px), Seite gespeichert; Kosten in ki_nutzung;
//   User-Agent mit prepped.at bei den Quellen
// 3 Lernseite (schueler.a): Bild von /api/material/<id>, Bildzeile „Titel“ von Urheber, Quelle, Lizenz mit rel="noopener noreferrer nofollow"
// 4 „Bild melden“ → Meldung mit material_id; Admin → Meldungen: „Bild entfernen“ → Bild weg (Seite und /api/material)
// 5 KI-Seitenbau mit Bild-Wunsch („P150BILD“): Bild nach dem Text eingesetzt, gesperrter Wunsch („nude“) still weg; ohne Schalter
//   steht „bild NICHT verwenden“ im Prompt und es kommt kein Bild
// Mit P150_BILDER=1: Bildschirmfotos nach /mnt/project-files/baukasten-anschaulich/b/. Am Ende ist alles wieder weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.TEST_BASIS || 'http://localhost:3000';
const BILDER = process.env.P150_BILDER ? '/mnt/project-files/baukasten-anschaulich/b/' : '';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const THEMA = 'mathematik/lineare-funktionen';
const SLUG = 'p150-zelle';
const BLOG = __dirname + '/mock-bilder.log';
const PLOG = __dirname + '/mock-bildpruefung.log';
const L = sql(`select id from "user" where username='lehrerin'`);
const BILD = sql(`select id from material where besitzer_id='${L}' and typ like 'image/%' order by id limit 1`);
const warte = async (f, ms = 30000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.__fremd = [];
  // „Event“ im Baukasten: Puck lädt eine Schrift von cdn.puck.run, die CSP blockt das (wie p110)
  p.on('pageerror', (e) => { if (String(e) === 'Event' && p.url().includes('/baukasten/')) return; p.__fehler.push(String(e) + ' @ ' + p.url()); });
  // Bilder dürfen nie direkt von fremden Servern geladen werden
  p.on('request', (r) => { const u = r.url(); if (r.resourceType() === 'image' && !u.startsWith(B) && !u.startsWith('data:') && !u.startsWith('blob:')) p.__fremd.push(u); });
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
async function wieder(b, p, opt) {
  const q = await neu(b, opt);
  await q.context().addCookies(await p.context().cookies());
  return q;
}

function aufraeumen() {
  const mats = sql(`select string_agg(material_id::text, ',') from webbild where titel like 'P150%'`);
  sql(`delete from meldung where text like '%P150%';
    delete from stoff_seite_version where seite_id in (select id from stoff_seite where thema_id='${THEMA}' and (slug like 'p150%' or titel like 'P150%'));
    delete from stoff_seite where thema_id='${THEMA}' and (slug like 'p150%' or titel like 'P150%');
    delete from ki_auftrag where auftrag like 'P150%';
    delete from ki_nutzung where zweck = 'bild_pruefung';
    delete from rate_limit; delete from login_fehlversuch`);
  if (mats) sql(`delete from material where id in (${mats})`);
}

(async () => {
  aufraeumen();
  for (const f of [BLOG, PLOG]) try { fs.unlinkSync(f); } catch {}
  const testerVorher = sql(`select username || '|' || tester from "user" where username in ('lehrerin', 'schueler.a')`).split('\n');
  const schalterVorher = sql(`select stufe from funktion_schalter where schluessel='freie_bilder'`);
  const S = Number(sql(`insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke, erstellt_von) values ('${THEMA}', '${SLUG}', 'P150 Zelle', true,
    '[{"id":"p150u","typ":"ueberschrift","text":"P150 Die Pflanzenzelle"},{"id":"p150b","typ":"bild","materialId":${BILD},"beschriftung":"P150 Aufbau"}]'::jsonb, '${L}') returning id`).split('\n')[0]);
  const b = await chromium.launch();
  const seiten = [];
  try {
    sql(`insert into funktion_schalter (schluessel, stufe) values ('freie_bilder', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    sql(`update "user" set tester = true where username = 'lehrerin'`);
    sql(`update "user" set tester = false where username = 'schueler.a'`);

    console.log('1 Baukasten: Bild suchen');
    const l = await login(b, 'lehrerin', 'lehrerin1234', BILDER ? { deviceScaleFactor: 2, colorScheme: 'light' } : undefined);
    seiten.push(l);
    // der Server merkt sich die Schalter bis zu 30 Sekunden
    const suchKnopf = l.locator('[data-aktion="bild-suchen"]');
    pruef(await warte(async () => {
      await l.goto(B + `/baukasten/${S}`);
      await l.waitForSelector('.bkx-blatt .bk-bild', { timeout: 30000 });
      await l.locator('.bkx-blatt .bk-bild').first().click();
      return (await suchKnopf.count()) === 1 || (await l.waitForTimeout(800), (await suchKnopf.count()) === 1);
    }, 45000), 'Bild-Baustein gewählt: Knopf „Bild aus dem Internet suchen“');
    await suchKnopf.click();
    const feld = l.locator('input[name="bildsuche"]');
    await feld.fill('nude P150');
    await l.locator('[data-aktion="bild-suche-los"]').click();
    await l.locator('.bk-bildsuche .meldung.fehler').waitFor({ timeout: 15000 });
    pruef((await l.locator('.bk-bildsuche .meldung.fehler').innerText()).includes('suchen wir keine Bilder'), 'gesperrter Suchbegriff → Hinweis, keine Suche');
    await feld.fill('P150 Pflanzenzelle');
    await feld.press('Enter');
    await l.locator('.bk-bildsuche-raster li').first().waitFor({ timeout: 30000 });
    const treffer = await l.locator('.bk-bildsuche-raster li').evaluateAll((x) => x.map((e) => e.getAttribute('data-treffer')));
    const raster = (await l.locator('.bk-bildsuche-raster').innerText()).replace(/\s+/g, ' ');
    pruef(treffer.includes('commons:File:P150 Pflanzenzelle.png') && treffer.includes('nasa:P150-saturn') && treffer.includes('openverse:22222222-2222-2222-2222-222222222222'), `Treffer aus Commons, NASA, Openverse (${treffer.length})`);
    pruef(!/NC|Ohne Urheber|Erde ESA/.test(raster) && !treffer.some((t) => /NC|Ohne|erde|3333/.test(t)), 'NC, ohne Urheber, NASA mit fremdem Credit, Openverse-NC: verworfen');
    pruef(treffer.filter((t) => t.includes('Pflanzenzelle')).length === 1, 'Commons-Datei aus Openverse nur einmal');
    pruef(raster.includes('Mariana Ruiz · CC BY-SA 4.0 · Wikimedia Commons') && raster.includes('CC0 1.0') && raster.includes('Public Domain (NASA)'), 'Raster zeigt Urheber, Lizenz, Quelle');
    pruef((await l.locator('.bk-bildsuche-raster img').evaluateAll((x) => x.every((i) => i.src.startsWith('data:image/webp')))), 'Vorschau als data:-URL vom eigenen Server');
    if (BILDER) { await l.locator('.bk-bildsuche').scrollIntoViewIfNeeded(); await l.waitForTimeout(600); await l.screenshot({ path: BILDER + 'b1-baukasten-bildsuche.png' }); }

    console.log('2 Übernehmen: KI-Prüfung, Kopie, Lizenz-Schnappschuss');
    const matVorher = Number(sql(`select coalesce(max(id),0) from material`));
    await l.locator('.bk-bildsuche-raster li[data-treffer="commons:File:P150ABLEHNEN Zelle.png"] button').click();
    await l.locator('.bk-bildsuche .meldung.fehler').waitFor({ timeout: 30000 });
    pruef((await l.locator('.bk-bildsuche .meldung.fehler').innerText()).includes('Privatperson'), 'KI-Prüfung lehnt „P150ABLEHNEN“ ab');
    pruef(Number(sql(`select coalesce(max(id),0) from material`)) === matVorher, 'abgelehnt: kein Material angelegt');
    await l.locator('.bk-bildsuche-raster li[data-treffer="commons:File:P150 Pflanzenzelle.png"] button').click();
    // nach dem Einsetzen baut der Baukasten die Felder neu (neues Material in der Liste) – die Auswahl zeigt das Bild
    pruef(await warte(async () => /P150 Pflanzenzelle/.test(await l.locator('select[data-feld="bild-material"]').evaluate((x) => x.selectedOptions[0]?.textContent || '').catch(() => '')), 30000), 'Auswahl zeigt das neue Bild');
    const M = Number(sql(`select coalesce(max(material_id),0) from webbild where titel='P150 Pflanzenzelle'`));
    pruef(M > matVorher, `Material #${M} angelegt`);
    const w = sql(`select quelle||'|'||lizenz||'|'||lizenz_art||'|'||urheber||'|'||quelle_name||'|'||datei_seite||'|'||(pruefung->>'ok')||'|'||length(sha256)||'|'||suche from webbild where material_id=${M}`);
    pruef(w === `commons|CC BY-SA 4.0|by-sa|Mariana Ruiz|Wikimedia Commons|https://commons.wikimedia.org/wiki/File%3AP150_Pflanzenzelle.png|true|64|P150 Pflanzenzelle`, `Lizenz-Schnappschuss: ${w}`);
    const m = sql(`select typ||'|'||thema_id||'|'||besitzer_id||'|'||datei from material where id=${M}`).split('|');
    pruef(m[0] === 'image/png' && m[1] === THEMA && m[2] === L && fs.existsSync(__dirname + '/../../uploads/material/' + m[3]), 'Material: PNG im Thema, gehört lehrerin, Datei im eigenen Upload-Ordner');
    pruef(sql(`select count(*) from ki_nutzung where zweck='bild_pruefung' and user_id='${L}'`) === '2', 'zwei Bild-Prüfungen in ki_nutzung (Budget)');
    const log = fs.existsSync(BLOG) ? fs.readFileSync(BLOG, 'utf8').trim().split('\n').map((z) => JSON.parse(z)) : [];
    pruef(log.length > 5 && log.every((z) => z.ua.includes('https://prepped.at') && !/lehrerin|@/.test(z.ua)), `Quellen: User-Agent mit prepped.at, ohne private Daten (${log.length} Anfragen)`);
    pruef(log.some((z) => z.pfad.includes('license=cc0%2Cpdm%2Cby%2Cby-sa') && z.pfad.includes('mature=false') && z.pfad.includes('source=wikimedia')), 'Openverse nur mit freien Lizenzen, Quellen-Liste und mature=false');
    pruef(log.some((z) => z.pfad.startsWith('/commons/w/api.php') && z.pfad.includes('titles=File')), 'Übernehmen sieht die Lizenz frisch an der Quelle nach');
    pruef(await warte(async () => sql(`select bloecke::text from stoff_seite where id=${S}`).includes(`"materialId": ${M}`), 15000), 'Seite gespeichert mit dem neuen Bild');
    if (BILDER) { await l.waitForTimeout(800); await l.screenshot({ path: BILDER + 'b2-baukasten-bild-eingesetzt.png' }); }

    console.log('3 Lernseite: Bild vom eigenen Server mit Bildzeile');
    const s = await login(b, 'schueler.a', 'schueler.apass1', BILDER ? { deviceScaleFactor: 2, colorScheme: 'light' } : undefined);
    seiten.push(s);
    const antwort = await s.goto(B + `/${THEMA}/${SLUG}`);
    pruef(antwort.status() === 200, `schueler.a öffnet die Seite (${antwort.status()})`);
    const img = s.locator(`img[src="/api/material/${M}"]`);
    await img.first().waitFor({ timeout: 15000 });
    pruef(await img.first().evaluate((i) => i.complete && i.naturalWidth > 0 && i.naturalWidth <= 1280), 'Bild geladen (≤ 1280 px)');
    const zeile = s.locator(`[data-webbild="${M}"]`);
    const zt = (await zeile.innerText()).replace(/\s+/g, ' ');
    pruef(zt.includes('„P150 Pflanzenzelle“ von Mariana Ruiz, Wikimedia Commons, CC BY-SA 4.0'), `Bildzeile: ${zt.slice(0, 90)}`);
    const rels = await zeile.locator('a').evaluateAll((x) => x.map((a) => `${a.rel}|${a.href}`));
    pruef(rels.length === 2 && rels.every((r) => r.startsWith('noopener noreferrer nofollow|https://')) && rels[1].includes('creativecommons.org/licenses/by-sa/4.0'), 'Links: Dateiseite und Lizenz, rel="noopener noreferrer nofollow"');
    const api = await s.request.get(B + `/api/material/${M}`);
    pruef(api.status() === 200 && api.headers()['content-type'] === 'image/png', 'schueler.a darf die Datei laden (Seite sichtbar)');
    if (BILDER) {
      await zeile.scrollIntoViewIfNeeded(); await s.waitForTimeout(600);
      await s.screenshot({ path: BILDER + 'b3-lernseite-bild-hell.png' });
      const d = await wieder(b, s, { deviceScaleFactor: 2, colorScheme: 'dark', viewport: { width: 1300, height: 900 } });
      await d.goto(B + `/${THEMA}/${SLUG}`); await d.locator(`[data-webbild="${M}"]`).scrollIntoViewIfNeeded(); await d.waitForTimeout(800);
      await d.screenshot({ path: BILDER + 'b4-lernseite-bild-dunkel.png' });
      const h = await wieder(b, s, { ...devices['iPhone 13'], deviceScaleFactor: 2, colorScheme: 'light' });
      await h.goto(B + `/${THEMA}/${SLUG}`); await h.locator(`[data-webbild="${M}"]`).scrollIntoViewIfNeeded(); await h.waitForTimeout(800);
      pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy: kein waagrechtes Scrollen');
      await h.screenshot({ path: BILDER + 'b5-lernseite-bild-handy.png' });
      seiten.push(d, h);
    }

    console.log('4 Bild melden, Admin entfernt es');
    await zeile.locator('[data-aktion="bild-melden"]').click();
    await zeile.locator('input[value="urheberrecht"]').check();
    await zeile.locator('textarea').fill('P150 Lizenz stimmt nicht');
    if (BILDER) { await s.waitForTimeout(400); await s.screenshot({ path: BILDER + 'b6-bild-melden.png' }); }
    await zeile.getByRole('button', { name: 'Melden', exact: true }).click();
    await zeile.locator('.meldung.ok').waitFor({ timeout: 15000 });
    const meld = sql(`select grund||'|'||material_id||'|'||coalesce(seite_id,0)||'|'||thema_id from meldung where text like '%P150 Lizenz stimmt nicht%'`);
    pruef(meld === `urheberrecht|${M}|${S}|${THEMA}`, `Meldung angelegt: ${meld}`);
    const a = await login(b, 'admin', 'testtest1234', BILDER ? { deviceScaleFactor: 2, colorScheme: 'light' } : undefined);
    seiten.push(a);
    await a.goto(B + '/admin/meldungen');
    const eintrag = a.locator('li[data-meldung]', { hasText: 'P150 Lizenz stimmt nicht' });
    pruef((await eintrag.locator('[data-feld="webbild"]').count()) === 1, 'Admin: Meldung mit Bild-Knöpfen');
    if (BILDER) { await eintrag.scrollIntoViewIfNeeded(); await a.waitForTimeout(400); await a.screenshot({ path: BILDER + 'b7-admin-meldung.png' }); }
    await eintrag.locator('[data-aktion="webbild-entfernen"]').click();
    await eintrag.locator('[data-feld="webbild"] .meldung.ok').waitFor({ timeout: 15000 });
    pruef(sql(`select gesperrt::text||'|'||(select datei from material where id=${M}) from webbild where material_id=${M}`) === 'true|', 'Webbild gesperrt, Datei gelöscht');
    await s.goto(B + `/${THEMA}/${SLUG}`);
    pruef((await s.locator(`img[src="/api/material/${M}"]`).count()) === 0 && (await s.request.get(B + `/api/material/${M}`)).status() === 404, 'Lernseite zeigt das Bild nicht mehr, /api/material → 404');

    console.log('5 KI-Seitenbau mit Bild-Wunsch');
    const bauen = async () => {
      await l.goto(B + `/unterricht/stoff/thema/${THEMA}`);
      const form = l.locator('form', { has: l.locator('#ki-vorlage') });
      await l.locator('details.ns-genau').evaluate((d) => { d.open = true; });
      await form.locator('.material-wahl input[name=material]').evaluateAll((x) => x.forEach((i) => { i.checked = false; }));
      await l.selectOption('#ki-vorlage', 'eigen');
      await form.locator('.dazu-wahl input[name=dazu]').evaluateAll((x) => x.forEach((i) => { i.checked = false; }));
      await l.fill('#ki-auftrag', 'P150BILD Seite zur Pflanzenzelle');
      const vorher = Number(sql(`select coalesce(max(id),0) from ki_auftrag`));
      await form.locator('details.ns-genau button[type=submit]').click();
      pruef(await warte(() => Number(sql(`select coalesce(max(id),0) from ki_auftrag where auftrag like 'P150BILD%'`)) > vorher, 15000), 'KI-Auftrag angelegt');
      const id = sql(`select max(id) from ki_auftrag where auftrag like 'P150BILD%'`);
      pruef(await warte(() => ['uebernommen', 'fehler'].includes(sql(`select status from ki_auftrag where id=${id}`)), 90000), `KI-Auftrag fertig (${sql(`select status||' '||coalesce(fehler,'') from ki_auftrag where id=${id}`)})`);
      return Number(sql(`select coalesce(seite_id,0) from ki_auftrag where id=${id}`));
    };
    const S2 = await bauen();
    const bl = JSON.parse(sql(`select bloecke::text from stoff_seite where id=${S2}`) || '[]');
    const typen = bl.map((x) => x.typ).join(',');
    pruef(typen === 'ueberschrift,text,bild,kasten', `Bausteine: ${typen} (Bild nach dem Text, gesperrter Wunsch weg)`);
    const kiBild = bl.find((x) => x.typ === 'bild');
    const kw = kiBild ? sql(`select titel||'|'||lizenz||'|'||suche from webbild where material_id=${kiBild.materialId}`) : '';
    pruef(kw === 'P150 Pflanzenzelle|CC BY-SA 4.0|P150 Pflanzenzelle plant cell' && kiBild.beschriftung === 'P150 Aufbau einer Pflanzenzelle', `KI-Bild: ${kw}`);
    const pl = fs.existsSync(PLOG) ? fs.readFileSync(PLOG, 'utf8') : '';
    pruef(/P150ABLEHNEN/.test(pl) && /P150 Saturn/.test(pl), 'KI-Bau: abgelehnte Bilder (Person, passt nicht) übersprungen');
    pruef(sql(`select ergebnis->>'hinweis' from ki_auftrag where seite_id=${S2}`).includes('aus freien Quellen eingesetzt'), 'Hinweis an die Lehrkraft nennt das Bild');
    if (BILDER) {
      sql(`update stoff_seite set sichtbar = true where id=${S2}`);
      const slug2 = sql(`select slug from stoff_seite where id=${S2}`);
      await l.goto(B + `/${THEMA}/${slug2}`); await l.locator('.bk-bild').first().scrollIntoViewIfNeeded(); await l.waitForTimeout(800);
      await l.screenshot({ path: BILDER + 'b8-ki-seite-mit-bild.png' });
    }
    sql(`update funktion_schalter set stufe = 'aus' where schluessel = 'freie_bilder'`);
    await l.waitForTimeout(31000);
    const S3 = await bauen();
    const bl3 = JSON.parse(sql(`select bloecke::text from stoff_seite where id=${S3}`) || '[]');
    pruef(!bl3.some((x) => x.typ === 'bild') && bl3.some((x) => x.md === 'P150 ohne Bildregel'), 'ohne Schalter: keine Bildregel im Prompt, kein Bild');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
    const fremd = seiten.flatMap((p) => p.__fremd);
    pruef(fremd.length === 0, `keine Bilder von fremden Servern im Browser ${fremd.slice(0, 2).join(' ')}`);
  } catch (e) {
    fail++; console.log('  ✗ Abbruch:', e.message);
    for (const [i, p] of seiten.entries()) await p.screenshot({ path: `/tmp/p150-abbruch-${i}.png` }).catch(() => {});
  }
  finally {
    await b.close();
    for (const z of testerVorher) { const [n, t] = z.split('|'); sql(`update "user" set tester = ${t === 't'} where username = '${n}'`); }
    if (schalterVorher) sql(`update funktion_schalter set stufe = '${schalterVorher}' where schluessel = 'freie_bilder'`);
    else sql(`delete from funktion_schalter where schluessel = 'freie_bilder'`);
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
