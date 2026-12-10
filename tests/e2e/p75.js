// Mit der KI klären, bevor sie baut (Spec Teil 2: lib/stoff-bau.ts Chat-Weg, components/StoffBauKarten.tsx, lib/ki-klaeren.ts,
// app/unterricht/stoff/klaeren-aktionen.ts, app/unterricht/stoff/NeueSeite.tsx, Baukasten „Eigener Wunsch …“;
// KI-Antworten: klaerenAntwort in mock.js, Prompts in mock-klaeren.json):
// 1 Admin ohne Haken „Ohne Rückfragen gleich bauen“: Stapel klärt zuerst (Chat + Vorschlag, noch nichts angelegt), Antwort
//   ändert den Vorschlag (mit Probetest), „Jetzt bauen“ baut den Vorschlag ohne neuen Plan-Aufruf, Wunsch steht im Seitenauftrag
// 2 Handy (390 px): Stapel-Karte mit Chat ohne waagrechtes Scrollen; „Abbrechen“ → verworfen, nichts angelegt
// 3 Lehrkraft unter /unterricht/stoff/hochladen: Chat einmal hin und her, „Jetzt bauen“, fertig, Thema gehört ihr
// 4 Neue Seite mit KI: Text einfügen, „KI schlägt vor“ → Vorschlag als Liste + Rückfrage → Antwort ändert den Vorschlag →
//   abhaken → „Jetzt bauen“ baut nur die angehakte Seite (mit Schwerpunkt, Wunsch, Text als .txt-Material)
// 5 Baukasten: „Eigener Wunsch …“ fragt erst nach (Klär-Chat)
// Testdaten sind erfunden (alles mit „P75“ / „p75-“).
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
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
const warte = async (f, ms = 60000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 1000)); } return false; };
const ragtRaus = (p) => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

