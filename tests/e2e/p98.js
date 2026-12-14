// Feature-Schalter: dauerhaft freigeben, zurück in den Test, Notfall abschalten, Verlauf
// (lib/schalter.ts Stufe „fertig“, app/admin/tester: page.tsx, FreigabeKnopf.tsx, verlauf.ts, aktionen.ts;
// components/SchalterBeta.tsx, app/konto/LernenZeigen.tsx):
// - Admin-Seite: Überblick mit Zahlen pro Stufe, Bereiche „Im Test“ (#schalter-test) und „Dauerhaft freigegeben“
//   (#schalter-fertig); im Auswahlfeld gibt es kein „fertig“
// - „Wer lernt was“ auf „Alle“: schueler.c (kein Tester) sieht im Konto „Was ich lerne“ mit „Beta“
// - „Dauerhaft freigeben“ mit Rückfrage am Knopf („Abbrechen“ ändert nichts) → Zeile wandert nach „Dauerhaft
//   freigegeben“, Stufe fertig, Zahl „Dauerhaft für alle“ +1; schueler.c sieht die Funktion OHNE „Beta“
// - Verlauf (aufklappbar) zeigt die Änderungen mit „admin“; Protokoll mit ziel_id = Schlüssel
// - „Zurück in den Test“ → wieder unter „Im Test“, Stufe tester, schueler.c sieht nichts mehr
// - nochmal freigeben, dann „Notfall: abschalten“ → bleibt rot als „Abgeschaltet“ bei den fertigen, Stufe aus,
//   Protokoll als Warnung; „Wieder einschalten“ → wieder fertig
// Am Ende: Stufe zurück auf „Nur Tester“ (leert den Zwischenspeicher am Server), wie in den Grunddaten (Vorgabe ist „fertig“).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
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

const K = 'wer_lernt_was';
const TEST = `#schalter-test tr[data-schalter="${K}"]`;
const FERTIG = `#schalter-fertig tr[data-schalter="${K}"]`;
const stufeDb = () => sql(`select stufe from funktion_schalter where schluessel = '${K}'`);
const protokoll = (muster, start, extra = '') => Number(sql(`select count(*) from protokoll where bereich = 'schalter' and ziel_id = '${K}' and text like '${muster}' and zeit >= '${start}'${extra}`));

