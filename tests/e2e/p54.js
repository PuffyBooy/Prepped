// Warteschlange (lib/jobs.ts): Jobs in der Datenbank, Wiederholung bei Überlastung, Neustart-fest, Admin → Hintergrund
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1300, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(300); return p; }
const warte = async (f, ms = 40000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
const THEMA = 'mathematik/lineare-funktionen';
const VIDEO = fs.readFileSync(__dirname + '/p50-video.mp4');
// jedes Mal ein eigenes Video (ein paar Bytes anders): dieselbe Datei würde die Mediathek wiederverwenden – samt fertigem Transkript
let nr = 0;
const hoch = (p, name) => p.request.put(`${B}/api/material/hochladen?name=${name}&urheberrecht=1&thema=${THEMA}`, { data: Buffer.concat([VIDEO, Buffer.from(`p54-${process.pid}-${++nr}`)]), headers: { 'content-type': 'application/octet-stream' } });
const jobVon = (mid) => sql(`select id || '|' || status || '|' || versuche from job where art='transkript' and daten->>'id' = '${mid}' order by id desc limit 1`).split('|');

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const vorMaterial = sql(`select coalesce(max(id),0) from material`);
  const vorJob = sql(`select coalesce(max(id),0) from job`);
  const vorSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  try { fs.unlinkSync(__dirname + '/mock-stt-503'); } catch {}
  const b = await chromium.launch();
  const fehler = [];
  try {
    const l = await login(b, 'lehrerin', 'lehrerin1234');

    console.log('1 Video hochladen → Job „transkript“ in der Datenbank');
    const r1 = await (await hoch(l, 'p54-a.mp4')).json();
    const m1 = r1.id;
    pruef(r1.text.includes('Transkript wird im Hintergrund'), 'Meldung: Transkript im Hintergrund');
    pruef(await warte(() => sql(`select transkript_status from material where id=${m1}`) === 'fertig'), 'Transkript fertig');
    const [, st1, v1] = jobVon(m1);
    pruef(st1 === 'fertig' && v1 === '1', `Job fertig nach 1 Versuch (${st1}, ${v1})`);

    console.log('2 ElevenLabs überlastet (503) → später nochmal');
    fs.writeFileSync(__dirname + '/mock-stt-503', '1');
    const m2 = (await (await hoch(l, 'p54-b.mp4')).json()).id;
    pruef(await warte(() => jobVon(m2)[1] === 'wartet' && sql(`select fehler from job where id=${jobVon(m2)[0]}`).includes('503')), 'Job wartet wieder, Fehler 503 vermerkt');
    pruef(sql(`select faellig_am > now() + interval '30 seconds' from job where id=${jobVon(m2)[0]}`) === 't', 'nächster Versuch erst in ~1 Minute');
    pruef(sql(`select transkript_status from material where id=${m2}`) === 'wartet', 'Material zeigt „wartet“ (nicht Fehler)');
    sql(`update job set faellig_am = now() where id=${jobVon(m2)[0]}`);
    pruef(await warte(() => sql(`select transkript_status from material where id=${m2}`) === 'fertig'), 'zweiter Versuch klappt (über den 15-Sekunden-Takt)');
    pruef(jobVon(m2)[1] === 'fertig' && jobVon(m2)[2] === '2', `Job fertig nach 2 Versuchen (${jobVon(m2).join(' ')})`);

    console.log('3 Absturz während der Arbeit → läuft nach Ablauf der Sperre wieder');
    sql(`update material set transkript_status='laeuft', transkript=null where id=${m1}`);
    const j3 = sql(`insert into job (art, daten, schluessel, status, versuche, gesperrt_bis, gestartet_am) values ('transkript', '{"id": ${m1}}', 'transkript:${m1}', 'laeuft', 1, now() - interval '1 minute', now() - interval '5 minutes') returning id`).split('\n')[0];
    pruef(await warte(() => sql(`select status from job where id=${j3}`) === 'fertig', 45000), 'abgestürzter Job wird wieder aufgenommen und fertig');
    pruef(sql(`select versuche from job where id=${j3}`) === '2', 'zählt als 2. Versuch');
    pruef(sql(`select transkript_status from material where id=${m1}`) === 'fertig' && sql(`select length(transkript) > 20 from material where id=${m1}`) === 't', 'Transkript wieder da');

    console.log('4 Zu oft abgestürzt → aufgegeben, Material zeigt Fehler');
    sql(`update material set transkript_status='laeuft' where id=${m1}`);
    const j4 = sql(`insert into job (art, daten, status, versuche, max_versuche, gesperrt_bis) values ('transkript', '{"id": ${m1}}', 'laeuft', 3, 3, now() - interval '1 minute') returning id`).split('\n')[0];
    pruef(await warte(() => sql(`select status from job where id=${j4}`) === 'fehler', 45000), 'Job aufgegeben');
    pruef(sql(`select transkript_status || '|' || coalesce(transkript_fehler,'') from material where id=${m1}`).startsWith('fehler|Abgebrochen'), 'Material: Fehler „Abgebrochen …“');

    console.log('5 Admin → Einstellungen → Hintergrund');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/jobs');
    pruef((await a.locator('.admin-tabs, nav').filter({ hasText: 'Hintergrund' }).count()) > 0, 'Tab „Hintergrund“ im Admin');
    const seite = await a.locator('main').innerText();
    pruef(seite.includes('Video-Transkript') && seite.includes('KI-Seitenbau') && seite.includes('Podcast'), 'Übersicht nach Art');
    const zeile4 = a.locator('tr', { has: a.locator('td.mono', { hasText: new RegExp(`^${j4}$`) }) });
    pruef((await zeile4.innerText()).includes('zu oft versucht'), 'Fehler-Zeile mit Meldung');
    await zeile4.getByRole('button', { name: 'Nochmal' }).click();
    pruef(await warte(() => sql(`select status from job where id=${j4}`) === 'fertig', 45000), '„Nochmal“: Job läuft und wird fertig');
    pruef(sql(`select transkript_status from material where id=${m1}`) === 'fertig', 'Material wieder fertig');
    pruef(sql(`select count(*) from protokoll where text like 'Hintergrund-Job #${j4} nochmal gestartet%'`) === '1', 'im Protokoll vermerkt');

    // wartender Job (erst später fällig) → Abbrechen
    sql(`update material set transkript_status='wartet' where id=${m2}`);
    const j5 = sql(`insert into job (art, daten, schluessel, status, faellig_am) values ('transkript', '{"id": ${m2}}', 'transkript:${m2}', 'wartet', now() + interval '1 hour') returning id`).split('\n')[0];
    await a.reload();
    const zeile5 = a.locator('tr', { has: a.locator('td.mono', { hasText: new RegExp(`^${j5}$`) }) });
    pruef((await zeile5.innerText()).includes('ab '), 'wartender Job zeigt, wann er dran ist');
    await zeile5.getByRole('button', { name: 'Abbrechen' }).click();
    pruef(await warte(() => sql(`select status from job where id=${j5}`) === 'abgebrochen', 10000), '„Abbrechen“: Job abgebrochen');
    pruef(sql(`select transkript_status from material where id=${m2}`) === 'fehler', 'Material zeigt Fehler statt ewig „wartet“');

    console.log('6 Gleiche Arbeit nicht doppelt');
    const s6 = `transkript:p54-doppelt`;
    sql(`insert into job (art, daten, schluessel, status, faellig_am) values ('transkript', '{"id": 0}', '${s6}', 'wartet', now() + interval '1 hour')`);
    try { execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: `insert into job (art, daten, schluessel, status, faellig_am) values ('transkript', '{"id": 0}', '${s6}', 'wartet', now() + interval '1 hour');`, stdio: ['pipe', 'pipe', 'ignore'] }); } catch {}
    pruef(sql(`select count(*) from job where schluessel='${s6}'`) === '1', 'zweiter offener Job mit gleichem Schlüssel wird abgelehnt');
    sql(`update job set status='abgebrochen' where schluessel='${s6}'`);
    sql(`insert into job (art, daten, schluessel, status, faellig_am) values ('transkript', '{"id": 0}', '${s6}', 'abgebrochen', now())`);
    pruef(sql(`select count(*) from job where schluessel='${s6}'`) === '2', 'erledigte zählen nicht');

    console.log('7 KI-Seitenbau läuft über die Warteschlange');
    await l.goto(`${B}/unterricht/stoff/thema/${THEMA}`);
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    await l.locator('#ki-vorlage').selectOption('stoff');
    for (const box of await l.locator('.material-wahl').first().locator('input[name=material]').all()) if (await box.isChecked()) await box.uncheck();
    for (const box of await l.locator('input[name=dazu]').all()) if (await box.isChecked()) await box.uncheck();
    await l.fill('#ki-auftrag', 'P54 eine kurze Seite zu linearen Funktionen.');
    await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
    pruef(await warte(() => sql(`select count(*) from job where id > ${vorJob} and art='ki_seite' and status='fertig'`) === '1', 60000), 'Job „ki_seite“ fertig');
    pruef(sql(`select count(*) from stoff_seite where id > ${vorSeiten}`) === '1', 'Seite gebaut');

    fehler.push(...l.__fehler, ...a.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    try { fs.unlinkSync(__dirname + '/mock-stt-503'); } catch {}
    sql(`delete from ki_auftrag where seite_id in (select id from stoff_seite where id > ${vorSeiten})`);
    sql(`delete from stoff_seite where id > ${vorSeiten}`);
    sql(`delete from job where id > ${vorJob}`);
    for (const d of sql(`select datei from material where id > ${vorMaterial} and datei <> ''`).split('\n').filter(Boolean)) try { fs.unlinkSync(require('path').resolve(__dirname, '../../uploads/material/') + '/' + d); } catch {}
    sql(`delete from material where id > ${vorMaterial}`);
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
