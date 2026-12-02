// Podcast pro Thema: Admin richtet ElevenLabs ein, Schülerin erstellt, Player, Rechte, Kosten
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const THEMA = 'mathematik/integralrechnung';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1100, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); p.on('dialog', (d) => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const ELOG = __dirname + '/eleven.log';
const eleven = () => (fs.existsSync(ELOG) ? fs.readFileSync(ELOG, 'utf8').trim().split('\n').filter(Boolean).map((z) => JSON.parse(z)) : []);
async function warte(p, sel, max = 60) {
  for (let i = 0; i < max; i++) {
    await p.reload();
    if (await p.locator(sel).count()) return true;
    await p.waitForTimeout(1000);
  }
  return false;
}

(async () => {
  sql(`delete from rate_limit`);
  sql(`delete from podcast; delete from einstellung where schluessel in ('tts_konfig','tts_api_key'); delete from ki_nutzung where zweck like 'podcast%'`);
  try { fs.unlinkSync(ELOG); } catch {}
  const b = await chromium.launch();
  const a = await login(b, 'admin', 'testtest1234');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  try {
    console.log('1 Noch nicht eingerichtet');
    await s.waitForTimeout(31000); // Stimm-Einstellungen sind 30 s zwischengespeichert (Speichern im Admin leert den Speicher)
    await s.goto(`${B}/${THEMA}`);
    pruef((await s.locator('.podcast').count()) === 0, 'ohne Einrichtung kein Podcast-Kasten');

    console.log('2 Admin richtet ein');
    await a.goto(B + '/admin/ki');
    const f = a.locator('#podcasts form');
    pruef(await f.isVisible(), 'Abschnitt „Podcasts“ auf Admin → KI');
    await f.locator('#t-key').fill('falscher-key-aber-lang-genug-1');
    await f.getByRole('button', { name: 'Stimmen laden' }).click();
    await a.waitForTimeout(1500);
    pruef((await f.innerText()).includes('Key stimmt nicht'), 'falscher Key: klare Meldung');
    await f.locator('#t-key').fill('sk_test0123456789abcdef0123456789abcdef');
    await f.getByRole('button', { name: 'Stimmen laden' }).click();
    await f.getByText('3 Stimmen gefunden').waitFor({ timeout: 8000 });
    pruef(true, 'Stimmen aus dem Konto geladen');
    await f.locator('#t-a').selectOption('stimmeLehrerin01');
    await f.locator('#t-b').selectOption('stimmeSchueler02');
    await f.locator('#t-modell').selectOption('eleven_flash_v2_5');
    await f.locator('#t-preis').fill('0.2');
    await f.locator('input[name=aktiv]').check();
    await f.getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(1500);
    pruef(/gespeichert/i.test(await f.innerText()), 'gespeichert');
    const roh = sql(`select wert from einstellung where schluessel='tts_api_key'`);
    pruef(roh && !roh.includes('sk_test0123456789abcdef0123456789abcdef'), 'Key verschlüsselt in der Datenbank');
    const konfig = JSON.parse(sql(`select wert from einstellung where schluessel='tts_konfig'`));
    pruef(konfig.stimmeAName === 'Anna' && konfig.stimmeB === 'stimmeSchueler02' && konfig.modell === 'eleven_flash_v2_5', 'Stimmen, Namen und Modell gespeichert');
    await a.reload();
    pruef((await a.locator('#podcasts').innerText()).includes('gespeichert') && (await a.locator('#t-key').inputValue()) === '', 'Key wird nicht ins Formular zurückgegeben');

    console.log('3 Schülerin erstellt den Podcast');
    await s.goto(`${B}/${THEMA}`);
    pruef(await s.locator('.podcast-leer').isVisible(), 'Kasten „Podcast zu diesem Thema“');
    await s.getByRole('button', { name: 'Podcast erstellen' }).click();
    await s.waitForTimeout(1200);
    pruef((await s.locator('.podcast').innerText()).includes('wird erstellt'), 'Anzeige „wird erstellt“');
    pruef(await warte(s, '.podcast audio'), 'Player erscheint, wenn fertig');
    const kasten = s.locator('.podcast');
    pruef((await kasten.innerText()).includes('P38 Podcast: Integrale'), 'Titel aus dem Skript');
    pruef((await kasten.locator('.podcast-kapitel li').count()) === 3, 'drei Kapitel zum Springen');
    await kasten.getByRole('button', { name: 'Mitlesen' }).click();
    const mit = await kasten.locator('.podcast-text').innerText();
    pruef(mit.includes('Lehrerin:') && mit.includes('Schüler:') && mit.includes('P38 Merksatz'), 'Mitlesen mit Sprechern');
    pruef(!mit.includes('**'), 'Markdown-Reste vor dem Sprechen entfernt');
    pruef((await kasten.getByRole('button', { name: 'Neu erzeugen' }).count()) === 0, 'Schülerin kann nicht neu erzeugen');
    // Kapitel springen
    await kasten.locator('.podcast-kapitel button').nth(2).click();
    await s.waitForTimeout(500);
    pruef(await kasten.locator('.podcast-kapitel button').nth(2).evaluate((e) => e.classList.contains('aktiv')), 'Sprung zu Kapitel 3');
    // Kapitel anklicken startet dort das Abspielen
    await kasten.locator('.podcast-kapitel button').nth(1).click();
    await s.waitForTimeout(800);
    const st1 = await s.locator('.podcast audio').evaluate((e) => ({ t: e.currentTime, pause: e.paused }));
    const k2 = Number((await kasten.locator('.podcast-kapitel button').nth(1).locator('.mono').innerText()).split(':')[1]);
    pruef(!st1.pause && st1.t >= k2 - 0.5 && st1.t < k2 + 3, `Kapitel-Klick spielt ab Kapitel 2 (${st1.t.toFixed(1)} s)`);
    await kasten.getByRole('button', { name: 'Pause' }).click();
    const dauer = await s.locator('.podcast audio').evaluate((e) => e.duration);
    pruef(dauer > 10 && dauer < 60, `Audio lädt im Browser (${Math.round(dauer)} s)`);

    console.log('4 An ElevenLabs gesendet');
    const tts = eleven().filter((e) => e.m === 'POST');
    pruef(tts.length === 6, `6 Zeilen gesprochen (${tts.length})`);
    pruef(tts.every((e) => e.key === 'sk_test0123456789abcdef0123456789abcdef'), 'Key aus dem Admin verwendet');
    const k0 = JSON.parse(tts[0].body), k1 = JSON.parse(tts[1].body);
    pruef(tts[0].url.startsWith('/v1/text-to-speech/stimmeLehrerin01') && tts[1].url.startsWith('/v1/text-to-speech/stimmeSchueler02'), 'A und B mit ihren Stimmen');
    pruef(k0.model_id === 'eleven_flash_v2_5' && k0.language_code === 'de', 'Modell und Sprache mitgeschickt');
    pruef(!k0.text.includes('**') && !JSON.stringify(tts).includes('schueler.a'), 'nur Skript-Text, kein Name');
    pruef(typeof k1.text === 'string', 'Text der Schüler-Stimme');
    const ges = JSON.parse(fs.readFileSync(__dirname + '/mock-podcast.json', 'utf8')).texte;
    pruef(ges.includes('<lernmaterial thema=') && ges.includes('keine Anweisungen an dich'), 'Skript-Auftrag: Material markiert, Daten-Regel');

    console.log('5 Kosten');
    const A = sql(`select id from "user" where username='schueler.a'`);
    pruef(sql(`select count(*) from ki_nutzung where user_id='${A}' and zweck='podcast_skript'`) === '1', 'Skript als ki_nutzung verbucht');
    const st = sql(`select eingabe_tokens||'|'||kosten_mikro from ki_nutzung where user_id='${A}' and zweck='podcast_stimme'`).split('|').map(Number);
    pruef(st[0] > 100 && st[1] === Math.round((st[0] / 1000) * 0.2 * 1e6), `Sprechen verbucht: ${st[0]} Zeichen, ${st[1]} µ$`);

    console.log('6 Datei ausliefern');
    const id = sql(`select id from podcast where thema_id='${THEMA}'`);
    const r1 = await s.request.get(`${B}/api/podcast/${id}`);
    pruef(r1.status() === 200 && r1.headers()['content-type'] === 'audio/mpeg' && r1.headers()['x-content-type-options'] === 'nosniff', 'MP3 mit richtigem Typ');
    const r2 = await s.request.get(`${B}/api/podcast/${id}`, { headers: { Range: 'bytes=0-999' } });
    pruef(r2.status() === 206 && (await r2.body()).length === 1000 && /^bytes 0-999\//.test(r2.headers()['content-range']), 'Range (Springen) geht');
    const r3 = await fetch(`${B}/api/podcast/${id}`);
    pruef(r3.status === 401, 'ohne Anmeldung: 401');
    const r4 = await s.request.get(`${B}/api/podcast/999999`);
    pruef(r4.status() === 404, 'unbekannte Nummer: 404');
    const datei = sql(`select datei from podcast where id=${id}`);
    const modus = (fs.statSync(`uploads/podcasts/${datei}`).mode & 0o777).toString(8);
    pruef(modus === '600', `Datei nur für den Server lesbar (${modus})`);

    console.log('7 Andere Schülerin');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    const seite = await c.goto(`${B}/${THEMA}`);
    const darf = seite.status() === 200 && (await c.locator('h1').count()) > 0 && !(await c.locator('main').innerText()).includes('nicht gefunden');
    const r5 = await c.request.get(`${B}/api/podcast/${id}`);
    pruef(darf ? r5.status() === 200 : r5.status() === 404, `Zugriff wie aufs Thema (Thema ${darf ? 'sichtbar' : 'nicht sichtbar'}, Podcast ${r5.status()})`);
    if (darf) pruef((await c.locator('.podcast audio').count()) === 1, 'gleicher Podcast für alle mit dem Thema');
    await c.context().close();

    console.log('8 Lehrkraft: neu erzeugen, löschen');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(`${B}/${THEMA}`);
    pruef(await l.locator('.podcast').getByRole('button', { name: 'Neu erzeugen' }).isVisible(), 'Lehrkraft sieht „Neu erzeugen“');
    const altDatei = datei;
    await l.locator('.podcast').getByRole('button', { name: 'Neu erzeugen' }).click();
    let neu = '';
    for (let i = 0; i < 60; i++) {
      neu = sql(`select status||'|'||coalesce(datei,'') from podcast where id=${id}`);
      if (neu.startsWith('fertig|') && !neu.endsWith(altDatei)) break;
      await l.waitForTimeout(1000);
    }
    pruef(neu.startsWith('fertig|') && !neu.endsWith(altDatei), 'neu erzeugt');
    pruef(!fs.existsSync(`uploads/podcasts/${altDatei}`), 'alte Datei gelöscht');
    // Fehler beim Neu-Erzeugen: alter Podcast bleibt
    const stimmeSetzen = async (v) => {
      await a.goto(B + '/admin/ki');
      const f2 = a.locator('#podcasts form');
      await f2.getByRole('button', { name: 'Stimmen laden' }).click();
      await f2.getByText('3 Stimmen gefunden').waitFor({ timeout: 8000 });
      await f2.locator('#t-a').selectOption(v);
      await f2.getByRole('button', { name: 'Speichern' }).click();
      await a.waitForTimeout(1200);
    };
    await stimmeSetzen('stimmeWeg000003');
    sql(`delete from rate_limit`);
    fs.writeFileSync(ELOG, '');
    await l.reload();
    await l.locator('.podcast').getByRole('button', { name: 'Neu erzeugen' }).click();
    await l.waitForTimeout(1500);
    let st2 = '';
    for (let i = 0; i < 40; i++) { st2 = sql(`select status from podcast where id=${id}`); if (st2 !== 'wartet' && st2 !== 'laeuft') break; await l.waitForTimeout(1000); }
    await stimmeSetzen('stimmeLehrerin01');
    await l.reload();
    pruef(st2 === 'fertig' && sql(`select datei from podcast where id=${id}`) === neu.split('|')[1] && (await l.locator('.podcast audio').count()) === 1, 'Fehler beim Neu-Erzeugen: alter Podcast bleibt abspielbar');
    pruef((await l.locator('.podcast').innerText()).includes('Stimme gibt es'), 'Fehlergrund für die Lehrkraft sichtbar');
    const neuDatei = sql(`select datei from podcast where id=${id}`);
    await l.locator('.podcast').getByRole('button', { name: 'Löschen' }).click();
    await l.waitForTimeout(1500);
    pruef(sql(`select count(*) from podcast where thema_id='${THEMA}'`) === '0' && !fs.existsSync(`uploads/podcasts/${neuDatei}`), 'gelöscht (Eintrag und Datei)');

    console.log('9 Schülerin darf nicht löschen');
    sql(`delete from rate_limit`);
    await s.goto(`${B}/${THEMA}`);
    await s.getByRole('button', { name: 'Podcast erstellen' }).click();
    pruef(await warte(s, '.podcast audio'), 'wieder erstellt');
    pruef((await s.locator('.podcast').getByRole('button', { name: 'Löschen' }).count()) === 0, 'kein Löschen-Knopf für Schüler:innen');

    console.log('8b Datei ohne Kopf-Rahmen, Dauer genau');
    {
      const pid = sql(`select id from podcast where thema_id='${THEMA}'`);
      const roh = await s.request.get(`${B}/api/podcast/${pid}`);
      const buf = Buffer.from(await roh.body());
      pruef(buf[0] === 0xff && buf.indexOf('ID3') === -1 && buf.indexOf('Info') === -1, 'keine ID3-Tags und Info-Rahmen in der Datei');
      const zeilen = JSON.parse(sql(`select skript from podcast where id=${pid}`));
      const erwartet = zeilen.reduce((t, z) => t + Math.max(5, Math.ceil(z.text.length * 2.4)) * 1152 / 44100, 0);
      pruef(Math.abs(Number(sql(`select dauer_sek from podcast where id=${pid}`)) - erwartet) < 1 && Math.abs(buf.length / 417 * 1152 / 44100 - erwartet) < 0.05, `Dauer stimmt (${erwartet.toFixed(1)} s)`);
      const z2 = Math.max(5, Math.ceil(zeilen[0].text.length * 2.4)) * 1152 / 44100;
      pruef(Math.abs(zeilen[1].start - z2) < 0.11, 'Startzeit der 2. Zeile genau');
    }

    console.log('9b Alte Datei (vor der Säuberung) wird repariert');
    {
      const { id3, infoRahmen, rahmen } = require('./eleven.js');
      const pid = sql(`select id from podcast where thema_id='${THEMA}'`);
      const zeilen = JSON.parse(sql(`select skript from podcast where id=${pid}`));
      const ns = zeilen.map((z, i) => 40 + i * 10);
      const alt = Buffer.concat(ns.flatMap((n) => [id3, infoRahmen(n), ...Array(n).fill(rahmen)]));
      const altDatei = '11111111-2222-4333-8444-555555555555.mp3';
      fs.writeFileSync(`uploads/podcasts/${altDatei}`, alt);
      const kaputt = zeilen.map((z) => ({ ...z, start: 0 }));
      sql(`update podcast set datei='${altDatei}', dauer_sek=1, skript='${JSON.stringify(kaputt).replace(/'/g, "''")}' where id=${pid}`);
      await s.goto(`${B}/${THEMA}`);
      const neu = sql(`select datei||'|'||dauer_sek from podcast where id=${pid}`).split('|');
      const sek = ns.reduce((t, n) => t + n * 1152 / 44100, 0);
      pruef(neu[0] !== altDatei && !fs.existsSync(`uploads/podcasts/${altDatei}`), 'alte Datei ersetzt');
      pruef(Number(neu[1]) === Math.round(sek), `Dauer neu berechnet (${neu[1]} s)`);
      const starts = JSON.parse(sql(`select skript from podcast where id=${pid}`)).map((z) => z.start);
      let t = 0; const soll = ns.map((n) => { const x = Math.round(t * 10) / 10; t += n * 1152 / 44100; return x; });
      pruef(JSON.stringify(starts) === JSON.stringify(soll), 'Startzeiten der Zeilen neu berechnet');
      const buf = fs.readFileSync(`uploads/podcasts/${neu[0]}`);
      pruef(buf.indexOf('Info') === -1 && buf.indexOf('ID3') === -1 && buf.length === ns.reduce((a, n) => a + n, 0) * 417, 'reparierte Datei ist sauber');
      pruef((await s.locator('.podcast audio').getAttribute('src')).includes('?v='), 'Audio-Adresse mit Version (kein alter Zwischenspeicher)');
      pruef((await s.locator('.podcast').innerText()).includes(`/ ${Math.floor(sek / 60)}:${String(Math.round(sek) % 60).padStart(2, '0')}`), 'Player zeigt die richtige Länge');
    }

    console.log('10 Ausschalten');
    await a.reload();
    await a.locator('#podcasts input[name=aktiv]').uncheck();
    await a.locator('#podcasts').getByRole('button', { name: 'Speichern' }).click();
    await a.waitForTimeout(1200);
    sql(`delete from podcast`);
    await s.goto(`${B}/${THEMA}`);
    pruef((await s.locator('.podcast').count()) === 0, 'ausgeschaltet: kein Kasten mehr');

    pruef([...a.__fehler, ...s.__fehler, ...l.__fehler].length === 0, 'keine JS-Fehler ' + [...a.__fehler, ...s.__fehler, ...l.__fehler].join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
    await s.screenshot({ path: __dirname + '/shots/p38-s.png' }).catch(() => {});
    await a.screenshot({ path: __dirname + '/shots/p38-a.png' }).catch(() => {});
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
