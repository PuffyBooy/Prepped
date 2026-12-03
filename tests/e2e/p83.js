// Etappe 3c · Admin-Zentrale: Start-Übersicht und globale Suche (app/admin/page.tsx, lib/admin-uebersicht.ts,
// app/admin/AdminSuche.tsx, app/api/admin/suche/route.ts, lib/admin-suche.ts, app/admin/suche/page.tsx, Strg+K):
// - Übersicht: oben 10 Kacheln „auf einen Blick“ (aktive Schüler, KI-Kosten mit Kostenbremse, neue Schulen, Anfragen,
//   Vorschläge, Mitschriften, Wünsche, Feedback, Meldungen, Probleme) mit denselben Zahlen wie per SQL; ein neues Feedback (per SQL)
//   zählt mit und färbt die Kachel; Kachel-Links führen zur Liste; unten klein der Bestand mit „+ neu“
// - Suchfeld: „/“ springt hinein (Strg+K-Dialog geht dabei nicht auf), „Albrecht“ zeigt live Anna Albrecht unter
//   Personen, Pfeil + Enter öffnet die Person in der Personen-Liste; eine Schule (per SQL) mit Schnellaktion
//   „Protokoll“; Enter ohne Auswahl → /admin/suche mit Gruppen, Klick springt zur Schule; Klassen/Kurse, #Nummer
// - Strg+K beim Admin: neue Admin-Seiten (Feedback, Tester & Schalter …), Personen live, „In allem suchen (Admin)“
// - Route: Admin 200, Sonderzeichen harmlos; Schüler 403, ohne Login 401; /admin/suche für Schüler gesperrt
// Am Ende: Feedback, Schule und Mitgliedschaft wieder weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const SCHULE = 'P83 Testgymnasium Prüfstadt';
const kachelZahl = async (p, id) => (await p.locator(`[data-kachel="${id}"] b`).first().innerText()).trim();
// Link einer Kachel: entweder die Kachel selbst (Heute, „Alles ruhig“) oder der Knopf in der Zu-tun-Zeile
const kachelLink = (p, id) => p.locator(`a[data-kachel="${id}"], [data-kachel="${id}"] a`).first();
const ganz = (t) => Number(String(t).replace(/[^\d]/g, ''));

// dieselben Zählungen wie lib/admin-uebersicht.ts
const HEUTE = `(date_trunc('day', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna')`;
const sqlAktiv = (seit) => sql(`select count(*) from (select greatest(u.last_login_at, (select max(se.updated_at) from session se where se.user_id = u.id)) z
  from "user" u where u.role = 'mitglied' and u.demo_welt is null) x where x.z >= ${seit}`);
const sqlFeedback = () => sql(`select count(*) from feedback f where f.status = 'neu' and not exists (select 1 from "user" u where u.id = f.user_id and u.demo_welt is not null)`);
const sqlNeueSchulen = () => sql(`select count(*) from (select m.schule_id from schul_mitglied m join "user" u on u.id = m.user_id where u.demo_welt is null
  group by m.schule_id having min(m.erstellt_am) >= now() - interval '7 days') s`);
const sqlAnfragen = () => sql(`select count(*) from schul_anfrage where status = 'neu'`);

