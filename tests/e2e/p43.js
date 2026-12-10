// Bessere Stimme (Eleven v4, Dialog, Ausdruck, Probe), Seitenbau mit „Gleich dazu erstellen“ (Lernkarten, Übungen, Hörfassung, Podcast), Monatsbericht
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const ELOG = __dirname + '/eleven.log';
const DLOG = __dirname + '/mock-dazu.log';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const eleven = () => (fs.existsSync(ELOG) ? fs.readFileSync(ELOG, 'utf8').trim().split('\n').filter(Boolean).map((z) => JSON.parse(z)) : []);
async function neu(b) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const THEMA = 'mathematik/lineare-funktionen';

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from podcast where thema_id='${THEMA}'; delete from ki_auftrag where thema_id='${THEMA}'; delete from ki_nutzung where zweck like 'hoerfassung%'`);
  for (const f of [ELOG, DLOG]) try { fs.unlinkSync(f); } catch {}
  const vorherSeiten = sql(`select coalesce(max(id),0) from stoff_seite`);
  const vorherKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Admin: Modell v4, Ausdruck, Probe');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/ki');
    const f = a.locator('#podcasts form');
    const modelle = await f.locator('#t-modell option').allInnerTexts();
    pruef(modelle[0].includes('v4') && modelle.some((m) => m.includes('v3')), `Modelle: v4 zuerst, v3 dabei (${modelle.length})`);
    pruef((await f.locator('#t-ausdruck option').count()) === 3, 'Ausdruck: lebendig / natürlich / ruhig');
    await f.locator('#t-key').fill('sk_test0123456789abcdef0123456789abcdef');
    await f.getByRole('button', { name: 'Stimmen laden' }).click();
    await f.getByText('3 Stimmen gefunden').waitFor({ timeout: 8000 });
    await f.locator('#t-a').selectOption('stimmeLehrerin01');
    await f.locator('#t-b').selectOption('stimmeSchueler02');
    await f.locator('#t-modell').selectOption('eleven_v4');
    await f.locator('#t-ausdruck').selectOption('lebendig');
    await f.locator('#t-preis').fill('0.2');
    await f.locator('input[name=aktiv]').check();
    await f.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(1500);
    const konfig = JSON.parse(sql(`select wert from einstellung where schluessel='tts_konfig'`));
    pruef(konfig.modell === 'eleven_v4' && konfig.ausdruck === 'lebendig' && konfig.aktiv, 'v4 + lebendig gespeichert');
    await a.reload();
    pruef((await a.locator('#t-ausdruck').inputValue()) === 'lebendig', 'Ausdruck bleibt nach dem Neuladen');
    await a.getByRole('button', { name: '▶ Probe anhören' }).click();
    await a.locator('audio.stimm-probe').waitFor({ timeout: 10000 });
    const src = await a.locator('audio.stimm-probe').getAttribute('src');
    pruef(src && src.startsWith('data:audio/mpeg;base64,'), 'Probe: Player mit Audio');
    const probe = eleven().filter((e) => e.url.startsWith('/v1/text-to-dialogue')).pop();
    const pb = probe ? JSON.parse(probe.body) : {};
    pruef(pb.model_id === 'eleven_v4' && pb.settings?.stability === 0.3, 'Probe: Dialog-Schnittstelle, v4, Stabilität 0,3 (lebendig)');
    pruef(pb.inputs?.length >= 2 && new Set(pb.inputs.map((x) => x.voice_id)).size === 2 && pb.inputs.some((x) => /\[[a-z ]+\]/.test(x.text)), 'Probe: beide Stimmen, mit Audio-Tags');

    console.log('2 Lehrerin baut eine Seite mit „Gleich dazu erstellen“');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/unterricht/stoff/thema/' + THEMA);
    const form = l.locator('form', { has: l.locator('#ki-vorlage') });
    await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
    const dazu = form.locator('.dazu-wahl');
    pruef(await dazu.isVisible(), 'Abschnitt „Gleich dazu erstellen“');
    const namen = await dazu.locator('label').allInnerTexts();
    pruef(namen.length === 4 && namen.join(' ').includes('Hörfassung') && namen.join(' ').includes('Podcast fürs Thema'), 'vier Möglichkeiten (mit Stimme: Hörfassung, Podcast)');
    pruef(await dazu.locator('input[value=lernkarten]').isChecked() && await dazu.locator('input[value=hoerfassung]').isChecked() && !(await dazu.locator('input[value=uebungen]').isChecked()), 'vorausgewählt: Lernkarten + Hörfassung');
    await l.selectOption('#ki-vorlage', 'lernkarten');
    pruef((await form.locator('.dazu-wahl').count()) === 0, 'bei „Lernkarten“ kein Zusatz-Abschnitt');
    await l.selectOption('#ki-vorlage', 'stoff');
    // ein Material mit Text (die Mitschrift als Word-Datei) – damit es etwas zum Zwischenspeichern gibt
    await form.locator('.material-wahl label', { hasText: 'mitschrift' }).first().locator('input').check();
    await dazu.locator('input[value=uebungen]').check();
    await dazu.locator('input[value=podcast]').check();
    const cacheLog = __dirname + '/mock-cache.log';
    const cacheVorher = fs.existsSync(cacheLog) ? fs.readFileSync(cacheLog, 'utf8').split('\n').filter(Boolean).length : 0;
    await form.getByRole('button', { name: '✨ Seite bauen lassen' }).click();
    await form.locator('.meldung').waitFor({ timeout: 8000 });
    const msg = await form.locator('.meldung').innerText();
    pruef(msg.includes('Lernkarten, Übungen, Hörfassung, Podcast'), `Meldung nennt alles: „${msg.slice(0, 90)}…“`);
    pruef(sql(`select count(*) from ki_auftrag where thema_id='${THEMA}'`) === '3', 'drei Aufträge angelegt (Seite, Lernkarten, Übungen)');

    // warten, bis Seiten, Hörfassung und Podcast fertig sind
    let fertig = false;
    for (let i = 0; i < 90 && !fertig; i++) {
      await l.waitForTimeout(1000);
      fertig = sql(`select count(*) from podcast where thema_id='${THEMA}' and status in ('fertig','fehler')`) === '2';
    }
    const auftraege = sql(`select vorlage||':'||status||':'||coalesce(seite_id,0) from ki_auftrag where thema_id='${THEMA}' order by id`).split('\n');
    pruef(auftraege.length === 3 && auftraege.every((z) => z.includes(':uebernommen:')), `alle Aufträge fertig (${auftraege.join(', ')})`);
    pruef(fs.existsSync(DLOG) && fs.readFileSync(DLOG, 'utf8').includes('P43 Lernkarten') && fs.readFileSync(DLOG, 'utf8').includes('P43 Übungen'), 'Lernkarten und Übungen mit Bezug zur neuen Seite gebaut');
    // Zwischenspeicher: alle drei Aufträge markieren das Ende des gemeinsamen Materials (1 Stunde); danach kommt,
    // was sich ändert (andere Seiten im Thema, Auftrag)
    const bau = fs.readFileSync(cacheLog, 'utf8').split('\n').filter(Boolean).slice(cacheVorher).map(JSON.parse).filter((z) => z.anfang.startsWith('Fach:'));
    pruef(bau.length === 3 && bau.every((z) => z.cache.length === 1 && z.cache[0].ttl === '1h' && z.cache[0].i === bau[0].cache[0].i && z.cache[0].nachher.at(-1).startsWith('Auftrag:')), `Material zwischengespeichert, gleiche Stelle bei allen drei (${JSON.stringify(bau.map((z) => z.cache))})`.slice(0, 300));
    pruef(bau.slice(1).some((z) => z.cache[0].nachher.some((t) => t.startsWith('Andere Seiten'))), 'andere Seiten im Thema stehen hinter dem Zwischenspeicher');
    const hauptId = auftraege[0].split(':')[2];
    pruef(sql(`select string_agg(titel, '|' order by id) from stoff_seite where id > ${vorherSeiten}`) === 'Lineare Funktionen|P43 Lernkarten|P43 Übungen', 'drei neue Seiten (Entwürfe)');
    pruef(sql(`select bool_and(not sichtbar) from stoff_seite where id > ${vorherSeiten}`) === 't', 'alle noch nicht sichtbar');

    const hoer = sql(`select status||'|'||seite_id||'|'||titel||'|'||coalesce(fehler,'') from podcast where thema_id='${THEMA}' and seite_id > 0`);
    pruef(hoer.startsWith(`fertig|${hauptId}|P43 Hörfassung`), `Hörfassung der neuen Seite fertig (${hoer.slice(0, 80)})`);
    const skript = JSON.parse(sql(`select skript from podcast where thema_id='${THEMA}' and seite_id > 0`));
    pruef(skript.length === 4 && skript.every((z) => z.sprecher === 'A'), 'Hörfassung: nur eine Stimme (A), auch wenn die KI B schreibt');
    pruef(skript.every((z) => !/\[[a-z ]+\]/.test(z.text)), 'Audio-Tags nicht im Mitlese-Text');
    pruef(skript.every((z, i) => i === 0 || z.start > skript[i - 1].start), 'Zeitmarken aufsteigend (aus den Dialog-Abschnitten)');
    const hoerAnfragen = eleven().filter((e) => e.url.startsWith('/v1/text-to-dialogue') && JSON.parse(e.body).inputs.some((x) => x.text.includes('P43')));
    const hb = hoerAnfragen.length ? JSON.parse(hoerAnfragen[0].body) : { inputs: [] };
    pruef(hoerAnfragen.length >= 1 && hb.inputs.every((x) => x.voice_id === 'stimmeLehrerin01'), 'an ElevenLabs: nur die Stimme A');
    pruef(hb.inputs.some((x) => x.text.includes('[warmly]')), 'Audio-Tags werden mitgesprochen (v4)');
    const hoerMat = fs.existsSync(__dirname + '/mock-hoer.json') ? JSON.parse(fs.readFileSync(__dirname + '/mock-hoer.json', 'utf8')).texte : '';
    pruef(hoerMat.includes('<seite') && hoerMat.includes('Lineare Funktionen') && hoerMat.includes('Audio-Tags'), 'Skript-Auftrag: Seiteninhalt markiert, Tag-Regel bei v4');
    pruef(sql(`select count(*) from ki_nutzung where zweck in ('hoerfassung_skript','hoerfassung_stimme')`) === '2', 'Kosten als „Hörfassung“ verbucht');

    const pod = sql(`select status||'|'||coalesce(fehler,'') from podcast where thema_id='${THEMA}' and seite_id = 0`);
    pruef(pod.startsWith('fertig'), `Podcast fürs Thema fertig (${pod.slice(0, 60)})`);
    const podSkript = JSON.parse(sql(`select skript from podcast where thema_id='${THEMA}' and seite_id = 0`));
    pruef(new Set(podSkript.map((z) => z.sprecher)).size === 2, 'Podcast: zwei Sprecher');
    const dialog = eleven().filter((e) => e.url.startsWith('/v1/text-to-dialogue'));
    pruef(dialog.every((e) => JSON.parse(e.body).inputs.reduce((s, x) => s + x.text.length, 0) <= 2000), 'jede Dialog-Anfrage höchstens 2000 Zeichen');
    pruef(eleven().filter((e) => e.url.startsWith('/v1/text-to-speech')).length === 0, 'v4: keine Einzel-Anfragen pro Zeile');

    console.log('3 Hörfassung auf der Seite');
    const slug = sql(`select slug from stoff_seite where id=${hauptId}`);
    await l.goto(`${B}/unterricht/stoff/seite/${hauptId}`);
    const p = l.locator('.podcast');
    pruef((await p.count()) === 1 && (await p.innerText()).includes('P43 Hörfassung'), 'Lehrerin: Hörfassung im Editor (vor der Freigabe)');
    pruef((await p.locator('.podcast-kapitel li').count()) === 3, 'drei Kapitel');
    const pid = sql(`select id from podcast where thema_id='${THEMA}' and seite_id=${hauptId}`);
    const r = await l.request.get(`${B}/api/podcast/${pid}`);
    pruef(r.status() === 200 && r.headers()['content-type'].includes('audio/mpeg'), 'MP3 wird ausgeliefert');
    await p.getByRole('button', { name: 'Mitlesen' }).click();
    const mit = await p.locator('.podcast-text').innerText();
    pruef(!mit.includes('Lehrerin:') && mit.includes('P43 Frage zum Nachdenken'), 'Mitlesen ohne Sprechernamen');
    await l.goto(`${B}/unterricht/stoff/seite/${Number(hauptId) + 1}`);
    pruef((await l.locator('.podcast-leer').innerText()).includes('Hörfassung'), 'andere Seite: „Hörfassung erstellen“ angeboten');

    const s = await login(b, 'schueler.a', 'schueler.apass1');
    const r2 = await s.request.get(`${B}/api/podcast/${pid}`);
    pruef(r2.status() === 404, 'Schülerin: Hörfassung eines Entwurfs nicht abrufbar');
    sql(`update stoff_seite set sichtbar=true where id=${hauptId}`);
    await s.goto(`${B}/${THEMA}/${slug}`);
    const sp = s.locator('.podcast');
    pruef((await sp.count()) === 1 && (await sp.locator('audio').count()) === 1, 'Schülerin: nach Freigabe hörbar');
    pruef((await sp.getByRole('button', { name: /erstellen|neu/i }).count()) === 0, 'Schülerin: kein Knopf zum Erstellen/Neu machen');
    pruef((await s.request.get(`${B}/api/podcast/${pid}`)).status() === 200, 'Schülerin: MP3 abrufbar');
    fehler.push(...s.__fehler, ...l.__fehler);

    console.log('4 Monatsbericht');
    await a.goto(B + '/admin/email');
    const mb = a.locator('#monatsbericht');
    pruef((await mb.innerText()).includes('chef@prepped.at'), 'Abschnitt „Monatsbericht“ mit Empfänger');
    const vorMails = sql(`select count(*) from mail_ausgang where art='admin:monatsbericht'`);
    await mb.getByRole('button', { name: 'Letzten Monat jetzt schicken' }).click();
    await mb.locator('.meldung').waitFor({ timeout: 10000 });
    pruef((await mb.locator('.meldung').innerText()).includes('Monatsbericht'), `Meldung: ${await mb.locator('.meldung').innerText()}`);
    pruef(Number(sql(`select count(*) from mail_ausgang where art='admin:monatsbericht'`)) === Number(vorMails) + 1, 'Mail eingereiht');
    const betreff = sql(`select betreff from mail_ausgang where art='admin:monatsbericht' order by id desc limit 1`);
    pruef(/Monatsbericht (Oktober|November|Dezember|Jänner|Januar)/.test(betreff), `Betreff: ${betreff}`);
    await mb.locator('input[name=an]').uncheck();
    await a.waitForTimeout(1800);
    pruef(sql(`select wert from einstellung where schluessel='monatsbericht_aktiv'`) === 'nein', 'abschalten speichert sofort');
    await mb.locator('input[name=an]').check();
    await a.waitForTimeout(1800);
    pruef(sql(`select wert from einstellung where schluessel='monatsbericht_aktiv'`) === 'ja', 'wieder an');
    fehler.push(...a.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    // aufräumen: neue Seiten, Hörfassung, Podcast, und die Kosten (sonst ist das Budget der Lehrerin in späteren Läufen aufgebraucht)
    sql(`delete from ki_nutzung where id > ${vorherKosten}`);
    sql(`delete from podcast where thema_id='${THEMA}'; delete from ki_auftrag where thema_id='${THEMA}'; delete from stoff_seite where id > ${vorherSeiten} and thema_id='${THEMA}'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
