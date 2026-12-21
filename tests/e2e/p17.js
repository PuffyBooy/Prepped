const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function neu(b, opt = {}) { const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'Tippfehler korrigiert' : undefined)); return p; }
async function login(b, n, pw, opt) { const p = await neu(b, opt); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise(r => setTimeout(r, 1000)); } return false; };

(async () => {
  const SA = sql("select id from pruefung where kurs_id=2 and titel='1. Schularbeit' order by id desc limit 1");
  const TF = sql("select id from pruefung where kurs_id=2 and titel='Test Funktionen' order by id desc limit 1");
  sql(`delete from rate_limit; delete from stoff_vorschlag; update thema_info set stufe=null, wofuer='';
    delete from stoff_seite where thema_id like 'mathematik/flaechen-unter-kurven%' or slug='vorschlag-test' or (thema_id='mathematik/integralrechnung');
    delete from thema_info where thema_id like 'mathematik/flaechen-unter-kurven%'; delete from stoff_thema where slug like 'flaechen-unter-kurven%';
    delete from stoff_bau; update "user" set postfach_gelesen_am=now(); delete from kurs_mitteilung where text like 'P17%'; delete from lehrer_frage where text like 'P17%';
    update klasse set stufe=7 where name='8c'; update klasse set stufe=8 where name='9a';
    update pruefung set themen=jsonb_build_array('lineare-funktionen') where id=${SA}; update pruefung set themen='[]' where id=${TF}`);
  const b = await chromium.launch();

  console.log('1 Admin-Menü');
  const a = await login(b, 'admin', 'testtest1234');
  await a.goto(B + '/admin');
  await a.goto(B + '/admin/einstellungen');
  pruef(a.url().endsWith('/admin/email'), 'alte Einstellungen-Adresse → E-Mail');
  await a.goto(B + '/admin/einladungen');
  pruef((await text(a)).includes('Allgemeiner Klassen-Code'), 'allgemeiner Code jetzt bei Einladungen & Codes');
  await a.goto(B + '/admin/klassen');
  pruef((await text(a)).includes('8c') && (await text(a)).includes('Mathematik'), 'Klassen & Kurse im Admin (ohne Sprung nach Unterricht)');
  await a.selectOption('select[aria-label="Stufe der Klasse 8c"]', '6'); await a.waitForTimeout(1500);
  pruef(sql("select stufe from klasse where name='8c'") === '6', 'Stufe einer Klasse ändern');
  pruef(await a.locator('select[aria-label="Stufe der Klasse 8c"] option').count() === 9, 'nur 1. bis 8. Klasse zur Auswahl');
  await a.selectOption('select[aria-label="Stufe der Klasse 8c"]', '7'); await a.waitForTimeout(1500);
  await a.screenshot({ path: S + 'p17-admin.png' });

  console.log('2 Stufen: wer sieht welchen Stoff');
  await a.goto(B + '/admin/stoff');
  await a.selectOption('select[aria-label="Stufe für Kohlenwasserstoffe"]', '8'); await a.waitForTimeout(1500);
  pruef(sql("select stufe from thema_info where thema_id='chemie/kohlenwasserstoffe'") === '8', 'Admin setzt 8. Klasse für Kohlenwasserstoffe');
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  const sc = await login(b, 'schueler.c', 'schueler.cpass1');
  await sa.goto(B + '/chemie'); await sc.goto(B + '/chemie').catch(() => {});
  pruef((await text(sa)).includes('Stoff der 8. Klasse') && (await text(sa)).includes('Kohlenwasserstoffe'), '9a (8. Klasse) sieht ihn');
  pruef(!(await sc.content()).includes('Kohlenwasserstoffe'), '8c (7. Klasse) sieht ihn nicht');
  sql("update thema_info set stufe=6 where thema_id='chemie/kohlenwasserstoffe'");
  await sc.goto(B + '/chemie');
  pruef((await sc.locator('details.wiederholen').textContent()).includes('Kohlenwasserstoffe') && (await text(sc, 'details.wiederholen summary')).includes('6.'), '6. Klasse: 8c sieht ihn unter „Wiederholen“');
  await sc.goto(B + '/mathematik').catch(() => {});
  pruef(!(await sc.content()).includes('Integralrechnung'), 'Stoff einer Lehrkraft (Integralrechnung, Kurs 9a) sieht 8c nicht');

  console.log('3 Schüler: Start, Fächer, Glocke');
  await sa.goto(B + '/');
  pruef(await sa.locator('.heute').count() === 1 && await sa.locator('#start-frage').count() === 1, 'Start = „Heute“ mit Frage an den Tutor');
  pruef((await text(sa, 'section[aria-label="Als Nächstes"]')).includes('Schularbeit'), '„Als Nächstes“ zeigt die Schularbeit');
  pruef((await text(sa, '.kopf-nav')).replace(/\d/g, '').replace(/\s+/g, ' ').includes('Heute Lernen Hochladen Gruppen Tutor'), 'Leiste: ' + (await text(sa, '.kopf-nav')));
  await sa.goto(B + '/faecher');
  pruef((await text(sa)).includes('Mathematik') && (await text(sa)).includes('im Unterricht'), 'Fächer-Seite mit „im Unterricht“');
  await sa.goto(B + '/mathematik');
  const unterricht = await text(sa, '.im-unterricht');
  pruef(unterricht.includes('Lineare Funktionen') && unterricht.includes('für 1. Schularbeit'), 'Fach-Seite: „Im Unterricht“ mit Prüfung');
  await sa.screenshot({ path: S + 'p17-fach.png', fullPage: true });
  sql("insert into kurs_mitteilung (kurs_id, text, von_id) values (2, 'P17 Bitte Heft mitnehmen', (select id from \"user\" where username='lehrerin'))");
  await sa.goto(B + '/faecher');
  pruef((await sa.locator('.glocke .zaehler').innerText()).trim() === '1', 'Glocke zeigt 1 neu');
  await sa.locator('.glocke').click(); await sa.waitForURL(/\/postfach$/);
  pruef((await text(sa)).includes('P17 Bitte Heft mitnehmen'), 'Postfach zeigt die Mitteilung');
  await sa.waitForTimeout(800); await sa.goto(B + '/faecher');
  pruef(await sa.locator('.glocke .zaehler').count() === 0, 'nach dem Lesen keine Zahl mehr');
  await sa.goto(B + '/?fach=mathematik');
  pruef(sa.url() === B + '/tutor?fach=mathematik' && (await text(sa, '.tutor-fenster')).includes('Mathematik'), 'alte Tutor-Adresse (/?fach=) → /tutor');

  console.log('4 Lehrkraft: Leiste, Stoff zuweisen, Postfach');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  pruef((await text(l, '.kopf-nav')).replace(/\d/g, '').replace(/\s+/g, ' ').includes('Unterricht Baukasten Abgaben Postfach Tutor'), 'Leiste: ' + (await text(l, '.kopf-nav')));
  await l.goto(B + '/unterricht/kurs/2#stoff');
  pruef(await l.locator('.dran-liste li').count() >= 2, '„Was ist gerade dran?“ mit dem Stoff des Fachs');
  await l.selectOption('select[aria-label="Prüfung für Integralrechnung"]', SA); await l.waitForTimeout(1500);
  pruef(sql(`select themen from pruefung where id=${SA}`).includes('integralrechnung'), 'Integralrechnung → für 1. Schularbeit');
  await sa.goto(B + '/mathematik');
  pruef(/Integralrechnung.*für 1\. Schularbeit/.test(await text(sa, '.im-unterricht')), 'Schüler sieht es beim Thema');
  sql("insert into lehrer_frage (user_id, fach, text, kurs_id) values ((select id from \"user\" where username='schueler.a'), 'mathematik', 'P17 Wie geht 2.16b?', 2)");
  await l.goto(B + '/unterricht');
  pruef(/Postfach\s*1/.test(await text(l, '.kopf-nav')), 'Postfach in der Leiste mit Zahl');
  await l.goto(B + '/postfach');
  pruef((await text(l)).includes('P17 Wie geht 2.16b?'), 'Frage im Postfach der Lehrkraft');

  console.log('5 Vorschläge zum allgemeinen Stoff');
  const seite = sql(`insert into stoff_seite (thema_id, slug, titel, sichtbar, bloecke) values ('chemie/kohlenwasserstoffe', 'vorschlag-test', 'Vorschlag-Test', true, jsonb_build_array(jsonb_build_object('id','a1','typ','text','md','Alter Text'))) returning id`).split('\n')[0];
  await l.goto(B + '/chemie/kohlenwasserstoffe/vorschlag-test');
  await l.getByRole('link', { name: /Änderung vorschlagen/ }).click();
  await l.waitForURL(new RegExp(`/unterricht/stoff/seite/${seite}$`));
  pruef((await text(l)).includes('Vorschlag') && (await text(l)).includes('Als Vorschlag schicken'), 'Editor im Vorschlags-Modus');
  await l.locator('.bk-editor textarea').first().fill('Neuer, besserer Text');
  await l.getByRole('button', { name: 'Als Vorschlag schicken' }).click(); await l.waitForTimeout(1500);
  pruef(sql("select count(*) from stoff_vorschlag where status='offen' and text='Tippfehler korrigiert'") === '1', 'Vorschlag gespeichert');
  pruef(sql(`select bloecke::text from stoff_seite where id=${seite}`).includes('Alter Text'), 'Seite selbst noch unverändert');
  await a.goto(B + '/admin/postfach');
  pruef((await text(a, '.admin-tabs')).includes('Vorschläge 1'), 'Admin: Zahl bei „Vorschläge“ im Postfach');
  await a.goto(B + '/admin/vorschlaege');
  pruef((await text(a, '.vorschlag-vergleich')).includes('Alter Text') && (await text(a, '.vorschlag-vergleich')).includes('Neuer, besserer Text'), 'Vergleich jetzt / Vorschlag');
  await a.getByRole('button', { name: 'Übernehmen' }).click(); await a.waitForTimeout(1500);
  pruef(sql(`select bloecke::text from stoff_seite where id=${seite}`).includes('Neuer, besserer Text'), 'übernommen: Seite geändert');
  await l.goto(B + '/postfach');
  pruef((await text(l)).includes('Dein Vorschlag gilt jetzt für alle'), 'Lehrkraft bekommt Bescheid');
  const sr = await sa.goto(B + `/unterricht/stoff/seite/${seite}`);
  pruef(sr.status() === 404 || !sa.url().includes('/unterricht/stoff/seite'), 'Schüler kommt nicht in den Editor');
  const lb = await login(b, 'lehrer.b', 'lehrer.bpass1').catch(() => null);
  if (lb) {
    await lb.goto(B + '/chemie/kohlenwasserstoffe/stoff');
    await lb.getByRole('button', { name: /Änderung vorschlagen/ }).click(); await lb.waitForTimeout(1500);
    pruef(sql("select count(*) from stoff_vorschlag where seite_id is null and thema_id='chemie/kohlenwasserstoffe'") === '1', 'Datei-Seite: Hinweis statt Änderung');
  }

  console.log('6 Stoff hochladen → KI baut Stoff (Fach fest gewählt, Themen einzeln freigeben)');
  try { fs.unlinkSync(__dirname + '/mock-plan.json'); } catch {}
  const bauId = () => sql('select coalesce(max(id),0) from stoff_bau');
  const themaVon = (id, titel) => sql(`select t->>'themaId' from stoff_bau, jsonb_array_elements(plan->'themen') t where id=${id} and t->>'titel'='${titel}'`);
  const materialVon = (id) => sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where id=${id}`);
  const seitenIntegral = () => Number(sql("select count(*) from stoff_seite where thema_id='mathematik/integralrechnung'"));
  const integralVorher = seitenIntegral();
  await a.goto(B + '/admin/hochladen');
  await a.selectOption('#h-fach', 'mathematik');
  await a.selectOption('#h-stufe', '8');
  await a.selectOption('#h-pruefung', SA);
  await a.locator('label.haken input[type=checkbox]:not(#h-gleich)').check();
  await a.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
  await a.locator('#h-gleich').check(); // alter Ablauf: ohne Rückfragen gleich bauen (sonst startet der Chat, p75)
  await a.setInputFiles('#h-dateien', __dirname + '/heft.png');
  await a.waitForSelector('text=1 Datei bereit', { timeout: 15000 });
  const bau0 = bauId();
  await a.getByRole('button', { name: 'Mach daraus Stoff' }).click();
  pruef(await warte(() => bauId() !== bau0, 15000), 'Stapel angelegt');
  const bau1 = bauId();
  pruef(await warte(() => sql(`select status from stoff_bau where id=${bau1}`) === 'fertig', 90000), 'Plan und Seiten fertig');
  const plan = JSON.parse(fs.readFileSync(__dirname + '/mock-plan.json', 'utf8')).texte;
  pruef(plan.includes('Für die 8. Klasse') && plan.includes('integralrechnung: ') && plan.includes('1. Schularbeit'), 'KI bekommt Stufe, bestehende Themen und wofür');
  pruef(plan.includes('(mathematik) – alle Themen in dieses Fach.'), 'KI bekommt das fest gewählte Fach');
  const flaeche = themaVon(bau1, 'Flächen unter Kurven');
  pruef(flaeche === 'mathematik/flaechen-unter-kurven', 'neues Thema im gewählten Fach: ' + flaeche);
  pruef(sql(`select count(*) from material where id in (${materialVon(bau1)}) and thema_id='mathematik/flaechen-unter-kurven'`) === '1', 'Datei hängt am neuen Thema');
  await a.reload();
  const karte = await text(a, '.bau-karte');
  pruef(karte.includes('Flächen unter Kurven') && karte.includes('neues Thema') && karte.includes('kommt dazu'), 'Vorschau: neues Thema und Seiten zu einem bestehenden');
  pruef(await a.locator('.bau-karte').first().locator('.bau-thema[data-status="entwurf"]').count() === 2, 'beide Themen als Entwurf');
  await sa.goto(B + '/mathematik');
  pruef(!(await text(sa)).includes('Flächen unter Kurven'), 'vor dem Freigeben für Schüler unsichtbar');
  await a.screenshot({ path: S + 'p17-hochladen.png', fullPage: true });
  // erst ein Thema einzeln, dann den Rest mit „Alle freigeben“
  const tFlaeche = a.locator('.bau-karte').first().locator('.bau-thema[data-thema="mathematik/flaechen-unter-kurven"]');
  await tFlaeche.getByRole('button', { name: 'Freigeben', exact: true }).click(); await a.waitForTimeout(2000);
  pruef(await tFlaeche.getAttribute('data-status') === 'freigegeben', 'Thema einzeln freigegeben (data-status)');
  pruef(sql(`select status from stoff_bau where id=${bau1}`) === 'fertig', 'Stapel noch offen (ein Thema wartet)');
  pruef(sql("select coalesce(besitzer_id,'-')||' '||stufe||' '||wofuer from thema_info where thema_id='mathematik/flaechen-unter-kurven'") === '- 8 1. Schularbeit', 'neues Thema: allgemein, 8. Klasse, für 1. Schularbeit');
  pruef(sql("select count(*) from stoff_seite where thema_id='mathematik/flaechen-unter-kurven' and sichtbar") === '2', 'zwei Seiten sichtbar');
  pruef(sql(`select themen from pruefung where id=${SA}`).includes('flaechen-unter-kurven'), 'Thema hängt an der Schularbeit');
  await a.locator('.bau-karte').first().getByRole('button', { name: 'Alle freigeben' }).click(); await a.waitForTimeout(2000);
  pruef(sql(`select status from stoff_bau where id=${bau1}`) === 'erledigt', 'Stapel erledigt, wenn alle Themen entschieden sind');
  pruef(seitenIntegral() === integralVorher + 1 && sql("select count(*) from stoff_seite where thema_id='mathematik/integralrechnung' and not sichtbar") === '0', '„Alle freigeben“: neue Seite bei Integralrechnung sichtbar');
  await sa.goto(B + '/mathematik');
  pruef((await text(sa)).includes('Flächen unter Kurven'), '9a sieht das neue Thema');
  await sc.goto(B + '/mathematik').catch(() => {});
  pruef(!(await sc.content()).includes('Flächen unter Kurven'), '8c (7. Klasse) nicht');
  // verwerfen: ein Thema einzeln, den Rest mit „Alle übrigen verwerfen“
  await a.goto(B + '/admin/hochladen');
  await a.selectOption('#h-fach', 'mathematik');
  await a.locator('label.haken input[type=checkbox]:not(#h-gleich)').check();
  await a.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
  await a.locator('#h-gleich').check(); // alter Ablauf: ohne Rückfragen gleich bauen (sonst startet der Chat, p75)
  await a.setInputFiles('#h-dateien', __dirname + '/heft.png');
  await a.waitForSelector('text=1 Datei bereit', { timeout: 15000 });
  await a.getByRole('button', { name: 'Mach daraus Stoff' }).click();
  await warte(() => bauId() !== bau1, 15000);
  const bau2 = bauId();
  await warte(() => sql(`select status from stoff_bau where id=${bau2}`) === 'fertig', 90000);
  const vorher = sql("select count(*) from stoff_thema where slug like 'flaechen-unter-kurven%'");
  const integralMitEntwurf = seitenIntegral();
  const flaeche2 = themaVon(bau2, 'Flächen unter Kurven');
  await a.reload();
  const karte2 = a.locator('.bau-karte').first();
  await karte2.locator(`.bau-thema[data-thema="${flaeche2}"]`).getByRole('button', { name: 'Verwerfen' }).click(); await a.waitForTimeout(2000);
  pruef(vorher === '2' && sql("select count(*) from stoff_thema where slug like 'flaechen-unter-kurven%'") === '1', 'Verwerfen löscht, was gebaut wurde');
  pruef(await karte2.locator(`.bau-thema[data-thema="${flaeche2}"]`).getAttribute('data-status') === 'verworfen', 'Thema als verworfen markiert');
  pruef(sql(`select count(*) from material where id in (${materialVon(bau2)}) and thema_id is not null`) === '0', 'Datei wieder ohne Thema');
  await karte2.getByRole('button', { name: 'Alle übrigen verwerfen' }).click(); await a.waitForTimeout(2000);
  pruef(integralMitEntwurf === integralVorher + 2 && seitenIntegral() === integralVorher + 1, '„Alle übrigen verwerfen“: Entwurfs-Seite bei Integralrechnung weg, freigegebene bleibt');
  pruef(sql(`select status from stoff_bau where id=${bau2}`) === 'erledigt', 'Stapel erledigt');

  console.log('7 Handy');
  const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 } });
  for (const u of ['/', '/tutor', '/faecher', '/mathematik', '/postfach']) {
    await h.goto(B + u);
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Handy ${u}: nichts ragt raus`);
  }
  pruef((await text(h, '.unten-leiste')).includes('Lernen'), 'Handy-Leiste: ' + (await text(h, '.unten-leiste')));
  await h.goto(B + '/'); await h.screenshot({ path: S + 'p17-handy.png' });
  const ha = await login(b, 'admin', 'testtest1234', { viewport: { width: 390, height: 844 } });
  await ha.goto(B + '/admin/hochladen');
  pruef(await ha.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Handy Admin: nichts ragt raus');

  sql(`delete from kurs_mitteilung where text like 'P17%'; delete from lehrer_frage where text like 'P17%'; update thema_info set stufe=null where thema_id='chemie/kohlenwasserstoffe'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
