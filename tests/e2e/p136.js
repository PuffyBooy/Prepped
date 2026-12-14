// Prepped denkt mit · Idee 11 „Sofort-Suche“ (Schalter „mitdenken“; lib/sofort-suche.ts, app/api/sofort-suche/route.ts,
// components/mitdenken/SofortSuche.tsx, components/nav/Befehle.tsx, components/mitdenken/FrageEinsetzen.tsx):
// 1 Schnellsuche (Strg+K): Tippen zeigt gruppierte Treffer ohne Enter (eigenes Übungsset, Mitschrift, Tutor-Chat), Wort markiert;
//   Pfeil + Enter öffnet den Treffer; Enter ohne Pfeil bleibt wie bisher
// 2 /suche: Treffer beim Tippen unter dem Feld (Themen), Pfeil + Enter öffnet; Enter ohne Auswahl → /suche?q=… wie bisher
// 3 Unbekanntes Wort: „Frag den Tutor: „…““ → /tutor mit der Frage (nicht abgeschickt)
// 4 Fremde Inhalte: p136.b findet die Sachen von p136.a nicht (Oberfläche und API)
// 5 Handy: Such-Knopf, Treffer beim Tippen
// 6 Schalter aus: kein Sofort-Treffer, API 403, Enter → /suche?q=… wie bisher
// Am Ende: Testpersonen und ihre Sachen weg, Schalter zurück.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 8000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const A = 'p136_a-id', BB = 'p136_b-id';
const WORT = 'Zebrafisch';
const UNBEKANNT = 'Qwxyzpflanze';

/** Zwischenspeicher der Schalter am Server leeren (30 s): feedback_knopf im Admin einmal umstellen und zurück (wie p129) */
const FB_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'feedback_knopf'), '')`);
async function cacheLeeren(admin) {
  const wert = FB_VORHER || 'tester';
  await admin.goto(B + '/admin/tester');
  const sel = () => admin.locator('select[name="stufe-feedback_knopf"]');
  const gespeichert = () => admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
  await sel().selectOption(wert === 'alle' ? 'tester' : 'alle'); await gespeichert();
  await admin.goto(B + '/admin/tester');
  await sel().selectOption(wert); await gespeichert();
  if (!FB_VORHER) sql(`insert into funktion_schalter (schluessel, stufe) values ('feedback_knopf', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  await admin.waitForTimeout(300);
}
const MD_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'mitdenken'), '')`);
const mitdenken = (stufe) => sql(`insert into funktion_schalter (schluessel, stufe) values ('mitdenken', '${stufe}') on conflict (schluessel) do update set stufe = '${stufe}', schule_id = null`);

function aufraeumen() {
  sql(`delete from tutor_chat where user_id in ('${A}', '${BB}');
    delete from uebungsset where user_id in ('${A}', '${BB}');
    delete from mitschrift where datei like 'p136-%';
    delete from "user" where username like 'p136.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

// Schnellsuche öffnen (Strg+K) und tippen
async function schnellsuche(p, text) {
  // direkt nach goto kann die Seite noch nicht hydriert sein – dann geht Strg+K ins Leere: nochmal drücken
  const feld = p.locator('.befehle-eingabe');
  for (let i = 0; i < 20 && !(await feld.isVisible()); i++) {
    await p.keyboard.press('Control+k');
    await feld.waitFor({ timeout: 750 }).catch(() => {});
  }
  await feld.waitFor({ timeout: 2000 });
  await feld.pressSequentially(text, { delay: 30 });
  return feld;
}
const zeilen = (p) => p.locator('#befehle-liste li[role=option]');
const zeileMit = (p, t) => p.locator('#befehle-liste li[role=option]', { hasText: t });