function aufraeumen() {
  sql(`delete from feedback where text like 'P83%'`);
  sql(`delete from schul_mitglied where schule_id in (select id from schule where slug like 'p83-%')`);
  sql(`delete from schule where slug like 'p83-%'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const sa = uid('schueler.a');
  const schuleId = sql(`insert into schule (slug, name, ort, plz, skz, status) values ('p83-test', '${SCHULE}', 'Prüfstadt', '8399', '999830', 'inoffiziell') returning id`).split('\n')[0];
  sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${schuleId}, '${sa}', 'schueler')`);
  sql(`insert into feedback (user_id, text, seite, funktion) values ('${sa}', 'P83 Der Knopf ist zu klein', '/heute', 'heute')`);
  sql(`update "user" set last_login_at = now() where id = '${sa}'`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Übersicht: Kacheln auf einen Blick');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin');
    const ids = await a.locator('#uebersicht-heute [data-kachel]').evaluateAll((k) => k.map((x) => x.dataset.kachel));
    pruef(ids.join() === 'aktiv,ki,schulen,einladungen', 'vier Kacheln „Heute“: ' + ids.join(' · '));
    const zuTunIds = (await a.locator('.zu-tun [data-kachel]').evaluateAll((k) => k.map((x) => x.dataset.kachel))).sort();
    pruef(zuTunIds.join() === 'anfragen,feedback,fragen,meldungen,mitschriften,probleme,vorschlaege,wuensche', '„Zu tun“ deckt alle Listen ab (offen oder „alles ruhig“): ' + zuTunIds.join(' · '));
    const aktiv = ganz(await kachelZahl(a, 'aktiv'));
    pruef(aktiv >= 1 && String(aktiv) === sqlAktiv(HEUTE), `Schüler heute aktiv: ${aktiv} (wie per SQL, mindestens Anna)`);
    const aktivText = await a.locator('[data-kachel="aktiv"]').innerText();
    pruef(new RegExp(`${sqlAktiv("now() - interval '7 days'")} in 7 Tagen`).test(aktivText), 'darunter: aktiv in 7 Tagen: ' + aktivText.replace(/\s+/g, ' '));
    const ki = await a.locator('[data-kachel="ki"]').innerText();
    pruef(/\d+,\d\d \$/.test(ki) && ki.includes('KI-Kosten heute') && /Monat \d+,\d\d \$/.test(ki), 'KI-Kosten heute und im Monat in $: ' + ki.replace(/\s+/g, ' '));
    pruef(/%|Bremse aus|kein Gesamtbudget/.test(ki), 'Stand der Kostenbremse sichtbar');
    pruef(String(ganz(await kachelZahl(a, 'feedback'))) === sqlFeedback() && Number(sqlFeedback()) >= 1, 'neues Feedback zählt mit: ' + sqlFeedback());
    pruef((await a.locator('.zu-tun li[data-kachel="feedback"]').count()) === 1, 'Feedback steht als offene Zeile in „Zu tun“ (es gibt Neues)');
    pruef(String(ganz(await kachelZahl(a, 'schulen'))) === sqlNeueSchulen() && Number(sqlNeueSchulen()) >= 1, 'neue Schulen (7 Tage): ' + sqlNeueSchulen());
    pruef(String(ganz(await kachelZahl(a, 'anfragen'))) === sqlAnfragen(), 'offene Schul-Anfragen wie per SQL: ' + sqlAnfragen());
    const ziele = {
      aktiv: '/admin/nutzer', ki: '/admin/nutzung#kostenbremse', schulen: '/admin/schulen', einladungen: '/admin/einladungen',
      anfragen: '/admin/anfragen', vorschlaege: '/admin/vorschlaege', mitschriften: '/admin/mitschriften', wuensche: '/admin/wuensche',
      feedback: '/admin/feedback', meldungen: '/admin/meldungen', probleme: '/admin/protokoll?stufe=fehler',
    };
    const falsch = [];
    for (const [id, ziel] of Object.entries(ziele)) if ((await kachelLink(a, id).getAttribute('href')) !== ziel) falsch.push(id);
    pruef(falsch.length === 0, 'jede Kachel verlinkt ihre Liste' + (falsch.length ? ' – falsch: ' + falsch.join(', ') : ''));
    pruef((await a.locator('#uebersicht-bestand .la-bestand-kachel').count()) === 4 && (await a.locator('#uebersicht-bestand .la-bestand-neu', { hasText: 'neu' }).count()) === 4, 'unten: Bestand mit „+ neu“');
    pruef((await a.locator('.zu-tun').count()) === 1, '„Zu tun“ bleibt');
    await kachelLink(a, 'feedback').click();
    await a.waitForURL(/\/admin\/feedback$/, { timeout: 8000 });
    pruef(true, 'Klick auf Feedback → /admin/feedback');
    await a.goto(B + '/admin');
    await kachelLink(a, 'aktiv').click();
    await a.waitForURL(/\/admin\/nutzer$/, { timeout: 8000 });
    pruef((await a.locator('main').innerText()).includes('Albrecht'), 'Klick auf aktive Schüler → Personen-Liste');

    console.log('2 Suchfeld oben: „/“, live, Tastatur');
    await a.goto(B + '/admin/klassen');
    pruef(await a.locator('#admin-suche-feld').isVisible(), 'Suchfeld oben auf jeder Admin-Seite');
    await a.locator('h1').first().click();
    await a.keyboard.press('/');
    pruef(await a.evaluate(() => document.activeElement?.id === 'admin-suche-feld'), '„/“ setzt den Cursor ins Suchfeld');
    pruef((await a.locator('.befehle').count()) === 0, 'Strg+K-Dialog geht dabei nicht auf');
    await a.keyboard.type('Albrecht');
    const personen = a.locator('#admin-suche-liste [data-gruppe="personen"]');
    await personen.waitFor({ timeout: 8000 });
    const pt = await personen.innerText();
    pruef(pt.includes('Anna Albrecht') && pt.includes('#1002'), 'live: Anna Albrecht unter Personen (mit #Nummer)');
    pruef((await personen.locator('a.admin-suche-aktion', { hasText: 'Protokoll' }).getAttribute('href')) === '/admin/protokoll?person=' + sa, 'Schnellaktion „Protokoll“ der Person');
    await a.keyboard.press('ArrowDown');
    pruef((await a.locator('#admin-suche-liste [aria-selected="true"]').innerText()).includes('Anna Albrecht'), 'Pfeil runter wählt den ersten Treffer');
    await a.keyboard.press('Enter');
    // Etappe 8: Enter öffnet die Personenkarte /admin/nutzer/<kurz-id>
    await a.waitForURL(/\/admin\/nutzer\/[0-9a-z]{6,7}$/, { timeout: 8000 });
    const karte = await a.locator('main').innerText();
    pruef(karte.includes('Albrecht') && karte.includes('#1002'), 'Enter öffnet die Personenkarte von Anna Albrecht');

    await a.locator('#admin-suche-feld').fill('Testgymnasium Prüfstadt');
    const schulen = a.locator('#admin-suche-liste [data-gruppe="schulen"]');
    await schulen.waitFor({ timeout: 8000 });
    pruef((await schulen.innerText()).includes(SCHULE), 'live: Schule gefunden (Name + Ort)');
    pruef((await schulen.locator('a.admin-suche-aktion', { hasText: 'Protokoll' }).getAttribute('href')) === '/admin/protokoll?schule=' + schuleId, 'Schnellaktion „Protokoll“ der Schule');
    await a.locator('#admin-suche-feld').press('Enter');
    await a.waitForURL(/\/admin\/suche\?q=/, { timeout: 8000 });
    pruef((await a.locator('h1').first().innerText()).trim() === 'Suche', 'Enter ohne Auswahl → Ergebnisseite „Suche“');
    pruef((await a.locator('section[data-gruppe="schulen"]').innerText()).includes(SCHULE), 'Ergebnisseite: Gruppe Schulen');
    await a.locator('section[data-gruppe="schulen"] a', { hasText: SCHULE }).click();
    await a.waitForURL(new RegExp(`/admin/schulen/${schuleId}$`), { timeout: 8000 });
    pruef(true, 'Klick → Seite der Schule');

    await a.goto(B + '/admin/suche?q=9a');
    const gruppen = await a.locator('section[data-gruppe]').evaluateAll((s) => s.map((x) => x.dataset.gruppe));
    pruef(gruppen.includes('klassen') && gruppen.includes('kurse'), '„9a“: Klassen und Kurse: ' + gruppen.join(', '));
    pruef((await a.locator('section[data-gruppe="klassen"] a', { hasText: '9a' }).first().getAttribute('href')) === '/admin/klassen/' + sql(`select id from klasse where name = '9a' and demo_welt is null`), 'Klasse verlinkt ihre Admin-Seite');
    await a.goto(B + '/admin/suche?q=' + encodeURIComponent('#1002'));
    pruef((await a.locator('section[data-gruppe="personen"]').innerText()).includes('Anna Albrecht'), '#Nummer findet die Person');
    await a.goto(B + '/admin/suche?q=protokoll');
    pruef((await a.locator('section[data-gruppe="seiten"] a[href="/admin/protokoll"]').count()) === 1, 'Admin-Seiten werden gefunden');

    console.log('3 Strg+K beim Admin');
    await a.goto(B + '/admin');
    // Strg+K wirkt erst, wenn die Seite im Browser fertig geladen ist (Tastatur-Handler) – bis dahin nochmal drücken
    for (let i = 0; i < 10; i++) {
      await a.keyboard.press('Control+k');
      if (await a.waitForFunction(() => document.activeElement?.classList.contains('befehle-eingabe'), null, { timeout: 3000 }).then(() => true, () => false)) break;
    }
    await a.waitForFunction(() => document.activeElement?.classList.contains('befehle-eingabe'));
    await a.keyboard.type('Tester');
    pruef((await a.locator('.befehle-liste').innerText()).includes('Tester & Schalter'), 'Strg+K kennt „Tester & Schalter“');
    await a.locator('.befehle-eingabe').fill('Albrecht');
    await a.locator('.befehle-liste li', { hasText: 'Anna Albrecht' }).waitFor({ timeout: 8000 }).catch(() => {});
    const bl = await a.locator('.befehle-liste').innerText();
    pruef(bl.includes('Anna Albrecht'), 'Strg+K findet Personen live');
    pruef(bl.includes('In allem suchen (Admin)'), 'Eintrag „In allem suchen (Admin)“');
    await a.locator('.befehle-liste li', { hasText: 'In allem suchen (Admin)' }).click();
    await a.waitForURL(/\/admin\/suche\?q=Albrecht$/, { timeout: 8000 });
    pruef(true, '→ /admin/suche?q=Albrecht');

    console.log('4 Route nur für den Admin');
    let r = await a.request.get(B + '/api/admin/suche?q=Albrecht');
    let j = await r.json().catch(() => ({}));
    pruef(r.status() === 200 && j.gruppen?.some((g) => g.id === 'personen' && g.eintraege.length <= 8), 'Admin: 200 mit Gruppen (höchstens 8 je Gruppe)');
    r = await a.request.get(B + '/api/admin/suche?q=' + encodeURIComponent("%_\\' or 1=1 --"));
    j = await r.json().catch(() => ({}));
    pruef(r.status() === 200 && Array.isArray(j.gruppen) && !j.gruppen.some((g) => g.id === 'personen'), 'Sonderzeichen: kein Fehler, keine Personen (nichts „passt alles“)');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    r = await s.request.get(B + '/api/admin/suche?q=Albrecht');
    pruef(r.status() === 403, 'Schüler: 403 (' + r.status() + ')');
    await s.goto(B + '/admin/suche?q=Albrecht');
    pruef(!new URL(s.url()).pathname.startsWith('/admin'), 'Schüler: /admin/suche gesperrt');
    const leer = await b.newContext();
    r = await leer.request.get(B + '/api/admin/suche?q=Albrecht');
    pruef(r.status() === 401, 'ohne Login: 401 (' + r.status() + ')');
    await leer.close();

    fehler.push(...a.__fehler, ...s.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from feedback where text like 'P83%'`) === '0' && sql(`select count(*) from schule where slug like 'p83-%'`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
