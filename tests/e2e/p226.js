// p226 · HQ-Schnittstelle (lib/hq/*, app/api/intern/hq/…, Admin → Sicherheit → „Schlüssel fürs HQ“)
// 1 Ohne und mit falschem Schlüssel: 401, keine Daten, Eintrag „abgewiesen“ im Protokoll (ohne den Schlüssel selbst)
// 2 Admin stellt einen Schlüssel aus (große Aktion): Klartext nur einmal sichtbar, in der Datenbank nur der Hash
// 3 Mit dem Schlüssel: Lese-Routen antworten im Vertragsformat, Konto unter 14 liefert nutzung null, keine Mail-Adressen
// 4 Aktion „sperren“ über die Schnittstelle sperrt das Konto wirklich (Login geht nicht), „entsperren“ hebt es auf
// 5 Notfall-Einsicht nur mit Rolle Owner und Grund, mit Frist; Banner auf der Personenseite im Admin
// 6 Admin sperrt den Schlüssel: der nächste Aufruf ist sofort 401; alles steht im Protokoll
// Die Formen aller Routen prüft ausführlicher tests/einheit/hq-schnittstelle.ts (gegen die Schemas des Vertrags).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const kopf = (key, extra = {}) => ({ authorization: `Bearer ${key}`, 'x-hq-vertrag': '2', 'x-hq-akteur': 'konto-p226', 'x-hq-rolle': 'Owner', 'x-hq-anfrage': crypto.randomUUID(), ...extra });
const hq = (pfad, key, o = {}) => fetch(B + '/api/intern/hq/' + pfad, { method: o.body ? 'POST' : 'GET', headers: { ...kopf(key, o.kopf), ...(o.body ? { 'content-type': 'application/json' } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
async function neu(b) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, extraHTTPHeaders: { 'x-real-ip': '198.51.100.226' } });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  return { p, drin: await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 8000 }).then(() => true).catch(() => false) };
}

