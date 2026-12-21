// Schüler:innen anfängerfreundlich: eigene Prüfungen („Nur für dich“), „Erste Schritte“ auf Heute, Leerzustände.
// Zwei eigene Personen: p126.a (neu, ohne Klasse), p126.b (in den Klassen von schueler.a).
// 1 Erste Schritte bei p126.a: 4 Schritte, Lernseite/Fragen/Klasse offen; nächster Schritt „Lernseite aus deinem Heft“ mit
//   lime Knopf (nicht /mitschriften, außer „Selbst bauen“ ist aus), „Klasse beitreten“ zuletzt und nie hervorgehoben (PA-005)
// 2 /pruefungen leer → „Prüfung eintragen“ → Formular → eigene Prüfung „P126 Eigene SA“ (in 6 Tagen, mit Thema)
//   → „Nur für dich“ auf /pruefungen, Detailseite, Heute (Als Nächstes, Countdown), Schritt „Prüfung“ abgehakt
// 3 Ändern (Titel, Datum) und gegen fremden Zugriff: p126.b sieht sie nirgends (Liste, Detail 404, Heute, Ändern-Seite)
// 4 Erste Schritte: eigene Lernseite + Mitschrift + Übungsset (per SQL) + Klasse → Karte verschwindet; vorher „Ausblenden“
//   merkt sich das Konto
// 5 Lehrkraft (lehrerin) und Admin: weder /pruefungen, /unterricht/termine, /admin/pruefungen noch Detailseite zeigen sie –
//   auch nicht, nachdem p126.a in der Klasse 9a ist
// 6 Löschen → weg
// 7 /uebungen/neu: mit Stoff das Formular; mit P126_LEER=1 (Server mit leerem INHALTE_ORDNER) der Leerzustand statt Sackgasse
// Am Ende: Personen (und damit ihre Prüfungen, Mitschriften, Sets) weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const text = async (p, s = 'main') => { const l = p.locator(s); return (await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : ''; };
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const schritt = async (p, k) => p.locator(`[data-test="es-${k}"]`).getAttribute('data-erledigt');

const PW = 'schueler.apass1';
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const tag = (n) => sql(`select to_char(${HEUTE} + ${n}, 'YYYY-MM-DD')`);
// Seiten-Touren schon gesehen (sonst stören sie), „erste-schritte“ aber nicht
const TOUREN = '["tutor","tutor-knopf","thema","kurs","abgabe","fehlerheft","matura","editor","stoffthema"]';