const ADMIN = sql(`select id from "user" where username='admin'`);
const LEHRERIN = sql(`select id from "user" where username='lehrerin'`);
const SEITEN_THEMA = 'mathematik/lineare-funktionen';
const letzterBau = (uid) => Number(sql(`select coalesce(max(id),0) from stoff_bau where user_id='${uid}'`));
const bauStatus = (id) => sql(`select status from stoff_bau where id=${id}`);
const planVon = (id) => JSON.parse(sql(`select plan from stoff_bau where id=${id}`) || 'null');
const materialVon = (id) => sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where id=${id}`).split(',').filter(Boolean);
const chatLaenge = (id) => Number(sql(`select coalesce(jsonb_array_length(chat), 0) from stoff_bau where id=${id}`));
const p75Themen = () => Number(sql(`select count(*) from stoff_thema where slug like 'p75-%'`));
const KLAEREN = __dirname + '/mock-klaeren.json', PLAN = __dirname + '/mock-plan.json';
const klaerenPrompts = (art) => { try { return JSON.parse(fs.readFileSync(KLAEREN, 'utf8')).filter((x) => !art || x.art === art); } catch { return []; } };
const weg = (f) => { try { fs.unlinkSync(f); } catch {} };
const MATERIAL = new Set(); // alle Dateien, die dieser Test hochlädt (zum Aufräumen)

/** alle Themen, Seiten und Aufträge dieses Tests weg (Themen „p75-…“, Seiten „P75 …“ im Seiten-Thema) */
function themenWeg() {
  sql(`delete from kurs_thema where thema_id like '%/p75-%';
    delete from ki_auftrag where thema_id like '%/p75-%' or auftrag like '%P75%';
    delete from stoff_seite where thema_id like '%/p75-%' or slug like 'p75-%' or titel like 'P75%';
    delete from thema_info where thema_id like '%/p75-%';
    delete from material where thema_id like '%/p75-%';
    delete from stoff_thema where slug like 'p75-%';
    delete from fach_info where name like 'P75%'`);
}
function aufraeumen() {
  for (const id of sql(`select string_agg(x, ',') from stoff_bau, jsonb_array_elements_text(material_ids) x where user_id in ('${ADMIN}', '${LEHRERIN}')`).split(',').filter(Boolean)) MATERIAL.add(id);
  themenWeg();
  if (MATERIAL.size) try { sql(`delete from material where id in (${[...MATERIAL].join(',')})`); } catch (e) { console.log('  (Material nicht gelöscht:', String(e.message).split('\n')[0], ')'); }
  sql(`delete from stoff_bau where user_id in ('${ADMIN}', '${LEHRERIN}'); delete from rate_limit`);
}

/** Dateien wählen, OHNE „Ohne Rückfragen gleich bauen“ „Mach daraus Stoff“, warten bis die KI fragt (Status klaert) → id */
async function hochladenUndKlaeren(p, uid, dateien, wer) {
  await p.locator('label.haken input[type=checkbox]:not(#h-gleich)').check();
  pruef(await p.locator('#h-gleich').count() === 1, `${wer}: Haken „Ohne Rückfragen gleich bauen“ (#h-gleich) da`);
  pruef(!(await p.locator('#h-gleich').isChecked().catch(() => true)), `${wer}: Haken steht standardmäßig auf aus`);
  await p.setInputFiles('#h-dateien', dateien);
  await p.waitForSelector(`text=${dateien.length} ${dateien.length === 1 ? 'Datei' : 'Dateien'} bereit`, { timeout: 20000 });
  const vorher = letzterBau(uid);
  weg(PLAN);
  await p.getByRole('button', { name: 'Mach daraus Stoff' }).click();
  pruef(await warte(() => letzterBau(uid) > vorher, 15000), `${wer}: Stapel angelegt`);
  const id = letzterBau(uid);
  materialVon(id).forEach((m) => MATERIAL.add(m));
  pruef(await warte(() => bauStatus(id) === 'klaert', 60000), `${wer}: KI hat gelesen und fragt nach (Status ${bauStatus(id)})`);
  return id;
}
/** Karte eines Stapels (neueste zuerst); lädt neu, bis die Bedingung in der Karte stimmt */
const karte = (p) => p.locator('.bau-karte').first();
async function karteWartet(p, f, ms = 60000) {
  return warte(async () => {
    if (await f(karte(p))) return true;
    await p.reload().catch(() => {});
    await p.waitForTimeout(500);
    return f(karte(p));
  }, ms);
}
const kiNachrichten = (k) => k.locator('.bau-chat .bau-nachricht.ki');
/** eine Antwort im Stapel-Chat schicken und warten, bis die KI wieder geantwortet hat (erst in der Datenbank, dann neu laden –
 *  nicht neu laden, solange die Server-Aktion noch läuft) */
async function antworten(p, id, antwort, wer) {
  const k = karte(p);
  const kiVorher = await kiNachrichten(k).count();
  const n = chatLaenge(id);
  await k.locator('textarea[name=antwort]').fill(antwort);
  await k.getByRole('button', { name: 'Senden' }).click();
  pruef(await warte(() => chatLaenge(id) >= n + 1, 15000), `${wer}: Antwort im Verlauf gespeichert (stoff_bau.chat)`);
  pruef(await warte(() => bauStatus(id) === 'klaert' && chatLaenge(id) >= n + 2, 60000), `${wer}: KI hat wieder geantwortet (Status ${bauStatus(id)}, ${chatLaenge(id)} Nachrichten)`);
  const chat = JSON.parse(sql(`select chat from stoff_bau where id=${id}`) || '[]');
  pruef(chat.at(-2)?.von === 'ich' && String(chat.at(-2)?.text).includes(antwort) && chat.at(-1)?.von === 'ki', `${wer}: Verlauf ich → ki`);
  pruef(await karteWartet(p, async (kk) => (await kk.locator('.bau-nachricht.ich').count()) > 0 && (await kk.locator('.bau-chat').innerText().catch(() => '')).includes(antwort), 20000), `${wer}: eigene Nachricht im Chat (.bau-nachricht.ich)`);
  pruef(await karteWartet(p, async (kk) => await kiNachrichten(kk).count() > kiVorher, 20000), `${wer}: neue KI-Nachricht (${await kiNachrichten(karte(p)).count()} statt ${kiVorher})`);
}