(async () => {
  sql('delete from rate_limit');
  const b = await chromium.launch();
  let schluesselId = null;
  const lauf = Date.now().toString(36);
  const NAME = `p226 Test ${lauf}`;
  try {
    console.log('1 Ohne gültigen Schlüssel: 401 und Protokoll');
    const vor = Number(sql(`select count(*) from protokoll where bereich = 'hq' and text like 'HQ-Zugriff abgewiesen%'`));
    let r = await fetch(B + '/api/intern/hq/konten', { headers: { 'x-hq-vertrag': '2' } });
    pruef(r.status === 401, `ohne Schlüssel: Status ${r.status}`);
    const falsch = 'pphq_FALSCHERSCHLUESSELp226abcdefghijklmnopqrstuvw';
    r = await hq('konten', falsch);
    const text = await r.text();
    pruef(r.status === 401 && !/konten|nummer|benutzername/.test(text.replace(/"fehler"[^}]*}/, '')), 'falscher Schlüssel: 401 ohne Daten');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'hq' and text like 'HQ-Zugriff abgewiesen%'`)) >= vor + 2, 'beide Abweisungen stehen im Protokoll');
    pruef(sql(`select count(*) from protokoll where text like '%FALSCHERSCHLUESSEL%'`) === '0', 'der falsche Schlüssel steht nicht im Protokoll');
    pruef((await fetch(B + '/api/intern/hq/konten', { headers: { 'x-forwarded-for': '203.0.113.9', authorization: 'Bearer x'.repeat(5) } })).status === 404, 'von außen (öffentliche IP im Kopf): 404 wie nicht vorhanden');

    console.log('2 Admin stellt einen Schlüssel aus');
    const { p: a, drin } = await login(b, 'admin', 'testtest1234');
    pruef(drin, 'Admin angemeldet');
    await a.goto(B + '/admin/sicherheit');
    pruef(await a.locator('#hq-schluessel').isVisible(), 'Abschnitt „Schlüssel fürs HQ“ sichtbar');
    await a.fill('#hq-schluessel-name', NAME);
    await a.click('[data-test=hq-ausstellen]');
    await a.locator('[data-test=hq-schluessel-klartext]').waitFor({ timeout: 10000 });
    const key = (await a.locator('[data-test=hq-schluessel-klartext]').innerText()).trim();
    pruef(/^pphq_[A-Za-z0-9_-]{43}$/.test(key), 'Schlüssel wird einmal angezeigt');
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    schluesselId = sql(`select id from hq_schluessel where name = '${NAME}' order by id desc limit 1`);
    pruef(sql(`select hash from hq_schluessel where id = ${schluesselId}`) === hash, 'in der Datenbank steht der SHA-256-Hash');
    pruef(sql(`select count(*) from hq_schluessel where hash = '${key}' or praefix = '${key}'`) === '0', 'der Klartext steht nicht in der Datenbank');
    pruef(sql(`select count(*) from protokoll where bereich = 'hq' and text like '%${key}%'`) === '0' && sql(`select count(*) from protokoll where bereich = 'hq' and text like '%${NAME}%ausgestellt%'`) === '1', 'Protokoll: ausgestellt, aber ohne den Schlüssel');
    await a.reload();
    pruef(!(await a.content()).includes(key) && (await a.locator('[data-test=hq-schluessel-liste]').innerText()).includes(NAME), 'nach dem Neuladen nur noch Name und Anfang in der Liste');

    console.log('3 Lesen mit dem Schlüssel');
    r = await hq('kennzahlen?tage=7', key);
    let j = await r.json();
    pruef(r.status === 200 && j.daten.zeitraumTage === 7 && Array.isArray(j.daten.konten.verlauf) && j.daten.konten.verlauf.length === 7 && typeof j.stand === 'string', 'kennzahlen im Vertragsformat');
    for (const pfad of ['ki-kosten', 'server', 'datenschutz-anfragen', 'meldungen', 'schul-anfragen', 'schul-zugaenge', 'wuensche', 'umfragen']) {
      r = await hq(pfad, key);
      pruef(r.status === 200 && 'daten' in (await r.json()), `${pfad}: 200 mit daten`);
    }
    r = await hq('konten', key);
    const roh = await r.text();
    j = JSON.parse(roh);
    pruef(r.status === 200 && j.daten.konten.length > 0 && !/@/.test(roh) && !/"(email|name|vorname|nachname)"/.test(roh), 'konten: Basisdaten, keine Mail-Adressen, keine Namen');
    const ziel = sql(`select id from "user" where username = 'schueler.c'`);
    // ein Konto ohne bestätigtes „mindestens 14“ (Grunddaten: die meisten Schüler:innen)
    // (die Grunddaten haben nur Konten mit bestätigtem Alter 14: schueler.a wird für den Test auf „nicht bestätigt“ gesetzt, am Ende zurück)
    const jung = sql(`update "user" set mind14 = null where username = 'schueler.a' returning id`).split('\n')[0];
    r = await hq('konten/' + jung, key);
    j = await r.json();
    pruef(r.status === 200 && j.daten.altersgruppe === 'u14' && j.daten.nutzung === null, 'Konto ohne bestätigtes Alter 14: altersgruppe u14, nutzung null');

    // Umfragen: feste Stellen, Stelle aus/an über das HQ, im Prepped-Admin sichtbar (Einstellung) und im Protokoll
    r = await hq('umfragen', key);
    j = await r.json();
    pruef(r.status === 200 && j.daten.umfragen.length === 8 && j.daten.umfragen.every((u) => u.anonym === true && u.mindestAlter === 14 && u.aufbewahrungMonate === 12), 'umfragen: die 8 festen Stellen mit den Regeln des Vertrags');
    r = await hq('aktionen/umfrage-status', key, { body: { umfrageId: 'abgabe', status: 'pausiert' } });
    pruef(r.status === 200 && sql(`select wert from einstellung where schluessel = 'umfragen_stellen_aus'`).split(',').includes('abgabe'), 'umfrage-status pausiert: Stelle ist in Prepped aus');
    r = await hq('aktionen/umfrage-status', key, { body: { umfrageId: 'abgabe', status: 'aktiv' } });
    pruef(r.status === 200 && !sql(`select coalesce((select wert from einstellung where schluessel = 'umfragen_stellen_aus'), '')`).split(',').includes('abgabe'), 'umfrage-status aktiv: Stelle ist wieder an');
    r = await hq('aktionen/umfrage-anlegen', key, { body: { name: 'Freie Umfrage', fragen: [{ typ: 'skala', text: 'Wie war es?' }], ausloeser: 'nach_7_tagen', zielgruppe: 'schueler_ab14', anteilMax: 0.1, laufzeitTage: 14, status: 'entwurf', mindestAlter: 14, nurMitZustimmung: true, anonym: true, aufbewahrungMonate: 12, proPersonSperreTage: 14 } });
    pruef(r.status === 422 && (await r.json()).fehler.code === 'umfrage_frei_nicht_moeglich', 'umfrage-anlegen: freie Umfrage wird mit klarem 422 abgelehnt');

    console.log('4 Sperren und Entsperren wirken');
    const grund = `Test p226 ${lauf} mit ausreichend langem Grund`;
    r = await hq('aktionen/sperren', key, { body: { kontoId: ziel, grund }, kopf: { 'x-hq-rolle': 'Support' } });
    pruef(r.status === 403 && sql(`select coalesce(banned, false) from "user" where id = '${ziel}'`) === 'f', 'Rolle Support darf nicht sperren (403), nichts geändert');
    r = await hq('aktionen/sperren', key, { body: { kontoId: ziel, grund } });
    pruef(r.status === 200 && (await r.json()).daten.ok === true, 'sperren: 200');
    pruef(sql(`select banned from "user" where id = '${ziel}'`) === 't', 'Konto ist gesperrt');
    const gesperrt = await login(b, 'schueler.c', 'schueler.cpass1');
    pruef(!gesperrt.drin, 'gesperrtes Konto kann sich nicht anmelden');
    await gesperrt.p.context().close();
    pruef(sql(`select count(*) from protokoll where bereich = 'hq' and text like '%gesperrt. Grund: ${grund}%'`) === '1', 'Protokoll mit Grund');
    r = await hq('aktionen/entsperren', key, { body: { kontoId: ziel, grund: 'Test p226 wieder frei, Grund lang genug' } });
    pruef(r.status === 200 && sql(`select coalesce(banned, false) from "user" where id = '${ziel}'`) === 'f', 'entsperren: Konto wieder frei');
    sql('delete from rate_limit; delete from login_fehlversuch');
    const frei = await login(b, 'schueler.c', 'schueler.cpass1');
    pruef(frei.drin, 'entsperrtes Konto kann sich wieder anmelden');
    // Datenschutz: „Meine Daten herunterladen“ hinterlässt einen Vorgang, den das HQ liest (nur Art, Nummer, Status)
    const dl = await frei.p.evaluate(async () => (await fetch('/api/konto/daten')).status);
    r = await hq('datenschutz-anfragen', key);
    j = await r.json();
    const dsZeile = j.daten.anfragen.find((x) => x.kontoId === ziel && x.art === 'export');
    pruef(dl === 200 && dsZeile && dsZeile.status === 'erledigt' && /^#\d+$/.test(dsZeile.kontoNummer) && Object.keys(dsZeile).sort().join() === 'art,eingang,erledigtAm,id,identitaetGeprueft,kontoId,kontoNummer,status,unter14', 'Datenexport steht als erledigter Datenschutz-Vorgang im HQ, ohne Inhalte');
    await frei.p.context().close();

    console.log('5 Notfall-Einsicht');
    const einGrund = `Test p226 Notfall ${lauf} mit ausreichend langem Grund`;
    r = await hq('aktionen/notfall-einsicht-start', key, { body: { kontoId: jung, grund: einGrund, dauerMin: 10 }, kopf: { 'x-hq-rolle': 'Admin' } });
    pruef(r.status === 403, 'nur Owner: andere Rolle 403');
    r = await hq('aktionen/notfall-einsicht-start', key, { body: { kontoId: jung, grund: einGrund, dauerMin: 10 } });
    j = await r.json();
    pruef(r.status === 200 && /^\/admin\/nutzer\//.test(j.daten.adminPfad) && Math.abs((Date.parse(j.daten.bis) - Date.now()) / 60000 - 10) < 1, 'Verweis und Frist (10 Minuten), keine Inhalte');
    pruef(Object.keys(j.daten).sort().join() === 'adminPfad,bis,einsichtId,ok', 'Antwort enthält nur ok, einsichtId, bis, adminPfad');
    await a.goto(B + j.daten.adminPfad);
    pruef(await a.locator('[data-test=notfall-einsicht]').isVisible() && (await a.locator('[data-test=notfall-einsicht]').innerText()).includes('Test p226 Notfall'), 'Banner „Notfall-Einsicht“ auf der Personenseite im Admin, mit Grund');
    r = await hq('aktionen/notfall-einsicht-ende', key, { body: { kontoId: jung } });
    await a.reload();
    pruef(r.status === 200 && (await a.locator('[data-test=notfall-einsicht]').count()) === 0, 'beendet: Banner weg');

    console.log('6 Admin sperrt den Schlüssel');
    await a.goto(B + '/admin/sicherheit');
    await a.locator(`tr[data-schluessel="${schluesselId}"] [data-test=hq-sperren]`).click();
    await a.locator('[data-test=hq-sperren-ja]').click();
    await a.locator(`tr[data-schluessel="${schluesselId}"]`).getByText('gesperrt').waitFor({ timeout: 10000 });
    pruef(sql(`select gesperrt_am is not null from hq_schluessel where id = ${schluesselId}`) === 't', 'Schlüssel gesperrt');
    r = await hq('konten', key);
    pruef(r.status === 401, 'der nächste Aufruf mit dem gesperrten Schlüssel: 401');
    pruef(sql(`select count(*) from protokoll where bereich = 'hq' and text like '%${NAME}%gesperrt%'`) === '1', 'Protokoll: Schlüssel gesperrt');
    pruef(sql(`select zuletzt_benutzt_am is not null from hq_schluessel where id = ${schluesselId}`) === 't', '„zuletzt benutzt“ ist gesetzt');
    pruef(a.__fehler.length === 0, 'keine Fehler im Browser ' + a.__fehler.join(' | '));
  } finally {
    // aufräumen: Schlüssel, Einsichten, Anfragen; Konto wie vorher
    sql(`delete from hq_schluessel where name like 'p226 Test %'; delete from hq_einsicht where grund like 'Test p226%'; delete from hq_aktion_anfrage; update "user" set banned = false, ban_reason = null where username = 'schueler.c'; update "user" set mind14 = true where username = 'schueler.a'`);
    await b.close();
  }
  console.log(`\n${ok} bestanden, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
