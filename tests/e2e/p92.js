// Konto neu (app/konto/layout.tsx, app/konto/page.tsx, app/konto/<bereich>/page.tsx, lib/konto-bereiche.ts, lib/geraete.ts):
// - Übersicht /konto: Profilkopf, Konto-Check (email, schule, erinnerungen, passkey, zwei-faktor), 7 Kacheln, Menü links
// - jede der 7 Bereichsseiten lädt mit ihrer Überschrift, das Menü markiert sie, die wichtigsten Abschnitte sind da
// - alte Links /konto#erinnerungen, /konto#eltern, /konto#code führen in den passenden Bereich (app/konto/AnkerWeiche.tsx);
//   Konto-Menü oben: „Mitgliedschaft“ → /konto/plan, „Einstellungen“ → /konto/darstellung
// - Profilbild: Farbe wählen → user.bild_farbe gespeichert, nach dem Neuladen im Menü links und im Profilkopf
// - ein Feld für alle Codes (Konto → Schule): Klassen-Code → in der Klasse, Plus-Code → Plan Plus über „Einlösecode“
// - Geräte: dieselbe Person in zwei Browsern → 2 Zeilen, eine „dieses Gerät“; „Überall sonst abmelden“ beendet die andere
//   Sitzung (dort dann /konto → /login); ein einzelnes Gerät abmelden geht auch
// - Handy (390 px): Menü weg, Kacheln als Liste untereinander, in den Bereichen „‹ Konto“ zurück
// - dunkel: alle Seiten ohne Fehler im Browser, Karten dunkel
// - Lehrkraft: „Lehrkraft“ und „unterrichtet …“; Admin: Plan „alles frei“, kein Code-Feld, keine „Mitgliedschaft“ im Menü
// - „Als Nutzer ansehen“ und Demo: Passkeys, Zwei-Faktor, Geräte und Code-Feld ausgeblendet, nichts änderbar
// Am Ende: Klasse P92, Codes und Zuweisungen weg, Startphase-Einstellung und Profilbild-Farbe wie vorher, Demo beendet.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
const S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

const BEREICHE = [
  ['profil', 'Profil', ['#bild', '#name', '#nummer', '#wer-sieht-was']],
  ['schule', 'Schule & Klassen', ['#schulen', '#klassen', '#code']],
  // Mitgliedschaft (Etappe 6.3): Überschrift je nach Plan, darum Kopfzeile statt h1; Code einlösen unter Schule & Klassen
  ['plan', 'Mitgliedschaft', ['#plan', '[data-paket="plus"]']],
  ['sicherheit', 'Anmeldung & Sicherheit', ['#e-mail', '#anmeldewege', '#passwort', '#passkeys', '#zwei-faktor', '#geraete']],
  ['benachrichtigungen', 'Benachrichtigungen', ['#erinnerungen', '#kalender']],
  ['darstellung', 'Darstellung & Hilfe', ['#einstellungen', '#hilfe']],
  ['daten', 'Daten & Privatsphäre', ['#ki', '#meine-daten', '#loeschen']],
];
const KLASSEN_CODE = 'P92KLASSE';
const PLUS_CODE = 'P92PLUSABC';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

