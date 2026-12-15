// p213 · „Unklar?“ markieren (Schalter „unklar_markieren“, Vorgabe tester; components/bloecke/LernenInteraktiv.tsx UnklarKnopf,
// lib/unklar.ts, Tabelle unklar_markierung, Baukasten: components/baukasten/unklar-kontext.tsx):
// Gruppen-Lernstoff per SQL (Fach biologie) mit Text, Kasten, Überschrift und Übungen.
// Personen: p213.t (Tester, mind. 14, KI-Einwilligung, Gruppen-Admin = Bearbeiter), p213.k (Tester, unter 14 ohne Eltern-OK),
//           p213.n (kein Tester). lernen_interaktiv steht für den Test auf „alle“ (sonst sähe p213.n gar keinen Knopf).
// 1 Tester: „Unklar?“ statt „Erklär's mir anders“, Klick speichert (DB-Zeile), Menü mit Dank, „Rückgängig“, Anders-Arten,
//   „Ganzes Beispiel dazu“ (Ereignis prepped-ganzes-beispiel mit dem Text des Bausteins); nochmal klicken = nichts Neues;
//   Rückgängig löscht; nach Neuladen „Markiert“; „Einfacher“ → Seitenchat mit Startnachricht
// 2 Unter 14 ohne Eltern-OK: Knopf da, nur markieren (keine Anders-Arten)
// 3 Kein Tester: altes „Erklär's mir anders“, kein „Unklar?“
// 4 Bearbeiter im Baukasten: Abzeichen „2× unklar“, „Erledigt“ setzt zurück
// 5 Handy hell/dunkel: kein waagrechtes Scrollen, Knopf tippbar, Menü passt auf den Schirm
// Mit SHOTS=1 Bilder nach /mnt/project-files/bessere-erklaerungen/unklar/. Am Ende: Personen, Gruppe, Thema, Seite, Chats weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const BILDER = '/mnt/project-files/bessere-erklaerungen/unklar/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 10000) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).trim() : '');

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
async function login(b, n, opt, pw = 'schueler.apass1') {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
/** Stufe eines Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) – wie p101 */
async function schalterStufe(admin, k, wert) {
  await admin.goto(B + '/admin/tester');
  // Vorgabe „fertig“: auf „Aus“ steht der Schalter unter „Dauerhaft freigegeben“ ohne Auswahlfeld – erst über
  // „Wieder einschalten“ und „Zurück in den Test“ zurück nach „Im Test“ (wie p190)
  for (const aktion of ['wieder', 'test']) {
    const z = admin.locator(`#schalter-fertig tr[data-schalter="${k}"] [data-aktion="${aktion}"]`);
    if (!(await z.count())) continue;
    await z.locator('button').first().click();
    await z.locator('button[data-bestaetigen]').click();
    await z.waitFor({ state: 'detached', timeout: 10000 });
  }
  await admin.locator(`select[name="stufe-${k}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${k}"] .meldung.ok`).waitFor({ timeout: 10000 });
}
const bild = async (p, name, el) => { if (!process.env.SHOTS) return; await p.waitForTimeout(600); await (el || p).screenshot({ path: BILDER + name + '.png' }); };

const PERSONEN = [['p213.t', true, true], ['p213.k', true, false], ['p213.n', false, true]];
const THEMA = 'biologie/p213-gruppe';
const SEITE = `/${THEMA}/p213-zelle`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const BLOECKE = [
  { id: 'p213-u1', typ: 'ueberschrift', text: 'P213 Die Zelle' },
  { id: 'p213-t1', typ: 'text', md: 'P213 Die Zellmembran ist halbdurchlässig: Kleine Moleküle wie Wasser gelangen hindurch, große Moleküle brauchen Transportproteine.' },
  { id: 'p213-k1', typ: 'kasten', art: 'merke', titel: 'Osmose', md: 'P213 Osmose ist die Diffusion von Wasser durch eine halbdurchlässige Membran.' },
  { id: 'p213-a1', typ: 'aufgaben', titel: 'P213 Übungen', aufgaben: [{ frage: 'P213 Warum platzt eine Zelle in destilliertem Wasser?', loesung: 'P213GEHEIM Osmose', tipps: [] }] },
];
const anzahl = (user, block) => Number(sql(`select count(*) from unklar_markierung where user_id = '${user}' and block_id = '${block}'`));

function aufraeumen() {
  sql(`delete from tutor_frage where user_id like 'p213_%';
    delete from tutor_chat where user_id like 'p213_%';
    delete from seitenaufruf where thema_id like '%/p213-%';
    delete from unklar_markierung where seite_id in (select id from stoff_seite where slug like 'p213-%');
    delete from stoff_seite where slug like 'p213-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'biologie' and slug = 'p213-gruppe';
    delete from klasse where name = 'p213-Lerngruppe';
    delete from "user" where username like 'p213.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  if (process.env.SHOTS) fs.mkdirSync(BILDER, { recursive: true });
  for (const [n, tester, mind14] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P213', '${n.split('.')[1]}', haupt_schule_id, ${tester}, ${mind14}, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${id}-id', '2026-12-03')`);
  }
  const T = uid('p213.t'), K = uid('p213.k'), N = uid('p213.n');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p213-Lerngruppe', '2026/27', 'P213-ZELLE', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${K}', 'schueler'), (${G}, '${N}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('biologie', 'p213-gruppe', 'P213 Zellen', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, false)`);
  const S = Number(sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p213-zelle', 'P213 Zelle', '', '', '${JSON.stringify(BLOECKE).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}') returning id`).split('\n')[0]);
  const lernenVorher = sql(`select stufe from funktion_schalter where schluessel = 'lernen_interaktiv'`);

  const b = await chromium.launch();
  const seiten = [];
  let admin = null;
  try {
    admin = await login(b, 'admin', undefined, 'testtest1234');
    await schalterStufe(admin, 'lernen_interaktiv', 'alle');
    await schalterStufe(admin, 'unklar_markieren', 'tester');
    await schalterStufe(admin, 'ganzes_beispiel', 'tester');

    console.log('1 Tester: „Unklar?“ statt „Erklär\'s mir anders“');
    const t = await login(b, 'p213.t');
    seiten.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('.bk-unklar-knopf', { timeout: 15000 });
    await t.evaluate(() => { window.__beispiel = []; window.addEventListener('prepped-ganzes-beispiel', (e) => window.__beispiel.push(e.detail)); });
    const knoepfe = t.locator('.bk-unklar-knopf');
    pruef((await knoepfe.count()) === 3, `„Unklar?“ an Text, Kasten und Übungen (${await knoepfe.count()})`);
    pruef((await t.getByText('Anders erklären', { exact: true }).count()) === 0, 'kein Knopf „Anders erklären“ mehr');
    pruef((await t.locator('.bk-anders-knopf:not(.bk-unklar-knopf)').count()) === 0, 'kein zweiter Knopf daneben');
    pruef((await t.locator('.bk-unklar:has(h2)').count()) === 0, 'kein Knopf an der Überschrift');
    const k1 = knoepfe.first();
    pruef((await text(k1)) === 'Unklar?', `Knopf heißt „Unklar?“ (${await text(k1)})`);
    const ruhig = await k1.evaluate((e) => Number(getComputedStyle(e).opacity));
    pruef(ruhig < 0.5, `am Desktop ohne Zeigen sehr dezent (Deckkraft ${ruhig})`);
    await bild(t, 'desktop-hell-ruhig', t.locator('.bk-seite').first());
    await t.locator('.bk-unklar').first().hover();
    pruef(await warte(async () => Number(await k1.evaluate((e) => getComputedStyle(e).opacity)) > 0.9), 'beim Zeigen deutlich');
    await k1.click();
    const menue = t.locator('.bk-unklar-menue');
    pruef(await warte(() => menue.isVisible()), 'Menü geht auf');
    pruef(await warte(async () => anzahl(T, 'p213-t1') === 1), 'Markierung gespeichert (DB-Zeile)');
    pruef((await text(menue.locator('[role=status]'))).includes('Danke, markiert'), 'Kopfzeile „Danke, markiert …“');
    pruef(await menue.getByRole('button', { name: 'Rückgängig' }).isVisible(), '„Rückgängig“ da');
    for (const art of ['Mit Vergleich', 'Mit Alltagsbeispiel', 'Einfacher', 'Als Zeichnung']) pruef(await menue.getByRole('button', { name: art }).isVisible(), `Anders-Art „${art}“`);
    pruef(await menue.getByRole('button', { name: 'Ganzes Beispiel dazu' }).isVisible(), '„Ganzes Beispiel dazu“ (Schalter ganzes_beispiel)');
    pruef(await warte(() => menue.locator('button').first().evaluate((e) => e === document.activeElement)), 'Fokus im Menü');
    pruef((await text(k1)) === 'Markiert', 'Knopf zeigt „Markiert“');
    await bild(t, 'desktop-hell-menue', t.locator('.bk-unklar').first());
    await t.keyboard.press('Escape');
    pruef((await menue.count()) === 0, 'Escape schließt das Menü');
    pruef(await k1.evaluate((e) => e === document.activeElement), 'Fokus zurück am Knopf');
    // nochmal klicken: nichts Neues
    await k1.click();
    await t.waitForTimeout(800);
    pruef(anzahl(T, 'p213-t1') === 1, 'nochmal klicken speichert nichts Neues');
    // Ganzes Beispiel: Ereignis mit dem Text des Bausteins
    await menue.getByRole('button', { name: 'Ganzes Beispiel dazu' }).click();
    const ereignis = await t.evaluate(() => window.__beispiel);
    pruef(ereignis.length === 1 && String(ereignis[0].kontext).includes('Zellmembran ist halbdurchlässig'), 'Ereignis prepped-ganzes-beispiel mit dem Text des Bausteins');
    // Rückgängig
    await k1.click();
    await menue.getByRole('button', { name: 'Rückgängig' }).click();
    pruef(await warte(async () => anzahl(T, 'p213-t1') === 0), 'Rückgängig löscht die Markierung');
    pruef((await text(k1)) === 'Unklar?', 'Knopf wieder „Unklar?“');
    // wieder markieren, neu laden → „Markiert“
    await k1.click();
    pruef(await warte(async () => anzahl(T, 'p213-t1') === 1), 'wieder markiert');
    await t.keyboard.press('Escape');
    await t.reload();
    await t.waitForSelector('.bk-unklar-knopf', { timeout: 15000 });
    pruef((await text(t.locator('.bk-unklar-knopf').first())) === 'Markiert', 'nach Neuladen „Markiert“');
    pruef((await text(t.locator('.bk-unklar-knopf').nth(1))) === 'Unklar?', 'andere Bausteine bleiben „Unklar?“');
    await bild(t, 'desktop-hell-markiert', t.locator('.bk-seite').first());
    // Anders erklären über das Menü: Übung → Seitenchat, ohne Lösung
    await t.locator('.bk-unklar-knopf').last().click();
    pruef(await warte(async () => anzahl(T, 'p213-a1') === 1), 'Übungen markiert');
    await t.locator('.bk-unklar-menue').getByRole('button', { name: 'Einfacher' }).click();
    const fenster = t.locator('.tutor-fenster');
    pruef(await warte(() => fenster.isVisible(), 10000), 'Seitenchat geht auf');
    pruef(await warte(async () => (await text(fenster.locator('.blase.user').last())).includes('Warum platzt eine Zelle'), 10000), 'Startnachricht mit dem Inhalt des Bausteins');
    const f = await text(fenster.locator('.blase.user').last());
    pruef(!f.includes('P213GEHEIM') && f.includes('Lösungen'), 'Übung: keine Lösung in der Startnachricht');
    pruef(await warte(async () => (await text(fenster.locator('.blase.assistant').last())).includes('Antwort Nr.'), 20000), 'Mock-Antwort des Tutors');

    console.log('2 Unter 14 ohne Eltern-OK: nur markieren');
    const k = await login(b, 'p213.k');
    seiten.push(k);
    await k.goto(B + SEITE);
    await k.waitForSelector('.bk-unklar-knopf', { timeout: 15000 });
    pruef((await k.locator('.bk-unklar-knopf').count()) === 3, 'Knopf „Unklar?“ auch ohne KI');
    await k.locator('.bk-unklar-knopf').first().click();
    const km = k.locator('.bk-unklar-menue');
    pruef(await warte(() => km.isVisible()), 'Menü geht auf');
    pruef(await warte(async () => anzahl(K, 'p213-t1') === 1), 'Markierung gespeichert');
    pruef((await km.getByRole('button', { name: 'Einfacher' }).count()) === 0 && (await km.getByRole('button', { name: 'Als Zeichnung' }).count()) === 0, 'keine Anders-Arten (keine KI)');
    pruef((await text(km.locator('[role=status]'))).includes('Danke'), 'Dank sichtbar');
    await bild(k, 'desktop-ohne-ki-menue', k.locator('.bk-unklar').first());

    console.log('3 Kein Tester: altes Verhalten');
    const n = await login(b, 'p213.n');
    seiten.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-anders-knopf', { timeout: 15000 });
    pruef((await n.locator('.bk-unklar-knopf').count()) === 0, 'kein „Unklar?“');
    pruef((await n.locator('.bk-anders-knopf').count()) === 3 && (await text(n.locator('.bk-anders-knopf').first())) === 'Anders erklären', '„Erklär\'s mir anders“ wie bisher');
    await n.locator('.bk-anders-knopf').first().click();
    pruef((await n.locator('.bk-anders-menue').getByRole('menuitem').count()) === 4, 'altes Menü mit 4 Arten');
    pruef(anzahl(N, 'p213-t1') === 0, 'nichts gespeichert');

    console.log('4 Bearbeiter im Baukasten');
    await t.goto(B + `/baukasten/${S}`);
    const block = t.locator('.bkx-blatt [data-puck-component="p213-t1"]');
    await block.waitFor({ timeout: 60000 });
    const abz = block.locator('.bkx-unklar-abzeichen');
    pruef(await warte(async () => (await text(abz)) === '2× unklar'), `Abzeichen „2× unklar“ (${await text(abz)})`);
    pruef((await t.locator('.bkx-blatt [data-puck-component="p213-a1"] .bkx-unklar-abzeichen').innerText()) === '1× unklar', 'Übungen: „1× unklar“');
    pruef((await t.locator('.bkx-blatt [data-puck-component="p213-k1"] .bkx-unklar-abzeichen').count()) === 0, 'Kasten ohne Abzeichen');
    pruef(!(await t.locator('.bkx-blatt').innerText()).includes('p213.k'), 'keine Namen');
    await block.click();
    const bereich = t.locator('.bkx-eigenschaften .bkx-unklar');
    pruef(await warte(() => bereich.isVisible()), 'rechte Spalte: Bereich „Als unklar markiert“');
    pruef((await text(bereich)).includes('2 Personen'), 'Anzahl ohne Namen');
    pruef(await bereich.getByRole('button', { name: 'Besser erklären lassen' }).isVisible(), '„Besser erklären lassen“ (KI am Baustein, auch im Einfach-Modus)');
    await bild(t, 'baukasten-abzeichen');
    await bereich.getByRole('button', { name: 'Erledigt' }).click();
    pruef(await warte(async () => Number(sql(`select count(*) from unklar_markierung where seite_id = ${S} and block_id = 'p213-t1'`)) === 0), '„Erledigt“ setzt die Zählung zurück (DB)');
    pruef(await warte(async () => (await abz.count()) === 0), 'Abzeichen weg');
    pruef(Number(sql(`select count(*) from unklar_markierung where seite_id = ${S} and block_id = 'p213-a1'`)) === 1, 'andere Bausteine bleiben');
    // Nicht-Tester als Bearbeiter sähe nichts – hier reicht: Schüler:innen ohne Zugang kommen nicht in den Baukasten
    await n.goto(B + `/baukasten/${S}`);
    pruef(!n.url().includes('/baukasten/'), 'ohne Bearbeiten-Recht kein Baukasten');

    console.log('5 Handy, hell und dunkel');
    for (const [name, opt] of [['handy-hell', {}], ['handy-dunkel', { colorScheme: 'dark' }]]) {
      const h = await login(b, 'p213.t', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
      seiten.push(h);
      await h.goto(B + SEITE);
      await h.waitForSelector('.bk-unklar-knopf', { timeout: 15000 });
      const breit = await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      pruef(breit <= 1, `${name}: kein waagrechtes Scrollen (${breit})`);
      const kn = h.locator('.bk-unklar-knopf').nth(1);
      await kn.scrollIntoViewIfNeeded();
      const deck = await kn.evaluate((e) => Number(getComputedStyle(e).opacity));
      pruef(deck >= 0.6, `${name}: Knopf dezent sichtbar (Deckkraft ${deck})`);
      const kb = await kn.boundingBox();
      pruef(kb && kb.height >= 36, `${name}: Knopf gut tippbar (${kb && Math.round(kb.height)} px hoch)`);
      await bild(h, `${name}-ruhig`);
      await kn.tap();
      const m = h.locator('.bk-unklar-menue');
      await m.waitFor({ timeout: 5000 });
      const mb = await m.boundingBox();
      pruef(mb && mb.x >= 0 && mb.x + mb.width <= 390, `${name}: Menü passt auf den Schirm`);
      await h.evaluate(() => window.scrollBy(0, 160));
      await bild(h, `${name}-menue`);
      await m.getByRole('button', { name: 'Rückgängig' }).tap();
      await warte(async () => anzahl(T, 'p213-k1') === 0);
    }

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    if (admin) {
      await schalterStufe(admin, 'lernen_interaktiv', lernenVorher || 'tester').catch(() => {});
      await schalterStufe(admin, 'unklar_markieren', 'tester').catch(() => {});
      await schalterStufe(admin, 'ganzes_beispiel', 'tester').catch(() => {});
    }
    await b.close();
    if (!lernenVorher) sql(`delete from funktion_schalter where schluessel = 'lernen_interaktiv'`);
    sql(`insert into funktion_schalter (schluessel, stufe) values ('unklar_markieren', 'tester'), ('ganzes_beispiel', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
