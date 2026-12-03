// Etappe 3 · KI-Kostenbremse (lib/kostenbremse.ts, Admin → Nutzung):
// - kleines Gesamtbudget (1 $) und Kosten in ki_nutzung (2 $) per SQL → gedrosselt
// - Schüler: Tutor zeigt das Drossel-Limit (3 Fragen pro Tag), die 4. Frage wird abgelehnt (429, limit 3);
//   „Neues Übungsset“ (budgetStand) zeigt die freundliche Pause-Meldung
// - Admin: nie gedrosselt (Tutor-Limit nicht 3), sieht unter Admin → Nutzung den Stand (gedrosselt, Anteil) und die Aufschlüsselung,
//   speichert die Einstellungen (Drossel-Limit 4 → Schüler hat 4), ki_budget wird angelegt (gedrosselt)
// - danach: Budget zurück, Kosten und Zähler weg
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const lit = (s) => (s === null ? 'null' : `'${String(s).replace(/'/g, "''")}'`);
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const HEUTE = `(now() at time zone 'Europe/Vienna')::date`;
const MONAT = `to_char(now() at time zone 'Europe/Vienna', 'YYYY-MM')`;
const BREMSE = (e) => sql(`insert into einstellung (schluessel, wert) values ('kostenbremse', ${lit(JSON.stringify(e))}) on conflict (schluessel) do update set wert = excluded.wert`);
const altBremse = sql(`select coalesce((select wert from einstellung where schluessel = 'kostenbremse'), '<keine>')`);

function aufraeumen() {
  if (altBremse === '<keine>') sql(`delete from einstellung where schluessel = 'kostenbremse'`);
  else sql(`update einstellung set wert = ${lit(altBremse)} where schluessel = 'kostenbremse'`);
  sql(`delete from ki_nutzung where zweck = 'p81_test'`);
  sql(`delete from ki_budget where monat = ${MONAT}`);
  sql(`delete from tutor_frage where thema_id = 'p81' or (user_id in (select id from "user" where username in ('schueler.a', 'admin')) and tag = ${HEUTE})`);
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  sql(`insert into ki_einwilligung (user_id, version) select id, '2026-12-03' from "user" where username in ('schueler.a', 'admin') on conflict (user_id) do update set version = excluded.version`);
  const sa = sql(`select id from "user" where username = 'schueler.a'`);
  const b = await chromium.launch();
  const fehler = [];
  const fuss = async (p) => {
    await p.goto(B + '/tutor');
    await p.locator('.tutor-fuss').first().waitFor({ timeout: 15000 });
    return p.locator('.tutor-fuss').first().innerText();
  };
  try {
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    console.log('1 Ohne Drosselung');
    BREMSE({ an: true, budgetDollar: 80, warnProzent: 80, drosselFragen: 3, uploadsPausieren: true });
    let t = await fuss(s);
    const vorher = Number((/von (\d+) Fragen heute/.exec(t) || [])[1]);
    pruef(vorher > 3, `Tutor-Limit aus dem Plan (${vorher} Fragen)`);

    console.log('2 Budget aufgebraucht → gedrosselt');
    sql(`insert into ki_nutzung (user_id, zweck, modell, eingabe_tokens, ausgabe_tokens, kosten_mikro) values ('${sa}', 'p81_test', 'claude-opus-5-5', 1000, 1000, 2000000)`);
    BREMSE({ an: true, budgetDollar: 1, warnProzent: 80, drosselFragen: 3, uploadsPausieren: true });
    t = await fuss(s);
    pruef(/Noch 3 von 3 Fragen heute/.test(t), `Schüler: Drossel-Limit 3 (${t.split('\n')[0]})`);
    sql(`insert into tutor_frage (user_id, thema_id, tag) select '${sa}', 'p81', ${HEUTE} from generate_series(1, 3)`);
    const r = await s.evaluate(async () => {
      const a = await fetch('/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bereich: 'allgemein/alle', verlauf: [{ rolle: 'user', text: 'P81 Hallo' }] }) });
      return { st: a.status, j: await a.json().catch(() => ({})) };
    });
    pruef(r.st === 429 && r.j.limit === 3, `4. Frage abgelehnt: ${r.st}, limit ${r.j.limit} (${r.j.fehler})`);
    pruef(sql(`select count(*) from tutor_frage where user_id = '${sa}' and tag = ${HEUTE}`) === '3', 'keine Frage dazugebucht');
    await s.goto(B + '/uebungen/neu');
    const neu = await s.locator('main').innerText();
    pruef(neu.includes('sehr beliebt') && neu.includes('Ab dem 1.'), 'Neues Übungsset: freundliche Pause-Meldung');

    console.log('3 Admin: nie gedrosselt, sieht die Bremse');
    const a = await login(b, 'admin', 'testtest1234');
    t = await fuss(a);
    pruef(!/von 3 Fragen heute/.test(t), `Admin nicht gedrosselt (${t.split('\n')[0]})`);
    await a.goto(B + '/admin/nutzung');
    const kb = a.locator('#kostenbremse');
    await kb.waitFor({ timeout: 15000 });
    const zeile = await kb.locator('tr[data-budget="gesamt"]').innerText();
    pruef(/gedrosselt/.test(zeile) && /1,00 \$/.test(zeile) && /\d{3,} %/.test(zeile), `Stand gesamt: ${zeile.replace(/\s+/g, ' ')}`);
    pruef((await a.locator('#kosten-aufgabe').innerText()).includes('p81_test'), 'Aufschlüsselung nach Aufgabe zeigt die Kosten');
    pruef((await a.locator('#kosten-modell').innerText()).includes('claude-opus-5-5'), 'Aufschlüsselung nach Modell');
    pruef(await a.locator('#kosten-tag tr').count() >= 2 && await a.locator('#kosten-plan tr').count() >= 2 && await a.locator('#kosten-schule tr').count() >= 2, 'nach Tag, Plan und Schule');
    await a.fill('#kb-fragen', '4');
    await a.locator('#bremse-formular button[type=submit]').click();
    await a.locator('#bremse-formular .meldung.ok').waitFor({ timeout: 10000 });
    const gespeichert = JSON.parse(sql(`select wert from einstellung where schluessel = 'kostenbremse'`));
    pruef(gespeichert.drosselFragen === 4 && gespeichert.budgetDollar === 1 && gespeichert.an === true, 'Einstellungen gespeichert: ' + JSON.stringify(gespeichert));
    pruef(sql(`select gedrosselt from ki_budget where ziel_art = 'gesamt' and ziel_id = '' and monat = ${MONAT}`) === 't', 'ki_budget: gesamt gedrosselt');
    t = await fuss(s);
    pruef(/Noch 1 von 4 Fragen heute/.test(t), `Schüler: jetzt 4 (${t.split('\n')[0]})`);

    console.log('4 Budget zurück → nicht mehr gedrosselt');
    BREMSE({ an: true, budgetDollar: 80, warnProzent: 80, drosselFragen: 3, uploadsPausieren: true });
    t = await fuss(s);
    pruef(new RegExp(`von ${vorher} Fragen heute`).test(t), `Schüler wieder beim Plan-Limit (${t.split('\n')[0]})`);

    fehler.push(...s.__fehler, ...a.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