async function neu(b, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const checks = (p) => p.locator('#konto-check li[data-check]').evaluateAll((li) => li.map((x) => [x.getAttribute('data-check'), x.getAttribute('data-erledigt')]));
const angemeldet = async (p) => { await p.goto(B + '/konto'); return !new URL(p.url()).pathname.startsWith('/login'); };

// vorher merken, am Ende zurücksetzen
const startphaseVorher = sql(`select wert from einstellung where schluessel = 'plaene_startphase'`);
const farbeVorher = sql(`select coalesce(bild_farbe, '') from "user" where username = 'schueler.a'`);
function aufraeumen() {
  sql(`delete from klassen_mitglied where klasse_id in (select id from klasse where code = '${KLASSEN_CODE}')`);
  sql(`delete from klasse where code = '${KLASSEN_CODE}'`);
  sql(`delete from plan_zuweisung where code_id in (select id from einloese_code where notiz like 'P92%')`);
  sql(`delete from einloese_code where notiz like 'P92%'`);
  if (startphaseVorher) sql(`update einstellung set wert = '${startphaseVorher.replace(/'/g, "''")}' where schluessel = 'plaene_startphase'`);
  else sql(`delete from einstellung where schluessel = 'plaene_startphase'`);
  sql(`update "user" set bild_farbe = ${farbeVorher ? `'${farbeVorher}'` : 'null'} where username = 'schueler.a'`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const b = await chromium.launch();
  const fehler = [];
  let demo = null;
  try {
    console.log('1 Übersicht');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    await a.goto(B + '/konto');
    pruef((await text(a, 'h1')).startsWith('Hallo'), 'Überschrift „Hallo …“: ' + (await text(a, 'h1')));
    pruef((await text(a, '.konto-profilkopf')).includes('@schueler.a') && (await text(a, '.konto-profilkopf')).includes('Schüler:in'), 'Profilkopf mit @Benutzername und Rolle');
    const c1 = await checks(a);
    pruef(c1.map(([k]) => k).join() === 'email,schule,erinnerungen,passkey,zwei-faktor' && c1.every(([, e]) => e === 'ja' || e === 'nein'), 'Konto-Check: ' + c1.map((x) => x.join('=')).join(' '));
    const balken = Number(await a.locator('#konto-check [role=progressbar]').getAttribute('aria-valuenow'));
    pruef(balken === c1.filter(([, e]) => e === 'ja').length, `Fortschritt ${balken} = erledigte Punkte`);
    const los = await a.locator('#konto-check li[data-check="passkey"] a').getAttribute('href').catch(() => null);
    pruef(c1.find(([k]) => k === 'passkey')?.[1] === 'ja' || los === '/konto/sicherheit#passkeys', '„Los“ beim Passkey → /konto/sicherheit#passkeys');
    const kacheln = await a.locator('a.konto-kachel[data-kachel]').evaluateAll((as) => as.map((x) => x.getAttribute('data-kachel') + '>' + x.getAttribute('href')));
    pruef(kacheln.join() === BEREICHE.map(([s]) => `${s}>/konto/${s}`).join(), '7 Kacheln: ' + kacheln.join(' '));
    pruef(await a.locator('nav.konto-menue').isVisible(), 'Menü links sichtbar (Computer)');
    const menue = await a.locator('nav.konto-menue a').evaluateAll((as) => as.map((x) => x.getAttribute('href')));
    pruef(['/konto', ...BEREICHE.map(([s]) => `/konto/${s}`)].every((h) => menue.includes(h)), 'Menü: Übersicht und 7 Bereiche');
    pruef((await a.locator('nav.konto-menue a[href="/konto"]').getAttribute('aria-current')) === 'page', 'Menü: Übersicht markiert');
    pruef(!(await text(a)).includes('Schnell erreichbar'), '„Schnell erreichbar“ gibt es nicht mehr');

    console.log('2 Die 7 Bereiche');
    for (const [slug, titel, teile] of BEREICHE) {
      const r = await a.goto(B + '/konto/' + slug);
      const h1 = (await text(a, 'h1')).trim();
      const fehlt = [];
      for (const t of teile) if ((await a.locator(t).count()) === 0) fehlt.push(t);
      const an = await a.locator(`nav.konto-menue a[data-bereich="${slug}"]`).getAttribute('aria-current');
      pruef(r.status() === 200 && (h1 === titel || (slug === 'plan' && (await text(a, '.konto-eyebrow')).toLowerCase().includes('mitgliedschaft'))) && fehlt.length === 0 && an === 'page', `/konto/${slug}: „${h1}“, Menü markiert` + (fehlt.length ? ', fehlt: ' + fehlt.join(' ') : ''));
    }
    await a.goto(B + '/konto/plan');
    pruef((await a.locator('#plan [data-verbrauch]').count()) === 2, 'Plan: Verbrauch (Tutor-Fragen heute, Hochlade-Stapel)');
    await a.goto(B + '/konto/darstellung');
    pruef((await a.locator('#hilfe a[href="/?tour=1"]').count()) === 1 && (await a.locator('#hilfe a[href="/hilfe"]').count()) === 1, 'Darstellung & Hilfe: Tour und Hilfe-Seiten');

    console.log('3 Alte Links und Konto-Menü oben');
    for (const [alt, neuUrl] of [['erinnerungen', '/konto/benachrichtigungen#erinnerungen'], ['eltern', '/konto/daten#eltern'], ['code', '/konto/schule#code']]) {
      await a.goto(B + '/konto/profil'); // von woanders kommen, damit /konto#… wirklich neu lädt
      await a.goto(B + '/konto#' + alt);
      const da = await a.waitForURL((u) => u.pathname + u.hash === neuUrl, { timeout: 10000 }).then(() => true, () => false);
      pruef(da, `/konto#${alt} → ${neuUrl} (${a.url().replace(B, '')})`);
    }
    await a.locator('.kopf [data-menue="konto"] > button').click();
    const kopf = await a.locator('.kopf [data-menue="konto"] .menue-liste a').evaluateAll((as) => as.map((x) => x.textContent.trim() + '>' + x.getAttribute('href')));
    pruef(kopf.includes('Mein Konto>/konto') && kopf.includes('Mitgliedschaft>/konto/plan') && kopf.includes('Einstellungen>/konto/darstellung') && !kopf.some((x) => x.startsWith('Meine Daten')), 'Konto ▾: ' + kopf.join(' '));
    await a.locator('.kopf [data-menue="konto"] .menue-liste a', { hasText: 'Einstellungen' }).click();
    await a.waitForURL(/\/konto\/darstellung$/, { timeout: 10000 }).catch(() => {});
    pruef(a.url().endsWith('/konto/darstellung') && (await text(a, 'h1')) === 'Darstellung & Hilfe', 'Konto ▾ → Einstellungen öffnet Darstellung & Hilfe');

    console.log('4 Profilbild');
    await a.goto(B + '/konto/profil');
    await a.locator('#bild button[data-farbe="lila"]').click();
    pruef(await warte(() => sql(`select coalesce(bild_farbe, '') from "user" where username = 'schueler.a'`) === 'lila'), 'Farbe „Lila“ gespeichert (user.bild_farbe)');
    await a.reload();
    pruef((await a.locator('#bild button[data-farbe="lila"]').getAttribute('aria-checked')) === 'true' && (await a.locator('#bild [role=radio][aria-checked="true"]').count()) === 1, 'nach dem Neuladen: Lila gewählt');
    const lila = 'rgb(124, 77, 214)';
    const bg = (sel) => a.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
    pruef((await bg('nav.konto-menue .konto-bild')) === lila && (await bg('.konto-profilkopf .konto-bild')) === lila, 'Menü links und Profilkopf zeigen das Bild in Lila');
    pruef((await text(a, '.konto-menue .konto-bild')) === 'AA', 'Initialen „AA“ (Anna Albrecht)');
    pruef((await text(a, '#nummer')).includes('#' + sql(`select nummer from "user" where username = 'schueler.a'`)), 'Profil: Nummer mit „Kopieren“-Zeile');

    console.log('5 Ein Feld für alle Codes');
    sql(`insert into einstellung (schluessel, wert) values ('plaene_startphase', '${JSON.stringify({ an: false, bis: '2026-01-01', vorlaufTage: 30, gruenderMonate: 0 })}')
      on conflict (schluessel) do update set wert = excluded.wert, aktualisiert_am = now()`);
    sql(`insert into klasse (name, code, art) values ('P92 Klasse', '${KLASSEN_CODE}', 'klasse')`);
    sql(`insert into einloese_code (code, plan_id, laufzeit_tage, max_einloesungen, notiz) values ('${PLUS_CODE}', (select id from plan where schluessel = 'plus'), 30, 1, 'P92 Test')`);
    await a.goto(B + '/konto/plan');
    pruef((await text(a, '#plan [data-plan-name]')) === 'Gratis', 'vorher: Plan Gratis');
    await a.goto(B + '/konto/schule');
    const feld = a.locator('#code input[name=code]');
    const meldung = async () => ((await a.locator('#code .meldung').count()) ? text(a, '#code .meldung') : '');
    const einloesen = async (code, art) => {
      const vorher = await meldung();
      await feld.fill(code);
      await a.locator('#code').getByRole('button', { name: 'Einlösen' }).click();
      // auf die NEUE Meldung warten (die vom letzten Code steht sonst noch da)
      await warte(async () => (await a.locator(`#code .meldung.${art}`).count()) === 1 && (await meldung()) !== vorher);
      return meldung();
    };
    let m = await einloesen('P92-FALSCH-1', 'fehler');
    pruef(/gibt es nicht/.test(m), 'falscher Code: ' + m);
    m = await einloesen('p92k-lasse', 'ok');
    pruef(m.includes('Du bist jetzt in der Klasse P92 Klasse'), 'Klassen-Code (klein, mit Strich): ' + m);
    pruef(sql(`select count(*) from klassen_mitglied km join klasse k on k.id = km.klasse_id where k.code = '${KLASSEN_CODE}' and km.user_id = '${uid('schueler.a')}'`) === '1', 'in der Klasse (klassen_mitglied)');
    pruef(await warte(async () => (await text(a, '#klassen')).includes('P92 Klasse')), 'Konto → Schule listet die Klasse');
    m = await einloesen('p92p-lusa-bc', 'ok');
    pruef(/Eingelöst/.test(m), 'Plus-Code im selben Feld: ' + m);
    pruef(sql(`select count(*) from plan_zuweisung where ziel_art = 'person' and ziel_id = '${uid('schueler.a')}' and grund = 'code' and code_id = (select id from einloese_code where code = '${PLUS_CODE}')`) === '1', 'plan_zuweisung angelegt (grund code)');
    await a.goto(B + '/konto/plan');
    pruef(/Plus/.test(await text(a, '#plan [data-plan-name]')) && /Einlösecode/.test(await text(a, '#plan [data-plan-quelle]')), 'Konto → Plan: Plus über „Einlösecode“');
    await a.goto(B + '/konto');
    pruef((await text(a, 'a.konto-kachel[data-kachel="plan"]')).includes('Plus'), 'Kachel „Mitgliedschaft“ zeigt Plus');
    fehler.push(...a.__fehler);

    console.log('6 Angemeldete Geräte');
    const lb = uid('lehrer.b');
    sql(`delete from session where user_id = '${lb}'`);
    const g1 = await login(b, 'lehrer.b', 'lehrer.bpass1');
    const g2 = await login(b, 'lehrer.b', 'lehrer.bpass1', { viewport: { width: 390, height: 844 }, userAgent: IPHONE, isMobile: true, hasTouch: true });
    await g1.goto(B + '/konto/sicherheit');
    const zeilen = g1.locator('#geraete [data-geraet]');
    pruef((await zeilen.count()) === 2, `2 Geräte in der Liste (${await zeilen.count()})`);
    pruef((await zeilen.filter({ hasText: 'dieses Gerät' }).count()) === 1, 'genau eins ist „dieses Gerät“');
    pruef((await zeilen.filter({ hasNotText: 'dieses Gerät' }).first().innerText()).includes('iPhone · Safari'), 'das andere: „iPhone · Safari“');
    const html = await g1.content();
    pruef(!sql(`select string_agg(token, ' ') from session where user_id = '${lb}'`).split(' ').some((t) => t && html.includes(t)), 'keine Sitzungs-Tokens in der Seite');
    await g1.getByRole('button', { name: 'Überall sonst abmelden' }).click();
    await g1.locator('#geraete .meldung.ok').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await g1.locator('#geraete .meldung').count()) === 1 && (await text(g1, '#geraete .meldung')).includes('1 anderes Gerät ist abgemeldet'), 'Meldung „1 anderes Gerät ist abgemeldet.“');
    pruef(await warte(async () => (await zeilen.count()) === 1), 'Liste: nur noch dieses Gerät');
    pruef(sql(`select count(*) from session where user_id = '${lb}'`) === '1', 'in der Datenbank nur noch eine Sitzung');
    pruef(!(await angemeldet(g2)), 'das andere Gerät muss sich neu anmelden (/konto → /login)');
    pruef(await angemeldet(g1), 'dieses Gerät bleibt angemeldet');
    // ein einzelnes Gerät abmelden
    const g3 = await login(b, 'lehrer.b', 'lehrer.bpass1');
    await g1.goto(B + '/konto/sicherheit');
    pruef((await zeilen.count()) === 2, 'neue Anmeldung erscheint in der Liste');
    await zeilen.filter({ hasNotText: 'dieses Gerät' }).first().getByRole('button', { name: 'Abmelden' }).click();
    await g1.locator('#geraete .meldung.ok').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await text(g1, '#geraete')).includes('Das Gerät ist abgemeldet'), 'einzelnes Gerät abgemeldet');
    pruef(!(await angemeldet(g3)) && (await angemeldet(g1)), 'nur das abgemeldete Gerät ist draußen');
    fehler.push(...g1.__fehler, ...g2.__fehler, ...g3.__fehler);
    await g2.context().close(); await g3.context().close();

    console.log('7 Handy');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await h.goto(B + '/konto');
    pruef(await h.locator('nav.konto-menue').isHidden(), 'Handy: Menü links ausgeblendet');
    const kb = await h.locator('a.konto-kachel').evaluateAll((as) => as.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width)]; }));
    pruef(kb.length === 7 && kb.every(([x, , w]) => x === kb[0][0] && w === kb[0][2]) && kb.every(([, y], i) => i === 0 || y > kb[i - 1][1]), 'Kacheln als Liste untereinander');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nichts ragt seitlich hinaus');
    await h.screenshot({ path: S + 'p92-handy-uebersicht.png', fullPage: true });
    await h.locator('a.konto-kachel[data-kachel="sicherheit"]').click();
    await h.waitForURL(/\/konto\/sicherheit$/);
    const zurueck = h.locator('a.konto-zurueck');
    pruef(await zurueck.isVisible() && (await zurueck.innerText()).includes('‹ Konto'), 'Bereich am Handy: „‹ Konto“ sichtbar');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Sicherheit: nichts ragt seitlich hinaus');
    await zurueck.click();
    await h.waitForURL(/\/konto$/, { timeout: 10000 }).catch(() => {});
    pruef(new URL(h.url()).pathname === '/konto', '„‹ Konto“ führt zur Übersicht');
    await a.goto(B + '/konto/profil');
    pruef(await a.locator('a.konto-zurueck').isHidden(), 'am Computer kein „‹ Konto“');
    fehler.push(...h.__fehler);
    await h.context().close();

    console.log('8 Dunkel');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    let dunkel = true;
    for (const pfad of ['/konto', ...BEREICHE.map(([s]) => '/konto/' + s)]) {
      await d.goto(B + pfad);
      const hell = await d.locator('.konto-karte, .panel, .ms-paket, .app-kachel').first().evaluate((e) => { const [r, g, bl] = getComputedStyle(e).backgroundColor.match(/\d+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; });
      if (hell > 110) { dunkel = false; console.log('    hell:', pfad, hell); }
    }
    await d.goto(B + '/konto');
    await d.screenshot({ path: S + 'p92-dunkel.png', fullPage: true });
    pruef(dunkel, 'dunkel: Karten auf allen 8 Seiten dunkel');
    pruef(d.__fehler.length === 0, 'dunkel: keine Fehler im Browser' + (d.__fehler.length ? ': ' + d.__fehler.join(' | ') : ''));
    await d.context().close();

    console.log('9 Lehrkraft und Admin');
    // die Lehrerin unterrichtet die Klasse P92 (in den Grunddaten unterrichtet sie über Kurse, nicht als Klassen-Lehrkraft)
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values ((select id from klasse where code = '${KLASSEN_CODE}'), '${uid('lehrerin')}', 'lehrkraft')`);
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/konto');
    const lk = await text(l, '.konto-profilkopf');
    pruef((await text(l, '.konto-profilkopf [data-rolle]')) === 'Lehrkraft' && lk.includes('unterrichtet P92 Klasse'), 'Lehrkraft: Abzeichen „Lehrkraft“ und „unterrichtet P92 Klasse“: ' + lk);
    await l.goto(B + '/konto/schule');
    pruef((await text(l, '#klassen h2')) === 'Meine Klassen und Gruppen' && (await text(l, '#klassen')).includes('du unterrichtest hier'), 'Konto → Schule: „du unterrichtest hier“');
    await l.goto(B + '/konto/benachrichtigungen');
    pruef((await text(l, '#erinnerungen')).includes('Prüfungen meiner Kurse'), 'Lehrkraft-Erinnerung im Bereich Benachrichtigungen');
    fehler.push(...l.__fehler);

    const ad = await login(b, 'admin', 'testtest1234');
    await ad.goto(B + '/konto/plan');
    pruef((await text(ad, '#plan [data-plan-quelle]')).includes('alles frei'), 'Admin: Plan „alles frei“');
    pruef((await ad.locator('#plan-code').count()) === 0 && (await ad.locator('[data-verbrauch]').count()) === 0, 'Admin: kein Code-Feld, kein Verbrauch');
    await ad.goto(B + '/konto');
    pruef((await text(ad, 'a.konto-kachel[data-kachel="plan"]')).includes('Als Admin ist alles frei'), 'Admin: Kachel „Als Admin ist alles frei“');
    pruef(!(await checks(ad)).some(([k]) => k === 'schule'), 'Admin: Konto-Check ohne „Schule wählen“');
    await ad.locator('.kopf [data-menue="konto"] > button').click();
    pruef(!(await text(ad, '.kopf [data-menue="konto"] .menue-liste')).includes('Mitgliedschaft'), 'Admin: keine „Mitgliedschaft“ im Konto-Menü');
    await ad.keyboard.press('Escape');

    console.log('10 Als Nutzer ansehen');
    await ad.goto(B + '/admin/nutzer');
    const zeileA = ad.locator('tr', { hasText: 'a@x.at' });
    await zeileA.locator('.la-menue > summary').click(); // Aktionen stecken im ⋯-Menü der Zeile
    await zeileA.getByRole('button', { name: 'Ansehen', exact: true }).click();
    await ad.waitForSelector('.ansicht-leiste', { timeout: 15000 });
    await ad.goto(B + '/konto');
    pruef((await text(ad, '.konto-hinweis')).includes('Du siehst das Konto von @schueler.a'), 'Hinweis „Du siehst das Konto von @schueler.a“');
    const ca = (await checks(ad)).map(([k]) => k);
    pruef(!ca.includes('passkey') && !ca.includes('zwei-faktor') && (await ad.locator('#konto-check a').count()) === 0, 'Konto-Check ohne Passkey/Zwei-Faktor und ohne „Los“');
    await ad.goto(B + '/konto/sicherheit');
    pruef((await ad.locator('#geraete, #passkeys, #zwei-faktor').count()) === 0, 'Sicherheit: Geräte, Passkeys, Zwei-Faktor ausgeblendet');
    await ad.goto(B + '/konto/schule');
    pruef((await ad.locator('#code').count()) === 0, 'Schule: kein Code-Feld');
    await ad.goto(B + '/konto/profil');
    pruef((await ad.locator('#bild button[data-farbe]:not([disabled])').count()) === 0, 'Profilbild nicht änderbar');
    await ad.getByRole('button', { name: 'Zurück zum Admin' }).click();
    await ad.waitForURL(/\/admin\/nutzer/, { timeout: 15000 });
    fehler.push(...ad.__fehler);

    console.log('11 Demo');
    demo = await neu(b);
    await demo.goto(B + '/demo');
    await demo.getByRole('button', { name: /Demo starten als Schüler/ }).click();
    await demo.waitForURL(B + '/', { timeout: 20000 });
    await demo.goto(B + '/konto');
    const cd = (await checks(demo)).map(([k]) => k);
    pruef(!cd.includes('passkey') && !cd.includes('zwei-faktor'), 'Demo: Konto-Check ohne Passkey/Zwei-Faktor');
    await demo.goto(B + '/konto/sicherheit');
    pruef((await demo.locator('#geraete, #passkeys, #zwei-faktor').count()) === 0 && (await demo.locator('#passwort').count()) === 1, 'Demo: Sicherheit ohne Geräte, Passkeys, Zwei-Faktor');
    await demo.goto(B + '/konto/profil');
    await demo.locator('#bild button[data-farbe="rosa"]').click();
    await demo.locator('#bild .meldung.fehler').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await demo.locator('#bild .meldung.fehler').count()) === 1, 'Demo: Profilbild ändern gesperrt (Meldung)');
    pruef(sql(`select count(*) from "user" where demo_welt is not null and bild_farbe is not null`) === '0', 'Demo: nichts gespeichert');
    await demo.getByRole('button', { name: 'Demo beenden' }).click();
    await demo.waitForURL(B + '/', { timeout: 15000 });
    fehler.push(...demo.__fehler);
    demo = null;

    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  if (demo) await demo.getByRole('button', { name: 'Demo beenden' }).click().catch(() => {});
  await b.close();
  aufraeumen();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