(async () => {
  aufraeumen();
  for (const n of ['p136.a', 'p136.b']) {
    const id = n.replace('.', '_') + '-id';
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P136', '${n.split('.')[1]}', haupt_schule_id, true, now(), '[]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}', 'credential', '${id}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  // p136.b: dieselben Klassen wie schueler.a (sieht denselben Stoff)
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select m.klasse_id, '${BB}', m.rolle from klassen_mitglied m join klasse k on k.id = m.klasse_id where k.art = 'klasse' and m.user_id = (select id from "user" where username = 'schueler.a')`);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select m.klasse_id, '${A}', m.rolle from klassen_mitglied m join klasse k on k.id = m.klasse_id where k.art = 'klasse' and m.user_id = (select id from "user" where username = 'schueler.a')`);
  // Sachen von p136.a: Übungsset, Mitschrift, Tutor-Chat – alle mit dem Wort
  const setId = sql(`insert into uebungsset (user_id, titel, fach, status) values ('${A}', 'P136 ${WORT} Übungsset', 'biologie', 'fertig') returning id`).split('\n')[0];
  sql(`insert into mitschrift (user_id, fach, notiz, dateiname, datei, groesse, typ) values ('${A}', 'biologie', 'Notiz zum ${WORT}', 'p136-${WORT.toLowerCase()}.pdf', 'p136-${Date.now()}.pdf', 1, 'application/pdf')`);
  const chatId = sql(`insert into tutor_chat (user_id, bereich, titel) values ('${A}', 'allgemein/alle', 'P136 ${WORT} Chat') returning id`).split('\n')[0];

  const b = await chromium.launch();
  const seiten = [];
  const admin = await login(b, 'admin', 'testtest1234');
  seiten.push(admin);
  try {
    mitdenken('alle');
    await cacheLeeren(admin);

    console.log('1 Schnellsuche: Treffer beim Tippen');
    const a = await login(b, 'p136.a', PW);
    seiten.push(a);
    pruef((await a.locator('html').getAttribute('data-mitdenken')) !== null, 'Schalter an: <html data-mitdenken>');
    await schnellsuche(a, WORT.slice(0, 7));
    pruef(await warte(() => zeileMit(a, `P136 ${WORT} Chat`).count().then((n) => n === 1)), 'Tutor-Chat erscheint ohne Enter');
    pruef((await zeileMit(a, `P136 ${WORT} Übungsset`).count()) === 1, 'eigenes Übungsset erscheint');
    pruef((await zeileMit(a, `p136-${WORT.toLowerCase()}.pdf`).count()) === 1, 'eigene Mitschrift erscheint');
    const gruppen = await a.locator('#befehle-liste li.befehle-gruppe').allInnerTexts();
    pruef(['Übungssets', 'Mitschriften', 'Tutor-Chats'].every((g) => gruppen.some((x) => x.toLowerCase() === g.toLowerCase())), `gruppiert (${gruppen.join(', ')})`);
    pruef(((await zeileMit(a, `P136 ${WORT} Chat`).locator('mark').first().textContent()) || '').toLowerCase() === WORT.slice(0, 7).toLowerCase(), 'Treffer-Wort markiert');
    pruef((await zeileMit(a, 'Im ganzen Stoff suchen').count()) === 1, '„Im ganzen Stoff suchen“ bleibt');
    // Pfeile bis zum Chat, Enter öffnet ihn
    let gefunden = false;
    for (let i = 0; i < 12 && !gefunden; i++) {
      await a.keyboard.press('ArrowDown');
      gefunden = ((await a.locator('#befehle-liste li.aktiv').innerText()) || '').includes(`${WORT} Chat`);
    }
    pruef(gefunden, 'Pfeil ↓ wählt den Chat');
    await a.keyboard.press('Enter');
    pruef(await warte(() => new URL(a.url()).pathname === `/chats/${chatId}`), `Enter öffnet /chats/${chatId}`);
    // Esc schließt
    await schnellsuche(a, WORT.slice(0, 5));
    await a.keyboard.press('Escape');
    pruef((await a.locator('.befehle').count()) === 0, 'Esc schließt die Schnellsuche');
    // Enter ohne Pfeil bei einem Wort ohne feste Seite: wie bisher die erste Zeile
    await a.goto(B + '/');
    await schnellsuche(a, UNBEKANNT);
    await warte(() => zeileMit(a, 'Frag den Tutor').count().then((n) => n === 1));
    pruef(((await zeilen(a).first().innerText()) || '').includes('Im ganzen Stoff suchen'), 'erste Zeile bleibt „Im ganzen Stoff suchen“');
    await a.keyboard.press('Enter');
    pruef(await warte(() => a.url().includes('/suche?q=' + UNBEKANNT)), 'Enter → /suche?q=… wie bisher');

    console.log('2 /suche: Treffer beim Tippen');
    await a.goto(B + '/suche');
    const feld = a.locator('form[role=search] input[name=q]');
    await feld.pressSequentially('Integral', { delay: 30 });
    const liste = a.locator('[data-test=sofort-liste]');
    pruef(await warte(() => liste.locator('a[href^="/mathematik/integralrechnung"]').count().then((n) => n > 0)), 'Thema/Lernseite „Integral…“ erscheint ohne Enter');
    pruef((await liste.locator('.sofort-gruppe', { hasText: 'Themen' }).count()) === 1, 'Gruppe „Themen & Lernseiten“');
    pruef((await liste.locator('mark').count()) > 0, 'Wort markiert');
    await a.keyboard.press('ArrowDown');
    const ziel = await liste.locator('li.aktiv a').getAttribute('href');
    await a.keyboard.press('Enter');
    pruef(await warte(() => a.url() === B + ziel), `Pfeil + Enter öffnet ${ziel}`);
    await a.goto(B + '/suche');
    await a.locator('form[role=search] input[name=q]').pressSequentially('Integral', { delay: 30 });
    await warte(() => a.locator('[data-test=sofort-liste] li[role=option]').count().then((n) => n > 0));
    await a.keyboard.press('Enter');
    pruef(await warte(() => a.url().includes('/suche?q=Integral')), 'Enter ohne Auswahl → /suche?q=Integral wie bisher');
    pruef((await a.locator('.such-liste').count()) > 0, 'Ergebnisseite wie bisher');
    await a.locator('form[role=search] input[name=q]').focus();
    await a.keyboard.press('End');
    await a.keyboard.type('x');
    await a.waitForTimeout(500);
    await a.keyboard.press('Escape');
    pruef((await a.locator('[data-test=sofort-liste]').count()) === 0, 'Esc schließt die Liste');

    console.log('3 Kein Treffer: Frag den Tutor');
    const bb = await login(b, 'p136.b', PW);
    seiten.push(bb);
    await schnellsuche(bb, UNBEKANNT);
    pruef(await warte(() => zeileMit(bb, `Frag den Tutor: „${UNBEKANNT}“`).count().then((n) => n === 1)), '„Frag den Tutor: „…““ erscheint');
    await zeileMit(bb, 'Frag den Tutor').click();
    pruef(await warte(() => new URL(bb.url()).pathname === '/tutor'), 'öffnet /tutor');
    await bb.waitForTimeout(1500);
    const tf = bb.locator('.tutor-seite-chat-bereich textarea:not([hidden])');
    if (await tf.count()) {
      pruef((await tf.inputValue()) === UNBEKANNT, 'Frage steht im Eingabefeld');
      pruef(!bb.url().includes('frage='), '?frage= ist aus der Adresse weg');
    } else {
      pruef(bb.url().includes('frage=' + UNBEKANNT), 'Tutor noch ohne Eingabefeld (z. B. Zustimmung offen): Frage wartet in der Adresse');
    }
    pruef(sql(`select count(*) from tutor_chat where user_id = '${BB}'`) === '0', 'nichts automatisch abgeschickt');

    console.log('4 Fremde Inhalte');
    await bb.goto(B + '/');
    await schnellsuche(bb, WORT);
    await warte(() => zeileMit(bb, 'Frag den Tutor').count().then((n) => n === 1));
    pruef((await zeileMit(bb, 'P136').count()) === 0, 'p136.b sieht Set, Mitschrift und Chat von p136.a nicht');
    const j = await (await bb.request.get(B + '/api/sofort-suche?q=' + WORT)).json();
    pruef(Array.isArray(j.gruppen) && !JSON.stringify(j).includes('P136') && !JSON.stringify(j).includes('p136-'), 'API für p136.b: nichts von p136.a');
    const ja = await (await a.request.get(B + '/api/sofort-suche?q=' + WORT)).json();
    pruef(['uebungen', 'mitschriften', 'chats'].every((g) => ja.gruppen.some((x) => x.id === g)), 'API für p136.a: eigene Sachen da');
    pruef(ja.gruppen.find((x) => x.id === 'uebungen')?.eintraege[0]?.href === `/uebungen/${setId}`, 'Übungsset verlinkt auf /uebungen/<id>');
    const kurz = await bb.request.get(B + '/api/sofort-suche?q=' + 'x'.repeat(150));
    pruef(kurz.status() === 400, 'zu langer Suchbegriff → 400');

    console.log('5 Handy');
    const h = await login(b, 'p136.a', PW, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.locator('button.rund[aria-label="Suchen"]').first().click();
    await h.locator('.befehle-eingabe').pressSequentially(WORT.slice(0, 6), { delay: 30 });
    pruef(await warte(() => zeileMit(h, `P136 ${WORT} Chat`).isVisible()), 'Handy: Treffer beim Tippen sichtbar');
    const breite = await h.locator('.befehle').evaluate((e) => e.getBoundingClientRect().width);
    pruef(breite <= 390, `Handy: Schnellsuche passt in die Breite (${Math.round(breite)} px)`);
    await zeileMit(h, `P136 ${WORT} Chat`).tap();
    pruef(await warte(() => new URL(h.url()).pathname === `/chats/${chatId}`), 'Handy: Tippen auf den Treffer öffnet ihn');

    console.log('6 Schalter aus: wie vorher');
    mitdenken('aus');
    await cacheLeeren(admin);
    await a.goto(B + '/');
    pruef((await a.locator('html').getAttribute('data-mitdenken')) === null, 'kein data-mitdenken');
    await schnellsuche(a, WORT.slice(0, 7));
    await a.waitForTimeout(900);
    pruef((await zeileMit(a, 'P136').count()) === 0 && (await a.locator('#befehle-liste li.befehle-gruppe').count()) === 0, 'keine Sofort-Treffer, keine Gruppen');
    pruef((await zeileMit(a, 'Frag den Tutor').count()) === 0, 'kein „Frag den Tutor“');
    pruef((await a.locator('#befehle-liste mark').count()) === 0, 'nichts markiert');
    await a.keyboard.press('Enter');
    pruef(await warte(() => a.url().includes('/suche?q=' + WORT.slice(0, 7))), 'Enter → /suche?q=… wie bisher');
    pruef((await a.locator('[data-test=sofort-liste]').count()) === 0 && (await a.locator('form[role=search] input[name=q][role=combobox]').count()) === 0, '/suche: altes Suchfeld');
    const aus = await a.request.get(B + '/api/sofort-suche?q=' + WORT);
    pruef(aus.status() === 403, 'API bei Schalter aus: 403');
    await a.goto(B + '/tutor?neu=1&frage=' + UNBEKANNT);
    await a.waitForTimeout(1200);
    const tf2 = a.locator('.tutor-seite-chat-bereich textarea:not([hidden])');
    pruef(!(await tf2.count()) || (await tf2.inputValue()) === '', 'aus: /tutor?frage= setzt nichts ein');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 300) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    try {
      if (MD_VORHER) sql(`update funktion_schalter set stufe = '${MD_VORHER}' where schluessel = 'mitdenken'`);
      else sql(`insert into funktion_schalter (schluessel, stufe) values ('mitdenken', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
      await cacheLeeren(admin);
    } catch (e) {
      console.log('  (Schalter nicht zurückgesetzt:', String(e).slice(0, 120), ')');
    }
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
