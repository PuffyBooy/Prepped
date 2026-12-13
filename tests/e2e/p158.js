// Kinderschutz · Melden und Blockieren (lib/blockieren.ts, lib/meldungen.ts, app/melden-aktion.ts,
// components/MeldenBlockieren.tsx, app/konto/Blockiert.tsx, app/admin/meldungen, lib/gruppen-anfrage.ts, lib/profil.ts,
// lib/postfach.ts). Schalter „melden“ ohne Zeile in den Grunddaten → Vorgabe „fertig“ (für alle).
// Eigene Personen (Kopie von schueler.a), alle Tester (für Mini-Profil und Einladen per Name):
//   p158.lena (Gruppen-Admin von p158-Gruppe und p158-Zwei), p158.max (Mitglied p158-Gruppe),
//   p158.kind (mind14 = false, zuerst in keiner Gruppe), p158.fremd (in keiner Gruppe)
// 1 Blockieren: max blockiert lena im Mini-Profil → offene Einladung zurückgezogen, lena sieht max' Profil nicht,
//   Einladen per Name geht nicht (wie „nicht gefunden“); Konto → Blockiert → Aufheben → Einladen geht wieder
// 2 Melden: max meldet lena (Mitgliederliste) und eine Datei von lena → Admin-Postfach → Meldungen; „Aus der Gruppe nehmen“
//   mit Begründung → Datei nicht mehr in der Gruppe, Postfach von max (Antwort) und lena (entfernt, ohne Namen von max)
// 3 Unter 14: kind ist für Fremde per Name nicht einladbar; kind selbst bekommt beim Einladen Fremder einen Hinweis;
//   mit gemeinsamer Gruppe geht es
// Am Ende: alle p158-Personen und Gruppen gelöscht.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { if (await f()) return true; } catch {} await new Promise((r) => setTimeout(r, 250)); } return false; };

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
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw);
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
/** Einladen per Name: Vorschau anfordern, gibt den Text des Bereichs zurück */
async function nachschlagen(p, gruppe, name) {
  await p.goto(B + '/gruppen/' + gruppe);
  await p.fill('#einladen-name', name); await p.click('#name-einladen button[type=submit]');
  await warte(async () => (await p.locator('#name-einladen .meldung.fehler').count()) > 0 || (await p.locator('[data-test="einladen-vorschau"]').count()) > 0);
  return { text: await text(p, '#name-einladen'), vorschau: (await p.locator('[data-test="einladen-vorschau"]').count()) > 0 };
}
/** Im offenen Melde-Fenster Grund wählen, Text schreiben, absenden */
async function meldenAbschicken(p, grund, inhalt) {
  const f = p.locator('[data-test="melden-fenster"]');
  await f.waitFor({ timeout: 8000 });
  await f.locator(`input[name=grund][value=${grund}]`).check();
  await f.locator('textarea[name=text]').fill(inhalt);
  await f.locator('button[type=submit]').click();
  await f.getByText('Danke, wir schauen es uns an.').waitFor({ timeout: 10000 });
}

const PW = 'schueler.apass1';
const PERSONEN = [['p158.lena', 'Lena', 'Lang', true], ['p158.max', 'Max', 'Mut', true], ['p158.kind', 'Kim', 'Klein', false], ['p158.fremd', 'Fritz', 'Fern', true]];
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

