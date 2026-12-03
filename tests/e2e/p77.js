// Etappe 2 · Schulverzeichnis-Import (scripts/schulverzeichnis.ts, lib/schulverzeichnis.ts) und Trennung der Schulen
// in der Datenbank (RLS auf schul_mitglied, drizzle/0046_schulen.sql):
// - Import aus einer CSV im Format von Statistik Austria: nur AHS, MS, BHS; Gemeinde im Namen, Bundesland aus der Kennzahl
// - Update: neu / geändert / aufgelassen – nichts wird gelöscht, offizielle Schulen behalten ihren Namen
// - Schutz gegen eine viel zu kurze Liste; Protokoll in schulverzeichnis_import
// - RLS: eine Person sieht nur ihre eigenen Mitgliedschaften, ein Schul-Admin nur die seiner Schule,
//   niemand macht sich selbst zum Schul-Admin
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { execFileSync } = require('child_process');
const path = require('path');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-qAt', '-v', 'ON_ERROR_STOP=1'], { input: q + ';', stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
const REPO = path.join(__dirname, '..', '..');
const importieren = (...a) => {
  try {
    return { ok: true, text: execFileSync('npx', ['tsx', 'scripts/schulverzeichnis.ts', ...a], { cwd: REPO, env: { ...process.env, DATABASE_URL: DB }, stdio: ['pipe', 'pipe', 'pipe'] }).toString() };
  } catch (e) {
    return { ok: false, text: String(e.stdout) + String(e.stderr) };
  }
};
/** als angemeldete Person (Rolle prepped_nutzer wie lib/db/index.ts) eine Abfrage ausführen */
const alsPerson = (id, rolle, q) => {
  try {
    return { ok: true, text: sql(`begin; select set_config('role','prepped_nutzer',true), set_config('app.user_id','${id}',true), set_config('app.rolle','${rolle}',true) \\g /dev/null\n${q}; commit`) };
  } catch (e) {
    return { ok: false, text: String(e.stderr || e) };
  }
};
const SKZ = "('101011','101012','101016','601018','901026','901027','901030','301076')";

