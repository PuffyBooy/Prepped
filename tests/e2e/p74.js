// Stoff einfach hochladen – die KI erkennt Fach und Themen, jedes Thema wird einzeln freigegeben (lib/stoff-bau.ts,
// app/admin/hochladen, app/unterricht/stoff/hochladen, components/StoffHochladen*; KI-Antworten: planAntwort in mock.js):
// 1 Admin ohne Fach: zwei Dateien → zwei Themen in zwei Fächern (eins davon neu), Datum aus dem Material, Dateien am Thema,
//   Kostenschätzung vor dem Start, Kosten in der Karte
// 2 Einzeln entscheiden: Mathe-Thema freigeben (Schüler sieht es), Astronomie verwerfen (Thema, neues Fach weg, Datei ohne Thema)
// 3 „Nochmal mit Hinweis“ an einem Thema: alte Entwurfs-Seiten weg, neue Seiten mit dem Hinweis gebaut
// 4 Lehrkraft unter /unterricht/stoff/hochladen: Thema gehört ihr, Freigeben mit Kurs → kurs_thema, nur der Kurs sieht es
// 5 Handy (390 px): beide Hochlade-Seiten ohne waagrechtes Scrollen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { fail++; console.log('  PAGEERROR', e.message); });
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 });
  return p;
}
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
const ragtRaus = (p) => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

