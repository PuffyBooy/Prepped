// Seitenchat: der KI-Tutor schwebend auch auf der Fach-Übersicht und bei den Übungen (components/TutorSeitenchat.tsx,
// components/Tutor.tsx, components/ErklaerKnopf.tsx, lib/tutor-start.ts anSeitenchat, app/chats/aktionen.ts chatsZumThema)
// 1 Fach-Übersicht /mathematik: Knopf .tutor-knopf.seitenchat unten rechts, Fenster mit „Mathematik“, Frage → Antwort im
//   Seitenchat, Gespräch gespeichert als „allgemein/mathematik“; „Frühere Gespräche“ zeigt es
// 2 Längeres Gespräch (6 Nachrichten): Hinweis „Das wird größer …“, „Hier bleiben“ blendet ihn aus; kein Seitenwechsel ohne Klick
// 3 „Groß öffnen“ → /tutor?chat=<id>, dort steht das Gespräch
// 4 /uebungen: Seitenchat „Alle Fächer“; „Erklär's mir“ öffnet den Seitenchat (kein Seitenwechsel), Startnachricht als neues
//   Gespräch, Antwort kommt; „Groß öffnen“ ohne Gespräch → /tutor?neu=1
// 5 Ohne Seitenchat (Themenseite): „Erklär's mir“ wechselt wie bisher auf /tutor?neu=1&fach=…
// 6 Übungsset: Seitenchat da und verdeckt keine Knöpfe; im Prüfungsmodus ausgeblendet; Lernseite: Tutor wie bisher (kein Seitenchat)
// 7 Handy (390 px): Knopf unten rechts über der Leiste, nicht über Feedback-Knopf oder Leiste
// Am Ende: Sets P133, Gespräche und Fragen von schueler.a aus diesem Test weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
async function login(b, n, pw, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const SID = () => sql(`select id from "user" where username = 'schueler.a'`);
const BLK = JSON.stringify([{ id: 'p133', typ: 'quiz', titel: 'P133 Quiz', fragen: [{ frage: '1+1?', antworten: ['1', '2'], richtig: 1, erklaerung: '' }] }]);
let chatsVorher = '0';

function aufraeumen() {
  sql(`delete from uebungsset where titel like 'P133%';
    delete from tutor_chat where user_id = '${SID()}' and id > ${Number(chatsVorher) || 0};
    delete from tutor_frage where user_id = '${SID()}';
    delete from rate_limit; delete from login_fehlversuch`);
}
async function zustimmen(p) {
  const z = p.locator('.tutor-einwilligung');
  if (await z.count()) { await z.locator('input[type=checkbox]').check(); await z.getByRole('button').click(); await p.waitForTimeout(800); }
}
async function fragen(p, f) {
  const vorher = await p.locator('.tutor-verlauf .blase.assistant').count();
  await p.locator('.tutor-eingabe textarea').fill(f);
  await p.locator('.tutor-eingabe button[type=submit]').click();
  return warte(async () => {
    const a = p.locator('.tutor-verlauf .blase.assistant');
    return (await a.count()) > vorher && (await text(a.last())).includes('Antwort Nr.') && !(await text(p.locator('.tutor-eingabe button[type=submit]'))).includes('…');
  }, 20000);
}
const ueberlappen = (a, b) => a && b && Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1;

(async () => {
  chatsVorher = sql(`select coalesce(max(id), 0) from tutor_chat`);
  aufraeumen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);

    console.log('1 Fach-Übersicht: Seitenchat');
    await s.goto(B + '/mathematik');
    const knopf = s.locator('button.tutor-knopf.seitenchat');
    await knopf.waitFor({ timeout: 10000 });
    pruef(await knopf.isVisible(), 'Seitenchat-Knopf sichtbar');
    const kb = await knopf.boundingBox();
    pruef(kb && kb.x + kb.width > 1200 && kb.y + kb.height > 820, 'Knopf unten rechts');
    pruef(await s.locator('a[href="/tutor?neu=1&fach=mathematik"]').isVisible(), '„Tutor für …“ führt weiter zur großen Tutor-Seite');
    await knopf.click();
    const fenster = s.locator('.tutor-fenster.seitenchat');
    await fenster.waitFor({ timeout: 5000 });
    pruef((await text(fenster.locator('.tutor-kopf'))).includes('Mathematik'), 'Kopf: Mathematik');
    pruef((await fenster.locator('[data-test="tutor-gross"]').getAttribute('href')) === '/tutor?neu=1&fach=mathematik', '„Groß öffnen“ ohne Gespräch → neues Gespräch zum Fach');
    await zustimmen(s);
    pruef(await fragen(s, 'P133 Was ist eine Ableitung?'), 'Antwort im Seitenchat');
    pruef(s.url() === B + '/mathematik', 'kein Seitenwechsel');
    const chat1 = sql(`select id from tutor_chat where user_id = '${SID()}' and bereich = 'allgemein/mathematik' and id > ${chatsVorher} order by id desc limit 1`);
    pruef(Boolean(chat1), 'Gespräch gespeichert als allgemein/mathematik');
    pruef(await warte(async () => (await fenster.locator('[data-test="tutor-gross"]').getAttribute('href')) === `/tutor?chat=${chat1}`), '„Groß öffnen“ → /tutor?chat=' + chat1);
    pruef((await s.locator('[data-test="tutor-gross-hinweis"]').count()) === 0, 'kurzes Gespräch: kein Hinweis „Das wird größer“');
    await fenster.getByRole('button', { name: 'Frühere Gespräche' }).click();
    pruef(await warte(async () => (await text(fenster.locator('.tutor-liste'))).includes('P133 Was ist eine Ableitung')), 'Frühere Gespräche zeigt das Gespräch');
    await fenster.getByRole('button', { name: 'Frühere Gespräche' }).click();

    console.log('2 Längeres Gespräch: Hinweis');
    pruef(await fragen(s, 'P133 Und was ist die Ableitung von x^2?'), 'zweite Antwort');
    pruef((await s.locator('[data-test="tutor-gross-hinweis"]').count()) === 0, '4 Nachrichten: noch kein Hinweis');
    pruef(await fragen(s, 'P133 Und von x^3?'), 'dritte Antwort');
    const hinweis = s.locator('[data-test="tutor-gross-hinweis"]');
    pruef(await warte(async () => hinweis.isVisible(), 5000), '6 Nachrichten: „Das wird größer – auf der Tutor-Seite weitermachen?“');
    pruef((await text(hinweis)).includes('Das wird größer'), 'Hinweistext');
    pruef((await hinweis.locator('a').getAttribute('href')) === `/tutor?chat=${chat1}`, 'Hinweis-Knopf → /tutor?chat=' + chat1);
    pruef(s.url() === B + '/mathematik', 'kein automatischer Seitenwechsel');
    await hinweis.getByRole('button', { name: 'Hier bleiben' }).click();
    pruef((await hinweis.count()) === 0, '„Hier bleiben“ blendet den Hinweis aus');

    console.log('3 Groß öffnen');
    await fenster.locator('[data-test="tutor-gross"]').click();
    await s.waitForURL((u) => u.pathname === '/tutor', { timeout: 15000 });
    pruef(s.url().endsWith(`/tutor?chat=${chat1}`), 'auf /tutor?chat=' + chat1);
    pruef(await warte(async () => (await s.locator('.tutor-fenster.seite .blase.user').count()) === 3), 'große Tutor-Seite zeigt das Gespräch (3 Fragen)');
    pruef((await s.locator('button.tutor-knopf').count()) === 0, 'auf /tutor kein schwebender Knopf');

    console.log('4 /uebungen: Erklär\'s mir im Seitenchat');
    await s.goto(B + '/mathematik/integralrechnung/stoff'); // „zuletzt gelernt“ für die Erklär-Chips
    pruef(await s.locator('button.tutor-knopf').isVisible() && (await s.locator('button.tutor-knopf.seitenchat').count()) === 0, 'Lernseite: Tutor-Knopf wie bisher (kein Seitenchat)');
    await s.goto(B + '/uebungen');
    const uk = s.locator('button.tutor-knopf.seitenchat');
    await uk.waitFor({ timeout: 10000 });
    pruef(await uk.isVisible(), 'Seitenchat-Knopf auf /uebungen');
    const chip = s.locator('.erklaer-chip').first();
    await chip.waitFor({ timeout: 10000 });
    const chipText = await text(chip);
    await chip.click();
    const uf = s.locator('.tutor-fenster.seitenchat');
    pruef(await warte(async () => uf.isVisible(), 5000), 'Erklär\'s mir öffnet den Seitenchat');
    pruef(s.url() === B + '/uebungen', 'kein Seitenwechsel');
    pruef((await text(uf.locator('.tutor-kopf'))).includes('Alle Fächer'), 'Kopf: Alle Fächer');
    pruef(await warte(async () => (await text(uf.locator('.blase.user').first())).startsWith("🗣️ Erklär's mir:") && (await text(uf.locator('.blase.user').first())).includes(chipText)), 'Startnachricht „Erklär\'s mir“ zum Thema ' + chipText);
    pruef(await warte(async () => (await text(uf.locator('.blase.assistant').last())).includes('Antwort Nr.'), 20000), 'Antwort im Seitenchat');
    pruef(await warte(async () => sql(`select count(*) from tutor_chat where user_id = '${SID()}' and bereich = 'allgemein/alle' and id > ${chatsVorher}`) === '1'), 'Gespräch als allgemein/alle gespeichert');
    await uf.getByRole('button', { name: 'Neu' }).click();
    pruef((await uf.locator('[data-test="tutor-gross"]').getAttribute('href')) === '/tutor?neu=1', '„Groß öffnen“ ohne Gespräch → /tutor?neu=1');
    await uf.getByRole('button', { name: 'Tutor schließen' }).click();

    console.log('5 Ohne Seitenchat: Erklär\'s mir wie bisher');
    await s.goto(B + '/mathematik/integralrechnung');
    const ek = s.locator('main button', { hasText: "Erklär's mir" }).first();
    await ek.waitFor({ timeout: 10000 });
    pruef((await s.locator('button.tutor-knopf').count()) === 0, 'Themenseite hat keinen Seitenchat');
    await ek.click();
    await s.waitForURL((u) => u.pathname === '/tutor', { timeout: 15000 });
    pruef(s.url().endsWith('/tutor?neu=1&fach=mathematik') || s.url().includes('/tutor?chat='), 'Seitenwechsel zu /tutor');
    pruef(await warte(async () => (await text(s.locator('.tutor-fenster.seite .blase.assistant').last())).includes('Antwort Nr.'), 20000), 'Startnachricht dort abgeschickt');

    console.log('6 Übungsset');
    const setId = sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, status, bloecke) values ('${SID()}', 'P133 Set', 'mathematik', '["mathematik/integralrechnung"]', '["quiz"]', 'gemischt', 1, 'fertig', '${BLK}') returning id`).split('\n')[0];
    await s.goto(B + '/uebungen/' + setId);
    const sk = s.locator('button.tutor-knopf.seitenchat');
    await sk.waitFor({ timeout: 10000 });
    pruef(await sk.isVisible(), 'Seitenchat-Knopf im Übungsset');
    await s.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await s.waitForTimeout(200);
    const skb = await sk.boundingBox();
    const ziele = await s.locator('main :is(button, input, a[href], select):not(.tutor-knopf)').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30) }; }).filter((r) => r.width > 2 && r.height > 2));
    const verdeckt = ziele.filter((z) => ueberlappen(skb, z));
    pruef(verdeckt.length === 0, 'Knopf verdeckt am Seitenende keine Knöpfe/Felder' + (verdeckt.length ? ': ' + verdeckt.map((z) => z.t).join(', ') : ''));
    await s.getByRole('button', { name: 'Prüfungsmodus starten' }).click();
    pruef(await warte(async () => !(await sk.isVisible()), 3000), 'Prüfungsmodus: Seitenchat ausgeblendet');
    await s.locator('main').getByRole('button', { name: 'Abgeben' }).first().click();
    pruef(await warte(async () => sk.isVisible(), 5000), 'nach der Abgabe wieder da');

    console.log('7 Handy');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + '/uebungen');
    const hk = h.locator('button.tutor-knopf.seitenchat');
    await hk.waitFor({ timeout: 10000 });
    const hkb = await hk.boundingBox();
    const leiste = await h.locator('.unten-leiste').boundingBox();
    pruef(hkb && hkb.y > 400, 'Knopf unten (nicht oben in der Kopfzeile): y ' + Math.round(hkb?.y));
    pruef(leiste && hkb && hkb.y + hkb.height <= leiste.y, 'über der Leiste unten');
    const fk = h.locator('.feedback-knopf');
    if (await fk.count()) pruef(!ueberlappen(hkb, await fk.boundingBox()), 'nicht über dem Feedback-Knopf');
    await hk.click();
    pruef(await warte(async () => h.locator('.tutor-fenster.seitenchat').isVisible(), 5000), 'Handy: Seitenchat öffnet');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  }
  await b.close();
  aufraeumen();
  pruef(sql(`select count(*) from uebungsset where titel like 'P133%'`) === '0' && sql(`select count(*) from tutor_chat where user_id = '${SID()}' and id > ${chatsVorher}`) === '0', 'aufgeräumt');
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
