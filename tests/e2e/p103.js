// Etappe 8 · Teil B: Benutzernamen, Avatar, Mini-Profil, Einladen per Benutzername, „Willkommen zurück“
// (lib/benutzername.ts, lib/avatar.ts + components/Avatar.tsx, app/profil/[benutzername] + Rewrite /@name,
//  lib/gruppen-anfrage.ts + app/gruppen/NameEinladen.tsx, lib/geraet-merken.ts). Schalter avatar, mini_profil,
// gruppe_einladen_name (in den Grunddaten auf „tester“). Eigene Personen (Kopie von schueler.a), alle Tester:
//   p103.lena (Gruppen-Admin, Lena Maier), p103.jonas (Mitglied), p103.fremd (in keiner Gruppe)
// 1 Registrieren: „zu ähnlich“ (p103_jonas), gesperrte Wörter, Vorschläge nur freie; Registrieren setzt den Schlüssel
// 2 Konto → Profil: Benutzernamen ändern (Verwechsler abgelehnt, Erfolg, alter Name 90 Tage reserviert, 1× in 30 Tagen)
// 3 Avatar-Baukasten: speichern, Kopfzeile und Konto zeigen ihn; ohne Schalter (schueler.a) kein Baukasten
// 4 Mini-Profil: gemeinsame Gruppe ja, Fremde 404, alter Name und andere Schreibweise leiten weiter, Link in der Mitgliederliste
// 5 Einladen per genauem Namen: Vorschau, Anfrage, Postfach, annehmen = Mitglied; unbekannter Name; Bremse
// 6 Login auf demselben Gerät: ohne Häkchen kein Cookie; mit „Auf diesem Gerät merken“: „Willkommen zurück“ mit Avatar, Name vorausgefüllt, „Nicht du?“, Abmelden mit „vergessen“
// 7 Schalter aus (kein Tester): kein Profil, keine Einladungen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { if (await f()) return true; } catch {} await new Promise((r) => setTimeout(r, 250)); } return false; };

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
// merken: Häkchen „Auf diesem Gerät merken“ setzen (Opt-in, Vorgabe aus – lib/geraet-merken.ts)
async function anmelden(p, n, pw, merken = false) {
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw);
  if (merken) await p.check('#geraet-merken');
  await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
}
async function login(b, n, pw, merken = false) { const p = await neu(b); await anmelden(p, n, pw, merken); return p; }
async function abmelden(p, vergessen = false) {
  await p.locator('.kopf [data-menue="konto"] > button').click();
  if (vergessen) await p.locator('.kopf [data-test="geraet-vergessen"]').check();
  await p.locator('.kopf [data-menue="konto"] button', { hasText: 'Abmelden' }).click();
  await p.waitForURL((u) => u.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForTimeout(300);
}

const PW = 'schueler.apass1';
const PERSONEN = [['p103.lena', 'Lena', 'Maier'], ['p103.jonas', 'Jonas', 'Klein'], ['p103.fremd', 'Fritz', 'Fremd']];
const CODE = 'PRGM-HQXN';
const uid = (n) => sql(`select id from "user" where username = '${n}'`);

function aufraeumen() {
  sql(`delete from klasse where name in ('p103-Gruppe', 'p103-Klasse');
    delete from "user" where username like 'p103%' or email like 'p103%';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, v, nn] of PERSONEN) {
    const id = n.replace('.', '_') + '-id';
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', '${v}', '${nn}', haupt_schule_id, true, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}', 'credential', '${id}', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const LENA = uid('p103.lena'), JONAS = uid('p103.jonas'), FREMD = uid('p103.fremd');
  // nur p103.jonas hat einen Schlüssel – die anderen wie alte Konten ohne (die Prüfung muss beide finden)
  sql(`update "user" set benutzername_schluessel = 'p103jonas' where id = '${JONAS}'`);
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p103-Gruppe', '2026/27', 'P1G3-GRPN', 'gruppe', '${LENA}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${LENA}', 'gruppen_admin'), (${G}, '${JONAS}', 'schueler')`);
  sql(`insert into klasse (name, schuljahr, code, art) values ('p103-Klasse', '2026/27', '${CODE}', 'klasse')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    console.log('1 Registrieren: Verwechsler, gesperrte Wörter, Vorschläge');
    const r = await neu(b); seiten.push(r);
    await r.goto(B + '/registrieren');
    await r.fill('#vorname', 'Lena'); await r.fill('#nachname', 'Maier');
    await r.fill('#benutzername', 'P103_Jonas');
    await r.locator('.reg-vergeben').waitFor({ timeout: 8000 }).catch(() => {});
    const hilfe = await text(r, '#benutzername-hilfe');
    pruef((await text(r, 'label[for=benutzername]')).includes('schon vergeben') && hilfe.includes('Zu ähnlich zu p103.jonas') && hilfe.includes('Punkt, Unterstrich und Bindestrich zählen gleich'), '„P103_Jonas“: ' + hilfe);
    const vorschlaege = await r.locator('[data-test="name-vorschlaege"] .name-vorschlag').allInnerTexts();
    pruef(vorschlaege.length >= 1 && vorschlaege.length <= 3, 'Vorschläge: ' + vorschlaege.join(', '));
    const frei = vorschlaege.every((v) => sql(`select count(*) from "user" where coalesce(benutzername_schluessel, regexp_replace(lower(username), '[._-]', '', 'g')) = '${v.replace(/[._-]/g, '')}'`) === '0');
    pruef(frei && vorschlaege.some((v) => v.includes('lena')), 'Vorschläge sind frei und kommen aus dem Namen');
    await r.fill('#benutzername', 'p103.lena');
    await r.waitForTimeout(900);
    pruef((await text(r, '#benutzername-hilfe')).includes('Diesen Benutzernamen gibt es schon'), 'genau gleicher Name (Konto ohne Schlüssel): „gibt es schon“');
    await r.fill('#benutzername', 'lehrer.p103');
    await r.waitForTimeout(900);
    pruef((await text(r, '#benutzername-hilfe')).includes('reserviert'), '„lehrer.p103“: Rollen-Wort abgelehnt');
    await r.fill('#benutzername', 'p103.arsch');
    await r.waitForTimeout(900);
    pruef((await text(r, '#benutzername-hilfe')).includes('passt leider nicht'), 'Schimpfwort abgelehnt');
    await r.locator('[data-test="name-vorschlaege"] .name-vorschlag').first().click();
    await r.waitForTimeout(900);
    pruef((await r.locator('.reg-frei').count()) === 1, 'Vorschlag angeklickt → „✓ frei“');
    // ganz registrieren (mit Klassen-Code), dann ist der Schlüssel gespeichert
    await r.fill('#benutzername', 'p103.mia'); await r.fill('#vorname', 'Mia'); await r.fill('#nachname', 'Test');
    await r.fill('#email', 'p103.mia@example.org'); await r.fill('#passwort', 'p103passwort1');
    await r.click('#weiter');
    await r.locator('#klassenCode').waitFor({ state: 'visible', timeout: 8000 });
    await r.fill('#klassenCode', CODE);
    await r.locator('input[name=mind14][value=ja]').check(); await r.locator('input[name=hinweisGelesen]').check();
    await r.getByRole('button', { name: 'Account anlegen' }).click();
    await r.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 20000 }).catch(() => {});
    pruef(sql(`select coalesce(benutzername_schluessel, '-') from "user" where username = 'p103.mia'`) === 'p103mia', 'Registrieren setzt benutzername_schluessel = p103mia');

    console.log('2 Konto → Profil: Benutzernamen ändern');
    const lena = await login(b, 'p103.lena', PW); seiten.push(lena);
    await lena.goto(B + '/konto/profil');
    await lena.click('#benutzername-aendern');
    await lena.fill('#neuer-benutzername', 'p103-jonas');
    await lena.getByRole('button', { name: 'Ändern', exact: true }).click();
    await lena.locator('#benutzername .meldung.fehler').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await text(lena, '#benutzername')).includes('Zu ähnlich zu p103.jonas'), 'Umbenennen auf „p103-jonas“: zu ähnlich');
    pruef((await lena.locator('#benutzername [data-test="name-vorschlaege"] button').count()) >= 1, 'mit Vorschlägen');
    await lena.fill('#neuer-benutzername', 'p103.lena2');
    await lena.getByRole('button', { name: 'Ändern', exact: true }).click();
    pruef(await warte(() => sql(`select username from "user" where id = '${LENA}'`) === 'p103.lena2'), 'umbenannt: p103.lena2');
    pruef(sql(`select benutzername_schluessel || ' ' || (benutzername_geaendert_am is not null) from "user" where id = '${LENA}'`) === 'p103lena2 true', 'Schlüssel und Änderungsdatum gespeichert');
    pruef(sql(`select name || ' ' || schluessel || ' ' || (reserviert_bis between now() + interval '89 days' and now() + interval '91 days') from benutzername_verlauf where user_id = '${LENA}'`) === 'p103.lena p103lena true', 'alter Name 90 Tage im Verlauf');
    await lena.reload();
    pruef((await text(lena, '#benutzername')).includes('einmal in 30 Tagen') && (await lena.locator('#benutzername-aendern').count()) === 0, 'gleich nochmal ändern: gesperrt (30 Tage)');
    const r2 = await neu(b); seiten.push(r2);
    await r2.goto(B + '/registrieren');
    await r2.fill('#benutzername', 'p103_lena');
    await r2.waitForTimeout(1200);
    pruef((await text(r2, '#benutzername-hilfe')).includes('reserviert'), 'alter Name ist für andere reserviert');

    console.log('3 Avatar-Baukasten');
    await lena.goto(B + '/konto/profil');
    pruef((await lena.locator('#avatar').count()) === 1 && (await lena.locator('#bild').count()) === 1, 'Baukasten da (Tester), Initialen-Farbwahl bleibt');
    await lena.click('#avatar [data-reiter="form"]'); await lena.click('#avatar [data-wert="sticker"]');
    await lena.click('#avatar [data-reiter="farbe"]'); await lena.click('#avatar [data-wert="rosa"]');
    await lena.click('#avatar [data-reiter="figur"]'); await lena.click('#avatar [data-wert="katze"]');
    await lena.click('#avatar [data-reiter="extra"]'); await lena.click('#avatar [data-wert="brille"]');
    await lena.click('#avatar [data-reiter="muster"]'); await lena.click('#avatar [data-wert="punkte"]');
    pruef((await lena.locator('[data-test="avatar-vorschau"] svg').getAttribute('data-avatar')) === 'sticker.rosa.katze.brille.punkte', 'Vorschau live');
    await lena.click('#avatar-speichern');
    pruef(await warte(() => sql(`select avatar::text from "user" where id = '${LENA}'`).includes('katze')), 'Avatar gespeichert');
    const av = JSON.parse(sql(`select avatar::text from "user" where id = '${LENA}'`));
    pruef(av.form === 'sticker' && av.farbe === 'rosa' && av.extra === 'brille' && av.muster === 'punkte', 'alle Bausteine: ' + JSON.stringify(av));
    await lena.goto(B + '/');
    pruef((await lena.locator('.kopf .kopf-avatar svg[data-avatar="sticker.rosa.katze.brille.punkte"]').count()) === 1, 'Kopfzeile zeigt den Avatar');
    await lena.goto(B + '/konto');
    pruef((await lena.locator('.konto-profilkopf svg[data-avatar]').count()) === 1 && (await lena.locator('.konto-menue svg[data-avatar]').count()) === 1, 'Konto: Profilkopf und Menü mit Avatar');
    const sa = await login(b, 'schueler.a', 'schueler.apass1'); seiten.push(sa);
    await sa.goto(B + '/konto/profil');
    pruef((await sa.locator('#avatar').count()) === 0 && (await sa.locator('#bild').count()) === 1, 'ohne Schalter (schueler.a): nur die Initialen-Farbwahl');

    console.log('4 Mini-Profil');
    const jonas = await login(b, 'p103.jonas', PW); seiten.push(jonas);
    await jonas.goto(B + '/@p103.lena2');
    pruef((await text(jonas)).includes('Lena Maier') && (await text(jonas)).includes('@p103.lena2'), '/@p103.lena2: Name und @Benutzername');
    pruef((await jonas.locator('main svg[data-avatar^="sticker.rosa.katze"]').count()) === 1, 'mit Avatar');
    pruef((await text(jonas, '[data-test="gemeinsam"]')).includes('p103-Gruppe'), 'gemeinsame Gruppe');
    await jonas.goto(B + '/@p103.lena');
    pruef(new URL(jonas.url()).pathname === '/@p103.lena2', 'alter Name leitet weiter → ' + new URL(jonas.url()).pathname);
    await jonas.goto(B + '/@P103_Lena2');
    pruef(new URL(jonas.url()).pathname === '/@p103.lena2', 'andere Schreibweise → richtige Adresse');
    await jonas.goto(B + '/gruppen/' + G);
    pruef((await jonas.locator('#mitglieder a[href="/@p103.lena2"]').count()) === 1, 'Mitgliederliste verlinkt aufs Profil');
    pruef((await jonas.locator('#mitglieder svg[data-avatar]').count()) === 1, 'Mitgliederliste zeigt den Avatar (Initialen für die anderen)');
    const fremd = await login(b, 'p103.fremd', PW); seiten.push(fremd);
    pruef((await fremd.request.get(B + '/@p103.lena2')).status() === 404, 'ohne gemeinsame Gruppe: 404');
    pruef((await fremd.request.get(B + '/@p103.gibtsnicht')).status() === 404, 'unbekannter Name: 404 (gleich wie oben)');
    pruef(!(await (await fremd.request.get(B + '/@p103.lena2')).text()).includes('Lena Maier'), '404 verrät den Namen nicht');

    console.log('5 Einladen per genauem Benutzernamen');
    await lena.goto(B + '/gruppen/' + G);
    pruef((await lena.locator('#name-einladen').count()) === 1, 'Gruppen-Admin: „Per Benutzername einladen“');
    pruef((await jonas.goto(B + '/gruppen/' + G), (await jonas.locator('#name-einladen').count()) === 1), 'Mitglied darf auch einladen (Recht „einladen“ = alle)');
    await lena.fill('#einladen-name', 'p103.gibtsnicht'); await lena.click('#name-einladen button[type=submit]');
    await lena.locator('#name-einladen .meldung.fehler').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await text(lena, '#name-einladen')).includes('Niemanden mit genau diesem Benutzernamen'), 'unbekannter Name: keine Treffer, keine Liste');
    await lena.fill('#einladen-name', 'p103'); await lena.click('#name-einladen button[type=submit]');
    await lena.waitForTimeout(800);
    pruef((await lena.locator('[data-test="einladen-vorschau"]').count()) === 0, 'Teil eines Namens: keine Vorschau');
    await lena.fill('#einladen-name', 'P103_Fremd'); await lena.click('#name-einladen button[type=submit]');
    await lena.locator('[data-test="einladen-vorschau"]').waitFor({ timeout: 10000 }).catch(() => {});
    const vs = await text(lena, '[data-test="einladen-vorschau"]').catch(() => '');
    pruef(vs.includes('@p103.fremd') && vs.includes('Fritz F.') && !vs.includes('Fremd '), 'Vorschau (andere Schreibweise): ' + vs);
    await lena.click('#einladen-senden');
    pruef(await warte(() => sql(`select count(*) from gruppen_anfrage where klasse_id = ${G} and user_id = '${FREMD}' and status = 'offen' and von_id = '${LENA}'`) === '1'), 'offene Anfrage angelegt');
    await lena.reload();
    pruef((await lena.locator('[data-test="offene-einladungen"] [data-einladung="p103.fremd"]').count()) === 1, 'offene Einladung in der Gruppe sichtbar');
    await lena.fill('#einladen-name', 'p103.jonas'); await lena.click('#name-einladen button[type=submit]');
    await lena.locator('#name-einladen .meldung.fehler').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await text(lena, '#name-einladen')).includes('schon in der Gruppe'), 'Mitglied: „ist schon in der Gruppe“');
    await fremd.goto(B + '/postfach');
    pruef((await text(fremd)).includes('Einladung in die Gruppe p103-Gruppe'), 'Postfach: Einladung');
    await fremd.goto(B + '/gruppen');
    pruef((await text(fremd, '#anfragen')).includes('p103-Gruppe') && (await text(fremd, '#anfragen')).includes('@p103.lena2'), '/gruppen: Einladung mit Absender');
    await fremd.locator('#anfragen').getByRole('button', { name: /annehmen/ }).click();
    pruef(await warte(() => sql(`select count(*) from klassen_mitglied where klasse_id = ${G} and user_id = '${FREMD}' and rolle = 'schueler'`) === '1'), 'angenommen → Mitglied');
    pruef(sql(`select status from gruppen_anfrage where klasse_id = ${G} and user_id = '${FREMD}'`) === 'angenommen', 'Anfrage: angenommen');
    pruef((await fremd.request.get(B + '/@p103.lena2')).status() === 200, 'jetzt gemeinsame Gruppe: Profil sichtbar');
    // Bremse gegen Durchprobieren (15 in 15 Minuten pro Person – ein paar sind schon verbraucht)
    let gebremst = false;
    for (let i = 0; i < 16 && !gebremst; i++) {
      await lena.fill('#einladen-name', `p103.probe${i}`); await lena.click('#name-einladen button[type=submit]');
      await lena.locator('#name-einladen .meldung').waitFor({ timeout: 10000 }).catch(() => {});
      gebremst = (await text(lena, '#name-einladen')).includes('Zu viele');
    }
    pruef(gebremst, 'Bremse: „Zu viele Namen ausprobiert“');

    console.log('6 Login auf diesem Gerät: „Willkommen zurück“');
    // ohne Häkchen merkt sich das Gerät nichts
    const ohne = await login(b, 'p103.lena2', PW); seiten.push(ohne);
    pruef(!(await ohne.context().cookies()).some((c) => c.name === 'prepped_geraet'), 'ohne Häkchen „Auf diesem Gerät merken“: kein Cookie');
    await ohne.close();
    const g = await login(b, 'p103.lena2', PW, true); seiten.push(g);
    const keks = (await g.context().cookies()).find((c) => c.name === 'prepped_geraet');
    pruef(Boolean(keks) && keks.expires * 1000 > Date.now() + 170 * 86_400_000, 'Cookie prepped_geraet gesetzt (180 Tage)');
    await abmelden(g);
    pruef((await text(g, 'h1')) === 'Willkommen zurück, Lena', 'Login-Seite: ' + (await text(g, 'h1')));
    pruef((await g.locator('[data-test="gemerkt"] svg[data-avatar^="sticker.rosa"]').count()) === 1, 'mit Avatar');
    pruef((await g.inputValue('#benutzername')) === 'p103.lena2', 'Benutzername vorausgefüllt');
    // Karte antippen = als diese Person weiter (Passwort), auch wenn im Feld was anderes steht
    await g.fill('#benutzername', 'jemand.anderer');
    await g.click('#als-gemerkt-weiter');
    pruef(await g.waitForSelector('#passwort', { timeout: 10000 }).then(() => true, () => false), 'Karte „Willkommen zurück“ anklickbar → Passwort-Schritt (Hauptweg)');
    await g.goto(B + '/login');
    await g.click('#mit-passwort'); await g.fill('#passwort', PW); await g.click('button[type=submit]');
    pruef(await g.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }).then(() => true, () => false), 'mit vorausgefülltem Namen angemeldet');
    await g.waitForTimeout(300);
    await g.goto(B + '/konto/sicherheit');
    pruef((await g.locator('[data-test="geraet-gemerkt"]').count()) === 1, 'Konto → Sicherheit: „Dieses Gerät merkt sich dich“');
    await abmelden(g);
    await g.click('#nicht-du');
    await g.waitForTimeout(800);
    pruef((await g.inputValue('#benutzername')) === '' && (await g.locator('[data-test="gemerkt"]').count()) === 0, '„Nicht du?“: Feld leer, kein Avatar');
    pruef(!(await g.context().cookies()).some((c) => c.name === 'prepped_geraet'), '… und das Cookie ist weg');
    await anmelden(g, 'p103.lena2', PW, true);
    await abmelden(g, true);
    pruef((await text(g, 'h1')) === 'Anmelden' && !(await g.context().cookies()).some((c) => c.name === 'prepped_geraet'), 'Abmelden mit „Auf diesem Gerät vergessen“');
    // anderer Name eingetippt: kein Avatar vom Server
    await g.fill('#benutzername', 'p103.jonas'); await g.click('#mit-passwort');
    pruef((await g.locator('.auth-wer svg[data-avatar]').count()) === 0, 'eingetippter Name: kein Avatar');

    console.log('7 Schalter aus (p103.jonas kein Tester mehr)');
    sql(`update "user" set tester = false where id = '${JONAS}'`);
    await jonas.goto(B + '/@p103.lena2');
    pruef((await jonas.locator('[data-abgeschaltet]').count()) === 1, 'Mini-Profil: abgeschaltet');
    await jonas.goto(B + '/gruppen/' + G);
    pruef((await jonas.locator('#mitglieder a[href^="/@"]').count()) === 0 && (await jonas.locator('#mitglieder svg[data-avatar]').count()) === 0 && (await jonas.locator('#name-einladen').count()) === 0, 'Gruppe: keine Profil-Links, keine Avatare, kein Einladen per Name');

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