(async () => {
  aufraeumen();
  weg(KLAEREN);
  const start = sql(`select now()`);
  const b = await chromium.launch();
  const HEFT = __dirname + '/heft.png';

  console.log('1 Admin: Stoff hochladen mit Chat');
  const a = await login(b, 'admin', 'testtest1234');
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  await a.goto(B + '/admin/hochladen');
  const bauA = await hochladenUndKlaeren(a, ADMIN, [HEFT], 'Admin');
  pruef(p75Themen() === 0 && sql(`select count(*) from ki_auftrag where thema_id like '%/p75-%'`) === '0', 'beim Klären ist noch kein Thema und kein Auftrag angelegt');
  pruef(JSON.parse(sql(`select coalesce(vorschlag, 'null'::jsonb) from stoff_bau where id=${bauA}`))?.themen?.length === 1, 'Vorschlag gespeichert (stoff_bau.vorschlag)');
  pruef(!fs.existsSync(PLAN), 'kein Plan-Aufruf beim Klären (mock-plan.json fehlt)');
  const r1 = klaerenPrompts('stapel').at(-1) ?? { texte: '' };
  const mids = materialVon(bauA);
  pruef(mids.length === 1 && mids.every((m) => r1.texte.includes(`material-id="${m}"`)), 'Chat liest das Material (mit material-id)');
  pruef(r1.texte.includes('Antworte mit Nachricht, Rückfragen und deinem aktuellen Vorschlag.'), 'Chat-Prompt fordert Nachricht, Rückfragen und Vorschlag');
  await a.reload();
  const kA = karte(a);
  pruef(await karteWartet(a, async (k) => await k.locator('.bau-chat').count() > 0, 20000), 'Karte zeigt den Chat (.bau-chat)');
  const ki1 = await text(a, '.bau-karte .bau-chat .bau-nachricht.ki');
  pruef(ki1.includes('P75 Ich sehe Mathematik: Kurvendiskussion.'), 'KI-Nachricht im Chat');
  pruef(ki1.includes('P75 Soll ich auch einen Probetest bauen?'), 'Rückfrage der KI in ihrer Nachricht');
  const vorschlag1 = await text(a, '.bau-karte .bau-vorschlag');
  pruef(vorschlag1.includes('P75 Kurvendiskussion') && vorschlag1.includes('Mathematik'), `Vorschlag zeigt Thema und Fach („${vorschlag1.slice(0, 120)}“)`);
  pruef(await kA.locator('.bau-vorschlag-thema').count() === 1, 'ein Thema im Vorschlag (.bau-vorschlag-thema)');
  pruef(!/Probetest/.test(vorschlag1), 'noch ohne Probetest');
  pruef(await kA.getByRole('button', { name: 'Jetzt bauen' }).count() === 1 && await kA.getByRole('button', { name: 'Abbrechen' }).count() === 1, 'Knöpfe „Jetzt bauen“ und „Abbrechen“');
  await a.screenshot({ path: S + 'p75-chat-1.png', fullPage: true });

  await antworten(a, bauA, 'P75 ja, mit Probetest', 'Admin');
  pruef((await text(a, '.bau-karte .bau-chat')).includes('P75 Gut, mit Probetest.'), 'KI bestätigt im Chat');
  const vorschlag2 = await text(a, '.bau-karte .bau-vorschlag');
  pruef(vorschlag2.includes('P75 Kurvendiskussion') && vorschlag2.includes('Probetest'), `Vorschlag mit Probetest („${vorschlag2.slice(0, 120)}“)`);
  pruef(p75Themen() === 0, 'immer noch nichts angelegt');
  const r2 = klaerenPrompts('stapel').at(-1) ?? { texte: '', cache: [] };
  pruef(klaerenPrompts('stapel').length === 2 && r2.texte.includes('P75 ja, mit Probetest') && r2.texte.includes('P75 Ich sehe Mathematik'), '2. Runde: ganzer Verlauf im Prompt');
  pruef(r2.texte.includes('P75 Kurvendiskussion') && mids.every((m) => r2.texte.includes(`material-id="${m}"`)), '2. Runde: letzter Vorschlag und Material dabei');
  pruef((r2.cache ?? []).some((c) => c.length > 0), `2. Runde: Material mit cache_control (${JSON.stringify(r2.cache)})`);
  await a.screenshot({ path: S + 'p75-chat-2.png', fullPage: true });

  await karte(a).getByRole('button', { name: 'Jetzt bauen' }).click();
  pruef(await warte(() => bauStatus(bauA) === 'fertig', 120000), `„Jetzt bauen“: Themen und Seiten fertig (Status ${bauStatus(bauA)})`);
  pruef(!fs.existsSync(PLAN), 'gebaut ohne weiteren Plan-Aufruf (mock-plan.json fehlt)');
  const themaA = (planVon(bauA)?.themen ?? []).find((t) => t.titel === 'P75 Kurvendiskussion') ?? { seiten: [] };
  pruef(String(themaA.themaId).startsWith('mathematik/p75-kurvendiskussion'), 'Thema angelegt: ' + themaA.themaId);
  pruef(themaA.seiten.length === 2, `zwei Seiten im Plan (${themaA.seiten.map((s) => s.vorlage).join(', ')})`);
  pruef(sql(`select string_agg(vorlage, ',' order by vorlage) from ki_auftrag where thema_id='${themaA.themaId}'`) === 'probetest,stoff', 'Aufträge: stoff + probetest');
  pruef(sql(`select count(*) from ki_auftrag where thema_id='${themaA.themaId}' and auftrag like '%mit Probetest%'`) === '2', 'Wunsch aus dem Chat („mit Probetest“) steht in jedem Seitenauftrag');
  pruef(sql(`select count(*) from stoff_seite where thema_id='${themaA.themaId}' and not sichtbar`) === '2', 'zwei Entwurfs-Seiten gebaut');
  pruef(sql(`select count(*) from material where id in (${mids.join(',') || 0}) and thema_id='${themaA.themaId}'`) === '1', 'Datei hängt am Thema');
  pruef(Number(sql(`select kosten_mikro from stoff_bau where id=${bauA}`)) > 0, 'Kosten des Stapels inkl. Chat > 0');
  await a.reload();
  const tA = karte(a).locator(`.bau-thema[data-thema="${themaA.themaId}"]`);
  await tA.getByRole('button', { name: 'Freigeben', exact: true }).click();
  pruef(await warte(async () => (await tA.getAttribute('data-status').catch(() => null)) === 'freigegeben', 15000), 'Thema freigegeben');
  pruef(sql(`select count(*) from stoff_seite where thema_id='${themaA.themaId}' and sichtbar`) === '2', 'beide Seiten sichtbar');
  await sa.goto(B + '/mathematik');
  pruef((await text(sa)).includes('P75 Kurvendiskussion'), 'Schüler sieht das freigegebene Thema');
  await a.screenshot({ path: S + 'p75-gebaut.png', fullPage: true });

  console.log('2 Handy: Chat-Karte, Abbrechen');
  const ha = await login(b, 'admin', 'testtest1234', { viewport: { width: 390, height: 844 } });
  await ha.goto(B + '/admin/hochladen');
  const vorherThemen = p75Themen();
  const auftragVorB = Number(sql(`select coalesce(max(id),0) from ki_auftrag`));
  const bauB = await hochladenUndKlaeren(ha, ADMIN, [HEFT], 'Handy');
  pruef(await karteWartet(ha, async (k) => await k.locator('.bau-chat .bau-nachricht.ki').count() > 0, 20000), 'Handy: Chat in der Karte');
  pruef(!(await ragtRaus(ha)), 'Handy: Stapel-Karte mit Chat ragt nicht raus');
  const kb = await karte(ha).boundingBox();
  pruef(kb && kb.x >= 0 && kb.x + kb.width <= 391, 'Handy: Karte passt in die Breite');
  await ha.screenshot({ path: S + 'p75-handy-chat.png', fullPage: true });
  await karte(ha).getByRole('button', { name: 'Abbrechen' }).click();
  pruef(await warte(() => bauStatus(bauB) === 'verworfen', 15000), `„Abbrechen“: Status verworfen (${bauStatus(bauB)})`);
  pruef(p75Themen() === vorherThemen && sql(`select count(*) from ki_auftrag where id > ${auftragVorB}`) === '0', 'Abbrechen: kein Thema, kein Auftrag angelegt');
  pruef(sql(`select count(*) from material where id in (${materialVon(bauB).join(',') || 0}) and thema_id is not null`) === '0', 'Abbrechen: Datei ohne Thema');
  themenWeg(); // das freigegebene Admin-Thema weg, damit die Lehrkraft ein eigenes bekommt

  console.log('3 Lehrkraft: Chat und bauen');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht/stoff/hochladen');
  const bauL = await hochladenUndKlaeren(l, LEHRERIN, [HEFT], 'Lehrkraft');
  pruef(await karteWartet(l, async (k) => (await k.locator('.bau-chat').innerText().catch(() => '')).includes('P75 Soll ich auch einen Probetest bauen?'), 20000), 'Lehrkraft: Rückfrage im Chat');
  await antworten(l, bauL, 'P75 ja, mit Probetest', 'Lehrkraft');
  pruef((await text(l, '.bau-karte .bau-vorschlag')).includes('Probetest'), 'Lehrkraft: Vorschlag mit Probetest');
  await karte(l).getByRole('button', { name: 'Jetzt bauen' }).click();
  pruef(await warte(() => bauStatus(bauL) === 'fertig', 120000), `Lehrkraft: fertig gebaut (Status ${bauStatus(bauL)})`);
  const themaL = (planVon(bauL)?.themen ?? []).find((t) => t.titel === 'P75 Kurvendiskussion') ?? { seiten: [] };
  pruef(String(themaL.themaId).startsWith('mathematik/p75-') && themaL.seiten.length === 2, `Lehrkraft: Thema mit zwei Seiten (${themaL.themaId})`);
  pruef(sql(`select coalesce(besitzer_id,'-') from thema_info where thema_id='${themaL.themaId}'`) === LEHRERIN, 'Lehrkraft: Thema gehört ihr');
  pruef(sql(`select count(*) from ki_auftrag where thema_id='${themaL.themaId}' and auftrag like '%mit Probetest%'`) === '2', 'Lehrkraft: Wunsch im Seitenauftrag');
  await l.reload();
  await l.screenshot({ path: S + 'p75-lehrkraft.png', fullPage: true });
  await karte(l).getByRole('button', { name: 'Alle übrigen verwerfen' }).click().catch(() => {});
  await warte(() => bauStatus(bauL) === 'erledigt', 15000);

  console.log('4 Neue Seite mit KI: „KI schlägt vor“ → Rückfrage → Antwort → Seiten an-/abhaken → „Jetzt bauen“');
  const nutzungVorher = Number(sql(`select count(*) from ki_nutzung where zweck='seite_vorschlag'`));
  sql(`delete from material where thema_id='${SEITEN_THEMA}' and titel like 'Eingefügter Text: P75%'`);
  await l.goto(B + '/unterricht/stoff/thema/' + SEITEN_THEMA);
  await l.keyboard.press('Escape').catch(() => {}); // falls die Tour aufgeht
  const form = l.locator('form', { has: l.locator('#ki-text') });
  pruef(!(await l.locator('#ki-vorlage').isVisible()), '„Was soll entstehen?“ nicht mehr Pflicht (eingeklappt unter „Nur eine bestimmte Art bauen …“)');
  pruef(await form.locator('details.ns-genau summary', { hasText: 'Nur eine bestimmte Art bauen' }).count() === 1, '„Nur eine bestimmte Art bauen …“ vorhanden');
  for (const box of await form.locator('.material-wahl input[name=material]').all()) if (await box.isChecked()) await box.uncheck(); // nur der eingefügte Text
  await l.fill('#ki-text', 'P75 Eingefügter Stoff: Die Steigung k gibt an, um wie viel f(x) wächst, wenn x um 1 größer wird.');
  await l.fill('#ki-auftrag', 'P75 eine Seite zur Steigung');
  pruef(await form.getByRole('button', { name: /KI schlägt vor/ }).count() === 1 && await form.locator('#ki-gleich').count() === 1, 'Knopf „KI schlägt vor“ und Haken „Ohne Vorschlag gleich bauen“');
  await form.getByRole('button', { name: /KI schlägt vor/ }).click();
  const kl = l.locator('.ki-klaeren').first();
  pruef(await warte(async () => (await kl.locator('.ki-klaeren-nachricht.ki').count()) > 0, 30000), 'Vorschlag-Chat mit KI-Nachricht (.ki-klaeren-nachricht.ki)');
  pruef((await text(l, '.ki-klaeren')).includes('P75 Für welche Klasse ist die Seite?'), 'KI fragt nach der Klasse');
  pruef(await kl.locator('.ki-vorschlag-seite').count() === 2, 'Vorschlag als Liste: zwei Seiten');
  const s1 = klaerenPrompts('vorschlag').at(-1) ?? { texte: '' };
  pruef(s1.texte.includes('P75 eine Seite zur Steigung'), 'Vorschlag-Prompt enthält den Wunsch');
  pruef(s1.texte.includes('P75 Eingefügter Stoff'), 'Vorschlag-Prompt enthält den eingefügten Text');
  pruef(/Lineare Funktionen/i.test(s1.texte), 'Vorschlag-Prompt enthält den Thema-Titel');
  pruef(s1.effort === 'low' && s1.hatFormat, `Aufwand niedrig, strukturierte Antwort (effort ${s1.effort})`);
  await kl.locator('textarea[name=klaeren]').fill('P75 für die 8. Klasse');
  await kl.getByRole('button', { name: 'Senden' }).click();
  pruef(await warte(async () => (await kl.locator('.ki-klaeren-nachricht.ich').count()) > 0 && (await kl.locator('.ki-klaeren-nachricht.ki').count()) > 1, 30000), 'eigene Nachricht und neue KI-Antwort');
  pruef((await text(l, '.ki-klaeren')).includes('P75 für die 8. Klasse'), 'eigene Antwort sichtbar');
  pruef(klaerenPrompts('vorschlag').length >= 2 && klaerenPrompts('vorschlag').at(-1).texte.includes('P75 Für welche Klasse ist die Seite?'), '2. Runde: Verlauf im Prompt');
  pruef(await warte(async () => (await kl.locator('.ki-vorschlag-seite').count()) === 3, 5000), 'Antwort ändert den Vorschlag (jetzt mit Lernkarten)');
  // nur die Zusammenfassung bauen
  for (const v of ['uebungen', 'lernkarten']) await kl.locator(`.ki-vorschlag-seite[data-vorlage=${v}] input[type=checkbox]`).uncheck();
  await l.screenshot({ path: S + 'p75-seite-vorschlag.png', fullPage: true });
  const auftragVorher = Number(sql(`select coalesce(max(id),0) from ki_auftrag`));
  await kl.getByRole('button', { name: 'Jetzt bauen' }).click();
  pruef(await warte(() => sql(`select count(*) from ki_auftrag where id > ${auftragVorher} and thema_id='${SEITEN_THEMA}' and vorlage='stoff' and auftrag like '%P75 Auftrag: Seite für die 8. Klasse%' and auftrag like '%Schwerpunkt dieser Seite: P75 Steigung und Abschnitt%'`) !== '0', 15000), 'Auftrag mit Schwerpunkt und präzisiertem Wunsch angelegt');
  pruef(sql(`select count(*) from ki_auftrag where id > ${auftragVorher} and thema_id='${SEITEN_THEMA}'`) === '1', 'nur die angehakte Seite gebaut (abgehakte nicht)');
  const textMat = sql(`select id from material where thema_id='${SEITEN_THEMA}' and titel like 'Eingefügter Text: P75%' order by id desc limit 1`);
  pruef(Boolean(textMat) && sql(`select dateiname like '%.txt' and text like 'P75 Eingefügter Stoff%' from material where id=${textMat}`) === 't', 'eingefügter Text als .txt-Material im Thema');
  pruef(sql(`select material_ids @> '[${Number(textMat) || 0}]'::jsonb from ki_auftrag where id > ${auftragVorher} and thema_id='${SEITEN_THEMA}' limit 1`) === 't', 'Auftrag liest das Text-Material');
  pruef(await warte(() => sql(`select count(*) from stoff_seite where thema_id='${SEITEN_THEMA}' and titel='P75 Seite geklärt'`) !== '0', 90000), 'Seite „P75 Seite geklärt“ gebaut');
  pruef(Number(sql(`select count(*) from ki_nutzung where zweck='seite_vorschlag'`)) >= nutzungVorher + 2, 'Kosten der Vorschlag-Runden in ki_nutzung (zweck seite_vorschlag)');
  sql(`delete from material where thema_id='${SEITEN_THEMA}' and titel like 'Eingefügter Text: P75%'`);

  console.log('5 Baukasten: Eigener Wunsch …');
  sql(`delete from stoff_seite where slug like 'p75-%'`);
  const bauSeite = sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von)
    values ('${SEITEN_THEMA}', 'p75-baukasten', 'P75 Baukasten', '', '', '${JSON.stringify([{ id: 'p75-titel', typ: 'ueberschrift', text: 'P75 Anfang' }, { id: 'p75-text', typ: 'text', md: 'P75 Erster Absatz.' }])}'::jsonb, false, 9991, '${LEHRERIN}', '${LEHRERIN}') returning id`).split('\n')[0];
  const zahlKlaeren = klaerenPrompts('seite').length;
  await l.goto(B + '/baukasten/' + bauSeite);
  await l.waitForSelector('.bkx-blatt [data-puck-component="p75-text"]', { timeout: 60000 });
  await l.locator('.bkx-blatt [data-puck-component="p75-text"]').click();
  await l.waitForTimeout(300);
  const wunsch = l.getByRole('button', { name: /Eigener Wunsch/ });
  pruef(await wunsch.count() > 0, 'Knopf „Eigener Wunsch …“ beim gewählten Block');
  pruef((await l.locator('[data-ki-seite]').count()) === 1, 'Knopf „Ganze Seite mit KI verbessern“ in der Leiste');
  await wunsch.first().click();
  // freier Text: in das Klär-Feld (oder das Textfeld, das der Knopf öffnet), dann besprechen/senden
  const feld = (await l.locator('textarea[name=klaeren]').count()) ? l.locator('textarea[name=klaeren]').first() : l.locator('.ki-klaeren textarea, textarea[name=wunsch]').first();
  await feld.fill('P75 mach daraus eine Tabelle');
  const besprechen = l.locator('.bkx-ki').getByRole('button', { name: /Mit der KI besprechen/ });
  await ((await besprechen.count()) ? besprechen : l.locator('.ki-klaeren').getByRole('button', { name: 'Senden' })).first().click();
  pruef(await warte(async () => (await l.locator('.ki-klaeren-nachricht.ki').count()) > 0, 30000), 'Baukasten: Klär-Chat erscheint (.ki-klaeren-nachricht.ki)');
  pruef((await text(l, '.ki-klaeren')).includes('P75 Für welche Klasse ist die Seite?'), 'Baukasten: KI fragt nach');
  pruef(klaerenPrompts('seite').length > zahlKlaeren && klaerenPrompts('seite').at(-1).texte.includes('P75 mach daraus eine Tabelle'), 'Baukasten: Wunsch steht im Klär-Prompt');
  await l.screenshot({ path: S + 'p75-baukasten.png', fullPage: true });
  pruef(Number(sql(`select count(*) from ki_nutzung where erstellt_am >= '${start}'`)) > 0, 'KI-Nutzung seit Teststart erfasst');

  console.log('6 Aufräumen');
  aufraeumen();
  pruef(p75Themen() === 0 && sql(`select count(*) from stoff_seite where slug like 'p75-%' or titel like 'P75%'`) === '0', 'eigene Daten gelöscht');
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch((e) => { console.error(e); try { aufraeumen(); } catch {} process.exit(1); });
