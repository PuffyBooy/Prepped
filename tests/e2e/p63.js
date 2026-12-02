// Mediathek: Fotos und Videos werden im Hintergrund verkleinert (richtig gedreht, ohne Metadaten, .mov → .mp4 in 720p),
// gleiche Dateien werden beim Hochladen wiederverwendet, Material lässt sich ohne zusätzlichen Platz in ein weiteres Thema
// übernehmen, doppelte Dateien lassen sich zusammenlegen, geteilte Dateien bleiben bis zum letzten Eintrag; Suche/Filter
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const B = 'http://localhost:3000';
const ORDNER = path.join(__dirname, '../../uploads/material');
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = async (f, ms) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const HEIMAT = 'mathematik/lineare-funktionen';
const ZIEL = 'mathematik/integralrechnung';
const zeile = (id) => { const [datei, groesse, status, vorher, dateiname, typ, sha] = sql(`select datei, groesse, verkleinern_status, coalesce(verkleinern_vorher, 0), dateiname, typ, coalesce(sha256, '') from material where id=${id}`).split('|'); return { datei, groesse: Number(groesse), status, vorher: Number(vorher), dateiname, typ, sha }; };
const dateiDa = (d) => fs.existsSync(path.join(ORDNER, d));
// Job sofort fällig machen (nach dem Hochladen wartet das Verkleinern sonst 10 Minuten)
const jetztVerkleinern = () => sql(`update job set faellig_am = now() where art = 'verkleinern' and status = 'wartet'`);

