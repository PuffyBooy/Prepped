// KI-Kennzeichnung und Originale (rechtliche Prüfung 12/2026, AI Act Art. 50, UrhG; components/Tutor.tsx,
// lib/ki-kennzeichnung.ts, lib/ki-krise.ts, lib/mitschriften-hochladen.ts, app/mitschriften):
// 1 Tutor (mind14 = true, noch keine KI-Einwilligung): Häkchen „Ich bin mindestens 14 …“ ohne „oder meine Eltern sind
//   einverstanden“; nach „Einverstanden“ Kopf „KI-Tutor“ und Hinweis „Du schreibst mit einer KI. Antworten können Fehler
//   enthalten.“ unter dem Eingabefeld
// 2 KI-Lernseite (thema_info.ki): sichtbar „Von KI erstellt“, maschinenlesbar <meta name="ai-generated"> und
//   main[data-ki-erstellt]
// 3 Originale nicht teilen: Schüler:in teilt eine Datei in der Gruppe nur mit Bestätigung „eigene Mitschrift“ (ohne: 400,
//   Häkchen #ms-eigen auf /mitschriften?gruppe=…); Lehrkraft braucht die Bestätigung nicht
// 4 Krisenregel und KI-Identität stehen in den Prompts (Quelltext: Rat auf Draht 147, Telefonseelsorge 142, Notruf)
// Am Ende: Personen, Gruppe, Thema, Seite, Mitschriften weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
const ROOT = path.join(__dirname, '..', '..');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const NAME = 'p156.s';
const THEMA = 'mathematik/p156-gruppe';
const SEITE = `/${THEMA}/p156-seite`;

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  return p;
}

