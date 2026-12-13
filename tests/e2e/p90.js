// Etappe 4 · „Fehler melden“ und Melde-Warteschlange im Admin
// (lib/meldungen.ts, components/FehlerMelden.tsx, app/[fach]/[thema]/[bereich]/melden-aktion.ts, app/admin/meldungen,
// lib/postfach.ts, lib/admin-menue.ts, lib/admin-uebersicht.ts):
// - Testseite „P90 KI-Seite“ (Baukasten-Seite in mathematik/integralrechnung, per SQL) und thema_info.ki = true:
//   schueler.a sieht „Von KI erstellt – kann Fehler enthalten“; Schalter „Fehler melden“ auf „Aus“ → kein Knopf
// - Schalter auf „Alle“: Knopf auf der KI-Seite und auf einer Seite ohne KI (dort kein KI-Hinweis); ohne Login keine Seite
// - schueler.a meldet (Grund „Inhalt ist falsch“ + Text) → „Danke, wir schauen es uns an.“; gespeichert mit Thema,
//   Seite, Pfad, Grund, Status neu; Protokoll „meldungen“ mit ziel_id; Grenze: nach 5 Meldungen in einer Stunde abgelehnt
// - Admin: Zähler am Tab „Meldungen“ und Kachel in der Übersicht wie per SQL; Eintrag mit Grund, Text, Seite, Person,
//   „Im Baukasten bearbeiten“ → /baukasten/<id>; „Seite ausblenden“ mit Begründung → Seite unsichtbar, Status
//   ausgeblendet, Protokoll; Mail an a@x.at; schueler.a: Seite weg (404), Antwort im Postfach
// - zweite Meldung auf einer Datei-Seite (ohne seite_id) → „Ablehnen“ ohne Begründung: Thema bleibt sichtbar,
//   Entscheidung steht trotzdem im Postfach
// Am Ende: Meldungen (P90%), Testseite und thema_info.ki wieder weg, Schalter wieder auf „tester“ (wie in den Grunddaten).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const fs = require('fs');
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
const THEMA = 'mathematik/integralrechnung';
const SLUG = 'p90-ki-seite';
const PFAD = `/${THEMA}/${SLUG}`;
const offen = () => sql(`select count(*) from meldung m where m.status = 'neu' and not exists (select 1 from "user" u where u.id = m.user_id and u.demo_welt is not null)`);

