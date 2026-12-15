// p149 · Interaktiver lernen (Schalter „lernen_interaktiv“, Vorgabe tester; components/bloecke/LernenInteraktiv.tsx,
// lib/bloecke.ts Layout-Block „vorhersage“, lib/vorhersage.ts):
// Gruppen-Lernstoff per SQL (Fach biologie) mit zwei Vorhersagen (Auswahl, frei), Text, Kasten und Übungen.
// Personen: p149.t (Tester, mind. 14, KI-Einwilligung), p149.k (Tester, unter 14 ohne Eltern-OK), p149.n (kein Tester)
// 1 Erst raten: Inhalt zu, „Aufdecken“ erst nach einer Wahl; falsch geraten → Inhalt, Vermutung, „richtig ist …“, Warum?
//   Freie Vermutung tippen → aufdecken; „Ich weiß es nicht“ geht auch; „Warum?“-Anstoß
// 2 „Erklär's mir anders“: Menü mit 4 Arten (Tastatur: Escape), „Als Zeichnung“ → Seitenchat mit Startnachricht
//   (Inhalt des Bausteins, Wunsch „zeichnen“), Mock-Antwort; bei Übungen ohne Lösung in der Startnachricht
// 3 Handy: kein waagrechtes Scrollen, Menü passt auf den Schirm
// 4 Unter 14 ohne Eltern-OK: Raten geht, aber kein „Erklär's mir anders“ und kein Tutor-Knopf in der Vorhersage
// 5 Ohne Schalter: Vorhersage als offener Abschnitt (Frage als Überschrift, Inhalt + Warum sichtbar), kein Knopf
// Schalter „unklar_markieren“ (p213) ersetzt den Knopf – hier über die Admin-Seite aus, am Ende wieder Vorgabe.
// Mit SHOTS=1 Bilder nach /mnt/project-files/baukasten-anschaulich/a2/. Am Ende: Personen, Gruppe, Thema, Seite, Chats weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
const BILDER = '/mnt/project-files/baukasten-anschaulich/a2/';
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
async function login(b, n, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', 'schueler.apass1'); await p.click('button[type=submit]');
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
const bild = async (p, name, el) => { if (process.env.SHOTS) await p.waitForTimeout(600); if (process.env.SHOTS) await (el || p).screenshot({ path: BILDER + name + '.png', ...(el ? {} : { fullPage: false }) }); };

const PERSONEN = [['p149.t', true, true], ['p149.k', true, false], ['p149.n', false, true]];
const THEMA = 'biologie/p149-gruppe';
const SEITE = `/${THEMA}/p149-raten`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const BLOECKE = [
  { id: 'p149-u1', typ: 'ueberschrift', text: 'P149 Schwimmen und Schmelzen' },
  { id: 'p149-t1', typ: 'text', md: 'P149 Eis hat eine geringere Dichte als flüssiges Wasser. Deshalb schwimmt ein Eiswürfel und ragt ein Stück aus dem Wasser heraus.' },
  { id: 'p149-v1', typ: 'vorhersage', frage: 'P149 Was passiert mit dem Wasserstand im Glas, wenn der Eiswürfel schmilzt?', antworten: ['Er steigt', 'Er bleibt gleich', 'Er sinkt'], richtig: 1,
    erklaerung: 'P149 Der schwimmende Eiswürfel verdrängt **genau so viel** Wasser, wie er selbst wiegt.',
    bloecke: [{ id: 'p149-k1', typ: 'kasten', art: 'beispiel', titel: 'Versuch', md: 'P149 VERSUCH: Nach dem Schmelzen steht das Wasser genau gleich hoch.' }] },
  { id: 'p149-v2', typ: 'vorhersage', frage: 'P149 Was passiert mit einer verschlossenen Plastikflasche im Gefrierfach?', antworten: [], richtig: -1, erklaerung: 'P149 Wasser dehnt sich beim Gefrieren aus.',
    bloecke: [{ id: 'p149-t2', typ: 'text', md: 'P149 FREI: Die Flasche wird dicker oder platzt.' }] },
  { id: 'p149-a1', typ: 'aufgaben', titel: 'P149 Übungen', aufgaben: [{ frage: 'P149 Warum schwimmt Eis?', loesung: 'P149GEHEIM geringere Dichte', tipps: [] }] },
];

function aufraeumen() {
  sql(`delete from tutor_frage where user_id like 'p149_%';
    delete from tutor_chat where user_id like 'p149_%';
    delete from seitenaufruf where thema_id like '%/p149-%';
    delete from seiten_ansicht where seite_id in (select id from stoff_seite where slug like 'p149-%');
    delete from stoff_seite where slug like 'p149-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'biologie' and slug = 'p149-gruppe';
    delete from klasse where name = 'p149-Lerngruppe';
    delete from "user" where username like 'p149.%';
    insert into funktion_schalter (schluessel, stufe) values ('lernen_interaktiv', 'tester'), ('unklar_markieren', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null;
    delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  for (const [n, tester, mind14] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P149', '${n.split('.')[1]}', haupt_schule_id, ${tester}, ${mind14}, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${id}-id', '2026-12-03')`);
  }
  const T = uid('p149.t');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p149-Lerngruppe', '2026/27', 'P149-RATEN', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${uid('p149.k')}', 'schueler'), (${G}, '${uid('p149.n')}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('biologie', 'p149-gruppe', 'P149 Eis und Wasser', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, false)`);
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${THEMA}', 'p149-raten', 'P149 Erst raten', '', '', '${JSON.stringify(BLOECKE).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}')`);

  const b = await chromium.launch();
  const seiten = [];
  let admin = null;
  try {
    admin = await neu(b);
    await admin.goto(B + '/login'); await admin.fill('#benutzername', 'admin'); await admin.click('#mit-passwort'); await admin.fill('#passwort', 'testtest1234'); await admin.click('button[type=submit]');
    await admin.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
    await schalterStufe(admin, 'unklar_markieren', 'aus');
    console.log('1 Erst raten, dann aufdecken');
    const t = await login(b, 'p149.t');
    seiten.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('.bk-vorhersage', { timeout: 15000 });
    const v1 = t.locator('.bk-vorhersage').first();
    pruef((await t.locator('.bk-vorhersage').count()) === 2, 'zwei Vorhersagen');
    pruef(!(await t.getByText('P149 VERSUCH').isVisible()), 'Inhalt vor dem Raten zu');
    pruef(!(await t.getByText('genau so viel').isVisible()), 'Erklärung vor dem Raten zu');
    const auf = v1.getByRole('button', { name: 'Aufdecken' });
    pruef(await auf.isDisabled(), '„Aufdecken“ erst nach einer Wahl');
    await bild(t, 'raten-vorher-desktop-hell', v1);
    await v1.getByRole('radio', { name: /Er sinkt/ }).click();
    pruef((await v1.getByRole('radio', { name: /Er sinkt/ }).getAttribute('aria-checked')) === 'true', 'Wahl markiert (aria-checked)');
    pruef(await auf.isEnabled(), '„Aufdecken“ jetzt möglich');
    await auf.click();
    pruef(await warte(() => t.getByText('P149 VERSUCH').isVisible()), 'Inhalt nach dem Raten sichtbar');
    const verm = v1.locator('.bk-vorhersage-vermutung');
    pruef((await text(verm)).includes('Er sinkt'), 'eigene Vermutung bleibt sichtbar');
    pruef((await verm.getAttribute('class')).includes('falsch') && (await text(verm)).includes('Er bleibt gleich'), 'falsch geraten, richtige Antwort genannt');
    pruef(await v1.locator('.bk-vorhersage-warum').getByText('genau so viel').isVisible(), 'Erklärung „Warum?“ sichtbar');
    pruef(await v1.getByText('Kannst du in einem Satz').isVisible(), '„Warum?“-Anstoß: selbst erklären');
    pruef(await v1.getByRole('button', { name: 'Mit dem Tutor besprechen' }).isVisible(), 'Knopf zum Tutor (KI erlaubt)');
    await bild(t, 'raten-nachher-desktop-hell', v1);

    const v2 = t.locator('.bk-vorhersage').nth(1);
    pruef(!(await t.getByText('P149 FREI').isVisible()), 'freie Vorhersage: Inhalt zu');
    await v2.locator('textarea').fill('Sie wird dicker');
    await v2.getByRole('button', { name: 'Aufdecken' }).click();
    pruef(await warte(() => t.getByText('P149 FREI').isVisible()), 'freie Vermutung → Inhalt sichtbar');
    pruef((await text(v2.locator('.bk-vorhersage-vermutung'))).includes('Sie wird dicker'), 'freie Vermutung bleibt sichtbar');
    await v2.getByRole('button', { name: 'Nochmal raten' }).click();
    await v2.getByRole('button', { name: 'Ich weiß es nicht' }).click();
    pruef(await warte(() => t.getByText('P149 FREI').isVisible()), '„Ich weiß es nicht“ deckt auch auf');

    console.log('2 „Erklär\'s mir anders“');
    await t.goto(B + SEITE);
    await t.waitForSelector('.bk-anders-knopf', { timeout: 15000 });
    const knoepfe = t.locator('.bk-anders-knopf');
    // Text, Übungen (der Kasten steckt noch zu in der Vorhersage); Überschrift ohne
    pruef((await knoepfe.count()) === 2, `Knopf an Text und Übungen (${await knoepfe.count()})`);
    pruef((await t.locator('.bk-anders:has(h2)').count()) === 0, 'kein Knopf an der Überschrift');
    await knoepfe.first().click();
    const menue = t.locator('.bk-anders-menue');
    pruef((await menue.getByRole('menuitem').count()) === 4, 'Menü mit 4 Arten');
    pruef(await warte(() => menue.getByRole('menuitem').first().evaluate((e) => e === document.activeElement)), 'Fokus im Menü');
    await t.keyboard.press('Escape');
    pruef((await menue.count()) === 0, 'Escape schließt das Menü');
    await knoepfe.first().click();
    await t.locator('.bk-anders-menue').getByRole('menuitem', { name: 'Als Zeichnung' }).click();
    const fenster = t.locator('.tutor-fenster');
    pruef(await warte(() => fenster.isVisible(), 10000), 'Seitenchat geht auf');
    const frage = fenster.locator('.blase.user').last();
    pruef(await warte(async () => (await text(frage)).includes("Erklär's mir anders"), 10000), 'Startnachricht im Chat');
    const f = await text(frage);
    pruef(f.includes('Als Zeichnung') && f.includes('zeichnen') && f.includes('geringere Dichte als flüssiges Wasser'), 'Startnachricht: Art, Werkzeug zeichnen, Inhalt des Bausteins');
    pruef(await warte(async () => (await text(fenster.locator('.blase.assistant').last())).includes('Antwort Nr.'), 20000), 'Mock-Antwort des Tutors');
    const gespeichert = sql(`select count(*) from tutor_chat where user_id = '${T}'`);
    pruef(Number(gespeichert) >= 1, 'Gespräch gespeichert');
    await bild(t, 'erklaer-anders-tutor-desktop-hell');
    // Übungen: ohne Lösung
    await t.goto(B + SEITE);
    await t.waitForSelector('.bk-anders-knopf', { timeout: 15000 });
    await t.locator('.bk-anders-knopf').last().click();
    await t.locator('.bk-anders-menue').getByRole('menuitem', { name: 'Einfacher' }).click();
    const fenster2 = t.locator('.tutor-fenster');
    pruef(await warte(async () => (await text(fenster2.locator('.blase.user').last())).includes('Warum schwimmt Eis'), 10000), 'Übung: Frage in der Startnachricht');
    const f2 = await text(fenster2.locator('.blase.user').last());
    pruef(!f2.includes('P149GEHEIM') && f2.includes('Lösungen'), 'Übung: keine Lösung, Bitte um Denkanstoß');
    await warte(async () => (await text(fenster2.locator('.blase.assistant').last())).includes('Antwort Nr.'), 20000);

    console.log('3 Handy, hell und dunkel');
    for (const [name, opt] of [['handy-hell', {}], ['handy-dunkel', { colorScheme: 'dark' }]]) {
      const h = await login(b, 'p149.t', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
      seiten.push(h);
      await h.goto(B + SEITE);
      await h.waitForSelector('.bk-vorhersage', { timeout: 15000 });
      const breit = await h.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      pruef(breit <= 1, `${name}: kein waagrechtes Scrollen (${breit})`);
      const hv = h.locator('.bk-vorhersage').first();
      await hv.scrollIntoViewIfNeeded();
      await bild(h, `raten-vorher-${name}`, hv);
      await hv.getByRole('radio', { name: /Er bleibt gleich/ }).tap();
      await hv.getByRole('button', { name: 'Aufdecken' }).tap();
      await warte(() => h.getByText('P149 VERSUCH').isVisible());
      pruef((await hv.locator('.bk-vorhersage-vermutung').getAttribute('class')).includes('richtig'), `${name}: richtig geraten`);
      await bild(h, `raten-nachher-${name}`, hv);
      const k = h.locator('.bk-anders-knopf').first();
      await k.scrollIntoViewIfNeeded();
      const kb = await k.boundingBox();
      pruef(kb && kb.height >= 36, `${name}: Knopf gut tippbar (${kb && Math.round(kb.height)} px hoch)`);
      await k.tap();
      const m = h.locator('.bk-anders-menue');
      await m.waitFor({ timeout: 5000 });
      const mb = await m.boundingBox();
      pruef(mb && mb.x >= 0 && mb.x + mb.width <= 390, `${name}: Menü passt auf den Schirm`);
      await h.evaluate(() => window.scrollBy(0, 120));
      await bild(h, `erklaer-anders-menue-${name}`);
    }

    console.log('4 Unter 14 ohne Eltern-OK');
    const k = await login(b, 'p149.k');
    seiten.push(k);
    await k.goto(B + SEITE);
    await k.waitForSelector('.bk-vorhersage', { timeout: 15000 });
    pruef((await k.locator('.bk-anders-knopf').count()) === 0, 'kein „Erklär\'s mir anders“');
    const kv = k.locator('.bk-vorhersage').first();
    await kv.getByRole('button', { name: 'Ich weiß es nicht' }).click();
    pruef(await warte(() => k.getByText('P149 VERSUCH').isVisible()), 'Raten geht trotzdem');
    pruef((await kv.getByRole('button', { name: 'Mit dem Tutor besprechen' }).count()) === 0, 'kein Tutor-Knopf in der Vorhersage');

    console.log('5 Ohne Schalter');
    const n = await login(b, 'p149.n');
    seiten.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await n.locator('.bk-vorhersage').count()) === 0, 'keine Vorhersage-Übung');
    pruef(await n.locator('h2.bk-ueberschrift', { hasText: 'P149 Was passiert mit dem Wasserstand' }).isVisible(), 'Frage als Überschrift');
    pruef((await n.getByText('P149 VERSUCH').isVisible()) && (await n.getByText('genau so viel').isVisible()), 'Inhalt und Erklärung offen');
    pruef((await n.locator('.bk-anders-knopf').count()) === 0, 'kein „Erklär\'s mir anders“');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    if (admin) await schalterStufe(admin, 'unklar_markieren', 'tester').catch(() => {});
    await b.close();
    aufraeumen();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
