// p101 – Etappe 6.3: Konto → Mitgliedschaft (app/konto/plan, Daten aus lib/plaene.ts) und Feedback-Knopf neu
// (components/FeedbackKnopf.tsx, POST /api/feedback, Admin → Feedback):
// - Menü und alte Links: „Mitgliedschaft“ im Konto-Menü, /konto#plan und /konto/mitgliedschaft führen nach /konto/plan
// - Startphase an (Ende in 200 Tagen, Gründer 3 Monate): „Dein Plan“ an Gratis, Plus „Jetzt gratis“, Duo und
//   Schularbeits-Pass „Preis folgt“ mit „Noch nicht verfügbar“ (deaktiviert), kein Code-Feld, keine Preise; Zeitleiste mit
//   den Tagen und dem Datum aus der Einstellung; alle Plus-Kacheln „aktiv bis …“, Verbrauch heute; „Dein Wunsch“
// - Feature-Schalter Podcast aus → keine Podcast-Kachel
// - Gründer-Plus läuft: „Dein Plan“ an Plus, „läuft ab am …“, Zeitleiste „Tage Plus übrig“
// - Plus über Zuweisung: „Dein Plan“ an Plus, keine Zeitleiste
// - Gratis ohne Startphase: Kacheln „noch nicht freigeschaltet“ mit Schloss, Filter „Aktiv“/„Noch nicht freigeschaltet“
// - Feedback: Knopf unten rechts → Dialog, „Fehler“ wählen, abschicken → steht mit Seite im Admin unter Feedback;
//   „Feedback & Wünsche“ in der Fußzeile und „Dein Wunsch“ öffnen denselben Dialog (Idee); am Handy rund über der Leiste
// Am Ende: Startphase-Einstellung wie vorher, Schalter, Zuweisung und Feedback weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const deutsch = (iso) => { const [j, m, t] = iso.split('-').map(Number); return `${t}.${m}.${j}`; };
const tagPlus = (n) => sql(`select to_char((now() at time zone 'Europe/Vienna')::date + ${n}, 'YYYY-MM-DD')`);
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const startphase = (e) => sql(`insert into einstellung (schluessel, wert) values ('plaene_startphase', '${JSON.stringify(e)}')
  on conflict (schluessel) do update set wert = excluded.wert, aktualisiert_am = now()`);
const warte = async (f, ms = 8000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

async function login(b, n, pw, opt = {}) {
  const c = await b.newContext({ viewport: { width: opt.breite || 1440, height: 900 }, ...(opt.handy ? { isMobile: true, hasTouch: true } : {}) });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}

/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) – wie p84 */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator('select[name="stufe-feedback_knopf"]');
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator('select[name="stufe-feedback_knopf"]').selectOption(wert);
  await admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