function aufraeumen() {
  sql(`delete from meldung where text like 'P90%'`);
  sql(`delete from seitenaufruf where thema_id = '${THEMA}/${SLUG}'`);
  sql(`delete from thema_sichtbarkeit where thema_id = '${THEMA}/${SLUG}'`);
  sql(`delete from stoff_seite where thema_id = '${THEMA}' and slug = '${SLUG}'`);
  sql(`update thema_info set ki = false where thema_id = '${THEMA}'`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('fehler_melden', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
}

/** Stufe des Schalters „Fehler melden“ über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“
  for (const aktion of ['wieder', 'test']) {
    const k = admin.locator(`#schalter-fertig tr[data-schalter="fehler_melden"] [data-aktion="${aktion}"]`);
    if (!(await k.count())) continue;
    await k.locator('button').first().click();
    await k.locator('button[data-bestaetigen]').click();
    await k.waitFor({ state: 'detached', timeout: 10000 });
  }
  const sel = admin.locator('select[name="stufe-fehler_melden"]');
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator('tr[data-schalter="fehler_melden"] .meldung.ok').waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator('select[name="stufe-fehler_melden"]').selectOption(wert);
  await admin.locator('tr[data-schalter="fehler_melden"] .meldung.ok').waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** Formular „Fehler melden“ ausfüllen und abschicken */
async function melden(p, grund, text) {
  await p.locator('.fehler-melden-knopf').click();
  const f = p.locator('.fehler-melden-fenster');
  await f.locator(`input[name=grund][value=${grund}]`).check();
  if (text) await f.locator('textarea[name=text]').fill(text);
  await f.locator('button[type=submit]').click();
  return f;
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const start = sql(`select now()`);
  const sa = uid('schueler.a');
  const sid = sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, reihenfolge, sichtbar, bloecke)
    values ('${THEMA}', '${SLUG}', 'P90 KI-Seite', 'Von der KI gebaut', 900, true, '[{"id": "p90a", "typ": "text", "md": "P90 Inhalt von der KI"}]') returning id`).split('\n')[0];
  sql(`insert into thema_info (thema_id, ki) values ('${THEMA}', true) on conflict (thema_id) do update set ki = true`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 KI-Hinweis; Schalter „Aus“: kein Knopf');
    const admin = await login(b, 'admin', 'testtest1234');
    await stufe(admin, 'aus');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    let r = await a.goto(B + PFAD);
    pruef(r.status() === 200 && (await a.locator('.lern-seite').innerText()).includes('P90 Inhalt von der KI'), 'schueler.a sieht die Testseite');
    const hinweis = a.locator('.ki-hinweis');
    pruef(await hinweis.isVisible(), 'Hinweis sichtbar');
    pruef((await hinweis.innerText()).toLowerCase().includes('von ki erstellt – kann fehler enthalten'), 'Text: „Von KI erstellt – kann Fehler enthalten“');
    pruef((await a.locator('.fehler-melden-knopf').count()) === 0, 'Schalter „Aus“: kein Knopf „Fehler melden“');

    console.log('2 Schalter „Alle“: Knopf auf KI- und Nicht-KI-Seiten, nicht ohne Login');
    await stufe(admin, 'alle');
    await a.goto(B + PFAD);
    pruef(await a.locator('.fehler-melden-knopf').isVisible(), 'Knopf „Fehler melden“ in der Leiste');
    // dieselbe Seite ohne KI-Kennzeichen: Knopf ja, Hinweis nein
    sql(`update thema_info set ki = false where thema_id = '${THEMA}'`);
    await a.goto(B + PFAD);
    pruef((await a.locator('.fehler-melden-knopf').count()) === 1 && (await a.locator('.ki-hinweis').count()) === 0, 'Seite ohne KI: Knopf ja, KI-Hinweis nein');
    sql(`update thema_info set ki = true where thema_id = '${THEMA}'`);
    const gast = await (await b.newContext()).newPage();
    await gast.goto(B + PFAD);
    pruef(new URL(gast.url()).pathname.startsWith('/login') && (await gast.locator('.fehler-melden-knopf').count()) === 0, 'ohne Login: zur Anmeldung, kein Knopf');

    console.log('3 schueler.a meldet');
    await a.goto(B + PFAD);
    let f = await melden(a, 'falsch', 'P90 Das Ergebnis in Zeile 2 ist falsch.');
    await f.getByText('Danke, wir schauen es uns an.').waitFor({ timeout: 10000 });
    pruef(true, '„Danke, wir schauen es uns an.“');
    const [mid, thema, seite, pfad, grund, status, quelle] = sql(`select id, thema_id, seite_id, pfad, grund, status, quelle from meldung where text = 'P90 Das Ergebnis in Zeile 2 ist falsch.' and user_id = '${sa}'`).split('|');
    pruef(!!mid, 'Meldung gespeichert');
    pruef(thema === THEMA && seite === sid && pfad === PFAD, `Thema, Seite, Pfad (${thema}, ${seite}, ${pfad})`);
    pruef(grund === 'falsch' && status === 'neu' && quelle === 'person', 'Grund falsch, Status neu, Quelle person');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'meldungen' and ziel_id = '${sa}' and zeit >= '${start}'`)) >= 1, 'Protokoll: Meldung eingegangen');
    // Grenze: 5 pro Stunde (4 weitere per SQL)
    sql(`insert into meldung (user_id, thema_id, grund, text, pfad) select '${sa}', '${THEMA}', 'anderes', 'P90 Spam ' || g, '${PFAD}' from generate_series(1, 4) g`);
    await a.keyboard.press('Escape');
    await a.goto(B + PFAD);
    f = await melden(a, 'unpassend', 'P90 Noch eine');
    await f.locator('.meldung.fehler').waitFor({ timeout: 10000 });
    pruef((await f.locator('.meldung.fehler').innerText()).includes('in der letzten Stunde'), 'sechste Meldung in einer Stunde abgelehnt');
    pruef(sql(`select count(*) from meldung where text = 'P90 Noch eine'`) === '0', 'nichts gespeichert');
    sql(`delete from meldung where text like 'P90 Spam%'`);

    console.log('4 Admin: Postfach → Meldungen');
    const n = offen();
    await admin.goto(B + '/admin');
    pruef((await admin.locator('.zu-tun li[data-kachel="meldungen"] b').innerText()).trim() === n && Number(n) >= 1, `Kachel „offene Meldungen“: ${n}`);
    pruef((await admin.locator('.zu-tun li[data-kachel="meldungen"]').count()) === 1, 'Meldungen stehen als offene Zeile in „Zu tun“');
    await admin.goto(B + '/admin/meldungen');
    pruef((await admin.locator('.admin-tabs a[href="/admin/meldungen"] .admin-zahl').innerText()).trim() === n, `Zähler am Tab „Meldungen“: ${n}`);
    pruef((await admin.locator('[data-status="neu"] [data-zahl]').innerText()).trim() === n, 'Filter „Neu“ mit Zahl');
    const e = admin.locator(`[data-meldung="${mid}"]`);
    pruef(await e.isVisible(), 'Meldung in der Liste');
    const et = await e.innerText();
    pruef(et.includes('Inhalt ist falsch') && et.includes('P90 Das Ergebnis in Zeile 2 ist falsch.') && et.includes('P90 KI-Seite'), 'Grund, Text, Seite');
    pruef((await e.locator('[data-feld="person"]').getAttribute('href')).startsWith('/admin/nutzer?q='), 'Person verlinkt');
    pruef((await e.locator('[data-feld="seite"]').getAttribute('href')) === PFAD, 'Link zur Seite');
    pruef((await e.locator('[data-feld="bearbeiten"]').getAttribute('href')) === `/baukasten/${sid}`, '„Im Baukasten bearbeiten“ → /baukasten/' + sid);
    const vorMails = mails().length;
    await e.locator('button', { hasText: '+ Begründung' }).click();
    await e.locator('textarea[name=antwort]').fill('P90 Danke! Die Seite ist ausgeblendet, bis sie korrigiert ist.');
    await e.locator('[data-aktion="ausblenden"]').click();
    pruef(await warte(() => sql(`select status from meldung where id = ${mid}`) === 'ausgeblendet'), 'Status ausgeblendet');
    pruef(sql(`select sichtbar from stoff_seite where id = ${sid}`) === 'f', 'Seite unsichtbar (stoff_seite.sichtbar)');
    pruef(sql(`select antwort from meldung where id = ${mid}`) === 'P90 Danke! Die Seite ist ausgeblendet, bis sie korrigiert ist.', 'Begründung gespeichert');
    // das Protokoll schreibt die Aktion erst nach der Mail an die Person – darauf warten
    pruef(await warte(() => sql(`select count(*) from protokoll where bereich = 'meldungen' and text like 'Meldung #${mid}: ausgeblendet%' and ziel_id = '${sa}'`) === '1'), 'Protokoll: ausgeblendet (mit ziel_id)');
    pruef(await warte(() => mails().slice(vorMails).some((m) => (m.to || '').includes('a@x.at') && /Zu deinem gemeldeten Fehler/.test(m.msg) && m.msg.includes('P90 Danke!')), 20000), 'Mail an a@x.at mit der Begründung');
    pruef(Number(offen()) === Number(n) - 1, 'eine offene Meldung weniger');

    console.log('5 schueler.a: Seite weg, Antwort im Postfach');
    r = await a.goto(B + PFAD);
    pruef(r.status() === 404, 'Seite für schueler.a weg (404: ' + r.status() + ')');
    await a.goto(B + '/postfach');
    let main = await a.locator('main').innerText();
    pruef(main.includes('Antwort auf deine Meldung') && main.includes('Wir haben die Seite ausgeblendet.') && main.includes('P90 Danke!'), 'Postfach: Entscheidung mit Begründung');

    console.log('6 Meldung ohne Seite → Ablehnen ohne Begründung');
    await a.goto(B + `/${THEMA}/stoff`);
    pruef(await a.locator('.ki-hinweis').isVisible(), 'Datei-Seite des KI-Themas: Hinweis auch hier');
    f = await melden(a, 'anderes', 'P90 Die Überschrift ist komisch.');
    await f.getByText('Danke, wir schauen es uns an.').waitFor({ timeout: 10000 });
    const [mid2, seite2] = sql(`select id, coalesce(seite_id::text, 'leer') from meldung where text = 'P90 Die Überschrift ist komisch.'`).split('|');
    pruef(!!mid2 && seite2 === 'leer', 'Datei-Seite: Meldung ohne seite_id');
    await admin.goto(B + '/admin/meldungen');
    const e2 = admin.locator(`[data-meldung="${mid2}"]`);
    pruef((await e2.locator('[data-aktion="ausblenden"]').innerText()).includes('Thema ausblenden'), 'ohne Seite: „Thema ausblenden“');
    await e2.locator('[data-aktion="ablehnen"]').click();
    pruef(await warte(() => sql(`select status from meldung where id = ${mid2}`) === 'abgelehnt'), 'Status abgelehnt');
    pruef(sql(`select count(*) from thema_sichtbarkeit where thema_id = '${THEMA}'`) === '0', 'Thema bleibt sichtbar');
    await admin.goto(B + '/admin/meldungen?status=alle');
    pruef(await admin.locator(`[data-meldung="${mid}"]`).isVisible() && await admin.locator(`[data-meldung="${mid2}"]`).isVisible(), 'Filter „Alle“ zeigt beide');
    await a.goto(B + '/postfach');
    main = await a.locator('main').innerText();
    pruef(main.includes('Wir haben es uns angesehen und lassen die Seite so.'), 'Postfach: Ablehnung steht da (auch ohne Begründung)');

    // Stufe zurück auf „tester“ wie in den Grunddaten (leert den Zwischenspeicher am Server)
    await stufe(admin, 'tester');
    fehler.push(...a.__fehler, ...admin.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from meldung where text like 'P90%'`) === '0' && sql(`select count(*) from stoff_seite where slug = '${SLUG}'`) === '0' && sql(`select ki from thema_info where thema_id = '${THEMA}'`) === 'f', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