const ADMIN = sql(`select id from "user" where username='admin'`);
const LEHRERIN = sql(`select id from "user" where username='lehrerin'`);
const letzterBau = (uid) => Number(sql(`select coalesce(max(id),0) from stoff_bau where user_id='${uid}'`));
const bauStatus = (id) => sql(`select status from stoff_bau where id=${id}`);
const planVon = (id) => JSON.parse(sql(`select plan from stoff_bau where id=${id}`) || 'null');
const materialVon = (id) => sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where id=${id}`).split(',').filter(Boolean);
const promptLetzt = () => { try { return JSON.parse(fs.readFileSync(__dirname + '/mock-plan.json', 'utf8')).texte || ''; } catch { return ''; } };
/** Seiten-ids eines Themas im Plan (seiteId im Plan, sonst die Seite seines KI-Auftrags) */
const seitenVon = (bauId, themaId) => ((planVon(bauId)?.themen ?? []).find((t) => t.themaId === themaId)?.seiten ?? [])
  .map((s) => s.seiteId || (s.auftragId ? Number(sql(`select coalesce(seite_id, 0) from ki_auftrag where id=${s.auftragId}`)) : 0));
const thema = (karte, themaId) => karte.locator(`.bau-thema[data-thema="${themaId}"]`);
const statusWird = (loc, s) => warte(async () => (await loc.getAttribute('data-status').catch(() => null)) === s, 15000);
const MATERIAL = new Set(); // alle Dateien, die dieser Test hochlädt (zum Aufräumen)

/** alle Themen, Seiten und Fächer dieses Tests weg (Themen „P74 …“, Fach „P74 Astronomie“) */
function themenWeg() {
  sql(`delete from kurs_thema where thema_id like '%/p74-%';
    delete from ki_auftrag where thema_id like '%/p74-%';
    delete from stoff_seite where thema_id like '%/p74-%';
    delete from thema_info where thema_id like '%/p74-%';
    delete from material where thema_id like '%/p74-%';
    delete from stoff_thema where slug like 'p74-%' or fach in (select slug from fach_info where name like 'P74%');
    delete from fach_info where name like 'P74%'`);
}
function aufraeumen() {
  for (const id of sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where user_id in ('${ADMIN}', '${LEHRERIN}')`).split(',').filter(Boolean)) MATERIAL.add(id);
  themenWeg();
  if (MATERIAL.size) try { sql(`delete from material where id in (${[...MATERIAL].join(',')})`); } catch (e) { console.log('  (Material nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
  sql(`delete from stoff_bau where user_id in ('${ADMIN}', '${LEHRERIN}'); delete from rate_limit`);
}

/** Dateien wählen, Kostenschätzung prüfen, „Mach daraus Stoff“, warten bis fertig → id des Stapels */
async function hochladenUndBauen(p, uid, dateien, wer) {
  await p.locator('label.haken input[type=checkbox]:not(#h-gleich)').check();
  await p.evaluate(() => document.querySelectorAll('details.bau-mehr').forEach((d) => (d.open = true))); // Optionen sind aufklappbar
  await p.locator('#h-gleich').check(); // alter Ablauf: ohne Rückfragen gleich bauen (sonst startet der Chat, p75)
  await p.setInputFiles('#h-dateien', dateien);
  await p.waitForSelector(`text=${dateien.length} ${dateien.length === 1 ? 'Datei' : 'Dateien'} bereit`, { timeout: 20000 });
  const schaetzung = await p.locator('.bau-schaetzung').first().innerText().catch(() => '');
  pruef(/\$/.test(schaetzung) && /ca\.|grob|etwa/i.test(schaetzung), `${wer}: grobe Kostenschätzung vor dem Start („${schaetzung.replace(/\s+/g, ' ').trim()}“)`);
  const vorher = letzterBau(uid);
  try { fs.unlinkSync(__dirname + '/mock-plan.json'); } catch {}
  await p.getByRole('button', { name: 'Mach daraus Stoff' }).click();
  pruef(await warte(() => letzterBau(uid) > vorher, 15000), `${wer}: Stapel angelegt`);
  const id = letzterBau(uid);
  materialVon(id).forEach((m) => MATERIAL.add(m));
  pruef(await warte(() => bauStatus(id) === 'fertig', 120000), `${wer}: Plan und Seiten fertig (Status ${bauStatus(id)})`);
  return id;
}

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const HEFT = __dirname + '/heft.png', BLATT = __dirname + '/dateien/arbeitsblatt.pdf';

  console.log('1 Admin: ohne Fach hochladen – die KI erkennt Fach und Themen');
  const a = await login(b, 'admin', 'testtest1234');
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  const sc = await login(b, 'schueler.c', 'schueler.cpass1');
  await a.goto(B + '/admin/hochladen');
  pruef(await a.locator('#h-fach').inputValue() === '', 'Fach steht auf „KI erkennt das Fach“');
  pruef((await a.locator('#h-fach option').first().innerText()).includes('KI erkennt'), 'erste Fach-Option: „KI erkennt das Fach“');
  pruef((await a.locator('#h-text').count()) === 1 && (await a.locator('label[for=h-text]').textContent()).includes('Stoff als Text einfügen'), 'Textfeld „Oder Stoff als Text einfügen“ ist da');
  const bauA = await hochladenUndBauen(a, ADMIN, [HEFT, BLATT], 'Admin');
  const prompt = promptLetzt();
  const mids = materialVon(bauA);
  pruef(prompt.includes('Fächer (Ordnername: Name):') && /mathematik: Mathematik/.test(prompt) && !prompt.includes('alle Themen in dieses Fach'), 'KI bekommt die Liste aller Fächer (statt eines festen Fachs)');
  pruef(mids.length === 2 && mids.every((id) => prompt.includes(`material-id="${id}"`)), 'jede Datei ist mit ihrer material-id gekennzeichnet');
  const planA = planVon(bauA);
  const themenA = planA?.themen ?? [];
  const mathe = themenA.find((t) => t.titel === 'P74 Kurvendiskussion') ?? {};
  const astro = themenA.find((t) => t.titel === 'P74 Planeten') ?? {};
  pruef(themenA.length === 2 && mathe.fach === 'mathematik' && astro.fach && astro.fach !== 'mathematik', `zwei Themen in zwei Fächern (${themenA.map((t) => t.themaId).join(', ')})`);
  pruef(String(mathe.themaId).startsWith('mathematik/p74-kurvendiskussion') && mathe.neu === true, 'Mathe-Thema neu angelegt');
  pruef(astro.fachNeu === true && sql(`select name from fach_info where slug='${astro.fach}'`) === 'P74 Astronomie', `neues Fach angelegt (${astro.fach})`);
  pruef(String(astro.themaId).startsWith(astro.fach + '/'), 'Astronomie-Thema liegt im neuen Fach');
  pruef(mathe.datum === '2026-11-10' && sql(`select datum from stoff_thema where fach||'/'||slug='${mathe.themaId}'`) === '2026-11-10', 'Datum aus dem Material (2026-11-10)');
  pruef(sql(`select count(*) from material where id in (${mids.join(',')}) and thema_id is null`) === '0', 'keine Datei mehr ohne Thema');
  const amThema = (t) => (t.materialIds ?? []).length > 0 && (t.materialIds ?? []).every((m) => sql(`select thema_id from material where id=${m}`) === t.themaId);
  pruef(amThema(mathe) && amThema(astro), `Dateien hängen am jeweiligen Thema (material.thema_id: ${mathe.materialIds} / ${astro.materialIds})`);
  pruef(themenA.every((t) => t.status === 'entwurf' && t.seiten.length > 0), 'beide Themen als Entwurf mit Seiten');
  await a.reload();
  const karteA = a.locator('.bau-karte').first();
  const kt = (await karteA.innerText()).replace(/\s+/g, ' ');
  pruef(kt.includes('P74 Kurvendiskussion') && kt.includes('P74 Planeten') && kt.includes('neues Fach') && kt.includes('neues Thema'), 'Karte zeigt beide Themen, „neues Thema“ und „neues Fach“');
  pruef(kt.includes('P74 Astronomie') && kt.includes('Mathematik'), 'Karte zeigt die Fächer');
  pruef(/heft/.test(kt) && /arbeitsblatt/.test(kt), 'Karte zeigt die zugeordneten Dateien');
  pruef(/10\.\s?(11\.|Nov)/.test(kt), 'Karte zeigt das Datum des Mathe-Themas');
  pruef(/\$/.test(await karteA.locator('.bau-kosten').first().innerText().catch(() => '')), 'Kosten in der Karte (.bau-kosten)');
  pruef(await thema(karteA, mathe.themaId).getAttribute('data-status') === 'entwurf' && await thema(karteA, astro.themaId).getAttribute('data-status') === 'entwurf', 'data-status="entwurf" je Thema');
  await sa.goto(B + '/mathematik');
  pruef(!(await text(sa)).includes('P74 Kurvendiskussion'), 'vor dem Freigeben für Schüler unsichtbar');
  await a.screenshot({ path: S + 'p74-admin-plan.png', fullPage: true });

  console.log('2 Einzeln entscheiden: freigeben und verwerfen');
  await thema(karteA, mathe.themaId).getByRole('button', { name: 'Freigeben', exact: true }).click();
  pruef(await statusWird(thema(karteA, mathe.themaId), 'freigegeben'), 'Mathe-Thema: data-status="freigegeben"');
  pruef((await thema(karteA, mathe.themaId).innerText()).includes('freigegeben'), 'Status-Text „freigegeben“');
  pruef(sql(`select coalesce(besitzer_id,'-') from thema_info where thema_id='${mathe.themaId}'`) === '-', 'freigegebenes Thema ist allgemein (kein Besitzer)');
  pruef(sql(`select count(*) from stoff_seite where thema_id='${mathe.themaId}' and not sichtbar`) === '0' && Number(sql(`select count(*) from stoff_seite where thema_id='${mathe.themaId}' and sichtbar`)) === mathe.seiten.length, 'alle Seiten des Themas sichtbar');
  pruef(bauStatus(bauA) === 'fertig', 'Stapel bleibt offen, solange ein Thema wartet');
  await sa.goto(B + '/mathematik');
  pruef((await text(sa)).includes('P74 Kurvendiskussion'), 'Schüler sieht das freigegebene Thema');
  const astroDateien = (astro.materialIds ?? []).filter((m) => mids.includes(String(m)));
  await thema(karteA, astro.themaId).getByRole('button', { name: 'Verwerfen' }).click();
  pruef(await statusWird(thema(karteA, astro.themaId), 'verworfen'), 'Astronomie-Thema: data-status="verworfen"');
  pruef((await thema(karteA, astro.themaId).innerText()).includes('verworfen'), 'Status-Text „verworfen“');
  pruef(sql(`select count(*) from stoff_thema where fach='${astro.fach}'`) === '0' && sql(`select count(*) from stoff_seite where thema_id like '${astro.fach}/%'`) === '0', 'verworfen: Thema und Seiten weg');
  pruef(sql(`select count(*) from fach_info where slug='${astro.fach}'`) === '0', 'verworfen: leeres neues Fach gelöscht');
  pruef(astroDateien.length > 0 && sql(`select count(*) from material where id in (${astroDateien.join(',') || 0}) and thema_id is not null`) === '0', 'verworfen: Datei wieder ohne Thema');
  pruef(sql(`select count(*) from material where thema_id='${mathe.themaId}'`) !== '0', 'Datei des freigegebenen Themas bleibt dort');
  pruef(await warte(() => bauStatus(bauA) === 'erledigt', 10000), 'Stapel erledigt, wenn alle Themen entschieden sind');
  await a.screenshot({ path: S + 'p74-admin-entschieden.png', fullPage: true });

  console.log('3 Nochmal mit Hinweis');
  await a.goto(B + '/admin/hochladen');
  const bauC = await hochladenUndBauen(a, ADMIN, [HEFT], 'Admin (2. Stapel)');
  const matheC = (planVon(bauC)?.themen ?? []).find((t) => t.titel === 'P74 Kurvendiskussion' || t.themaId?.startsWith('mathematik/p74-')) ?? { seiten: [] };
  const alteSeiten = seitenVon(bauC, matheC.themaId).filter(Boolean);
  pruef(alteSeiten.length === matheC.seiten.length && alteSeiten.length > 0, `Entwurfs-Seiten gebaut (${alteSeiten.join(', ')})`);
  await a.reload();
  const karteC = a.locator('.bau-karte').first();
  const tC = thema(karteC, matheC.themaId);
  await tC.getByRole('button', { name: 'Nochmal mit Hinweis' }).click();
  await tC.locator('textarea[name=nochmal]').fill('P74 mehr Übungen');
  await tC.getByRole('button', { name: 'Nochmal bauen' }).click();
  const neueSeiten = () => seitenVon(bauC, matheC.themaId);
  pruef(await warte(() => bauStatus(bauC) === 'fertig' && sql(`select count(*) from stoff_seite where id in (${alteSeiten.join(',') || 0})`) === '0'
    && neueSeiten().length > 0 && neueSeiten().every((id) => id && !alteSeiten.includes(id)), 120000), 'läuft neu, danach neue Seiten statt der alten');
  pruef(sql(`select count(*) from stoff_seite where id in (${alteSeiten.join(',') || 0})`) === '0', 'alte Entwurfs-Seiten gelöscht');
  const titel = sql(`select string_agg(titel, ' | ') from stoff_seite where id in (${neueSeiten().filter(Boolean).join(',') || 0})`);
  pruef(titel.includes('P74 mehr Übungen'), `neue Seiten mit dem Hinweis gebaut (${titel})`);
  pruef(sql(`select count(*) from stoff_seite where id in (${neueSeiten().filter(Boolean).join(',') || 0}) and sichtbar`) === '0', 'neue Seiten noch Entwurf');
  await a.reload();
  pruef(await thema(a.locator('.bau-karte').first(), matheC.themaId).getAttribute('data-status') === 'entwurf', 'Thema bleibt Entwurf');
  await a.screenshot({ path: S + 'p74-nochmal.png', fullPage: true });
  await a.locator('.bau-karte').first().getByRole('button', { name: 'Alle übrigen verwerfen' }).click();
  pruef(await warte(() => bauStatus(bauC) === 'erledigt', 15000), '„Alle übrigen verwerfen“: Stapel erledigt');
  pruef(sql(`select count(*) from stoff_seite where id in (${neueSeiten().filter(Boolean).join(',') || 0})`) === '0' && sql(`select count(*) from fach_info where name like 'P74%'`) === '0', 'Entwürfe und neues Fach wieder weg');
  themenWeg(); // das freigegebene Admin-Thema weg, damit die Lehrkraft ein eigenes bekommt

  console.log('4 Lehrkraft: eigener Stoff, Freigeben mit Kurs');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/stoff');
  // Einstieg in den automatischen Themen-Bauer direkt im Baukasten (Reiter „Stoff hochladen (KI)“)
  pruef(await l.locator('.la-reiter a[href="/unterricht/stoff/hochladen"]').count() === 1, 'Reiter „Stoff hochladen (KI)“ auf /unterricht/stoff');
  await l.goto(B + '/unterricht/stoff/hochladen');
  pruef(await l.locator('#h-stufe').count() === 0 && await l.locator('#h-kurs').count() === 1, 'Lehrkraft: ohne „Für welche Klasse“, mit Kurs-Auswahl');
  pruef(await l.locator('#h-fach').inputValue() === '', 'Fach steht auf „KI erkennt das Fach“');
  const bauL = await hochladenUndBauen(l, LEHRERIN, [HEFT], 'Lehrkraft');
  const promptL = promptLetzt();
  pruef(promptL.includes('Fächer (Ordnername: Name):') && materialVon(bauL).every((id) => promptL.includes(`material-id="${id}"`)), 'Lehrkraft: KI bekommt Fächerliste und material-ids');
  const matheL = (planVon(bauL)?.themen ?? []).find((t) => t.fach === 'mathematik') ?? {};
  pruef(String(matheL.themaId).startsWith('mathematik/p74-kurvendiskussion'), 'Mathe-Thema der Lehrkraft: ' + matheL.themaId);
  pruef(sql(`select besitzer_id from thema_info where thema_id='${matheL.themaId}'`) === LEHRERIN, 'Thema gehört der Lehrkraft (thema_info.besitzer_id)');
  await sa.goto(B + '/mathematik');
  pruef(!(await text(sa)).includes('P74 Kurvendiskussion'), 'vor dem Freigeben für schueler.a unsichtbar');
  await l.reload();
  const karteL = l.locator('.bau-karte').first();
  const tL = thema(karteL, matheL.themaId);
  pruef(await tL.locator('select[name=kurs]').count() === 1, 'Kurs-Auswahl beim Thema');
  await tL.locator('select[name=kurs]').selectOption('2');
  await l.screenshot({ path: S + 'p74-lehrkraft.png', fullPage: true });
  await tL.getByRole('button', { name: 'Freigeben', exact: true }).click();
  pruef(await statusWird(tL, 'freigegeben'), 'Lehrkraft: data-status="freigegeben"');
  pruef(sql(`select count(*) from kurs_thema where kurs_id=2 and thema_id='${matheL.themaId}'`) === '1', 'kurs_thema-Eintrag für Kurs 2');
  pruef(sql(`select besitzer_id from thema_info where thema_id='${matheL.themaId}'`) === LEHRERIN, 'Thema bleibt ihr eigenes');
  pruef(sql(`select count(*) from stoff_seite where thema_id='${matheL.themaId}' and not sichtbar`) === '0', 'Seiten sichtbar');
  await sa.goto(B + '/mathematik');
  pruef((await text(sa)).includes('P74 Kurvendiskussion'), 'schueler.a (Kurs 2) sieht das Thema');
  await sc.goto(B + '/mathematik').catch(() => {});
  pruef(!(await sc.content()).includes('P74 Kurvendiskussion'), 'schueler.c (8c) sieht es nicht');
  await karteL.getByRole('button', { name: 'Alle übrigen verwerfen' }).click();
  pruef(await warte(() => bauStatus(bauL) === 'erledigt', 15000), 'Lehrkraft: Rest verworfen, Stapel erledigt');
  pruef(sql(`select count(*) from fach_info where name like 'P74%'`) === '0', 'neues Fach der Lehrkraft wieder weg');

  console.log('5 Handy');
  const ha = await login(b, 'admin', 'testtest1234', { viewport: { width: 390, height: 844 } });
  await ha.goto(B + '/admin/hochladen');
  pruef(!(await ragtRaus(ha)), 'Handy /admin/hochladen: nichts ragt raus');
  await ha.screenshot({ path: S + 'p74-handy-admin.png', fullPage: true });
  const hl = await login(b, 'lehrerin', 'lehrerin1234', { viewport: { width: 390, height: 844 } });
  await hl.goto(B + '/unterricht/stoff/hochladen');
  pruef(!(await ragtRaus(hl)), 'Handy /unterricht/stoff/hochladen: nichts ragt raus');
  await hl.screenshot({ path: S + 'p74-handy-lehrkraft.png', fullPage: true });

  console.log('6 Aufräumen');
  aufraeumen();
  pruef(sql(`select count(*) from stoff_thema where slug like 'p74-%'`) === '0' && sql(`select count(*) from fach_info where name like 'P74%'`) === '0', 'eigene Daten gelöscht');
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch((e) => { console.error(e); try { aufraeumen(); } catch {} process.exit(1); });