function aufraeumen() {
  sql(`delete from meldung where text like 'P158%';
    delete from klasse where name like 'p158-%';
    delete from "user" where username like 'p158%' or email like 'p158%';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, v, nn, m14] of PERSONEN) {
    const id = n.replace('.', '_') + '-id';
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', '${v}', '${nn}', haupt_schule_id, true, ${m14}, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}', 'credential', '${id}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const LENA = uid('p158.lena'), MAX = uid('p158.max'), KIND = uid('p158.kind'), FREMD = uid('p158.fremd');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p158-Gruppe', '2026/27', 'P158-GRPA', 'gruppe', '${LENA}') returning id`).split('\n')[0]);
  const G2 = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p158-Zwei', '2026/27', 'P158-GRPB', 'gruppe', '${LENA}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${LENA}', 'gruppen_admin'), (${G}, '${MAX}', 'schueler'), (${G2}, '${LENA}', 'gruppen_admin')`);
  // offene Einladung von lena an max in die zweite Gruppe – fällt beim Blockieren weg
  sql(`insert into gruppen_anfrage (klasse_id, user_id, von_id) values (${G2}, '${MAX}', '${LENA}')`);
  // eine Datei von lena in der Gruppe (nur die Zeile – gemeldet wird sie über die Liste)
  const DATEI = sql(`insert into mitschrift (user_id, dateiname, datei, groesse, typ, klasse_id) values ('${LENA}', 'p158-spick.pdf', 'p158-spick-${Date.now()}.pdf', 10, 'application/pdf', ${G}) returning id`).split('\n')[0];

  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 Blockieren verhindert Einladung und Profil');
    const max = await login(b, 'p158.max', PW); seiten.push(max);
    await max.goto(B + '/@p158.lena');
    pruef((await text(max)).includes('Lena Lang'), 'max sieht das Profil von lena (gemeinsame Gruppe)');
    pruef((await max.locator('[data-test="profil-melden"] [data-melden="person"]').count()) === 1, 'Profil: Knopf „Melden“');
    await max.locator('[data-blockieren="blockieren"]').click();
    pruef(await warte(() => sql(`select count(*) from blockierung where user_id = '${MAX}' and blockiert_id = '${LENA}'`) === '1'), 'Blockierung gespeichert');
    pruef(sql(`select status from gruppen_anfrage where klasse_id = ${G2} and user_id = '${MAX}'`) === 'zurueckgezogen', 'offene Einladung von lena zurückgezogen');
    await max.reload();
    pruef((await max.locator('[data-blockieren="aufheben"]').count()) === 1, 'Profil zeigt „Blockierung aufheben“');
    const lena = await login(b, 'p158.lena', PW); seiten.push(lena);
    pruef((await lena.request.get(B + '/@p158.max')).status() === 404, 'lena sieht das Profil von max nicht mehr (404)');
    let e = await nachschlagen(lena, G2, 'p158.max');
    pruef(!e.vorschau && e.text.includes('Niemanden mit genau diesem Benutzernamen'), 'lena kann max nicht einladen (wie „nicht gefunden“)');
    pruef(sql(`select count(*) from gruppen_anfrage where klasse_id = ${G2} and user_id = '${MAX}' and status = 'offen'`) === '0', 'keine neue Einladung');
    await max.goto(B + '/postfach');
    pruef(!(await text(max)).includes('Einladung in die Gruppe p158-Zwei'), 'Postfach von max: keine Einladung von lena');
    await max.goto(B + '/konto/profil#blockiert');
    pruef((await max.locator('#blockiert [data-blockiert="p158.lena"]').count()) === 1, 'Konto → Blockiert: lena steht drin');
    await max.locator('#blockiert [data-blockiert="p158.lena"] [data-blockieren="aufheben"]').click();
    pruef(await warte(() => sql(`select count(*) from blockierung where user_id = '${MAX}'`) === '0'), 'Aufheben: Blockierung weg');
    e = await nachschlagen(lena, G2, 'p158.max');
    pruef(e.vorschau, 'nach dem Aufheben: Einladen geht wieder (Vorschau)');

    console.log('2 Melden landet im Admin-Postfach');
    await max.goto(B + '/gruppen/' + G);
    await max.locator('[data-mitglied-melden="p158.lena"] [data-melden="person"]').click();
    await meldenAbschicken(max, 'belaestigung', 'P158 Lena schreibt gemeine Sachen.');
    const M1 = sql(`select id from meldung where text = 'P158 Lena schreibt gemeine Sachen.' and art = 'person' and grund = 'belaestigung' and user_id = '${MAX}' and ziel_user_id = '${LENA}'`);
    pruef(Boolean(M1), 'Meldung zur Person gespeichert (art, grund, betroffene Person)');
    await max.goto(B + '/gruppen/' + G);
    await max.locator('#dateien [data-melden="datei"]').first().click();
    await meldenAbschicken(max, 'unangemessen', 'P158 In der Datei ist ein Foto von mir.');
    const M2 = sql(`select id from meldung where text = 'P158 In der Datei ist ein Foto von mir.' and art = 'datei' and objekt_id = ${DATEI} and klasse_id = ${G}`);
    pruef(Boolean(M2), 'Meldung zur Datei gespeichert');
    const admin = await login(b, 'admin', 'testtest1234'); seiten.push(admin);
    await admin.goto(B + '/admin/meldungen');
    const e1 = admin.locator(`[data-meldung="${M1}"]`);
    pruef(await e1.isVisible(), 'Admin: Meldung zur Person in der Liste');
    const t1 = await e1.innerText();
    pruef(t1.includes('Belästigung oder Mobbing') && t1.includes('@p158.lena') && t1.includes('P158 Lena schreibt'), 'Grund, gemeldete Person und Text');
    const e2 = admin.locator(`[data-meldung="${M2}"]`);
    pruef((await e2.locator('[data-aktion="ausblenden"]').innerText()).includes('Aus der Gruppe nehmen'), 'Datei: „Aus der Gruppe nehmen“');
    await e2.locator('button', { hasText: '+ Begründung' }).click();
    await e2.locator('textarea[name=antwort]').fill('P158 Fotos anderer Personen nur mit Zustimmung.');
    await e2.locator('[data-aktion="ausblenden"]').click();
    pruef(await warte(() => sql(`select status from meldung where id = ${M2}`) === 'ausgeblendet'), 'Status: entfernt (ausgeblendet)');
    pruef(sql(`select coalesce(klasse_id::text, 'null') from mitschrift where id = ${DATEI}`) === 'null', 'Datei nicht mehr in der Gruppe');
    await e1.locator('[data-aktion="erledigt"]').click();
    pruef(await warte(() => sql(`select status from meldung where id = ${M1}`) === 'erledigt'), 'Meldung zur Person: erledigt');
    await max.goto(B + '/postfach');
    const pmax = await text(max);
    pruef(pmax.includes('Antwort auf deine Meldung') && pmax.includes('Wir haben es geprüft und entfernt.'), 'Postfach max: Entscheidung');
    await lena.goto(B + '/postfach');
    const plena = await text(lena);
    pruef(plena.includes('Wir haben etwas von dir entfernt') && plena.includes('P158 Fotos anderer Personen'), 'Postfach lena: entfernt, mit Begründung');
    pruef(!plena.includes('p158.max') && !plena.includes('Max Mut'), 'lena erfährt nicht, wer gemeldet hat');

    console.log('3 Kind unter 14: nicht von Fremden einladbar');
    e = await nachschlagen(lena, G2, 'p158.kind');
    pruef(!e.vorschau && e.text.includes('Niemanden mit genau diesem Benutzernamen'), 'lena (keine gemeinsame Gruppe) kann kind nicht einladen – verrät das Alter nicht');
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${KIND}', 'schueler')`);
    const kind = await login(b, 'p158.kind', PW); seiten.push(kind);
    e = await nachschlagen(kind, G, 'p158.fremd');
    pruef(!e.vorschau && e.text.includes('Unter 14 kannst du per Name nur Leute einladen'), 'kind lädt Fremde ein → Hinweis');
    pruef(sql(`select count(*) from gruppen_anfrage where user_id = '${FREMD}'`) === '0', 'keine Einladung an fremd');
    e = await nachschlagen(lena, G2, 'p158.kind');
    pruef(e.vorschau, 'mit gemeinsamer Gruppe: lena kann kind einladen');
    await kind.goto(B + '/gruppen/' + G);
    pruef((await kind.locator('[data-mitglied-melden="p158.lena"] [data-melden="person"]').count()) === 1, 'Melden auch für Kinder unter 14');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (err) {
    fail++;
    console.log('ABBRUCH', err);
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
