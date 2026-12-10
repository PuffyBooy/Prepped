// Videos & Mitschriften: Video-Grenze im Admin, nginx-Hinweis, Transkription (ElevenLabs), Kosten, Korrektur,
const REPO = require('path').resolve(__dirname, '../..');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
// Seitenbau mit Video-Stellen (erfundene fallen weg), Mitschrift im Prompt, Tutor verweist auf Videostellen
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) { const c = await b.newContext({ viewport: { width: 1200, height: 900 }, ...opt }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); p.on('dialog', (d) => d.accept()); return p; }
async function login(b, n, pw, opt) { const p = await neu(b, opt); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const warte = async (f, ms = 30000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const THEMA = 'mathematik/lineare-funktionen';
const STT = __dirname + '/mock-stt.json';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const L = sql(`select id from "user" where username='lehrerin'`);
  const A = sql(`select id from "user" where username='schueler.a'`);
  sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version=excluded.version`);
  const vorMaterial = sql(`select coalesce(max(id),0) from material`);
  const vorSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const altKonfig = sql(`select wert from einstellung where schluessel='material_konfig'`);
  for (const f of [STT, __dirname + '/mock-stt-fehler', __dirname + '/mock-p50-tutor.json']) try { fs.unlinkSync(f); } catch {}
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Admin: Video-Grenze und nginx-Hinweis');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/material');
    pruef((await a.locator('#m-video-mb').inputValue()) === '500', 'Standard: Videos bis 500 MB');
    pruef((await a.locator('#nginx').innerText()).includes('Kein nginx davor'), 'ohne nginx: keine weitere Grenze');
    pruef((await a.locator('#m-video-mb').getAttribute('max')) === '2000', 'Eingabe: höchstens 2000 MB');
    await a.locator('#m-video-mb').evaluate((e) => e.removeAttribute('max'));
    await a.fill('#m-video-mb', '3000');
    await a.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(800);
    pruef((await a.locator('main').innerText()).includes('Videos: höchstens 2000 MB'), 'mehr als 2000 MB wird abgelehnt');
    await a.fill('#m-video-mb', '50');
    await a.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(800);
    pruef(JSON.parse(sql(`select wert from einstellung where schluessel='material_konfig'`)).videoMaxMb === 50, 'Grenze 50 MB gespeichert');
    const n1 = await neu(b, { extraHTTPHeaders: { 'x-prepped-upload-max': '40' } });
    await n1.goto(B + '/login'); await n1.fill('#benutzername', 'admin'); await n1.click('#mit-passwort'); await n1.fill('#passwort', 'testtest1234'); await n1.click('button[type=submit]'); await n1.waitForURL(B + '/');
    await n1.goto(B + '/admin/material');
    const t1 = await n1.locator('#nginx').innerText();
    pruef(t1.includes('nginx davor erlaubt nur 40 MB') && t1.includes('sudo bash scripts/nginx-upload-groesse.sh 210'), 'nginx zu klein: Hinweis mit Befehl (größte Grenze: Lehrkräfte 200 MB, + 10)');
    const n2 = await neu(b, { extraHTTPHeaders: { 'x-real-ip': '203.0.113.5' } });
    await n2.goto(B + '/login'); await n2.fill('#benutzername', 'admin'); await n2.click('#mit-passwort'); await n2.fill('#passwort', 'testtest1234'); await n2.click('button[type=submit]'); await n2.waitForURL(B + '/');
    await n2.goto(B + '/admin/material');
    pruef((await n2.locator('#nginx').innerText()).includes('Grenze ist unbekannt'), 'ältere nginx-Einrichtung: Grenze unbekannt');
    await n1.context().close(); await n2.context().close();

    console.log('2 Zu großes Video');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const gross = Buffer.alloc(51 * 1024 * 1024);
    const r = await l.request.put(`${B}/api/material/hochladen?name=gross.mp4&urheberrecht=1&thema=${THEMA}`, { data: gross, headers: { 'content-type': 'application/octet-stream' } });
    const rj = await r.json();
    pruef(r.status() === 413 && rj.text.includes('höchstens 50 MB') && rj.text.includes('Material & Videos'), `Server: 413 mit klarer Meldung (${rj.text})`);
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    await l.locator('#material label.haken input[type=checkbox]').first().check();
    fs.writeFileSync(__dirname + '/gross.mp4', gross);
    await l.setInputFiles('#material input[type=file]', __dirname + '/gross.mp4');
    await l.locator('.upload-liste').getByText('Das Video ist zu groß (höchstens 50 MB)').waitFor({ timeout: 10000 });
    pruef(true, 'Browser: Meldung „Das Video ist zu groß (höchstens 50 MB)“ ohne Upload');
    pruef(sql(`select count(*) from material where id > ${vorMaterial}`) === '0', 'nichts gespeichert');
    sql(`update einstellung set wert = jsonb_set(wert::jsonb, '{videoMaxMb}', '500')::text where schluessel='material_konfig'`);
    await new Promise((r) => setTimeout(r, 31000)); // Einstellungen sind 30 s zwischengespeichert

    console.log('3 Video hochladen → Transkript');
    await l.reload();
    pruef((await l.locator('.transkript-hinweis').innerText()).includes('ElevenLabs'), 'Hinweis: Tonspur geht an ElevenLabs');
    await l.locator('#material label.haken input[type=checkbox]').first().check();
    await l.setInputFiles('#material input[type=file]', __dirname + '/p50-video.mp4');
    pruef(await warte(() => sql(`select count(*) from material where id > ${vorMaterial} and dateiname='p50-video.mp4'`) === '1', 15000), 'Video hochgeladen');
    const V = sql(`select id from material where id > ${vorMaterial} and dateiname='p50-video.mp4'`);
    pruef(await warte(() => sql(`select transkript_status from material where id=${V}`) === 'fertig', 30000), 'Transkript fertig (im Hintergrund)');
    const stt = JSON.parse(fs.readFileSync(STT, 'utf8'));
    pruef(stt.model_id === 'scribe_v3' && stt.language_code === 'deu' && stt.timestamps_granularity === 'word', `an ElevenLabs: Modell, Sprache, Zeitmarken (${stt.model_id}, ${stt.language_code})`);
    pruef(stt.typ === 'audio/ogg' && stt.ogg && stt.opus && stt.bytes < fs.statSync(__dirname + '/p50-video.mp4').size, `nur die Tonspur, komprimiert (Opus, ${stt.bytes} Bytes)`);
    const tr = sql(`select transkript from material where id=${V}`);
    pruef(tr.split('\n').length === 4 && tr.startsWith('[0:00] Heute schauen wir uns Integrale an. Zuerst die Stammfunktion.') && tr.includes('\n[0:25] Jetzt rechnen') && tr.includes('\n[0:47] Der Hauptsatz') && tr.includes('\n[1:15] Zum Schluss'), 'Abschnitte von 20–60 s mit Zeitmarken');
    pruef(sql(`select dauer_sek||'|'||transkript_quelle from material where id=${V}`) === '95|auto', 'Länge 95 s, automatisch');
    const kosten = sql(`select kosten_mikro||'|'||eingabe_tokens||'|'||user_id from ki_nutzung where id > ${vorKosten} and zweck='transkript'`);
    pruef(kosten === `5278|95|${L}`, `Kosten gebucht: 95 s × 0,20 $/h = 0,005 $ bei der Lehrkraft (${kosten})`);
    await l.reload();
    const zeile = l.locator('.material-liste li', { hasText: 'p50-video' });
    pruef((await zeile.locator('.transkript-status').innerText()).includes('📝 Transkript fertig'), 'Liste: „📝 Transkript fertig“');

    console.log('4 Ansehen und korrigieren');
    await zeile.getByRole('button', { name: 'Transkript ansehen' }).click();
    const feld = zeile.locator('textarea');
    await feld.waitFor();
    pruef((await feld.inputValue()).includes('[0:47] Der Hauptsatz'), 'Transkript sichtbar');
    await feld.fill((await feld.inputValue()).replace('Zuerst die Stammfunktion.', 'Zuerst die Stammfunktion (P50 korrigiert).'));
    await zeile.getByRole('button', { name: 'Speichern' }).click();
    pruef(await warte(() => sql(`select transkript_quelle from material where id=${V}`) === 'hand'), 'Korrektur gespeichert');
    pruef(sql(`select transkript from material where id=${V}`).includes('(P50 korrigiert)'), 'korrigierter Text');
    await l.reload();
    pruef((await l.locator('.material-liste li', { hasText: 'p50-video' }).locator('.transkript-status').innerText()).includes('(bearbeitet)'), 'Liste: „(bearbeitet)“');

    console.log('5 Video ohne Ton → Fehler mit „Nochmal versuchen“');
    await l.locator('#material label.haken input[type=checkbox]').first().check();
    await l.setInputFiles('#material input[type=file]', __dirname + '/p50-stumm.mp4');
    pruef(await warte(() => sql(`select transkript_status from material where id > ${vorMaterial} and dateiname='p50-stumm.mp4'`) === 'fehler', 30000), 'ohne Tonspur: Fehler');
    pruef(sql(`select transkript_fehler from material where dateiname='p50-stumm.mp4' and id > ${vorMaterial}`) === 'Das Video hat keine Tonspur.', 'verständlicher Grund');
    await l.reload();
    const stumm = l.locator('.material-liste li', { hasText: 'p50-stumm' });
    pruef((await stumm.innerText()).includes('Fehler: Das Video hat keine Tonspur.') && (await stumm.getByRole('button', { name: 'Nochmal versuchen' }).count()) === 1, 'Liste: Fehler mit „Nochmal versuchen“');

    console.log('6 YouTube-Link: Transkript von Hand');
    await l.fill('#material input[name=url]', 'https://www.youtube.com/watch?v=abcDEF12345');
    await l.fill('#material input[name=titel]', 'P50 YouTube');
    await l.locator('#material').getByRole('button', { name: '+ Link' }).click();
    await l.waitForTimeout(1200);
    await l.reload();
    const yt = l.locator('.material-liste li', { hasText: 'P50 YouTube' });
    await yt.getByRole('button', { name: /Transkript einfügen/ }).click();
    await yt.locator('textarea').fill('[0:00] Einleitung\n[1:30] P50 Teil zwei');
    await yt.getByRole('button', { name: 'Speichern' }).click();
    pruef(await warte(() => sql(`select transkript_status||'|'||transkript_quelle from material where titel='P50 YouTube' and id > ${vorMaterial}`) === 'fertig|hand'), 'Link: Transkript eingefügt');

    console.log('7 Mitschrift markieren');
    await l.locator('#material label.haken input[type=checkbox]').first().check();
    await l.setInputFiles('#material input[type=file]', { name: 'p50-mitschrift.txt', mimeType: 'text/plain', buffer: Buffer.from('Mitschrift P50: Hauptsatz – Integral = F(b) − F(a), immer mit Grenzen in eckigen Klammern [F(x)]_a^b.') });
    await warte(() => sql(`select count(*) from material where dateiname='p50-mitschrift.txt' and id > ${vorMaterial}`) === '1', 15000);
    const M = sql(`select id from material where dateiname='p50-mitschrift.txt' and id > ${vorMaterial}`);
    await l.reload();
    const mz = l.locator('.material-liste li', { hasText: 'p50-mitschrift' });
    await mz.getByLabel('✍️ Mitschrift aus dem Unterricht').check();
    await mz.getByLabel('Datum der Mitschrift').waitFor();
    await mz.getByLabel('Datum der Mitschrift').fill('2026-11-12');
    pruef(await warte(() => sql(`select mitschrift||'|'||coalesce(mitschrift_datum::text,'') from material where id=${M}`) === 'true|2026-11-12'), 'Mitschrift mit Datum gespeichert');

    console.log('8 Seitenbau mit Video und Mitschrift');
    await l.reload();
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    await l.locator('#ki-vorlage').selectOption('stoff');
    const wahl = l.locator('.material-wahl').first();
    for (const box of await wahl.locator('input[name=material]').all()) if (await box.isChecked()) await box.uncheck();
    await wahl.locator('label', { hasText: 'p50-video' }).locator('input').check();
    await wahl.locator('label', { hasText: 'p50-mitschrift' }).locator('input').check();
    pruef((await wahl.locator('label', { hasText: 'p50-mitschrift' }).innerText()).includes('Mitschrift – hat Vorrang'), 'Auswahl: Mitschrift markiert');
    pruef((await wahl.locator('label', { hasText: 'p50-stumm' }).locator('input').isDisabled()) && (await wahl.locator('label', { hasText: 'p50-stumm' }).innerText()).includes('noch kein Transkript'), 'Video ohne Transkript nicht wählbar');
    for (const box of await l.locator('input[name=dazu]').all()) if (await box.isChecked()) await box.uncheck();
    await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
    pruef(await warte(() => sql(`select count(*) from stoff_seite where id > ${vorSeiten} and titel like 'P50%'`) === '1', 60000), 'Seite gebaut');
    const letzt = JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8'));
    pruef(letzt.texte.includes(`<video material-id="${V}"`) && letzt.texte.includes('[0:47] Der Hauptsatz') && letzt.texte.includes('(P50 korrigiert)'), 'KI bekommt das (korrigierte) Transkript mit Zeitmarken');
    pruef(letzt.texte.includes('Videos der Lehrkraft:') && letzt.texte.includes('video-stelle'), 'Regel für Video-Stellen im Prompt');
    pruef(letzt.texte.includes('Mitschrift aus dem Unterricht vom 12.11.2026') && letzt.texte.includes('Sie ist die Hauptquelle') && letzt.texte.includes('wie in der Mitschrift vom'), 'Mitschrift-Markierung und Vorrang-Regel im Prompt');
    pruef(letzt.texte.indexOf('Mitschrift P50') < letzt.texte.indexOf(`<video material-id="${V}"`), 'Mitschrift steht vor dem anderen Material');
    const seite = sql(`select id from stoff_seite where id > ${vorSeiten} and titel like 'P50%'`);
    const bloecke = JSON.parse(sql(`select bloecke from stoff_seite where id=${seite}`));
    const stellen = bloecke.filter((x) => x.typ === 'video-stelle');
    pruef(stellen.length === 1 && stellen[0].materialId === Number(V) && stellen[0].start === 47, `nur die gültige Video-Stelle (${JSON.stringify(stellen)})`);
    pruef(!JSON.stringify(bloecke).includes('erfunden') && !JSON.stringify(bloecke).includes('zu spät') && !JSON.stringify(bloecke).includes('keine Zeit'), 'erfundene ID, zu späte und kaputte Zeit fallen weg');
    pruef(sql(`select ergebnis->>'hinweis' from ki_auftrag where seite_id=${seite}`).includes('unleserlich'), 'Hinweis der KI (unleserlich) für die Lehrkraft');

    console.log('9 Schüler:in: Video-Stelle springt zur Sekunde');
    sql(`update stoff_seite set sichtbar=true where id=${seite}`);
    const slug = sql(`select slug from stoff_seite where id=${seite}`);
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(`${B}/mathematik/lineare-funktionen/${slug}`);
    const knopf = s.locator('.bk-video-stelle-knopf').first();
    await knopf.waitFor({ timeout: 10000 });
    pruef((await knopf.innerText()).includes('Im Video „p50-video“ ab 0:47') && (await knopf.innerText()).includes('Hauptsatz'), 'Verweis „📺 Im Video … ab 0:47: Hauptsatz …“');
    await knopf.click();
    const vid = s.locator('.bk-video-stelle video');
    await vid.waitFor();
    pruef((await vid.getAttribute('src')) === `/api/material/${V}#t=47` && (await vid.getAttribute('data-start')) === '47', 'Klick: eingebettetes Video ab Sekunde 47');
    pruef((await s.request.get(`${B}/api/material/${V}`)).status() === 200, 'Schüler:in darf das Video abspielen (auf sichtbarer Seite)');

    console.log('10 Tutor verweist auf die Videostelle');
    await s.goto(B + '/tutor?neu=1');
    await s.fill('.tutor-eingabe textarea', 'P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?');
    await s.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
    const link = s.locator('.tutor-verlauf .blase.assistant a.md-link-intern').last();
    await link.waitFor({ timeout: 15000 });
    const sys = JSON.parse(fs.readFileSync(__dirname + '/mock-p50-tutor.json', 'utf8')).system;
    pruef(sys.includes(`link=\\"/video/${V}\\"`) && sys.includes('[0:47] Der Hauptsatz'), 'Tutor bekommt das Transkript mit Link-Adresse');
    pruef(sys.includes('<mitschrift titel=\\"p50-mitschrift\\" datum=\\"12.11.2026\\">') && sys.includes('Mitschrift P50'), 'Tutor bekommt die Mitschrift');
    pruef((await link.getAttribute('href')) === `/video/${V}?t=47` && (await link.innerText()).includes('ab 0:47'), 'anklickbarer Link zur Videostelle');
    await link.click();
    await s.waitForURL(`${B}/video/${V}?t=47`);
    pruef((await s.locator('main video').getAttribute('data-start')) === '47' && (await s.locator('main h1').innerText()) === 'p50-video', 'Video-Seite spielt ab 0:47');
    const fremd = await neu(b);
    pruef((await fremd.request.get(`${B}/video/${V}?t=1`, { maxRedirects: 0 })).status() !== 200, 'ohne Login kein Video');

    console.log('11 Kosten unter Admin → KI');
    await a.goto(B + '/admin/ki');
    pruef((await a.locator('#transkription').innerText()).includes('1 Video') || (await a.locator('#transkription').innerText()).includes('Videos'), 'Admin → KI: Transkription mit Kosten');
    await a.goto(B + '/admin/system');
    pruef((await a.locator('main').innerText()).includes('Videos transkribieren'), 'Kosten-Übersicht: Zweck „Videos transkribieren“');

    console.log('12 Transkription ausgeschaltet');
    sql(`update einstellung set wert = jsonb_set(wert::jsonb, '{transkript}', 'false')::text where schluessel='material_konfig'`);
    await new Promise((r) => setTimeout(r, 31000));
    // ein anderes Video (ein Byte mehr): dasselbe würde die Mediathek wiederverwenden – samt fertigem Transkript
    const anderes = Buffer.concat([fs.readFileSync(__dirname + '/p50-video.mp4'), Buffer.from([0])]);
    const r2 = await l.request.put(`${B}/api/material/hochladen?name=p50-aus.mp4&urheberrecht=1&thema=${THEMA}`, { data: anderes, headers: { 'content-type': 'application/octet-stream' } });
    pruef(r2.status() === 200 && !(await r2.json()).text.includes('Transkript'), 'Upload ohne Transkription');
    await l.waitForTimeout(1500);
    pruef(sql(`select transkript_status from material where dateiname='p50-aus.mp4' and id > ${vorMaterial}`) === '', 'kein Transkript gestartet');

    fehler.push(...a.__fehler, ...l.__fehler, ...s.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from ki_auftrag where seite_id in (select id from stoff_seite where id > ${vorSeiten})`);
    sql(`delete from stoff_seite where id > ${vorSeiten}`);
    for (const d of sql(`select datei from material where id > ${vorMaterial} and datei <> ''`).split('\n').filter(Boolean)) try { fs.unlinkSync(REPO + '/uploads/material/' + d); } catch {}
    sql(`delete from material where id > ${vorMaterial}`);
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    if (altKonfig) sql(`update einstellung set wert='${altKonfig.replace(/'/g, "''")}' where schluessel='material_konfig'`);
    else sql(`delete from einstellung where schluessel='material_konfig'`);
    sql(`delete from tutor_frage where user_id='${A}' and erstellt_am > now() - interval '10 minutes'`);
    await b.close();
    // Material-Einstellungen sind am Server 5 s zwischengespeichert (lib/material-einstellungen.ts): abwarten, damit der
    // nächste Test nicht noch „Transkript aus“ sieht (p54 direkt danach war sonst rot)
    await new Promise((r) => setTimeout(r, 6000));
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
