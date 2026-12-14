// Anfängerfreundlich · Lehrkräfte (components/LosLegen.tsx, lib/loslegen.ts, app/unterricht/page.tsx, Leerzustände):
// Eine eigene neue Lehrkraft p127.l (hinweise_gesehen ["*"] – die Checkliste ist kein Seiten-Hinweis und bleibt trotzdem),
// eine eigene Klasse „P127 8x“, eine Schülerin p127.s (noch in keiner Klasse).
// 1 Heute: „So legst du los“ 0 von 4, Schritt 1 mit lime „Kurs anlegen“, keine „Meine Kurse“-Karte, keine fremden Prüfungen
// 2 /unterricht: Kette 1–4 (Kurs = jetzt), Leerzustand „Noch kein Kurs“ mit lime Knopf, Klassen unter „Mein Stoff“
// 3 Leerzustände mit Hauptknopf: /kurse, Einreichungen, Termine, Texte, Mediathek, Einladungen
// 4 Kurs anlegen → 1 von 4 mit Ergebnis; Schülerin in die Klasse → 2 von 4 „1 Schüler:in ist in P127 Mathe.“
// 5 Ausblenden merkt sich das Konto (hinweise_gesehen), danach wieder einblenden
// 6 Thema mit Lernseite → 3 von 4; „Deine Schüler:innen sehen das noch nicht.“ + „Für Kurs freigeben“ → zugewiesen,
//   Karte und Kette sind weg
// Am Ende: Personen, Klasse, Kurs und Thema weg.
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
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');

const L = 'p127_l-id', S = 'p127_s-id';
const THEMA = 'mathematik/p127-thema';

