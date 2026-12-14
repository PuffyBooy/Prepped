// Etappe 3c · Tester & Schalter, Beta-Abzeichen, Feedback-Knopf und Feedback-Postfach
// (lib/schalter.ts, lib/feedback.ts, app/admin/tester, app/admin/feedback, components/FeedbackKnopf.tsx,
// components/BetaAbzeichen.tsx, app/api/feedback, app/api/admin/feedback/[id]/bild):
// - Schalter „Feedback-Knopf“ auf „Nur Tester“: schueler.a (kein Tester) sieht keinen Knopf, kein Beta-Abzeichen;
//   Server lehnt POST /api/feedback ab (403)
// - Admin nimmt schueler.a über /admin/tester (Personensuche) in die Tester-Gruppe → Protokoll mit ziel_id;
//   schueler.a sieht „Beta“ neben dem Namen (Tooltip) und den Knopf; schickt Feedback mit Bild (tafelbild.png)
//   auf /uebungen?x=1 → „Danke! Dein Feedback ist angekommen.“; gespeichert mit Seite /uebungen (ohne Abfrage),
//   Funktion uebungen, Gerät „Computer · Chrome … · 1300 px“; falsches Bild (umbenannt) wird abgelehnt
// - Admin: Zähler am Tab „Feedback“, /admin/feedback zeigt Person, Seite, Gerät, Bild (nur Admin: Schüler bekommt 403),
//   Filter Funktion; Status „In Arbeit“; Antwort → Status erledigt, Mail an a@x.at im Test-SMTP-Log,
//   schueler.a sieht die Antwort im Postfach
// - Schalter auf „Alle“: schueler.c (kein Tester) sieht den Knopf; Schalter auf „Aus“: niemand (auch schueler.a nicht)
// - Protokoll: Einträge „schalter“ und „feedback“
// Am Ende: tester=false, funktion_schalter-Zeile wieder auf „tester“ (wie in den Grunddaten), Feedback (P84%) gelöscht.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map((m) => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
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
const BILD = path.join(__dirname, 'dateien', 'tafelbild.png');