function aufraeumen() {
  sql(`delete from mitschrift where dateiname like 'p156-%';
    delete from seitenaufruf where thema_id = '${THEMA}';
    delete from stoff_seite where thema_id = '${THEMA}';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p156-gruppe';
    delete from klasse where name = 'p156-Lerngruppe';
    delete from "user" where username = '${NAME}';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  const S = 'p156_s-id';
  sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
    select '${S}', '${NAME}', '${NAME}@example.org', true, '${NAME}', '${NAME}', 'mitglied', 'P156', 'Test', haupt_schule_id, false, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
  sql(`insert into account (id, account_id, provider_id, user_id, password) select '${S}-acc', '${S}', 'credential', '${S}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  const L = sql(`select id from "user" where username = 'lehrer.b'`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p156-Lerngruppe', '2026/27', 'P156-KIKI', 'gruppe', '${S}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${S}', 'gruppen_admin'), (${G}, '${L}', 'gruppen_admin')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p156-gruppe', 'P156 Gruppenstoff', '2026-12-01', '', true, '${S}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${S}', ${G}, true)`);
  const bloecke = [{ id: 'p156-t', typ: 'text', md: 'P156 Text von der KI.' }];
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p156-seite', 'P156 Seite', '', '', '${JSON.stringify(bloecke)}'::jsonb, true, 10, '${S}', '${S}')`);

  const b = await chromium.launch();
  const fehler = [];
  try {
    const s = await login(b, NAME, PW);

    console.log('1 Tutor: Häkchen, Kopf und KI-Hinweis');
    await s.goto(B + '/tutor');
    const einw = s.locator('.tutor-einwilligung');
    await einw.waitFor({ timeout: 15000 }).catch(() => {});
    const et = (await einw.count()) ? await text(s, '.tutor-einwilligung') : '';
    pruef(et.includes('Ich bin mindestens 14 Jahre alt') && !et.includes('oder meine Eltern sind einverstanden'), 'Häkchen ohne „oder meine Eltern sind einverstanden“');
    await einw.locator('input[type=checkbox]').check();
    await einw.getByRole('button', { name: /Einverstanden/ }).click();
    const hinweis = s.locator('[data-ki-hinweis]');
    await hinweis.waitFor({ timeout: 15000 }).catch(() => {});
    pruef((await hinweis.count()) === 1 && (await hinweis.innerText()).includes('Du schreibst mit einer KI. Antworten können Fehler enthalten.'), 'Hinweis „Du schreibst mit einer KI …“');
    pruef((await s.locator('[data-ki-tutor]').first().innerText()).includes('KI-Tutor'), 'Kopf: „KI-Tutor“');
    pruef(sql(`select count(*) from ki_einwilligung where user_id = '${S}'`) === '1', 'KI-Einwilligung gespeichert (mindestens 14)');

    console.log('2 KI-Lernseite: sichtbar und maschinenlesbar gekennzeichnet');
    await s.goto(B + SEITE);
    await s.locator('main').waitFor({ timeout: 15000 });
    pruef((await s.locator('meta[name="ai-generated"][content="true"]').count()) === 1, '<meta name="ai-generated" content="true">');
    pruef((await s.locator('main[data-ki-erstellt="true"]').count()) === 1, 'main[data-ki-erstellt="true"]');
    pruef(/Von KI erstellt/i.test(await text(s)), 'sichtbar „Von KI erstellt“');
    sql(`update thema_info set ki = false where thema_id = '${THEMA}'`);
    await s.reload();
    pruef((await s.locator('meta[name="ai-generated"]').count()) === 0 && (await s.locator('main[data-ki-erstellt]').count()) === 0, 'ohne KI: keine Kennzeichnung');

    console.log('3 Originale: in der Gruppe nur eigene Mitschriften');
    const put = (p, name, extra) => p.context().request.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ name, fuer: 'mathematik', kurs: '', notiz: '', gruppe: String(G), ...extra })}`, { data: Buffer.from('%PDF-1.4\np156\n%%EOF\n') });
    let r = await put(s, 'p156-ohne.pdf', {});
    pruef(r.status() === 400 && /eigenen Mitschriften/.test(await r.text()), `Schüler:in ohne Bestätigung: ${r.status()}`);
    pruef(sql(`select count(*) from mitschrift where dateiname = 'p156-ohne.pdf'`) === '0', 'nichts gespeichert');
    r = await put(s, 'p156-eigen.pdf', { eigen: '1' });
    pruef(r.status() === 200, `mit Bestätigung „eigene Mitschrift“: ${r.status()}`);
    await s.goto(B + `/mitschriften?gruppe=${G}`);
    pruef((await s.locator('#ms-eigen').count()) === 1, 'Häkchen „Das ist meine eigene Mitschrift …“ beim Teilen');
    await s.goto(B + '/mitschriften');
    pruef((await s.locator('#ms-eigen').count()) === 0, 'nur für mich: kein Häkchen');
    const l = await login(b, 'lehrer.b', 'lehrer.bpass1');
    r = await put(l, 'p156-lehrer.pdf', {});
    pruef(r.status() === 200, `Lehrkraft (eigene Gruppe/Klasse) ohne Bestätigung: ${r.status()}`);
    fehler.push(...l.__fehler);
    await l.context().close();

    console.log('4 Krisenregel und KI-Identität in den Prompts');
    const lies = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
    const krise = lies('lib/ki-krise.ts');
    pruef(['147', 'rataufdraht.at', '142', '112', '144', '133', 'Vertrauensperson', 'Mobbing', 'Essstörung', 'Englisch'].every((x) => krise.includes(x)), 'lib/ki-krise.ts: Rat auf Draht, Telefonseelsorge, Notruf, Vertrauensperson');
    pruef(/KRISEN_REGEL}/.test(lies('lib/tutor.ts')) && /KI_IDENTITAET}/.test(lies('lib/tutor.ts')), 'Tutor-Prompt: Krisenregel und „nie Mensch“');
    pruef(lies('lib/ki-klaeren.ts').includes('KRISEN_REGEL_KURZ') && lies('lib/stoff-bau.ts').includes('KRISEN_REGEL_KURZ'), 'Klär-Chats: kurze Krisenregel');
    pruef(lies('lib/ki-bau.ts').includes('URHEBER_REGEL'), 'KI-Bau: eigene Worte (URHEBER_REGEL)');

    fehler.push(...s.__fehler);
    await s.context().close();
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