let vorher = '';
function aufraeumen() {
  if (vorher) sql(`update einstellung set wert = '${vorher}' where schluessel = 'plaene_startphase'`);
  else sql(`delete from einstellung where schluessel = 'plaene_startphase'`);
  sql(`delete from plan_zuweisung where notiz = 'P101'`);
  sql(`delete from feedback where text like '%P101%'`);
  // feedback_knopf zurück auf „tester“ wie in den Grunddaten (Vorgabe „fertig“); podcast ohne Zeile = Vorgabe „fertig“
  sql(`insert into funktion_schalter (schluessel, stufe) values ('feedback_knopf', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  sql(`delete from funktion_schalter where schluessel = 'podcast'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  vorher = sql(`select wert from einstellung where schluessel = 'plaene_startphase'`);
  sql(`delete from plan_zuweisung where notiz = 'P101'`);
  sql(`delete from feedback where text like '%P101%'`);
  const sc = uid('schueler.c');
  const b = await chromium.launch();
  const fehler = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    await stufe(admin, 'alle');

    console.log('1 Startphase an: Pakete, Zeitleiste, Kacheln');
    const bis = tagPlus(200);
    startphase({ an: true, bis, vorlaufTage: 30, gruenderMonate: 3 });
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    await c.goto(B + '/konto/plan'); await c.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    const seite = c.locator('#plan');
    pruef((await seite.getAttribute('data-zustand')) === 'startphase', 'Zustand Startphase');
    pruef((await c.locator('h1').innerText()).replace(/\s+/g, ' ').includes('Gerade ist alles drin.'), 'Überschrift „Gerade ist alles drin.“');
    pruef((await c.locator('.konto-eyebrow').first().innerText()).toLowerCase().includes('mitgliedschaft'), 'Kopf „Mein Konto · Mitgliedschaft“');
    pruef((await c.locator('.ms-lead').innerText()).includes(`Plus ist bis ${deutsch(bis)} für alle offen`) && (await c.locator('.ms-lead').innerText()).includes('3 Monate Plus'), 'Satz mit Startphase-Ende aus der Einstellung und Gründer-Monaten');
    pruef((await c.locator('[data-paket="gratis"] [data-mein-plan]').count()) === 1 && (await c.locator('[data-mein-plan]').count()) === 1, '„Dein Plan“ an Gratis (und nur dort)');
    pruef((await c.locator('[data-paket="plus"] .ms-stempel').innerText()).toLowerCase().includes('jetzt gratis'), 'Plus: „Jetzt gratis“');
    for (const p of ['duo', 'pass']) {
      const k = c.locator(`[data-paket="${p}"]`);
      pruef((await k.innerText()).includes('Preis folgt') && (await k.locator('button[disabled]', { hasText: 'Noch nicht verfügbar' }).count()) === 1, `${p}: „Preis folgt“, „Noch nicht verfügbar“ deaktiviert`);
    }
    const alles = await seite.innerText();
    pruef(!/€|EUR/.test(alles) && (await c.locator('input[name=code]').count()) === 0 && !/einlös/i.test(alles), 'keine Preise, kein Code-Feld, keine Einlösecodes');
    const zeit = c.locator('[data-zeitleiste]');
    const tage = sql(`select ('${bis}'::date - (now() at time zone 'Europe/Vienna')::date)`);
    pruef((await zeit.locator('.ms-tage').innerText()).startsWith(tage) && (await zeit.innerText()).includes(`bis ${deutsch(bis)}`) && (await zeit.innerText()).includes('Gründer-Plus'), `Zeitleiste: ${tage} Tage, Ende ${deutsch(bis)}, Gründer-Plus`);
    const kacheln = c.locator('.ms-kachel[data-funktion]');
    const n = await kacheln.count();
    pruef(n >= 8 && (await c.locator('.ms-kachel[data-frei="nein"]').count()) === 0, `${n} Plus-Kacheln, alle frei`);
    pruef((await c.locator('.ms-kachel[data-funktion="matura"] [data-etikett]').innerText()).includes(`aktiv bis ${deutsch(bis)}`), 'Etikett „aktiv bis …“');
    pruef(/heute \d+ von \d+/.test(await c.locator('[data-verbrauch="tutor_fragen_tag"]').innerText()), 'Verbrauch Tutor „heute X von Y“');
    pruef((await c.locator('#plan [data-verbrauch]').count()) === 2, 'zwei Zähler (Tutor heute, Stapel im Monat)');
    pruef(await c.locator('[data-wunsch]').isVisible(), 'Kachel „Dein Wunsch“');
    pruef((await c.locator('.ms-grund').innerText()).includes('Lernseiten und Lernkarten'), 'Grundpaket als Liste');

    console.log('2 Menü und alte Links');
    await c.locator('.kopf [data-menue="konto"] > button').click();
    pruef((await c.locator('.kopf [data-menue="konto"] .menue-liste a[href="/konto/plan"]').innerText()).includes('Mitgliedschaft'), 'Konto ▾: „Mitgliedschaft“');
    await c.keyboard.press('Escape');
    pruef((await c.locator('nav.konto-menue a[data-bereich="plan"]').innerText()).includes('Mitgliedschaft'), 'Konto-Menü links: „Mitgliedschaft“');
    await c.goto(B + '/konto/profil');
    await c.goto(B + '/konto#plan');
    pruef(await c.waitForURL(/\/konto\/plan$/, { timeout: 10000 }).then(() => true, () => false), '/konto#plan → /konto/plan');
    await c.goto(B + '/konto/mitgliedschaft');
    pruef(c.url().endsWith('/konto/plan'), '/konto/mitgliedschaft → /konto/plan');

    console.log('3 Schalter Podcast aus → keine Podcast-Kachel');
    sql(`insert into funktion_schalter (schluessel, stufe) values ('podcast', 'aus') on conflict (schluessel) do update set stufe = 'aus'`);
    await stufe(admin, 'alle'); // leert den Zwischenspeicher der Schalter
    await c.goto(B + '/konto/plan'); await c.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    pruef((await c.locator('.ms-kachel[data-funktion="podcast"]').count()) === 0, 'keine Kachel „Podcasts“');
    sql(`delete from funktion_schalter where schluessel = 'podcast'`);
    await stufe(admin, 'alle');
    await c.goto(B + '/konto/plan'); await c.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    pruef((await c.locator('.ms-kachel[data-funktion="podcast"]').count()) === 1, 'Schalter wieder an: Kachel „Podcasts“ da');

    console.log('4 Gründer-Plus läuft');
    const spBis = tagPlus(-5);
    startphase({ an: true, bis: spBis, vorlaufTage: 30, gruenderMonate: 3 });
    await c.goto(B + '/konto/plan'); await c.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    const gb = sql(`select to_char(('${spBis}'::date + interval '3 months')::date, 'YYYY-MM-DD')`);
    pruef((await seite.getAttribute('data-zustand')) === 'gruender', 'Zustand Gründer-Plus');
    pruef((await c.locator('[data-paket="plus"] [data-mein-plan]').count()) === 1, '„Dein Plan“ an Plus');
    pruef((await c.locator('.ms-lead').innerText()).includes(`läuft ab am ${deutsch(gb)}`), `„Dein Gründer-Plus läuft ab am ${deutsch(gb)}“`);
    pruef((await c.locator('[data-zeitleiste] .ms-tage').innerText()).toLowerCase().includes('tage plus übrig'), 'Zeitleiste „Tage Plus übrig“');
    pruef((await c.locator('.ms-kachel[data-funktion="matura"] [data-etikett]').innerText()).includes(`läuft ab am ${deutsch(gb)}`), 'Etikett „läuft ab am …“');

    console.log('5 Plus über Zuweisung (ohne Startphase)');
    startphase({ an: false, bis: '2026-01-01', vorlaufTage: 30, gruenderMonate: 0 });
    const zbis = tagPlus(90);
    sql(`insert into plan_zuweisung (plan_id, ziel_art, ziel_id, bis, grund, notiz) values ((select id from plan where schluessel = 'plus'), 'person', '${sc}', '${zbis}T12:00:00+01', 'manuell', 'P101')`);
    await c.goto(B + '/konto/plan'); await c.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    pruef((await seite.getAttribute('data-zustand')) === 'plus' && (await c.locator('[data-paket="plus"] [data-mein-plan]').count()) === 1, '„Dein Plan“ an Plus');
    pruef((await c.locator('h1').innerText()).replace(/\s+/g, ' ').includes('Du hast Plus.'), 'Überschrift „Du hast Plus.“');
    pruef((await c.locator('[data-zeitleiste]').count()) === 0, 'keine Zeitleiste');
    pruef((await c.locator('.ms-kachel[data-frei="nein"]').count()) === 0 && (await c.locator('.ms-kachel[data-funktion="matura"] [data-etikett]').innerText()).includes(deutsch(zbis)), 'alle Kacheln frei, mit Datum');
    sql(`delete from plan_zuweisung where notiz = 'P101'`);

    console.log('6 Gratis ohne Startphase: gesperrte Kacheln, Filter');
    await c.goto(B + '/konto/plan'); await c.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    pruef((await seite.getAttribute('data-zustand')) === 'gratis' && (await c.locator('[data-paket="gratis"] [data-mein-plan]').count()) === 1, '„Dein Plan“ an Gratis');
    pruef((await c.locator('.ms-kachel[data-frei="ja"]').count()) === 0 && (await c.locator('.ms-kachel .ms-sperre').count()) === n, 'alle Plus-Kacheln gesperrt, mit Schloss');
    pruef((await c.locator('.ms-kachel[data-funktion="matura"] [data-etikett]').innerText()).includes('noch nicht freigeschaltet'), 'Etikett „noch nicht freigeschaltet“');
    pruef((await c.locator('[data-zeitleiste]').count()) === 0 && (await c.locator('.ms-hinweis').innerText()).includes('Die Pakete gibt es noch nicht'), 'keine Zeitleiste, Hinweis „Die Pakete gibt es noch nicht.“');
    await c.locator('.ms-reiter [data-filter="aktiv"]').click();
    pruef((await c.locator('.ms-kachel:visible').count()) === 0, 'Filter „Aktiv“: keine Kachel');
    await c.locator('.ms-reiter [data-filter="zu"]').click();
    pruef((await c.locator('.ms-kachel[data-funktion]:visible').count()) === n && !(await c.locator('[data-wunsch]').isVisible()), 'Filter „Noch nicht freigeschaltet“: alle, ohne „Dein Wunsch“');
    await c.locator('.ms-reiter [data-filter="alle"]').click();

    console.log('7 Feedback: Knopf, Dialog, Admin → Feedback');
    const knopf = c.locator('.feedback-knopf');
    pruef(await knopf.isVisible(), 'Knopf „Feedback“ unten rechts');
    await knopf.click();
    const fenster = c.locator('.feedback-fenster[role=dialog]');
    pruef(await fenster.isVisible(), 'Dialog offen');
    pruef((await fenster.locator('[role=radio][aria-checked="true"]').getAttribute('data-art')) === 'idee', 'Vorgabe „Idee“');
    await fenster.locator('[role=radio][data-art="fehler"]').click();
    pruef((await fenster.locator('[role=radio][data-art="fehler"]').getAttribute('aria-checked')) === 'true', '„Fehler“ gewählt');
    await fenster.locator('textarea').fill('P101 Der Filter springt beim zweiten Klick zurück.');
    await fenster.locator('button[type=submit]').click();
    await fenster.getByText('Danke! Dein Feedback ist angekommen.').waitFor({ timeout: 10000 });
    pruef(true, '„Danke! Dein Feedback ist angekommen.“');
    const [fid, seiteF, funktion] = sql(`select id, seite, funktion from feedback where user_id = '${sc}' and text = '[Fehler] P101 Der Filter springt beim zweiten Klick zurück.'`).split('|');
    pruef(!!fid && seiteF === '/konto/plan' && funktion === 'konto', `gespeichert mit Art und Seite (${seiteF}, ${funktion})`);
    await c.keyboard.press('Escape');
    pruef(await warte(async () => (await fenster.count()) === 0), 'Escape schließt den Dialog');
    await admin.goto(B + '/admin/feedback?status=alle');
    const eintrag = admin.locator(`[data-feedback="${fid}"]`);
    pruef((await eintrag.innerText()).includes('[Fehler] P101 Der Filter springt') && (await eintrag.innerText()).includes('/konto/plan'), 'Admin → Feedback: Text mit Art und Seite');

    await c.locator('.fusszeile-feedback').click();
    pruef(await fenster.isVisible(), 'Fußzeile „Feedback & Wünsche“ öffnet den Dialog');
    await c.locator('.feedback-zu').click();
    await c.locator('[data-wunsch] button').click();
    pruef((await fenster.isVisible()) && (await fenster.locator('[role=radio][aria-checked="true"]').getAttribute('data-art')) === 'idee', '„Dein Wunsch“ öffnet den Dialog mit „Idee“');
    await c.locator('.feedback-zu').click();

    console.log('8 Handy: runder Knopf über der Leiste, Blatt');
    const h = await login(b, 'schueler.c', 'schueler.cpass1', { breite: 390, handy: true });
    await h.goto(B + '/konto/plan');
    const kb = await h.locator('.feedback-knopf').boundingBox();
    const leiste = await h.locator('.unten-leiste').boundingBox();
    pruef(kb && leiste && Math.abs(kb.width - kb.height) < 2 && kb.y + kb.height <= leiste.y, `Knopf rund (${kb && Math.round(kb.width)}×${kb && Math.round(kb.height)}) und über der Leiste`);
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'kein Seitwärts-Scrollen');
    await h.locator('.feedback-knopf').click();
    const blatt = await h.locator('.feedback-fenster').boundingBox();
    pruef(blatt && Math.round(blatt.x) === 0 && Math.round(blatt.width) === 390, 'Blatt über die ganze Breite');

    fehler.push(...c.__fehler, ...h.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
    await stufe(admin, 'tester');
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from plan_zuweisung where notiz = 'P101'`) === '0' && sql(`select count(*) from feedback where text like '%P101%'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