function aufraeumen() {
  // mind14 = true wie in den Grunddaten (ohne Antwort käme nach dem Anmelden das Fenster „Bist du mindestens 14?“)
  sql(`update "user" set tester = false, mind14 = true where username in ('schueler.a', 'schueler.c')`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('feedback_knopf', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  sql(`delete from feedback where text like 'P84%'`);
}

/** Stufe des Schalters „Feedback-Knopf“ über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“
  for (const aktion of ['wieder', 'test']) {
    const k = admin.locator(`#schalter-fertig tr[data-schalter="feedback_knopf"] [data-aktion="${aktion}"]`);
    if (!(await k.count())) continue;
    await k.locator('button').first().click();
    await k.locator('button[data-bestaetigen]').click();
    await k.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator('select[name="stufe-feedback_knopf"]');
  if ((await sel.inputValue()) === wert) {
    // gleiche Stufe nochmal speichern geht über einen Umweg (sonst kein „change“)
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator('select[name="stufe-feedback_knopf"]').selectOption(wert);
  await admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const start = sql(`select now()`);
  const sa = uid('schueler.a');
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Schalter „Nur Tester“: Schüler ohne Tester-Rolle sieht keinen Knopf');
    const admin = await login(b, 'admin', 'testtest1234');
    await stufe(admin, 'tester');
    pruef(sql(`select stufe from funktion_schalter where schluessel = 'feedback_knopf'`) === 'tester', 'gespeichert: Stufe tester');
    pruef(await warte(async () => (await admin.locator('tr[data-schalter="feedback_knopf"]').innerText()).includes('admin')), 'Tabelle: zuletzt geändert von admin');
    pruef(await admin.locator('.feedback-knopf').isVisible(), 'Admin sieht den Knopf (Stufe „Nur Tester“)');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    await a.goto(B + '/uebungen');
    pruef((await a.locator('.feedback-knopf').count()) === 0, 'schueler.a (kein Tester): kein Feedback-Knopf');
    pruef((await a.locator('.kopf .beta-abzeichen').count()) === 0, 'schueler.a: kein Beta-Abzeichen');
    let r = await a.request.post(B + '/api/feedback', { multipart: { text: 'P84 am Knopf vorbei', seite: '/uebungen' } });
    pruef(r.status() === 403, 'Server: Feedback ohne Freigabe → 403 (' + r.status() + ')');

    console.log('2 Admin macht schueler.a zum Tester');
    await admin.goto(B + '/admin/tester');
    const suche = admin.locator('#tester input[type=search]');
    await suche.fill('schueler.a');
    const treffer = admin.locator('#tester .nutzer-treffer li[role=option]', { hasText: 'schueler.a' }).first();
    await treffer.waitFor({ timeout: 10000 });
    await treffer.click();
    await admin.locator('.tester-liste li[data-tester="schueler.a"]').waitFor({ timeout: 10000 });
    pruef(sql(`select tester from "user" where id = '${sa}'`) === 't', 'schueler.a ist Tester (Datenbank)');
    pruef(sql(`select count(*) from protokoll where bereich = 'schalter' and ziel_id = '${sa}' and zeit >= '${start}'`) === '1', 'Protokoll: Tester-Eintrag mit ziel_id');
    await admin.goto(B + '/admin/nutzer?q=' + encodeURIComponent('schueler.a'));
    const zeileA = admin.locator('tr', { hasText: 'schueler.a' }).first();
    pruef((await zeileA.locator('.beta-abzeichen').count()) === 1, 'Alle Personen: Beta-Abzeichen bei schueler.a');
    pruef((await zeileA.locator('button[aria-pressed="true"]', { hasText: 'Tester' }).count()) === 1, 'Alle Personen: Knopf „Tester“ ist an');

    console.log('3 schueler.a: Beta-Abzeichen und Feedback mit Bild');
    // Bild anhängen nur mit „mindestens 14“ (Kinderschutz) – vorher prüfen, dass es mit „unter 14“ fehlt
    sql(`update "user" set mind14 = false where id = '${sa}'`);
    await a.reload();
    await a.locator('.feedback-knopf').click();
    pruef((await a.locator('.feedback-fenster input[type=file]').count()) === 0, 'ohne „mindestens 14“: kein Bild anhängen');
    await a.keyboard.press('Escape');
    sql(`update "user" set mind14 = true where id = '${sa}'`);
    await a.reload();
    await a.goto(B + '/uebungen?x=1');
    const beta = a.locator('.kopf .beta-abzeichen').first();
    pruef(await beta.isVisible(), 'Beta-Abzeichen in der Kopfzeile');
    pruef((await beta.getAttribute('title')) === 'Du bist Tester: Du siehst neue Funktionen zuerst.', 'Tooltip „Du bist Tester: …“');
    const knopf = a.locator('.feedback-knopf');
    pruef(await knopf.isVisible(), 'Feedback-Knopf sichtbar');
    await knopf.click();
    const fenster = a.locator('.feedback-fenster');
    pruef(await fenster.isVisible(), 'Formular geht auf');
    // umbenannte Datei (Text als .png) lehnt der Server ab
    await fenster.locator('textarea').fill('P84 falsches Bild');
    await fenster.locator('input[type=file]').setInputFiles({ name: 'falsch.png', mimeType: 'image/png', buffer: Buffer.from('<html>kein Bild</html>') });
    await fenster.locator('button[type=submit]').click();
    await fenster.locator('.meldung.fehler').waitFor({ timeout: 10000 });
    pruef((await fenster.locator('.meldung.fehler').innerText()).includes('passt nicht'), 'umbenannte Datei abgelehnt');
    pruef(sql(`select count(*) from feedback where text = 'P84 falsches Bild'`) === '0', 'nichts gespeichert');
    // Etappe 6.3: Art wählen (Idee / Fehler / Lob) – steht vorne im Text
    await fenster.locator('[role=radio][data-art="fehler"]').click();
    await fenster.locator('textarea').fill('P84 Beim Speichern passiert nichts.');
    await fenster.locator('input[type=file]').setInputFiles(BILD);
    await fenster.locator('button[type=submit]').click();
    await fenster.getByText('Danke! Dein Feedback ist angekommen.').waitFor({ timeout: 10000 });
    pruef(true, '„Danke! Dein Feedback ist angekommen.“');
    const [fid, seite, funktion, geraet, bild, status] = sql(`select id, seite, funktion, geraet, bild, status from feedback where text = '[Fehler] P84 Beim Speichern passiert nichts.' and user_id = '${sa}'`).split('|');
    pruef(!!fid, 'Feedback gespeichert');
    pruef(seite === '/uebungen', 'Seite ohne Abfrage: /uebungen (' + seite + ')');
    pruef(funktion === 'uebungen', 'Funktion: uebungen');
    pruef(/^Computer · Chrome/.test(geraet) && geraet.includes('1300 px'), 'Gerät: Computer · Chrome … · 1300 px (' + geraet + ')');
    pruef(/^[0-9a-f-]{36}\.png$/.test(bild || ''), 'Bild abgelegt (' + bild + ')');
    pruef(status === 'neu', 'Status neu');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'feedback' and ziel_id = '${sa}' and zeit >= '${start}'`)) >= 1, 'Protokoll: Feedback eingegangen');
    r = await a.request.get(`${B}/api/admin/feedback/${fid}/bild`);
    pruef(r.status() === 403, 'Bild: Schüler bekommt 403');

    console.log('4 Admin: Postfach → Feedback');
    const neu = sql(`select count(*) from feedback where status = 'neu'`);
    await admin.goto(B + '/admin/feedback');
    pruef((await admin.locator('.admin-tabs a[href="/admin/feedback"] .admin-zahl').innerText()).trim() === neu, `Zähler am Tab „Feedback“: ${neu}`);
    pruef((await admin.locator('[data-status="neu"] [data-zahl]').innerText()).trim() === neu, 'Filter „Neu“ mit Zahl');
    const eintrag = admin.locator(`[data-feedback="${fid}"]`);
    pruef(await eintrag.isVisible(), 'Feedback in der Liste');
    const et = await eintrag.innerText();
    pruef(et.includes('[Fehler] P84 Beim Speichern passiert nichts.') && et.includes('/uebungen') && et.includes('1300 px') && et.includes('Übungen'), 'Zeile: Text, Seite, Gerät, Funktion');
    pruef((await eintrag.locator('[data-feld="person"]').getAttribute('href')).startsWith('/admin/nutzer/'), 'Person verlinkt (Personenkarte)');
    const img = eintrag.locator('.feedback-bild img');
    pruef(await img.isVisible(), 'Bild-Vorschau sichtbar');
    await img.scrollIntoViewIfNeeded();
    pruef(await warte(() => img.evaluate((el) => el.complete && el.naturalWidth > 0)), 'Bild geladen (nur für den Admin)');
    r = await admin.request.get(`${B}/api/admin/feedback/${fid}/bild`);
    pruef(r.status() === 200 && r.headers()['content-type'] === 'image/png', 'Bild-Route: 200 image/png für den Admin');
    await admin.locator('[data-funktion="uebungen"]').click();
    await admin.waitForURL((u) => u.searchParams.get('funktion') === 'uebungen');
    pruef(await admin.locator(`[data-feedback="${fid}"]`).isVisible(), 'Filter Funktion „Übungen“ zeigt es');
    // Status „In Arbeit“
    await admin.locator(`[data-feedback="${fid}"] select[aria-label="Status"]`).selectOption('arbeit');
    pruef(await warte(() => sql(`select status from feedback where id = ${fid}`) === 'arbeit'), 'Status „In Arbeit“ gespeichert');
    // Antworten
    await admin.goto(B + '/admin/feedback?status=alle');
    const vorMails = mails().length;
    const e2 = admin.locator(`[data-feedback="${fid}"]`);
    await e2.locator('button', { hasText: 'Antworten' }).click();
    await e2.locator('textarea[name=antwort]').fill('P84 Danke, ist behoben.');
    await e2.locator('button[type=submit]', { hasText: 'Antwort schicken' }).click();
    pruef(await warte(() => sql(`select status from feedback where id = ${fid}`) === 'erledigt'), 'nach der Antwort: Status erledigt');
    pruef(sql(`select antwort from feedback where id = ${fid}`) === 'P84 Danke, ist behoben.', 'Antwort gespeichert');
    pruef(await warte(() => mails().slice(vorMails).some((m) => (m.to || '').includes('a@x.at') && /Wir haben dein Feedback gelesen/.test(m.msg) && m.msg.includes('P84 Danke, ist behoben.')), 20000), 'Mail an a@x.at mit der Antwort');
    pruef(sql(`select count(*) from protokoll where bereich = 'feedback' and text like 'Feedback #${fid} beantwortet%' and ziel_id = '${sa}'`) === '1', 'Protokoll: beantwortet (mit ziel_id)');
    await a.goto(B + '/postfach');
    pruef((await a.locator('main').innerText()).includes('Antwort auf dein Feedback') && (await a.locator('main').innerText()).includes('P84 Danke, ist behoben.'), 'Postfach von schueler.a: Antwort sichtbar');

    console.log('5 Schalter „Alle“ und „Aus“');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    await c.goto(B + '/');
    pruef((await c.locator('.feedback-knopf').count()) === 0, 'schueler.c (kein Tester) bei „Nur Tester“: kein Knopf');
    await stufe(admin, 'alle');
    await c.goto(B + '/');
    pruef(await c.locator('.feedback-knopf').isVisible(), '„Alle“: schueler.c sieht den Knopf');
    pruef((await c.locator('.kopf .beta-abzeichen').count()) === 0, 'schueler.c: trotzdem kein Beta-Abzeichen');
    await stufe(admin, 'aus');
    await c.goto(B + '/');
    await a.goto(B + '/');
    pruef((await c.locator('.feedback-knopf').count()) === 0 && (await a.locator('.feedback-knopf').count()) === 0, '„Aus“: weder schueler.c noch Tester schueler.a sieht den Knopf');
    await admin.goto(B + '/admin/tester');
    pruef((await admin.locator('.feedback-knopf').count()) === 0, '„Aus“: auch der Admin nicht');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'schalter' and text like 'Feature-Schalter „Feedback-Knopf“%' and zeit >= '${start}'`)) >= 3, 'Protokoll: Schalter-Änderungen');

    console.log('6 Tester entfernen');
    const zeile = admin.locator('.tester-liste li[data-tester="schueler.a"]');
    await zeile.locator('button', { hasText: 'Entfernen' }).click();
    pruef(await warte(() => sql(`select tester from "user" where id = '${sa}'`) === 'f'), 'schueler.a kein Tester mehr');
    await a.goto(B + '/');
    pruef((await a.locator('.kopf .beta-abzeichen').count()) === 0, 'Beta-Abzeichen weg');
    // Feedback löschen (mit Bild-Datei)
    await admin.goto(B + '/admin/feedback?status=alle');
    await admin.locator(`[data-feedback="${fid}"] button`, { hasText: 'Löschen' }).click();
    pruef(await warte(() => sql(`select count(*) from feedback where id = ${fid}`) === '0'), 'Feedback gelöscht');
    r = await admin.request.get(`${B}/api/admin/feedback/${fid}/bild`);
    pruef(r.status() === 404, 'Bild danach weg (404)');
    // Stufe zurück auf „tester“ wie in den Grunddaten (leert den Zwischenspeicher am Server)
    await stufe(admin, 'tester');

    fehler.push(...a.__fehler, ...c.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from feedback where text like 'P84%'`) === '0' && sql(`select stufe from funktion_schalter where schluessel = 'feedback_knopf'`) === 'tester' && sql(`select count(*) from "user" where tester and username in ('schueler.a', 'schueler.c')`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