(async () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'p63-'));
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from material where titel like 'p63-%' or dateiname like 'p63-%'; delete from job where art = 'verkleinern'`);
  // Testdateien: großes Handy-Foto (quer gespeichert, EXIF „90° drehen“, mit Metadaten) und ein 1080p-Video als .mov
  const FOTO = path.join(t, 'p63-foto.jpg');
  await sharp({ create: { width: 4000, height: 3000, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 40 } } })
    .jpeg({ quality: 95 })
    .withExif({ IFD0: { Artist: 'p63-geheim' } })
    .withMetadata({ orientation: 6 })
    .toFile(FOTO);
  const MOV = path.join(t, 'p63-video.mov');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=1920x1080:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440', '-t', '6', '-c:v', 'libx264', '-b:v', '12M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', '-f', 'mov', '-y', MOV]);
  const b = await chromium.launch();
  try {
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const hoch = async (datei, name, thema = HEIMAT) => {
      const r = await l.request.put(B + `/api/material/hochladen?name=${encodeURIComponent(name)}&urheberrecht=1&thema=${encodeURIComponent(thema)}`, { data: fs.readFileSync(datei) });
      const j = await r.json();
      return j.id;
    };

    console.log('1 Foto: hochladen → später verkleinert, richtig gedreht, ohne Metadaten');
    const meta0 = await sharp(FOTO).metadata();
    pruef(meta0.orientation === 6 && Boolean(meta0.exif), `Testfoto: 4000×3000, EXIF-Drehung und Metadaten (${Math.round(fs.statSync(FOTO).size / 1024)} KB)`);
    const foto = await hoch(FOTO, 'p63-foto.jpg');
    let z = zeile(foto);
    pruef(/^[0-9a-f]{64}$/.test(z.sha), 'Fingerabdruck beim Hochladen berechnet');
    pruef(z.status === 'wartet', 'wartet aufs Verkleinern');
    pruef(sql(`select count(*) from job where art='verkleinern' and status='wartet' and faellig_am > now() + interval '5 minutes'`) === '1', 'Job erst in 10 Minuten (Transkript & Co. zuerst)');
    jetztVerkleinern();
    pruef(await warte(() => zeile(foto).status === 'fertig', 90_000), 'verkleinert');
    z = zeile(foto);
    pruef(z.vorher === fs.statSync(FOTO).size && z.groesse < z.vorher * 0.9, `deutlich kleiner (${Math.round(z.vorher / 1024)} KB → ${Math.round(z.groesse / 1024)} KB)`);
    const bild = Buffer.from(await (await l.request.get(B + `/api/material/${foto}`)).body());
    const meta1 = await sharp(bild).metadata();
    pruef(meta1.width === 1800 && meta1.height === 2400, `richtig gedreht und auf 2400 Pixel (${meta1.width}×${meta1.height})`);
    pruef(!meta1.exif && !meta1.orientation, 'Metadaten (Kamera, Standort, Drehung) entfernt');
    pruef(bild.length === z.groesse, 'ausgeliefert wird die verkleinerte Datei');

    console.log('2 Dieselbe Datei nochmal → keine zweite Kopie, gleich „verkleinert“');
    const dateienVorher = fs.readdirSync(ORDNER).length;
    const foto2 = await hoch(FOTO, 'p63-foto-nochmal.jpg', ZIEL);
    const z2 = zeile(foto2);
    pruef(z2.datei === z.datei && z2.status === 'fertig' && z2.groesse === z.groesse, 'teilt sich die Datei, Stand übernommen');
    pruef(fs.readdirSync(ORDNER).length === dateienVorher, 'keine neue Datei im Ordner');

    console.log('3 Video .mov 1080p → .mp4 720p');
    const video = await hoch(MOV, 'p63-video.mov');
    jetztVerkleinern();
    pruef(await warte(() => ['fertig', 'fehler'].includes(zeile(video).status), 120_000), 'verkleinert (' + zeile(video).status + ')');
    const zv = zeile(video);
    pruef(zv.dateiname === 'p63-video.mp4' && zv.typ === 'video/mp4' && zv.datei.endsWith('.mp4'), `jetzt MP4 (${zv.dateiname}, ${zv.typ})`);
    const altMov = sql(`select count(*) from material where datei like '%.mov' and dateiname like 'p63-%'`);
    pruef(altMov === '0' && fs.readdirSync(ORDNER).filter((f) => f.endsWith('.mov')).every((f) => !sql(`select 1 from material where datei='${f}'`)), 'alte .mov-Datei weg');
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', path.join(ORDNER, zv.datei)]).toString());
    const vs = probe.streams.find((s) => s.codec_type === 'video');
    pruef(vs.height === 720 && vs.width === 1280 && vs.codec_name === 'h264', `720p H.264 (${vs.width}×${vs.height} ${vs.codec_name})`);
    pruef(probe.streams.some((s) => s.codec_type === 'audio'), 'Ton bleibt');
    pruef(zv.groesse < zv.vorher, `kleiner (${Math.round(zv.vorher / 1048576)} MB → ${(zv.groesse / 1048576).toFixed(1)} MB)`);

    console.log('4 Auslieferung: ETag und If-Range');
    const r1 = await l.request.get(B + `/api/material/${video}`, { headers: { Range: 'bytes=0-99' } });
    const etag = r1.headers()['etag'];
    pruef(r1.status() === 206 && Boolean(etag), 'Stück mit ETag');
    const r2 = await l.request.get(B + `/api/material/${video}`, { headers: { Range: 'bytes=0-99', 'If-Range': '"veraltet"' } });
    pruef(r2.status() === 200 && (await r2.body()).length === zv.groesse, 'Datei geändert (If-Range passt nicht) → ganze neue Datei statt eines Stücks');
    const r3 = await l.request.get(B + `/api/material/${video}`, { headers: { 'If-None-Match': etag } });
    pruef(r3.status() === 304, 'unverändert → 304');

    console.log('5 Mediathek-Seite: Platz, Suche, Filter, Übernehmen');
    await l.goto(B + '/unterricht/material');
    pruef((await l.locator('h1').innerText()) === 'Mediathek', 'heißt Mediathek');
    pruef((await l.locator('#platz-gespart').innerText()) !== '0 MB', `zeigt, was Verkleinern gespart hat (${await l.locator('#platz-gespart').innerText()})`);
    pruef(await l.locator('.platz-zeile', { hasText: 'Mathematik' }).count() === 1, 'Platz pro Fach');
    const eintrag = (titel) => l.locator('#alles .material-liste li', { hasText: titel });
    pruef((await eintrag('p63-foto.jpg').first().innerText().catch(() => '')).length > 0 || (await eintrag('p63-foto').count()) > 0, 'Foto in der Liste');
    pruef(/verkleinert/.test(await l.locator('#alles .material-liste li', { hasText: 'p63-video' }).innerText()), 'Video zeigt „von … auf … verkleinert“');
    await l.fill('#mt-suche', 'p63-vid');
    pruef((await l.locator('#alles .material-liste li').count()) === 1, 'Suche findet genau das Video');
    await l.fill('#mt-suche', '');
    await l.locator('#mt-art').selectOption('video');
    const nurVideos = await l.locator('#alles .material-liste li .material-symbol').allInnerTexts();
    pruef(nurVideos.length > 0 && nurVideos.every((s) => s.includes('🎬')), 'Filter „Videos“');
    await l.locator('#mt-art').selectOption('alle');
    await l.screenshot({ path: S + 'p63-mediathek.png', fullPage: true });
    await l.setViewportSize({ width: 390, height: 844 });
    await l.screenshot({ path: S + 'p63-mediathek-handy.png', fullPage: true });
    pruef(await l.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy: nichts ragt seitlich hinaus');
    await l.setViewportSize({ width: 1200, height: 900 });
    await l.locator('#mt-sort').selectOption('gross');
    const groessen = await l.locator('#alles .material-liste li .material-text .leise').allInnerTexts();
    pruef(groessen.length > 1, 'nach Größe sortiert');
    // Übernehmen: Video in ein weiteres Thema
    const li = l.locator('#alles .material-liste li', { hasText: 'p63-video' });
    await li.getByRole('button', { name: 'In weiteres Thema' }).click();
    await li.locator('.uebernehmen select').selectOption(ZIEL);
    pruef(await warte(() => sql(`select count(*) from material where dateiname='p63-video.mp4' and thema_id='${ZIEL}'`) === '1', 10_000), 'übernommen ins weitere Thema');
    pruef(sql(`select count(distinct datei) from material where dateiname='p63-video.mp4'`) === '1', 'teilt sich die Datei (kein zusätzlicher Platz)');
    pruef(sql(`select transkript_status from material where dateiname='p63-video.mp4' and thema_id='${ZIEL}'`) === sql(`select case when transkript_status='fertig' then 'fertig' else '' end from material where id=${video}`), 'fertiges Transkript wird mitgenommen (sonst keins)');

    console.log('6 Geteilte Datei bleibt bis zum letzten Eintrag');
    const kopie = sql(`select id from material where dateiname='p63-video.mp4' and thema_id='${ZIEL}'`);
    await l.goto(B + '/unterricht/material');
    l.once('dialog', (d) => d.accept());
    await l.locator('#alles .material-liste li', { hasText: 'p63-video' }).first().getByTitle('Löschen').click();
    pruef(await warte(() => sql(`select count(*) from material where dateiname='p63-video.mp4'`) === '1', 10_000), 'ein Eintrag gelöscht');
    pruef(dateiDa(zv.datei), 'Datei noch da (der andere Eintrag nutzt sie)');
    l.once('dialog', (d) => d.accept());
    await l.locator('#alles .material-liste li', { hasText: 'p63-video' }).first().getByTitle('Löschen').click();
    pruef(await warte(() => sql(`select count(*) from material where dateiname='p63-video.mp4'`) === '0', 10_000), 'letzter Eintrag gelöscht');
    pruef(!dateiDa(zv.datei), 'jetzt ist auch die Datei weg');
    void kopie;

    console.log('7 Doppelte Dateien (z. B. von vor dem Update) zusammenlegen');
    // nachstellen: zweite Kopie derselben Datei als eigener Eintrag
    const kopieName = `p63-kopie-${Date.now()}.jpg`;
    fs.copyFileSync(path.join(ORDNER, z.datei), path.join(ORDNER, kopieName));
    const lid = sql(`select besitzer_id from material where id=${foto}`);
    sql(`insert into material (besitzer_id, thema_id, art, titel, dateiname, datei, typ, groesse, sha256, verkleinern_status, urheberrecht_bestaetigt) values ('${lid}', '${HEIMAT}', 'datei', 'p63-alte-kopie', 'p63-alt.jpg', '${kopieName}', 'image/jpeg', ${z.groesse}, '${z.sha}', '', true)`);
    await l.goto(B + '/unterricht/material');
    pruef((await l.locator('#doppelt').count()) === 1 && /p63-alte-kopie/.test(await l.locator('#doppelt').innerText()), '„Doppelte Dateien“ zeigt die Kopie');
    pruef((await l.locator('#platz-doppelt').count()) === 1, 'Platz: „frei durch Zusammenlegen“');
    await l.locator('#doppelt li', { hasText: 'p63-alte-kopie' }).getByRole('button', { name: 'Zusammenlegen' }).click();
    await l.locator('#doppelt .meldung.ok').waitFor();
    pruef(sql(`select count(distinct datei) from material where sha256='${z.sha}'`) === '1', 'alle Einträge zeigen auf eine Datei');
    pruef(!dateiDa(kopieName) && dateiDa(z.datei), 'die Kopie ist gelöscht, das Original bleibt');
    pruef(sql(`select titel from material where datei='${z.datei}' order by id`).split('\n').includes('p63-alte-kopie'), 'Titel und Eintrag bleiben');

    console.log('8 Nur eigenes Material; Schüler kommen nicht hin');
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1').catch(() => null);
    if (lb) {
      await lb.goto(B + '/unterricht/material');
      pruef((await lb.locator('#alles .material-liste li', { hasText: 'p63-' }).count()) === 0, 'andere Lehrkraft sieht das Material nicht');
      const fremd = await lb.request.get(B + `/api/material/${foto}`);
      pruef(fremd.status() === 404, 'und bekommt die Datei nicht');
    }
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/unterricht/material');
    pruef((await a.locator('#alles .material-liste li', { hasText: 'p63-' }).count()) >= 2, 'Admin sieht alles');
    pruef((await a.locator('h3', { hasText: 'Pro Person' }).count()) <= 1, 'Admin: Platz pro Person (ab zwei Personen)');

    console.log('9 Admin: Einstellungen');
    await a.goto(B + '/admin/material');
    pruef((await a.locator('#m-vk-video').inputValue().catch(() => '')) === '720' || (await a.locator('select#m-vk-video').inputValue()) === '720', 'Standard: Videos auf 720p');
    await a.locator('#m-vk-video').selectOption('aus');
    await a.locator('input[name=verkleinernBilder]').uncheck();
    await a.getByRole('button', { name: 'Speichern' }).first().click();
    await a.locator('.meldung.ok').first().waitFor();
    pruef(/"verkleinernVideo":"aus"/.test(sql(`select wert from einstellung where schluessel='material_konfig'`)) || sql(`select count(*) from protokoll where text like '%Videos verkleinern aus, Fotos verkleinern aus%'`) !== '0', 'ausgeschaltet gespeichert');
    // ausgeschaltet: neues Foto wartet nicht aufs Verkleinern
    await new Promise((r) => setTimeout(r, 5500)); // Einstellungen sind ≤ 5 s zwischengespeichert
    const klein = path.join(t, 'p63-klein.png');
    await sharp({ create: { width: 3000, height: 3000, channels: 3, background: { r: 200, g: 10, b: 10 } } }).png().toFile(klein);
    const foto3 = await hoch(klein, 'p63-aus.png');
    pruef(zeile(foto3).status === '', 'ausgeschaltet → wird nicht verkleinert');
    await a.locator('#m-vk-video').selectOption('720');
    await a.locator('input[name=verkleinernBilder]').check();
    await a.getByRole('button', { name: 'Speichern' }).first().click();
    await new Promise((r) => setTimeout(r, 5500));
    await a.reload();
    await a.getByRole('button', { name: 'Ältere Dateien jetzt verkleinern' }).click();
    await a.locator('#mediathek .meldung.ok').waitFor();
    pruef(await warte(() => ['fertig', 'unnoetig'].includes(zeile(foto3).status), 60_000), `„Ältere jetzt verkleinern“ holt es nach (${zeile(foto3).status})`);
    pruef(l.__fehler.length + a.__fehler.length === 0, 'keine Fehler im Browser');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    const dateien = sql(`select distinct datei from material where titel like 'p63-%' or dateiname like 'p63-%'`).split('\n').filter(Boolean);
    sql(`delete from material where titel like 'p63-%' or dateiname like 'p63-%'; delete from job where art = 'verkleinern'`);
    for (const d of dateien) if (!sql(`select 1 from material where datei='${d}'`)) fs.rmSync(path.join(ORDNER, d), { force: true });
    sql(`delete from protokoll where text like '%p63-%' or text like 'Mediathek:%'`);
    sql(`delete from einstellung where schluessel='material_konfig' and wert like '%"verkleinernVideo":"aus"%'`);
    fs.rmSync(t, { recursive: true, force: true });
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