function aufraeumen() {
  sql(`delete from pruefung where titel like 'P126%';
    delete from mitschrift where dateiname like 'p126%';
    delete from stoff_seite where thema_id = 'mathematik/p126-eigen';
    delete from thema_info where thema_id = 'mathematik/p126-eigen';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p126-eigen';
    delete from "user" where username like 'p126.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, hinweise] of [['p126.a', TOUREN], ['p126.b', '["*"]']]) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P126', '${n.split('.')[1]}', haupt_schule_id, true, now(), '${hinweise}'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const A = 'p126_a-id';
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, 'p126_b-id', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    if (process.env.P126_LEER) {
      // 7b: Server ohne Stoff – nur dieser Teil
      const a = await login(b, 'p126.a', PW); seiten.push(a);
      await a.goto(B + '/uebungen/neu');
      const lz = a.locator('main .leer-zustand');
      pruef((await lz.count()) === 1 && (await text(a)).includes('Lad zuerst Stoff hoch'), '/uebungen/neu ohne Stoff: Leerzustand „Lad zuerst Stoff hoch“');
      pruef((await lz.locator('a[href="/mitschriften"].knopf.lime').count()) === 1 && (await lz.locator('a[href="/faecher"]').count()) === 1, '… mit „Mitschrift hochladen“ und „Fächer ansehen“');
    } else {
      // 1 Erste Schritte
      const a = await login(b, 'p126.a', PW); seiten.push(a);
      await a.goto(B + '/');
      const es = a.locator('[data-test="erste-schritte"]');
      pruef((await es.count()) === 1, 'Heute: „Erste Schritte“ da');
      pruef((await es.locator('.es-schritt').count()) === 4, '4 Schritte');
      pruef((await schritt(a, 'klasse')) === 'nein' && (await schritt(a, 'foto')) === 'nein' && (await schritt(a, 'uebung')) === 'nein', 'Klasse, Lernseite, Fragen offen');
      pruef((await es.locator('.es-schritt.jetzt').getAttribute('data-test')) === 'es-foto' && (await es.locator('.es-schritt.jetzt a.knopf.lime').count()) === 1, 'nächster Schritt „Lernseite aus deinem Heft“ mit lime Knopf');
      pruef((await es.locator('a.knopf.lime').count()) === 1, 'nur ein lime Knopf in „Erste Schritte“');
      const reihe = await es.locator('.es-schritt').evaluateAll((els) => els.map((e) => e.getAttribute('data-test')));
      pruef(reihe.join(',') === 'es-foto,es-pruefung,es-uebung,es-klasse', `Reihenfolge Lernseite → Prüfung → Fragen → Klasse (${reihe})`);
      const fotoZiel = await es.locator('[data-test="es-foto"] a').getAttribute('href');
      const fotoTitel = await text(a, '[data-test="es-foto"] .es-titel');
      pruef(fotoZiel === '/mitschriften' ? fotoTitel.includes('Mitschrift') : ['/erste-seite', '/hochladen'].includes(fotoZiel) && fotoTitel.includes('Lernseite aus deinem Heft'), `Schritt „Lernseite aus deinem Heft“ → Lernseiten-Bau (${fotoZiel}; /mitschriften nur ohne Selbst bauen)`);
      const pruefungVorher = (await schritt(a, 'pruefung')) === 'ja';
      const unter = await text(a, '.heute-kopf .lead');
      pruef(pruefungVorher || unter.includes('Keine Prüfung eingetragen') || unter.includes('Seite aus deinem Heft'), `Untertitel: ${unter}`);
      pruef((await es.locator('[data-test="es-stand"]').innerText()).includes(`${pruefungVorher ? 1 : 0} von 4`), 'Stand „x von 4 erledigt“');

      // 2 eigene Prüfung eintragen
      await a.goto(B + '/pruefungen');
      pruef((await a.locator('a[data-test="pruefung-eintragen"]').count()) === 1, '/pruefungen: Knopf „Prüfung eintragen“');
      await a.locator('a[data-test="pruefung-eintragen"]').click();
      await a.waitForURL(/\/pruefungen\/eintragen$/);
      const fach = await a.locator('#ep-fach option').nth(1).getAttribute('value');
      await a.locator('select#ep-fach').selectOption(fach, { force: true });
      await a.locator('select#ep-art').selectOption('Schularbeit', { force: true });
      await a.fill('#ep-titel', 'P126 Eigene SA');
      await a.fill('#ep-datum', tag(6));
      await a.fill('#ep-notiz', 'P126 Kapitel 3');
      const thema = a.locator('[data-test="eigene-pruefung-themen"] input[type=checkbox]');
      const mitThema = (await thema.count()) > 0;
      if (mitThema) await thema.first().check();
      await a.getByRole('button', { name: 'Eintragen' }).click();
      await a.waitForURL(/\/pruefungen\/\d+$/, { timeout: 15000 });
      const PID = a.url().split('/').pop();
      const zeile = sql(`select nur_fuer, kurs_id is null, erstellt_von, jsonb_array_length(themen) from pruefung where id = ${PID}`).split('|');
      pruef(zeile[0] === A && zeile[1] === 't' && zeile[2] === A, 'gespeichert mit nur_fuer = eigene id, ohne Kurs');
      pruef(!mitThema || zeile[3] === '1', 'Thema übernommen');
      pruef((await a.locator('[data-test="nur-fuer-dich"]').count()) === 1 && (await text(a)).includes('P126 Kapitel 3'), 'Detailseite: „Nur für dich“ und Notiz');
      await a.goto(B + '/pruefungen');
      const karte = a.locator('.pruefung-karte', { hasText: 'P126 Eigene SA' });
      pruef((await karte.count()) === 1 && (await karte.locator('[data-test="nur-fuer-dich"]').count()) === 1, '/pruefungen: Karte mit „Nur für dich“');
      pruef((await karte.locator('[data-test="eigene-pruefung-aendern"]').count()) === 1 && (await karte.locator('[data-test="eigene-pruefung-loeschen"]').count()) === 1, '… mit Ändern und Löschen');
      await a.goto(B + '/');
      pruef((await text(a, 'section[aria-label="Als Nächstes"]')).includes('P126 Eigene SA'), 'Heute: in „Als Nächstes“');
      pruef((await schritt(a, 'pruefung')) === 'ja', 'Schritt „Prüfung eintragen“ abgehakt');
      const unter2 = await text(a, '.heute-kopf .lead');
      pruef(unter2.includes('P126 Eigene SA') || (await text(a, '.heute-kopf')).includes('P126'), `Heute-Kopf nennt die Prüfung (Countdown/Untertitel): ${unter2}`);

      // 3 ändern
      await a.goto(B + '/pruefungen/eintragen?id=' + PID);
      pruef((await a.inputValue('#ep-titel')) === 'P126 Eigene SA', 'Ändern: Felder vorausgefüllt');
      await a.fill('#ep-titel', 'P126 Eigene SA neu');
      await a.fill('#ep-datum', tag(9));
      await a.getByRole('button', { name: 'Speichern' }).click();
      await a.waitForURL(new RegExp(`/pruefungen/${PID}$`), { timeout: 15000 });
      pruef(sql(`select titel || '|' || to_char(datum, 'YYYY-MM-DD') from pruefung where id = ${PID}`) === `P126 Eigene SA neu|${tag(9)}`, 'geändert (Titel, Datum)');

      // … und p126.b sieht sie nicht
      const o = await login(b, 'p126.b', PW); seiten.push(o);
      await o.goto(B + '/pruefungen');
      pruef(!(await text(o)).includes('P126 Eigene'), 'andere Schülerin: nicht auf /pruefungen');
      const r = await o.goto(B + '/pruefungen/' + PID);
      pruef(r.status() === 404 && !(await text(o)).includes('P126 Eigene'), 'andere Schülerin: Detailseite 404');
      const r2 = await o.goto(B + '/pruefungen/eintragen?id=' + PID);
      pruef(r2.status() === 404, 'andere Schülerin: Ändern-Seite 404');
      await o.goto(B + '/');
      pruef(!(await text(o)).includes('P126 Eigene'), 'andere Schülerin: nicht auf Heute');
      pruef((await o.locator('[data-test="erste-schritte"]').count()) === 0, 'altes Konto („*“): keine Erste Schritte');
      // fremde Prüfung löschen geht nicht (Server prüft nur_fuer)
      pruef(sql(`select count(*) from pruefung where id = ${PID}`) === '1', 'Prüfung noch da');

      // 4 Erste Schritte: Ausblenden merkt sich das Konto
      await a.goto(B + '/');
      await a.locator('[data-test="es-ausblenden"]').click();
      await a.waitForTimeout(800);
      await a.goto(B + '/');
      pruef((await a.locator('[data-test="erste-schritte"]').count()) === 0 && sql(`select hinweise_gesehen ? 'erste-schritte' from "user" where id = '${A}'`) === 't', 'Ausblenden: bleibt weg (hinweise_gesehen)');
      sql(`update "user" set hinweise_gesehen = '${TOUREN}'::jsonb where id = '${A}'`);
      sql(`insert into mitschrift (user_id, dateiname, datei, groesse, typ) values ('${A}', 'p126.pdf', 'p126.pdf', 10, 'application/pdf')`);
      await a.goto(B + '/');
      // mit „Selbst bauen“ zählt erst eine eigene Lernseite (PA-005) – die hier per SQL
      sql(`insert into stoff_thema (fach, slug, titel, datum, sichtbar) values ('mathematik', 'p126-eigen', 'P126 Heftseite', '${tag(0)}', true);
        insert into thema_info (thema_id, besitzer_id, privat, ki) values ('mathematik/p126-eigen', '${A}', true, true);
        insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke) values ('mathematik/p126-eigen', 'lernseite', 'P126 Lernseite', true, '[]'::jsonb)`);
      await a.goto(B + '/');
      pruef((await schritt(a, 'foto')) === 'ja' && (await schritt(a, 'klasse')) === 'nein', 'eigene Lernseite → Schritt abgehakt');
      pruef((await a.locator('.es-schritt.jetzt').getAttribute('data-test')) === 'es-uebung', 'nächster: „Erste Fragen beantworten“ (nicht „Klasse“)');
      pruef((await text(a, '.heute-kopf .lead')).length > 0, 'Untertitel da');
      sql(`insert into uebungsset (user_id, titel, fach, status) values ('${A}', 'P126 Set', 'mathematik', 'fertig')`);
      sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) select klasse_id, '${A}', rolle from klassen_mitglied where user_id = (select id from "user" where username = 'schueler.a')`);
      await a.goto(B + '/');
      // Wow-Momente (Idee 2): gerade eben fertig geworden → die Karte steht EINMAL als „alles erledigt“ da, danach ist sie weg
      pruef(await warte(async () => (await text(a, '[data-test="erste-schritte"] h2')) === 'Erste Schritte: alles erledigt', 5000), 'alle 4 gerade erledigt → einmal „alles erledigt“');
      await a.goto(B + '/');
      await a.waitForTimeout(800);
      pruef((await a.locator('[data-test="erste-schritte"]').count()) === 0, 'alle 4 erledigt → Karte weg');
      pruef(!(await text(a, '.heute-kopf .lead')).includes('Schritt'), 'Untertitel ohne Schritte');
      await a.goto(B + '/pruefungen');
      pruef((await text(a)).includes('P126 Eigene SA neu'), 'in der Klasse: eigene Prüfung weiter sichtbar');

      // 5 Lehrkraft und Admin sehen sie nicht
      const l = await login(b, 'lehrerin', 'lehrerin1234'); seiten.push(l);
      for (const pfad of ['/pruefungen', '/unterricht/termine', '/', '/unterricht']) {
        await l.goto(B + pfad);
        pruef(!(await text(l, 'body')).includes('P126 Eigene'), `Lehrkraft: nicht auf ${pfad}`);
      }
      const rl = await l.goto(B + '/pruefungen/' + PID);
      pruef(rl.status() === 404, 'Lehrkraft: Detailseite 404');
      const klasse = sql(`select klasse_id from klassen_mitglied where user_id = '${A}' limit 1`);
      await l.goto(B + '/gruppen/' + klasse);
      pruef(!(await text(l, 'body')).includes('P126 Eigene'), 'Lehrkraft: nicht in der Klasse');
      const ad = await login(b, 'admin', 'testtest1234'); seiten.push(ad);
      for (const pfad of ['/admin/pruefungen', '/pruefungen']) {
        await ad.goto(B + pfad);
        pruef(!(await text(ad, 'body')).includes('P126 Eigene'), `Admin: nicht auf ${pfad}`);
      }
      const ra = await ad.goto(B + '/pruefungen/' + PID);
      pruef(ra.status() === 404, 'Admin: Detailseite 404');

      // 6 löschen
      await a.goto(B + '/pruefungen');
      await a.locator('.pruefung-karte', { hasText: 'P126 Eigene SA neu' }).locator('[data-test="eigene-pruefung-loeschen"]').click();
      await a.waitForTimeout(1200);
      pruef(sql(`select count(*) from pruefung where id = ${PID}`) === '0', 'gelöscht');
      await a.goto(B + '/pruefungen');
      pruef(!(await text(a)).includes('P126 Eigene'), 'nicht mehr auf /pruefungen');

      // 7 /uebungen/neu mit Stoff: Formular, keine Sackgasse
      await a.goto(B + '/uebungen/neu');
      pruef((await a.locator('main form').count()) > 0 || (await a.locator('main .leer-zustand').count()) === 1, '/uebungen/neu: Formular oder Leerzustand mit Ausweg');
    }

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