(async () => {
  try {
    sql(`delete from schul_mitglied where schule_id in (select id from schule where skz in ${SKZ}); delete from schule where skz in ${SKZ}; delete from schulverzeichnis_import`);

    console.log('1 Erster Import aus der CSV (Format Statistik Austria)');
    let r = importieren('--datei', 'tests/e2e/basis/schulverzeichnis.csv', '--ebene', 'SCHULEN_2024_25');
    pruef(r.ok && /Neu: 5/.test(r.text), 'Neu: 5 (2 Zeilen übersprungen: Volksschule, Krankenpflege) – ' + r.text.split('\n')[0]);
    pruef(sql(`select count(*) from schule where skz in ('101011','901030')`) === '0', 'Volksschule und Krankenpflegeschule nicht übernommen');
    pruef(sql(`select name || '|' || ort || '|' || bundesland || '|' || schultyp || '|' || status from schule where skz = '101012'`) === 'Mittelschule Eisenstadt|Eisenstadt|Burgenland|MS|verzeichnis', 'nur „Mittelschule“ → „Mittelschule Eisenstadt“, Bundesland aus der Kennzahl, Status verzeichnis');
    pruef(sql(`select name || '|' || schultyp from schule where skz = '601018'`) === 'Bundeshandelsakademie und Bundeshandelsschule Graz|BHS', 'Name mit Ort bleibt, BMHSK → BHS');
    pruef(sql(`select slug from schule where skz = '901026'`) === 'brg-1-stubenbastei-wien', 'Slug aus Name und Ort');
    pruef(sql(`select verzeichnis_stand from schule where skz = '901026'`) === '2024-09-01', 'Stand aus der Ebene (Schuljahr 2024/25)');
    pruef(sql(`select schulart from schule where skz = '901027'`).includes('privat'), 'Privatschule erkennbar');
    pruef(sql(`select plz from schule where skz = '901026'`) === '1010' && sql(`select plz from schule where skz = '101012'`) === '', 'Wien: PLZ aus dem Bezirk (Gemeindekennziffer 90101 → 1010), sonst keine');

    console.log('2 Gleiche Datei nochmal: nichts geändert');
    r = importieren('--datei', 'tests/e2e/basis/schulverzeichnis.csv');
    pruef(r.ok && /Neu: 0 · geändert: 0 · aufgelassen: 0 · unverändert: 5/.test(r.text), r.text.split('\n')[0]);

    console.log('3 Update: neu, geändert, aufgelassen – nichts gelöscht; offizielle Schule behält den Namen');
    sql(`update schule set offiziell = true, status = 'pilot', name = 'Mein Gymnasium' where skz = '601018'`);
    const benutzt = sql(`select id from schule where skz = '101016'`);
    sql(`insert into schul_mitglied (schule_id, user_id, rolle) select ${benutzt}, id, 'schueler' from "user" where username = 'schueler.a'`);
    r = importieren('--datei', 'tests/e2e/basis/schulverzeichnis-neu.csv', '--trocken');
    pruef(r.ok && /Trockenlauf/.test(r.text) && sql(`select count(*) from schule where skz = '301076'`) === '0', 'Trockenlauf schreibt nichts');
    r = importieren('--datei', 'tests/e2e/basis/schulverzeichnis-neu.csv');
    pruef(r.ok && /Neu: 1 · geändert: 1 · aufgelassen: 1/.test(r.text), r.text.split('\n')[0]);
    pruef(sql(`select name from schule where skz = '301076'`) === 'HTL St. Pölten', 'neue Schule da');
    pruef(sql(`select name from schule where skz = '901026'`) === 'BRG 1, Stubenbastei (neu) Wien', 'geänderter Name übernommen');
    pruef(sql(`select (aufgelassen_am is not null)::text from schule where skz = '101016'`) === 'true', 'fehlende Schule als aufgelassen markiert');
    pruef(sql(`select count(*) from schul_mitglied where schule_id = ${benutzt}`) === '1', '… und nicht gelöscht (Mitglied bleibt)');
    pruef(sql(`select name from schule where skz = '601018'`) === 'Mein Gymnasium', 'offizielle Schule behält ihren Namen');
    r = importieren('--datei', 'tests/e2e/basis/schulverzeichnis.csv');
    pruef(sql(`select (aufgelassen_am is null)::text from schule where skz = '101016'`) === 'true', 'taucht sie wieder auf, ist sie nicht mehr aufgelassen');
    pruef(sql(`select count(*) from schulverzeichnis_import`) === '4', 'jeder echte Import im Protokoll (Trockenlauf nicht)');

    console.log('4 Schutz: Datei ohne die nötigen Spalten bzw. ohne passende Schulen');
    r = importieren('--datei', 'tests/e2e/basis/daten.sql');
    pruef(!r.ok && /fehlen Spalten|Keine passende/.test(r.text), 'falsche Datei → Fehler, nichts geschrieben');

    console.log('5 RLS auf schul_mitglied: jede Schule sieht nur ihre Mitglieder');
    const id = (u) => sql(`select id from "user" where username = '${u}'`);
    const [a, c, lehrerin, lehrerB] = ['schueler.a', 'schueler.c', 'lehrerin', 'lehrer.b'].map(id);
    const s1 = sql(`select id from schule where skz = '901026'`);
    const s2 = sql(`select id from schule where skz = '901027'`);
    sql(`insert into schul_mitglied (schule_id, user_id, rolle) values (${s1}, '${a}', 'schueler'), (${s1}, '${lehrerin}', 'schul_admin'), (${s2}, '${c}', 'schueler'), (${s2}, '${lehrerB}', 'schul_admin') on conflict do nothing`);
    let x = alsPerson(a, 'mitglied', `select count(*) from schul_mitglied`);
    pruef(x.ok && x.text === '2', `Schüler sieht nur eigene Mitgliedschaften (${x.text})`);
    x = alsPerson(lehrerin, 'lehrkraft', `select count(*) from schul_mitglied where schule_id = ${s1}`);
    const x2 = alsPerson(lehrerin, 'lehrkraft', `select count(*) from schul_mitglied where schule_id = ${s2}`);
    pruef(x.ok && x.text === '2' && x2.ok && x2.text === '0', `Schul-Admin sieht seine Schule (${x.text}), nicht die andere (${x2.text})`);
    x = alsPerson(lehrerin, 'lehrkraft', `update schul_mitglied set rolle = 'lehrkraft' where schule_id = ${s2} returning 1`);
    pruef(x.ok && x.text === '' && sql(`select rolle from schul_mitglied where schule_id = ${s2} and user_id = '${c}'`) === 'schueler', 'fremde Schule ändern: nichts passiert');
    x = alsPerson(a, 'mitglied', `update schul_mitglied set rolle = 'schul_admin' where user_id = '${a}' and schule_id = ${s1}`);
    pruef(!x.ok && sql(`select rolle from schul_mitglied where schule_id = ${s1} and user_id = '${a}'`) === 'schueler', 'sich selbst zum Schul-Admin machen: abgelehnt');
    x = alsPerson(c, 'mitglied', `insert into schul_mitglied (schule_id, user_id, rolle) values (${s1}, '${c}', 'schul_admin')`);
    pruef(!x.ok, 'als Schul-Admin einer fremden Schule eintragen: abgelehnt');
    x = alsPerson(c, 'mitglied', `insert into schul_mitglied (schule_id, user_id, rolle) values (${s1}, '${a}', 'schueler') on conflict do nothing`);
    pruef(!x.ok || x.text === '', 'andere Person eintragen: abgelehnt');
    x = alsPerson(lehrerin, 'lehrkraft', `update schul_mitglied set bestaetigt_durch = 'admin', bestaetigt_am = now() where schule_id = ${s1} and user_id = '${a}' returning 1`);
    pruef(x.ok && x.text === '1', 'Schul-Admin bestätigt ein Mitglied seiner Schule');
    x = alsPerson(id('admin'), 'admin', `select count(*) from schul_mitglied where schule_id in (${s1}, ${s2})`);
    pruef(x.ok && x.text === '4', 'Admin sieht alle');
    x = alsPerson('', '', `select count(*) from schul_mitglied`);
    pruef(x.ok && x.text === '0', 'ohne Anmeldung: nichts');
    x = alsPerson(a, 'mitglied', `delete from schul_mitglied where user_id = '${a}' and schule_id = ${s1} returning 1`);
    pruef(x.ok && x.text === '1', 'Schule verlassen (eigene Zeile löschen) geht');
  } catch (e) {
    fail++;
    console.log('  ✗ Abbruch:', e.message);
  } finally {
    sql(`delete from schul_mitglied where schule_id in (select id from schule where skz in ${SKZ}); delete from schule where skz in ${SKZ}; delete from schulverzeichnis_import`);
    console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
    process.exit(fail ? 1 : 0);
  }
})();