function aufraeumen() {
  sql(`update "user" set tester = false where username = 'schueler.c'`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
}

/** Stufe über das Auswahlfeld (nur im Bereich „Im Test“) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${K}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** Knopf mit Rückfrage: erst der Knopf, dann „Wirklich …?“ */
async function bestaetigen(admin, zeile, aktion) {
  const k = admin.locator(`${zeile} [data-aktion="${aktion}"]`);
  await k.locator('button').first().click();
  const ja = k.locator('button[data-bestaetigen]');
  await ja.waitFor({ timeout: 5000 });
  await ja.click();
}

const zahl = async (admin, st) => Number((await admin.locator(`[data-zahl="${st}"] b`).innerText()).trim());

/** Was schueler.c im Konto unter „Daten“ sieht: null = nichts, sonst ob „Beta“ dabei ist */
async function lernenBeiC(c) {
  await c.goto(B + '/konto/daten');
  if ((await c.locator('#lernen-zeigen').count()) === 0) return null;
  return { beta: (await c.locator('#lernen-zeigen .beta-abzeichen').count()) > 0 };
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const start = sql(`select now()`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Admin-Seite: Überblick und Bereiche');
    const admin = await login(b, 'admin', 'testtest1234');
    await stufe(admin, 'alle');
    pruef(stufeDb() === 'alle', 'gespeichert: Stufe alle');
    for (const st of ['tester', 'schule', 'alle', 'fertig', 'aus']) pruef((await admin.locator(`[data-zahl="${st}"]`).count()) === 1, `Überblick: Zahl für „${st}“`);
    pruef(await admin.locator(TEST).isVisible(), '„Wer lernt was“ steht unter „Im Test“');
    pruef((await admin.locator(`select[name="stufe-${K}"] option[value="fertig"]`).count()) === 0, 'Auswahlfeld ohne „fertig“');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    let sieht = await lernenBeiC(c);
    pruef(sieht && sieht.beta, '„Alle“: schueler.c sieht „Was ich lerne“ mit Beta');

    console.log('2 Dauerhaft freigeben (mit Rückfrage)');
    await admin.goto(B + '/admin/tester');
    const fertigVorher = await zahl(admin, 'fertig');
    const kn = admin.locator(`${TEST} [data-aktion="freigeben"]`);
    await kn.locator('button', { hasText: 'Dauerhaft freigeben' }).click();
    const ja = kn.locator('button[data-bestaetigen]');
    pruef((await ja.innerText()).includes('Wirklich dauerhaft freigeben?'), 'Rückfrage „Wirklich dauerhaft freigeben?“');
    await kn.locator('button', { hasText: 'Abbrechen' }).click();
    await admin.waitForTimeout(500);
    pruef(stufeDb() === 'alle' && (await kn.locator('button[data-bestaetigen]').count()) === 0, '„Abbrechen“ ändert nichts');
    await bestaetigen(admin, TEST, 'freigeben');
    await admin.locator(FERTIG).waitFor({ timeout: 10000 });
    pruef(true, 'Zeile steht jetzt unter „Dauerhaft freigegeben“');
    pruef((await admin.locator(TEST).count()) === 0, 'nicht mehr unter „Im Test“');
    pruef(stufeDb() === 'fertig', 'gespeichert: Stufe fertig');
    pruef((await admin.locator(`${FERTIG} [data-status="fertig"]`).innerText()).includes('Dauerhaft für alle'), 'Status „Dauerhaft für alle“');
    pruef((await zahl(admin, 'fertig')) === fertigVorher + 1, 'Überblick: „Dauerhaft für alle“ +1');
    pruef(protokoll('%Dauerhaft freigegeben%', start) === 1, 'Protokoll: „Dauerhaft freigegeben“ mit ziel_id');
    sieht = await lernenBeiC(c);
    pruef(sieht && !sieht.beta, 'schueler.c sieht „Was ich lerne“ ohne Beta');

    console.log('3 Verlauf');
    const verlauf = admin.locator(`${FERTIG} details.schalter-verlauf`);
    await verlauf.locator('summary').click();
    const eintraege = verlauf.locator('li');
    pruef((await eintraege.count()) >= 2, 'Verlauf hat mehrere Einträge (' + (await eintraege.count()) + ')');
    const erster = await eintraege.first().innerText();
    pruef(erster.includes('Dauerhaft freigegeben') && erster.includes('admin'), 'neuester Eintrag: „Dauerhaft freigegeben“ von admin');

    console.log('4 Zurück in den Test');
    await bestaetigen(admin, FERTIG, 'test');
    await admin.locator(TEST).waitFor({ timeout: 10000 });
    pruef(true, 'Zeile wieder unter „Im Test“');
    pruef(stufeDb() === 'tester', 'gespeichert: Stufe tester');
    pruef((await admin.locator(`select[name="stufe-${K}"]`).inputValue()) === 'tester', 'Auswahlfeld: „Nur Tester“');
    pruef(protokoll('%Zurück in den Test genommen%', start) === 1, 'Protokoll: „Zurück in den Test genommen“');
    pruef((await lernenBeiC(c)) === null, 'schueler.c sieht „Was ich lerne“ nicht mehr');

    console.log('5 Notfall: abschalten und wieder einschalten');
    await bestaetigen(admin, TEST, 'freigeben');
    await admin.locator(FERTIG).waitFor({ timeout: 10000 });
    await bestaetigen(admin, FERTIG, 'notfall');
    await admin.locator(`${FERTIG}.schalter-abgeschaltet`).waitFor({ timeout: 10000 });
    pruef((await admin.locator(`${FERTIG} [data-status="abgeschaltet"]`).innerText()).includes('Abgeschaltet'), 'bleibt bei den fertigen, rot „Abgeschaltet“');
    pruef(stufeDb() === 'aus', 'gespeichert: Stufe aus');
    pruef(await admin.locator('[data-zahl="aus"] .schalter-alarm-text').isVisible(), 'Überblick: Hinweis „im Notfall abgeschaltet“');
    pruef(protokoll('%Notfall: abgeschaltet%', start, ` and stufe = 'warnung'`) === 1, 'Protokoll: „Notfall: abgeschaltet“ als Warnung');
    pruef((await lernenBeiC(c)) === null, 'schueler.c sieht nichts');
    await bestaetigen(admin, FERTIG, 'wieder');
    await admin.locator(`${FERTIG} [data-status="fertig"]`).waitFor({ timeout: 10000 });
    pruef(stufeDb() === 'fertig', '„Wieder einschalten“: Stufe fertig');
    pruef(protokoll('%Wieder eingeschaltet%', start) === 1, 'Protokoll: „Wieder eingeschaltet“');
    sieht = await lernenBeiC(c);
    pruef(sieht && !sieht.beta, 'schueler.c sieht es wieder, ohne Beta');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'schalter' and ziel_id = '${K}' and zeit >= '${start}'`)) >= 6, 'Protokoll: alle Schritte mit ziel_id');

    console.log('6 Zurück auf „Nur Tester“ (Stand der Grunddaten)');
    await bestaetigen(admin, FERTIG, 'test');
    await admin.locator(TEST).waitFor({ timeout: 10000 });
    pruef(stufeDb() === 'tester', 'Stufe wieder „Nur Tester“');

    fehler.push(...c.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(stufeDb() === 'tester' && sql(`select count(*) from "user" where tester and username = 'schueler.c'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
