// p224 – Heute für neue Schüler:innen und nach der ersten eigenen Seite (Product Audit 16.12.2026, PA-004/PA-005;
//   app/Heute.tsx, components/ErsteSchritte.tsx, components/ErsteSeiteStart.tsx, lib/erste-schritte.ts, lib/erste-seite.ts).
// Eigene Person p224.a (Tester, mind14, Tour gesehen – kein Start-Fenster), Schalter „selbst_bauen“ für Tester an.
// 1 Neues Konto: „Erste Schritte“ mit „Lernseite aus deinem Heft“ zuerst und als einziger lime Knopf (→ /erste-seite oder
//   /hochladen, kein /mitschriften), Reihenfolge Lernseite → Prüfung → Fragen → Klasse, „Klasse beitreten“ nicht
//   hervorgehoben; Untertitel nennt die Seite aus dem Heft; das Wochenziel (falls an) steht nicht vor „Erste Schritte“
// 2 Bau läuft (stoff_bau „baut“, per SQL, im Tutorial gestartet): Schritt „Wird gerade gebaut.“, nirgends „In ein paar Minuten“
// 3 Bau fertig (Thema, Seite mit Kurz-Check, ki_auftrag per SQL): Karte „Deine Seite „P224 Zelle“ ist fertig.“ mit Link auf
//   die echte Seite, keine Karte „Weitermachen“, Schritt „Lernseite“ abgehakt, Weiterlernen zeigt die Seite,
//   „Fragen üben“ führt dorthin; die Seite lädt
// 4 Vorschau der eigenen Seite: Besuch zählt fürs Weiterlernen (seitenaufruf), Kurz-Check auswerten → „erste-fragen“,
//   auf Heute „Erste Fragen beantworten“ abgehakt und die Karte „… ist fertig“ weg
// 5 „Ausblenden“ der Fertig-Karte merkt sich das Konto (seite-fertig-weg)
// Keine Fehler im Browser. Am Ende: Person, Thema, Seite, Stapel weg, Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login');
  await p.fill('#benutzername', n);
  const feld = p.locator('#passwort');
  if (!((await feld.count()) && (await feld.isVisible()))) await p.click('#mit-passwort');
  await p.fill('#passwort', pw);
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForTimeout(300);
  return p;
}
const text = async (p, s = 'main') => { const l = p.locator(s); return (await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : ''; };
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const schritt = async (p, k) => p.locator(`[data-test="es-${k}"]`).getAttribute('data-erledigt');

const PW = 'schueler.apass1';
const A = 'p224_a-id';
const THEMA = 'mathematik/p224-zelle';
// Seiten-Touren schon gesehen (sonst stören sie), „erste-schritte“ aber nicht
const TOUREN = '["tutor","tutor-knopf","thema","kurs","abgabe","fehlerheft","matura","editor","stoffthema"]';
const SEITE = JSON.stringify([
  { id: 'p224t', typ: 'text', md: 'Die Zelle ist die kleinste Einheit des Lebens.' },
  { id: 'p224q', typ: 'quiz', titel: 'Kurz-Check', fragen: [{ frage: 'Was ist die kleinste Einheit des Lebens?', antworten: ['Die Zelle', 'Das Organ', 'Das Gewebe'], richtig: 0, erklaerung: 'Alles Lebende besteht aus Zellen.' }] },
]).replace(/'/g, "''");

function aufraeumen() {
  sql(`delete from ki_auftrag where thema_id = '${THEMA}';
    delete from seitenaufruf where thema_id like '${THEMA}%';
    delete from stoff_seite where thema_id = '${THEMA}';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p224-zelle';
    delete from "user" where username = 'p224.a';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  // Selbst bauen: für Tester an (Vorgabe); stand der Schalter auf „aus“, kurz auf „tester“ (Zwischenspeicher: 30 s)
  const sbVorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'selbst_bauen'), '')`);
  if (sbVorher === 'aus') {
    sql(`update funktion_schalter set stufe = 'tester', schule_id = null where schluessel = 'selbst_bauen'`);
    await new Promise((r) => setTimeout(r, 31000));
  }
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, mind14, tester, tour_gesehen_am, hinweise_gesehen)
    select '${A}', 'p224.a', 'p224.a@example.org', true, 'p224.a', 'p224.a', 'mitglied', 'P224', 'a', haupt_schule_id, true, true, now(), '${TOUREN}'::jsonb from "user" where username = 'schueler.a'`);
  sql(`insert into account (id, account_id, provider_id, user_id, password) select 'p224_a-acc', '${A}', 'credential', '${A}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 Neues Konto: Lernseite aus dem Heft zuerst');
    const a = await login(b, 'p224.a', PW); seiten.push(a);
    await a.goto(B + '/');
    const es = a.locator('[data-test="erste-schritte"]');
    pruef(await warte(async () => (await es.count()) === 1, 10000), 'Heute: „Erste Schritte“ da');
    const reihe = await es.locator('.es-schritt').evaluateAll((els) => els.map((e) => e.getAttribute('data-test')));
    pruef(reihe.join(',') === 'es-foto,es-pruefung,es-uebung,es-klasse', `Reihenfolge Lernseite → Prüfung → Fragen → Klasse (${reihe})`);
    pruef((await es.locator('.es-schritt.jetzt').getAttribute('data-test')) === 'es-foto', 'hervorgehoben: „Lernseite aus deinem Heft“');
    pruef((await es.locator('a.knopf.lime').count()) === 1 && (await es.locator('[data-test="es-foto"] a.knopf.lime').count()) === 1, 'einziger lime Knopf: Lernseite bauen');
    pruef((await text(a, '[data-test="es-foto"] .es-titel')).includes('Lernseite aus deinem Heft'), 'Titel „Lernseite aus deinem Heft“');
    const fotoZiel = await es.locator('[data-test="es-foto"] a').getAttribute('href');
    pruef(['/erste-seite', '/hochladen'].includes(fotoZiel), `Schritt führt zum Lernseiten-Bau (${fotoZiel})`);
    pruef((await es.locator('a[href="/mitschriften"]').count()) === 0, 'kein /mitschriften als Schritt');
    pruef((await es.locator('[data-test="es-klasse"] a.knopf.lime').count()) === 0 && (await es.locator('[data-test="es-klasse"].jetzt').count()) === 0, '„Klasse beitreten“ zuletzt, nicht hervorgehoben');
    pruef((await text(a, '.heute-kopf .lead')).includes('Seite aus deinem Heft'), `Untertitel: ${await text(a, '.heute-kopf .lead')}`);
    const wz = a.locator('[data-test="wochenziel"]');
    if (await wz.count()) {
      const nachher = await a.evaluate(() => {
        const s = document.querySelector('[data-test="erste-schritte"]');
        const w = document.querySelector('[data-test="wochenziel"]');
        return Boolean(s && w && s.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      pruef(nachher, 'Wochenziel steht unter „Erste Schritte“ (nicht als erster Block)');
    } else pruef(true, '(Wochenziel aus – nichts zu prüfen)');
    pruef((await a.locator('[data-test="es-seite-fertig"]').count()) === 0, 'noch keine Karte „… ist fertig“');

    console.log('2 Bau läuft');
    const BAU = sql(`insert into stoff_bau (user_id, fach, privat, status) values ('${A}', 'mathematik', true, 'baut') returning id`).split('\n')[0];
    sql(`update "user" set hinweise_gesehen = hinweise_gesehen || '["erste-seite-bau-${BAU}"]'::jsonb where id = '${A}'`);
    await a.goto(B + '/');
    await es.waitFor({ timeout: 10000 });
    pruef((await text(a, '[data-test="es-foto"]')).includes('Wird gerade gebaut'), `Schritt: „Wird gerade gebaut.“ (${await text(a, '[data-test="es-foto"]')})`);
    const karte = a.locator('[data-test="es-karte"]');
    if (await karte.count()) pruef((await text(a, '[data-test="es-karte"]')).includes('Wird gerade gebaut'), 'Karte „Deine erste Seite“: „Wird gerade gebaut“');
    pruef(!(await text(a, 'main')).includes('In ein paar Minuten'), 'kein Minutenversprechen auf Heute');

    console.log('3 Bau fertig: Karte „… ist fertig“');
    sql(`update stoff_bau set status = 'erledigt', fertig_am = now() where id = ${BAU}`);
    sql(`insert into stoff_thema (fach, slug, titel, datum, sichtbar) values ('mathematik', 'p224-zelle', 'P224 Zelle', to_char(now(), 'YYYY-MM-DD'), true)`);
    sql(`insert into thema_info (thema_id, besitzer_id, privat, ki) values ('${THEMA}', '${A}', true, true)`);
    const SID = sql(`insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke, erstellt_von) values ('${THEMA}', 'lernseite', 'Lernseite', true, '${SEITE}'::jsonb, '${A}') returning id`).split('\n')[0];
    sql(`insert into ki_auftrag (user_id, art, thema_id, seite_id, vorlage, status) values ('${A}', 'neu', '${THEMA}', ${SID}, 'stoff', 'fertig')`);
    await a.goto(B + '/');
    const fertig = a.locator('[data-test="es-seite-fertig"]');
    pruef(await warte(async () => (await fertig.count()) === 1, 10000), 'Karte „… ist fertig“ da');
    pruef((await text(a, '[data-test="es-seite-fertig"]')).includes('Deine Seite „P224 Zelle“ ist fertig.'), `Text: ${await text(a, '[data-test="es-seite-fertig"]')}`);
    const link = await fertig.locator('[data-test="es-seite-fertig-link"]').getAttribute('href');
    pruef(link === `/${THEMA}/lernseite`, `Link auf die echte Seite (${link})`);
    pruef((await text(a, '[data-test="es-seite-fertig-link"]')) === 'Lernseite öffnen', 'Knopf „Lernseite öffnen“');
    pruef((await a.locator('[data-test="es-karte"]').count()) === 0, 'keine Karte „Weitermachen“ mehr');
    pruef(!(await text(a, 'main')).includes('In ein paar Minuten'), 'kein „In ein paar Minuten“');
    pruef((await schritt(a, 'foto')) === 'ja', 'Schritt „Lernseite aus deinem Heft“ abgehakt');
    pruef((await schritt(a, 'uebung')) === 'nein' && (await a.locator('[data-test="es-uebung"] a').getAttribute('href')) === link, '„Erste Fragen beantworten“ offen und führt zur eigenen Seite');
    const weiter = await text(a, 'section[aria-label="Weiterlernen"]');
    pruef(weiter.includes('P224 Zelle') && !weiter.includes('Noch nichts angefangen'), `Weiterlernen zeigt die eigene Seite (${weiter.slice(0, 80)})`);
    const r = await a.goto(B + link);
    pruef(r.status() === 200 && (await text(a, 'main')).includes('kleinste Einheit'), 'echte Lernseite lädt');

    console.log('4 Vorschau: Kurz-Check beantworten');
    const aufrufeVorher = Number(sql(`select count(*) from seitenaufruf where user_id = '${A}'`));
    await a.goto(B + `/hochladen/vorschau/${SID}`);
    pruef(Number(sql(`select count(*) from seitenaufruf where user_id = '${A}' and thema_id = '${THEMA}/lernseite'`)) > 0 && Number(sql(`select count(*) from seitenaufruf where user_id = '${A}'`)) > aufrufeVorher, 'Vorschau zählt als Besuch (seitenaufruf)');
    const quiz = a.locator('.bk-antworten').first();
    await quiz.locator('[role="radio"]').first().click();
    await a.getByRole('button', { name: 'Auswerten' }).first().click();
    pruef(await warte(async () => sql(`select hinweise_gesehen ? 'erste-fragen' from "user" where id = '${A}'`) === 't', 10000), 'Kurz-Check ausgewertet → „erste-fragen“ gemerkt');
    await a.goto(B + '/');
    await es.waitFor({ timeout: 10000 });
    pruef((await schritt(a, 'uebung')) === 'ja', '„Erste Fragen beantworten“ abgehakt');
    pruef((await a.locator('[data-test="es-seite-fertig"]').count()) === 0, 'Karte „… ist fertig“ weg (Fragen beantwortet)');
    pruef((await text(a, 'section[aria-label="Weiterlernen"]')).includes('P224 Zelle'), 'Weiterlernen: eigene Seite');

    console.log('5 Ausblenden der Fertig-Karte');
    sql(`update "user" set hinweise_gesehen = (select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements_text(hinweise_gesehen) x where x <> 'erste-fragen') where id = '${A}'`);
    sql(`delete from aufgabe_antwort where user_id = '${A}'; delete from fehlerheft where user_id = '${A}'`);
    await a.goto(B + '/');
    pruef(await warte(async () => (await a.locator('[data-test="es-seite-fertig"]').count()) === 1, 10000), 'Karte wieder da (ohne beantwortete Fragen)');
    await a.locator('[data-test="es-seite-fertig"] button').click();
    pruef(await warte(async () => sql(`select hinweise_gesehen ? 'seite-fertig-weg' from "user" where id = '${A}'`) === 't', 10000), 'Ausblenden gemerkt (seite-fertig-weg)');
    await a.goto(B + '/');
    await a.waitForTimeout(500);
    pruef((await a.locator('[data-test="es-seite-fertig"]').count()) === 0, 'bleibt weg');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
    if (sbVorher === 'aus') sql(`update funktion_schalter set stufe = 'aus' where schluessel = 'selbst_bauen'`);
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
