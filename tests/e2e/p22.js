// RLS: Regeln direkt in der Datenbank prüfen (als Rolle prepped_nutzer mit gesetzter Person)
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { execSync } = require('child_process');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const psql = (q) => execSync(`psql ${DB} -At -v ON_ERROR_STOP=1`, { input: q, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
const sql = (q) => psql(q + ';');
const als = (id, rolle, q) => { try { return psql(`begin; set local role prepped_nutzer; set local app.user_id = '${id}'; set local app.rolle = '${rolle}';\n${q};\nrollback;`).split('\n').filter(z => z && !/^(BEGIN|SET|ROLLBACK|UPDATE \d+|DELETE \d+|INSERT \d+ \d+)$/.test(z)).join('|'); } catch (e) { return 'FEHLER: ' + (e.stderr?.toString() || e.message).split('\n')[0]; } };
const id = (u) => sql(`select id from "user" where username='${u}'`);

const A = id('schueler.a'), C = id('schueler.c'), L = id('lehrerin'), LB = id('lehrer.b'), ADM = id('admin');
// Testdaten: je ein Chat für A und C, eine Tutor-Frage für C
sql(`insert into tutor_chat (user_id, bereich, titel) values ('${A}', 'start', 'P22 Chat A'), ('${C}', 'start', 'P22 Chat C')`);
const chatC = sql(`select id from tutor_chat where titel='P22 Chat C'`);
sql(`insert into tutor_nachricht (chat_id, rolle, text) values (${chatC}, 'user', 'P22 geheim')`);

console.log('1 Grundsätzliches');
pruef(sql(`select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relrowsecurity`) === '34', '34 Tabellen mit RLS (mit schul_mitglied, Etappe 14: probeschularbeit, notenrechner, lern_tag, dranbleiben, erklaer_versuch und aufgabe_antwort; Gemeinsam lernen: lernraum, lernraum_mitglied, lernraum_antwort, lernraum_ergebnis; Unklar markieren: unklar_markierung)');
pruef(sql(`select count(*) from pg_policies where schemaname='public' and (qual='true' or with_check='true')`) === '0', 'keine Regel mit USING (true)');
pruef(sql(`select count(*) from pg_class c where c.relrowsecurity and not exists (select 1 from pg_policies p where p.tablename=c.relname)`) === '0', 'jede RLS-Tabelle hat eine Regel');
pruef(sql(`select rolsuper::text || rolbypassrls::text from pg_roles where rolname='prepped_nutzer'`) === 'falsefalse', 'prepped_nutzer: kein Superuser, umgeht RLS nicht');

console.log('2 Tutor-Chats: nur die Person selbst');
pruef(als(A, 'mitglied', `select string_agg(titel, ',') from tutor_chat where titel like 'P22%'`) === 'P22 Chat A', 'Schüler A sieht nur den eigenen Chat');
pruef(als(A, 'mitglied', `select count(*) from tutor_nachricht where chat_id=${chatC}`) === '0', 'A sieht die Nachrichten aus Cs Chat nicht');
pruef(als(ADM, 'admin', `select count(*) from tutor_chat where titel like 'P22%'`) === '0', 'auch der Admin sieht fremde Chats nicht');
pruef(als(A, 'mitglied', `update tutor_chat set titel='gehackt' where id=${chatC}; select titel from tutor_chat where id=${chatC}`) === '' && sql(`select titel from tutor_chat where id=${chatC}`) === 'P22 Chat C', 'A kann Cs Chat nicht ändern');
pruef(als(A, 'mitglied', `delete from tutor_chat where id=${chatC}`) === '' && sql(`select count(*) from tutor_chat where id=${chatC}`) === '1', 'A kann Cs Chat nicht löschen');
pruef(als(A, 'mitglied', `insert into tutor_chat (user_id, bereich, titel) values ('${C}', 'start', 'untergeschoben')`).startsWith('FEHLER'), 'A kann keinen Chat im Namen von C anlegen');

console.log('3 Abgaben: Person, Lehrkraft des Kurses, Admin');
const blatt = sql(`select id from aufgabenblatt where kurs_id=2 order by id limit 1`);
if (blatt) {
  sql(`insert into abgabe (blatt_id, user_id, beispiel) values (${blatt}, '${A}', 'P22') on conflict do nothing`);
  pruef(als(A, 'mitglied', `select count(*) from abgabe where beispiel='P22'`) === '1', 'Schüler A sieht die eigene Abgabe');
  pruef(als(C, 'mitglied', `select count(*) from abgabe where beispiel='P22'`) === '0', 'Schüler C sieht As Abgabe nicht');
  pruef(als(L, 'lehrkraft', `select count(*) from abgabe where beispiel='P22'`) === '1', 'Lehrerin des Kurses sieht sie');
  pruef(als(LB, 'lehrkraft', `select count(*) from abgabe where beispiel='P22'`) === '0', 'Lehrer eines anderen Kurses nicht');
  pruef(als(L, 'mitglied', `select count(*) from abgabe where beispiel='P22'`) === '0', 'ohne Rolle „lehrkraft“ hilft der Kurs nichts');
  pruef(als(ADM, 'admin', `select count(*) from abgabe where beispiel='P22'`) === '1', 'Admin sieht sie');
  sql(`delete from abgabe where beispiel='P22'`);
} else pruef(false, 'kein Aufgabenblatt in Kurs 2 gefunden');

console.log('4 Ohne Anmeldung');
pruef(als('', '', `select (select count(*) from tutor_chat) + (select count(*) from abgabe) + (select count(*) from tutor_frage)`) === '0', 'sieht in den RLS-Tabellen gar nichts');
pruef(als('', 'admin', `select count(*) from tutor_frage`) === '0', '„admin“ ohne Person zählt nicht');
pruef(als('', '', `insert into ki_einwilligung (user_id) values ('${A}')`).startsWith('FEHLER'), 'kann nichts anlegen');
pruef(als('', '', `select count(*) from klasse`) !== '0', 'andere Tabellen (ohne RLS) bleiben lesbar');

console.log('5 Eigene + Admin');
pruef(als(C, 'mitglied', `select count(*) from tutor_frage where user_id <> '${C}'`) === '0', 'Schüler sieht nur eigene Tutor-Fragen');
// eigene Zeile anlegen: andere Tests (je nach Aufteilung in Teile) räumen die Tutor-Fragen aus den Grunddaten weg
sql(`insert into tutor_frage (user_id, thema_id, tag) values ('${C}', 'P22', current_date)`);
pruef(Number(als(ADM, 'admin', `select count(distinct user_id) from tutor_frage`)) >= 1, 'Admin sieht Tutor-Fragen aller (Statistik)');
sql(`delete from tutor_frage where thema_id='P22'`);
pruef(als(A, 'mitglied', `select count(*) from mitschrift where user_id <> '${A}' or user_id is null`) === '0', 'Mitschriften: nur eigene');

console.log('6 Erinnerungen: Lehrkraft sieht die Zahl zu Prüfungen ihres Kurses');
const pr = sql(`select id from pruefung where kurs_id=2 order by id limit 1`);
if (pr) {
  sql(`insert into erinnerung_versand (user_id, art, bezug_id, stufe) values ('${A}', 'pruefung', ${pr}, 'p22') on conflict do nothing`);
  pruef(als(L, 'lehrkraft', `select count(*) from erinnerung_versand where stufe='p22'`) === '1', 'Lehrerin des Kurses sieht sie (nur lesen)');
  pruef(als(L, 'lehrkraft', `delete from erinnerung_versand where stufe='p22'`) === '' && sql(`select count(*) from erinnerung_versand where stufe='p22'`) === '1', '… aber löschen kann sie sie nicht');
  pruef(als(LB, 'lehrkraft', `select count(*) from erinnerung_versand where stufe='p22'`) === '0', 'Lehrer eines anderen Kurses sieht sie nicht');
  pruef(als(C, 'mitglied', `select count(*) from erinnerung_versand where stufe='p22'`) === '0', 'anderer Schüler sieht sie nicht');
  sql(`delete from erinnerung_versand where stufe='p22'`);
} else pruef(false, 'keine Prüfung in Kurs 2');

sql(`delete from tutor_chat where titel like 'P22%' or titel='untergeschoben' or titel='gehackt'`);
console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