function aufraeumen() {
  sql(`delete from kurs where name like 'P127%';
    delete from klasse where name = 'P127 8x';
    delete from stoff_seite where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p127-thema';
    delete from thema_info where thema_id = '${THEMA}';
    delete from kurs_thema where thema_id = '${THEMA}';
    delete from "user" where username like 'p127.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, rolle] of [['p127.l', 'lehrkraft'], ['p127.s', 'mitglied']]) {
    const id = n.replace('.', '_') + '-id';
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}', '${n}', '${n}@example.org', true, '${n}', '${n}', '${rolle}', 'P127', '${n.split('.')[1]}', haupt_schule_id, false, true, now(), '["*"]'::jsonb from "user" where username = 'lehrerin'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}', 'credential', '${id}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'lehrerin')`);
  }
  const KL = sql(`insert into klasse (name, code, stufe) values ('P127 8x', 'P127' || substr(md5(random()::text), 1, 6), 8) returning id`).split('\n')[0];
  // fremde Prüfungen eines anderen Kurses (z. B. lehrerin) dürfen auf „Heute“ nicht auftauchen
  const fremd = sql(`select coalesce(string_agg(titel, '|'), '') from pruefung where kurs_id is not null and datum >= current_date and datum < current_date + 60`).split('|').filter(Boolean);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const l = await login(b, 'p127.l', 'lehrerin1234');
    seiten.push(l);
    const karte = l.locator('[data-test="loslegen"]');
    const erledigt = async () => (await karte.count()) ? await karte.getAttribute('data-erledigt') : null;

    console.log('1 Heute: So legst du los 0/4');
    await l.goto(B + '/');
    pruef((await erledigt()) === '0', `Karte „So legst du los“: 0 erledigt (${await erledigt()})`);
    pruef((await text(karte.locator('.los-stand'))).toLowerCase() === '0 von 4 erledigt', '„0 von 4 erledigt“');
    pruef((await text(l.locator('.lead'))).startsWith('Vier Schritte'), `Untertitel zählt die Schritte (${await text(l.locator('.lead'))})`);
    pruef((await karte.locator('.los-schritt.jetzt').getAttribute('data-schritt')) === '1', 'Schritt 1 ist hervorgehoben');
    pruef((await karte.locator('.los-schritt.jetzt a.knopf.lime[href="/unterricht/kurs-neu"]').count()) === 1, 'lime „Kurs anlegen“');
    pruef((await karte.locator('.knopf.lime').count()) === 1, 'nur ein lime Knopf');
    pruef((await karte.getByRole('button', { name: 'Beispielkurs ausprobieren' }).count()) === 1, 'Beispielkurs als Alternative');
    pruef((await karte.locator('.los-schritt[data-schritt="3"] a[href="/unterricht/stoff"]').count()) === 1, 'Schritt 3 führt in den Baukasten');
    pruef((await l.locator('section[aria-label="Meine Kurse"]').count()) === 0, 'keine leere „Meine Kurse“-Karte');
    const pr = await text(l.locator('section[aria-label="Nächste Prüfungen"]'));
    pruef(!fremd.some((t) => pr.includes(t)), `keine Prüfungen fremder Kurse (${fremd.join(', ') || 'keine in der DB'})`);

    console.log('2 /unterricht: Kette');
    await l.goto(B + '/unterricht');
    const kette = l.locator('[data-test="kette"]');
    pruef((await kette.locator('.kette-glied').count()) === 4, 'Kette mit 4 Schritten');
    pruef((await text(kette)).includes('Kurs') && (await text(kette)).includes('Freigeben'), 'Kurs → Schüler:innen → Stoff → Freigeben');
    pruef((await kette.locator('.kette-glied').first().getAttribute('class')).includes('jetzt'), 'Kurs ist „jetzt“');
    pruef((await l.locator('#kurse h2 .los-nr').innerText()) === '1' && (await l.locator('#stoff h2 .los-nr').innerText()) === '3', 'Abschnitte nummeriert (1 Kurse, 3 Stoff)');
    pruef((await l.locator('#kurse .leer-zustand a.knopf.lime[href="/unterricht/kurs-neu"]').count()) === 1, 'Leerzustand „Noch kein Kurs“ mit lime „Kurs anlegen“');
    pruef((await text(l.locator('#klassen .la-a-kopf p'))).startsWith('Nur für Klassenvorstände'), 'Klasse erklärt');
    pruef(await l.evaluate(() => !!(document.querySelector('#stoff').compareDocumentPosition(document.querySelector('#klassen')) & Node.DOCUMENT_POSITION_FOLLOWING)), 'Klassen steht unter „Mein Stoff“');

    console.log('3 Leerzustände mit Hauptknopf');
    for (const [pfad, href] of [['/kurse', '/unterricht/kurs-neu'], ['/unterricht/einreichungen', '/unterricht/einladungen'], ['/unterricht/termine', '#plan'], ['/unterricht/texte', '/unterricht/stoff'], ['/unterricht/material', '#hochladen'], ['/unterricht/einladungen', null]]) {
      await l.goto(B + pfad);
      const lz = l.locator('.leer-zustand');
      const k = lz.locator('a.knopf.lime');
      pruef((await lz.count()) === 1 && (await k.count()) === 1 && (!href || (await k.getAttribute('href')) === href), `${pfad}: Leerzustand mit lime Knopf (${await k.first().getAttribute('href').catch(() => '–')})`);
    }

    console.log('4 Kurs anlegen, Schülerin dazu');
    // p127.l ist Klassenvorstand von „P127 8x“: beim Kurs-Anlegen bietet die App nur Klassen aus dem eigenen Umfeld an
    // (lib/kurse.ts klassenDerLehrkraftSql) – erst jetzt, damit die Leerzustände oben leer bleiben
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${KL}, '${L}', 'lehrkraft')`);
    await l.goto(B + '/unterricht/kurs-neu');
    await l.locator('#k-fach').selectOption('mathematik');
    await l.fill('#k-name', 'P127 Mathe');
    await l.locator('label.haken', { hasText: 'P127 8x' }).locator('input').check();
    await l.getByRole('button', { name: 'Kurs anlegen' }).click();
    await l.waitForURL(/\/unterricht\/kurs\/\d+/, { timeout: 15000 });
    const KURS = l.url().match(/kurs\/(\d+)/)[1];
    await l.goto(B + '/');
    pruef((await erledigt()) === '1', `1 von 4 erledigt (${await erledigt()})`);
    pruef((await text(karte.locator('.los-schritt[data-schritt="1"]'))).includes('P127 Mathe ist angelegt.'), 'Ergebnis: „P127 Mathe ist angelegt.“');
    pruef((await karte.locator('.los-schritt.jetzt').getAttribute('data-schritt')) === '2', 'jetzt: Schritt 2');
    pruef((await karte.locator(`.los-schritt.jetzt a.knopf.lime[href="/unterricht/kurs/${KURS}#schueler"]`).count()) === 1, 'lime „Code erstellen“ führt in den Kurs');
    pruef((await text(l.locator('.lead'))).startsWith('Noch 3 Schritte'), `„Noch 3 Schritte“ (${await text(l.locator('.lead'))})`);
    pruef((await l.locator('section[aria-label="Meine Kurse"]').count()) === 1, '„Meine Kurse“ ist wieder da');
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${KL}, '${S}', 'schueler')`);
    await l.reload();
    pruef((await erledigt()) === '2', `2 von 4 erledigt (${await erledigt()})`);
    pruef((await text(karte.locator('.los-schritt[data-schritt="2"]'))).includes('1 Schüler:in ist in P127 Mathe.'), `Ergebnis: „1 Schüler:in ist in P127 Mathe.“`);
    pruef((await karte.locator('.los-schritt.fertig .haken-box').count()) === 2, 'zwei Haken');

    console.log('5 Ausblenden');
    await karte.getByRole('button', { name: 'Ausblenden' }).click();
    pruef(await warte(async () => (await karte.count()) === 0), 'Karte weg');
    pruef(sql(`select hinweise_gesehen ? 'loslegen' from "user" where id = '${L}'`) === 't', 'im Konto gemerkt');
    await l.reload();
    pruef((await karte.count()) === 0, 'bleibt nach dem Neuladen weg');
    sql(`update "user" set hinweise_gesehen = '["*"]'::jsonb where id = '${L}'`);

    console.log('6 Thema mit Lernseite, freigeben');
    sql(`insert into stoff_thema (fach, slug, titel, datum, erstellt_von) values ('mathematik', 'p127-thema', 'P127 Brüche', to_char(now(), 'YYYY-MM-DD'), '${L}')`);
    sql(`insert into thema_info (thema_id, besitzer_id) values ('${THEMA}', '${L}')`);
    sql(`insert into stoff_seite (thema_id, slug, titel, erstellt_von) values ('${THEMA}', 'p127-seite', 'P127 Seite', '${L}')`);
    await l.goto(B + '/');
    pruef((await erledigt()) === '3', `3 von 4 erledigt (${await erledigt()})`);
    pruef((await text(karte.locator('.los-schritt[data-schritt="3"]'))).includes('„P127 Brüche“ hat eine Lernseite.'), 'Ergebnis Thema');
    await l.goto(B + '/unterricht');
    const zeile = l.locator('#stoff li', { hasText: 'P127 Brüche' });
    pruef((await text(zeile)).includes('Deine Schüler:innen sehen das noch nicht.'), 'Hinweis statt Plakette');
    pruef((await zeile.locator('.la-gold').count()) === 0, 'keine Plakette „keinem Kurs zugewiesen“');
    await zeile.getByRole('button', { name: 'Für Kurs freigeben' }).click();
    pruef(await warte(() => sql(`select count(*) from kurs_thema where kurs_id = ${KURS} and thema_id = '${THEMA}'`) === '1'), 'für P127 Mathe freigegeben');
    pruef(await warte(async () => (await l.locator('[data-test="kette"]').count()) === 0), 'Kette verschwindet, wenn alles erledigt ist');
    await l.goto(B + '/');
    pruef((await karte.count()) === 0, 'Heute: Karte verschwindet, wenn alles erledigt ist');
    pruef(!(await text(l.locator('.lead'))).includes('Schritt'), `Untertitel wieder normal (${await text(l.locator('.lead'))})`);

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
