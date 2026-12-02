// Etappe 8 · Teil A: Kurz-IDs, Admin-Suche über jede Kennung, Gruppen-Links, Personenkarte, Konten zusammenführen,
// Schul-Filter und Sortieren in Admin-Listen.
// Eigene Testdaten per SQL: Schule „P102 Schule“, Personen p102.a, p102.b (Doppel-Konto von a), p102.fremd,
// Gruppe „P102 Physik für Träumer“ (p102.a Gruppen-Admin, p102.b Mitglied), Gruppe „P102 Zweite“ (nur p102.b).
// 1 Kurz-IDs: Konto → Profil zeigt „Deine ID: P-…“; Admin-Personenliste zeigt die P-ID
// 2 Admin-Suche (/api/admin/suche): P-ID klein und ohne Vorsatz, @benutzername, #Nummer, Mail; G-ID → Gruppe; S-ID → Schule
// 3 Gruppen-Links: /gruppen/<zahl> → 308 auf /gruppen/<name>-<kurzid> (auch mit Unterseite und ?q=); Liste verlinkt neu;
//   Umbenennen → alter Pfad leitet weiter; /g/<kurzid> → aktueller Pfad; Fremde: 404 und keine Weiterleitung mit Namen
// 4 Personenkarte: Kennungen mit Kopier-Knöpfen, Anmeldewege, Passkeys, Schule, Gruppen, früherer Benutzername
// 5 Zusammenführen: Vergleich, Bestätigung per Nummer, danach ist p102.b weg, alles hängt an p102.a (doppelte Mitgliedschaft
//   gelöscht, Feedback und Passkey umgehängt), Benutzername von b im Verlauf von a, Eintrag im Protokoll
// 6 Schul-Filter + Sortieren: Personen, Feedback, Pläne/Zuweisungen, Einladungslinks
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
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
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert
const PERSONEN = ['p102.a', 'p102.b', 'p102.fremd'];
const id = (n) => n.replace('.', '_') + '-id';
/** wie linkName in lib/kurz-id.ts (für die Namen in diesem Test genügt das) */
const linkName = (n) => n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function aufraeumen() {
  sql(`delete from feedback where text like 'P102 %';
    delete from plan_zuweisung where notiz = 'p102';
    delete from klasse where name like 'P102 %';
    delete from protokoll where text like '%p102.%';
    delete from "user" where username like 'p102.%';
    delete from schule where slug = 'p102-schule';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  const S = sql(`insert into schule (slug, name, ort, plz, status) values ('p102-schule', 'P102 Schule', 'Testdorf', '9999', 'inoffiziell') returning id`).split('\n')[0];
  for (const n of PERSONEN) {
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, mind14, tour_gesehen_am, hinweise_gesehen)
      values ('${id(n)}', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P102', '${n.split('.')[1]}', ${n === 'p102.fremd' ? 'null' : S}, true, now(), '["*"]'::jsonb)`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id(n)}-acc', '${id(n)}', 'credential', '${id(n)}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const A = id('p102.a'), Bid = id('p102.b');
  const [aKurz, aNr] = sql(`select kurz_id, nummer from "user" where id = '${A}'`).split('|');
  const [bKurz, bNr] = sql(`select kurz_id, nummer from "user" where id = '${Bid}'`).split('|');
  // Doppel-Konto b: Google-Anmeldung, ein Passkey, Feedback, früherer Name von a
  sql(`insert into account (id, account_id, provider_id, user_id) values ('p102-google', 'g-123', 'google', '${Bid}')`);
  sql(`insert into passkey (id, name, public_key, user_id, credential_id, counter, device_type, backed_up) values ('p102-pk', 'Handy', 'x', '${Bid}', 'p102-cred', 0, 'singleDevice', false)`);
  sql(`insert into feedback (user_id, text, seite, funktion) values ('${Bid}', 'P102 Feedback von b', '/heute', 'heute'), ('${id('p102.fremd')}', 'P102 Feedback ohne Schule', '/heute', 'heute')`);
  sql(`insert into benutzername_verlauf (user_id, name, schluessel, reserviert_bis) values ('${A}', 'p102.alt', 'p102alt', now() + interval '90 days')`);
  const G = sql(`insert into klasse (name, schuljahr, code, art, besitzer_id, schule_id) values ('P102 Physik für Träumer', '2026/27', 'P102-GRUP', 'gruppe', '${A}', ${S}) returning id`).split('\n')[0];
  const G2 = sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('P102 Zweite', '2026/27', 'P102-ZWEI', 'gruppe', '${Bid}') returning id`).split('\n')[0];
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${Bid}', 'schueler'), (${G2}, '${Bid}', 'gruppen_admin')`);
  const gKurz = sql(`select kurz_id from klasse where id = ${G}`);
  const sKurz = sql(`select kurz_id from schule where id = ${S}`);
  const planId = sql(`select id from plan where schluessel = 'plus'`);
  sql(`insert into plan_zuweisung (plan_id, ziel_art, ziel_id, notiz) values (${planId}, 'person', '${A}', 'p102'), (${planId}, 'person', '${id('p102.fremd')}', 'p102')`);
  const pfad = (name) => `/gruppen/${linkName(name)}-${gKurz.toLowerCase()}`;

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    const pa = await login(b, 'p102.a', PW);
    const fremd = await login(b, 'p102.fremd', PW);
    seiten.push(admin, pa, fremd);

    console.log('1 Kurz-IDs');
    await pa.goto(B + '/konto/profil');
    pruef((await pa.locator('#kurz-id').innerText()).includes(`Deine ID: P-${aKurz}`), 'Konto → Profil: „Deine ID: P-…“');
    pruef((await pa.locator('#kurz-id button').count()) === 1, '… mit Kopier-Knopf');
    await admin.goto(B + '/admin/nutzer?q=p102');
    pruef((await admin.locator('main').innerText()).includes(`P-${aKurz}`), 'Admin → Personen: P-ID in der Liste');

    console.log('2 Admin-Suche über jede Kennung');
    const suche = async (q) => (await (await admin.request.get(B + '/api/admin/suche?q=' + encodeURIComponent(q))).json()).gruppen;
    const findetPerson = async (q) => ((await suche(q)).find((g) => g.id === 'personen')?.eintraege ?? []).some((e) => e.unter.includes(`#${aNr}`));
    pruef(await findetPerson(`p-${aKurz.toLowerCase()}`), 'P-ID kleingeschrieben');
    pruef(await findetPerson(aKurz.toLowerCase()), 'P-ID ohne Vorsatz');
    pruef(await findetPerson('@p102.a'), '@benutzername');
    pruef(await findetPerson(`#${aNr}`), '#Nummer');
    pruef(await findetPerson('p102.a@example.org'), 'Mail');
    pruef(await findetPerson('p102.alt'), 'früherer Benutzername');
    const pTreffer = (await suche(`P-${aKurz}`)).find((g) => g.id === 'personen')?.eintraege?.[0];
    pruef(pTreffer?.href === `/admin/nutzer/${aKurz.toLowerCase()}`, 'Treffer führt zur Personenkarte');
    pruef(((await suche(`g-${gKurz.toLowerCase()}`)).find((g) => g.id === 'klassen')?.eintraege ?? []).some((e) => e.titel === 'P102 Physik für Träumer'), 'G-ID findet die Gruppe');
    pruef(((await suche(`S-${sKurz}`)).find((g) => g.id === 'schulen')?.eintraege ?? []).some((e) => e.titel === 'P102 Schule'), 'S-ID findet die Schule');
    await admin.goto(B + '/admin/nutzer?q=' + encodeURIComponent(`p-${aKurz.toLowerCase()}`));
    pruef((await admin.locator(`a[data-person-link="${aNr}"]`).count()) === 1 && (await admin.locator('a[data-person-link]').count()) === 1, 'Personenliste: Suche nach P-ID');

    console.log('3 Gruppen-Links');
    const r308 = await pa.request.get(B + `/gruppen/${G}`, { maxRedirects: 0 });
    pruef(r308.status() === 308 && r308.headers()['location']?.endsWith(pfad('P102 Physik für Träumer')), `/gruppen/${G} → 308 auf ${pfad('P102 Physik für Träumer')}`);
    const r308b = await pa.request.get(B + `/gruppen/${G}/hochladen`, { maxRedirects: 0 });
    pruef(r308b.status() === 308 && r308b.headers()['location']?.endsWith(pfad('P102 Physik für Träumer') + '/hochladen'), 'Unterseite /hochladen bleibt beim Weiterleiten');
    await pa.goto(B + `/gruppen/${G}?q=xyz`);
    pruef(new URL(pa.url()).pathname === pfad('P102 Physik für Träumer') && new URL(pa.url()).search === '?q=xyz', 'Weiterleitung behält ?q=');
    await pa.goto(B + pfad('P102 Physik für Träumer'));
    pruef((await pa.locator('h1').innerText()).includes('P102 Physik für Träumer'), 'neuer Pfad zeigt die Gruppe');
    await pa.goto(B + '/gruppen');
    pruef((await pa.locator(`a[href="${pfad('P102 Physik für Träumer')}"]`).count()) >= 1, 'Gruppenliste verlinkt den neuen Pfad');
    pruef((await pa.locator(`a[href="/gruppen/${G}"]`).count()) === 0, '… und keinen alten');
    const g1 = await pa.request.get(B + `/g/${gKurz.toLowerCase()}`, { maxRedirects: 0 });
    pruef(g1.status() === 307 && g1.headers()['location'] === pfad('P102 Physik für Träumer'), '/g/<kurzid> → aktueller Pfad');
    // Umbenennen über die Gruppenseite
    await pa.goto(B + pfad('P102 Physik für Träumer'));
    const umb = pa.locator('form').filter({ has: pa.locator('input[aria-label="Name"]') });
    await umb.locator('input[aria-label="Name"]').fill('P102 Chemie Crew');
    await umb.locator('button[type=submit]').click();
    await pa.waitForURL((u) => u.pathname === pfad('P102 Chemie Crew'), { timeout: 15000 }).catch(() => {});
    pruef(new URL(pa.url()).pathname === pfad('P102 Chemie Crew'), 'nach dem Umbenennen: neuer Pfad');
    const alt = await pa.request.get(B + pfad('P102 Physik für Träumer'), { maxRedirects: 0 });
    pruef([307, 308].includes(alt.status()) && alt.headers()['location']?.endsWith(pfad('P102 Chemie Crew')), 'alter Pfad (anderer Name, gleiche ID) leitet weiter');
    const g2 = await pa.request.get(B + `/g/${gKurz}`, { maxRedirects: 0 });
    pruef(g2.headers()['location'] === pfad('P102 Chemie Crew'), '/g/<KURZID> (groß) → neuer Pfad');
    // Fremde
    pruef((await fremd.goto(B + `/gruppen/${G}`)).status() === 404, 'Fremde: alte Zahl → 404 (kein Name verraten)');
    const gf = await fremd.request.get(B + `/g/${gKurz.toLowerCase()}`, { maxRedirects: 0 });
    pruef(gf.headers()['location'] === `/gruppen/${gKurz.toLowerCase()}`, 'Fremde: /g/ leitet ohne Namen weiter');
    pruef((await fremd.goto(B + `/gruppen/${gKurz.toLowerCase()}`)).status() === 404, '… und dort: 404');

    console.log('4 Personenkarte');
    await admin.goto(B + `/admin/nutzer/${aKurz.toLowerCase()}`);
    const kennung = async (n) => (await admin.locator(`[data-kennung="${n}"]`).innerText().catch(() => '')).trim();
    pruef((await kennung('P-ID')) === `P-${aKurz}`, 'P-ID');
    pruef((await kennung('Nummer')) === `#${aNr}`, '#Nummer');
    pruef((await kennung('Benutzername')) === '@p102.a', 'Benutzername');
    pruef((await kennung('Mail')) === 'p102.a@example.org', 'Mail');
    pruef((await admin.locator('button[aria-label="P-ID kopieren"]').count()) === 1, 'Kopier-Knopf');
    pruef((await admin.locator('[data-feld="anmeldewege"]').innerText()).includes('Passwort'), 'Anmeldewege aus account');
    pruef((await admin.locator('#schulen').innerText()).includes('P102 Schule'), 'Schule');
    pruef((await admin.locator('[data-feld="gruppen"]').innerText()).includes('P102 Chemie Crew'), 'Gruppen');
    pruef((await admin.locator('#verlauf').innerText()).includes('@p102.alt'), 'früherer Benutzername');
    const umleit = await admin.request.get(B + `/admin/nutzer/${aNr}`, { maxRedirects: 0 });
    pruef([307, 308].includes(umleit.status()) && umleit.headers()['location']?.endsWith(`/admin/nutzer/${aKurz.toLowerCase()}`), '/admin/nutzer/<nummer> → Kurz-ID');

    console.log('5 Konten zusammenführen');
    await admin.locator('#zusammenfuehren-bereich input[name="kennung"]').fill(`#${bNr}`);
    await admin.locator('#zusammenfuehren-bereich button[type=submit]').click();
    await admin.locator('[data-konto="weg"]').waitFor({ timeout: 10000 });
    pruef((await admin.locator('[data-konto="bleibt"]').innerText()).includes(`#${aNr}`) && (await admin.locator('[data-konto="weg"]').innerText()).includes(`#${bNr}`), 'beide nebeneinander');
    pruef((await admin.locator('[data-konto="weg"]').innerText()).includes('Google'), 'Anmeldewege von b sichtbar');
    pruef((await admin.locator('#zusammenfuehren-bereich').innerText()).includes('nicht rückgängig'), 'deutlicher Hinweis');
    const knopf = admin.locator('[data-test="zusammenfuehren"]');
    pruef(await knopf.isDisabled(), 'ohne Nummer gesperrt');
    await admin.locator('#zusammenfuehren-bereich input[name="bestaetigung"]').fill(String(Number(bNr) + 1));
    pruef(await knopf.isDisabled(), 'falsche Nummer: gesperrt');
    await admin.locator('#zusammenfuehren-bereich input[name="bestaetigung"]').fill(`#${bNr}`);
    await knopf.click();
    await admin.locator('#zusammenfuehren-bereich .meldung.ok').waitFor({ timeout: 20000 }).catch(() => {});
    pruef((await admin.locator('#zusammenfuehren-bereich').innerText()).includes('Zusammengeführt'), 'Meldung „Zusammengeführt“');
    pruef(sql(`select count(*) from "user" where id = '${Bid}'`) === '0', 'p102.b ist gelöscht');
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id = ${G} and user_id = '${A}'`) === '1', 'doppelte Mitgliedschaft: nur eine bleibt');
    pruef(sql(`select rolle from klassen_mitglied where klasse_id = ${G2} and user_id = '${A}'`) === 'gruppen_admin', 'Gruppe von b gehört jetzt a');
    pruef(sql(`select besitzer_id from klasse where id = ${G2}`) === A, 'auch besitzer_id umgehängt');
    pruef(sql(`select user_id from feedback where text = 'P102 Feedback von b'`) === A, 'Feedback umgehängt');
    pruef(sql(`select user_id from passkey where id = 'p102-pk'`) === A, 'Passkey gehört a');
    pruef(sql(`select user_id from account where id = 'p102-google'`) === A, 'Google-Anmeldung gehört a');
    pruef(sql(`select count(*) from account where user_id = '${A}' and provider_id = 'credential'`) === '1', 'nur ein Passwort');
    pruef(sql(`select count(*) from benutzername_verlauf where user_id = '${A}' and name = 'p102.b'`) === '1', 'Benutzername von b reserviert für a');
    pruef(Number(sql(`select count(*) from protokoll where bereich = 'konten' and text like 'Konten zusammengeführt: p102.b%'`)) === 1, 'Protokoll-Eintrag');

    console.log('6 Schul-Filter und Sortieren');
    await admin.goto(B + `/admin/nutzer?q=p102&schule=${S}`);
    const namen = async () => admin.locator('a[data-person-link]').allInnerTexts();
    pruef((await admin.locator(`a[data-person-link="${aNr}"]`).count()) === 1 && (await namen()).every((t) => !t.includes('fremd')), 'Personen: nur die der Schule');
    await admin.goto(B + '/admin/nutzer?q=p102&schule=ohne');
    pruef((await namen()).some((t) => t.includes('fremd')) && (await admin.locator(`a[data-person-link="${aNr}"]`).count()) === 0, 'Personen: „Ohne Schule“');
    // Auswahl mit Suche
    await admin.goto(B + '/admin/nutzer?q=p102');
    await admin.locator('[data-schul-filter] > button').click();
    await admin.locator('[data-schul-filter] input[type=search]').fill('P102 Sch');
    await admin.locator(`[data-schul-filter] li[data-wert="${S}"]`).click();
    await admin.waitForURL((u) => u.searchParams.get('schule') === String(S), { timeout: 10000 }).catch(() => {});
    pruef(new URL(admin.url()).searchParams.get('schule') === String(S) && new URL(admin.url()).searchParams.get('q') === 'p102', 'Schul-Auswahl mit Suche setzt ?schule= (Suche bleibt)');
    // Sortieren per Klick
    await admin.locator('th[data-sort="name"] a').click();
    await admin.waitForURL((u) => u.searchParams.get('sort') === 'name', { timeout: 10000 }).catch(() => {});
    pruef((await admin.locator('th[data-sort="name"]').getAttribute('aria-sort')) === 'ascending', 'Name aufsteigend');
    await admin.locator('th[data-sort="name"] a').click();
    await admin.waitForURL((u) => u.searchParams.get('richtung') === 'ab', { timeout: 10000 }).catch(() => {});
    pruef((await admin.locator('th[data-sort="name"]').getAttribute('aria-sort')) === 'descending', 'noch ein Klick: absteigend');
    pruef(new URL(admin.url()).searchParams.get('schule') === String(S), 'Filter bleibt beim Sortieren');
    // Feedback
    await admin.goto(B + `/admin/feedback?status=alle&schule=${S}`);
    let fb = await admin.locator('.feedback-liste').innerText().catch(() => '');
    pruef(fb.includes('P102 Feedback von b') && !fb.includes('P102 Feedback ohne Schule'), 'Feedback: nach Schule gefiltert');
    await admin.goto(B + '/admin/feedback?status=alle&schule=ohne&sort=alt');
    fb = await admin.locator('.feedback-liste').innerText().catch(() => '');
    pruef(fb.includes('P102 Feedback ohne Schule') && !fb.includes('P102 Feedback von b'), 'Feedback: ohne Schule');
    pruef((await admin.locator('a[data-sort="alt"]').getAttribute('aria-current')) === 'page', 'Feedback: Sortierung gewählt');
    // Pläne / Zuweisungen
    await admin.goto(B + `/admin/plaene?zschule=${S}`);
    let zw = await admin.locator('#zuweisungen').innerText();
    pruef(zw.includes('P102 a') && !zw.includes('P102 fremd'), 'Pläne: Zuweisungen nach Schule gefiltert');
    pruef((await admin.locator('#zuweisungen-liste th[data-sort="schule"]').count()) === 1, 'Pläne: Spalte Schule sortierbar');
    // Einladungslinks
    sql(`update "user" set eingeladen_von = '${A}' where id = '${id('p102.fremd')}'`);
    await admin.goto(B + `/admin/einladungslinks?schule=${S}`);
    pruef((await admin.locator('#einlader-liste tr[data-einlader="p102.a"]').count()) === 1, 'Einladungslinks: Einladende der Schule');
    await admin.goto(B + '/admin/einladungslinks?schule=ohne');
    pruef((await admin.locator('#einlader-liste tr[data-einlader="p102.a"]').count()) === 0, 'Einladungslinks: Filter „ohne Schule“ blendet aus');

    for (const s of seiten) pruef(s.__fehler.length === 0, 'keine Fehler im Browser' + (s.__fehler.length ? ': ' + s.__fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
