// Wow-Momente rund um den Tutor: Idee 3 „Das Kästchen lebt“ und Idee 9 „Warten wird zur Show“
// (components/Tutor.tsx, components/TutorKarten.tsx, app/StartFrage.tsx, components/seite/TutorKarte.tsx,
//  app/uebungen/[id]/SetAnsicht.tsx + page.tsx, app/unterricht/stoff/KiAuftraege.tsx, components/StoffBauKarten.tsx,
//  components/wow/useWow.ts, components/wow/tutor.css):
// 1 /tutor: Begrüßung mit .wow-kaestchen (ruhig); beim Tippen denkt es, nach kurzer Pause wieder ruhig
// 2 Frage mit P131LANGSAM (Mock antwortet nach 6 s): solange nichts da ist .wow-warten.kompakt mit wechselnder Tätigkeit
//   („Lese deine Frage“ → „Schau in deinem ganzen Stoff nach“), kein „denkt nach …“; sobald Text da ist, ist die Anzeige weg
// 3 Startseite „Frag den Tutor“: Kästchen statt Sprechblase, denkt beim Tippen
// 4 Lernseite: Tutor-Knopf mit Kästchen, denkt bei Hover
// 5 Übungsset im Status „laeuft“: .wow-warten mit Schritten aus den Set-Daten (Thema, Übungsarten), Hinweis bleibt;
//   danach fertig → Seite lädt neu, Aufgaben da, einmal Feier (.wow-lob); beim nächsten Öffnen keine Feier
// 6 Lehrkraft: laufender KI-Auftrag zeigt Kästchen und „Lese das Material zu „Lineare Funktionen““
// 7 Schalter aus (funktion_schalter per SQL, der Server merkt sich die Tabelle 30 s): alles wie vorher –
//   kein Kästchen, „denkt nach …“, „Die KI baut dein Übungsset …“ mit Ladebalken, „Die KI baut „…“ …“ mit Dreher
// Am Ende: Sets, Aufträge, Gespräche und die Schalter-Zeile weg. Mit SHOTS=1 Bilder nach /mnt/project-files/wow-bau/tutor/
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const BILDER = '/mnt/project-files/wow-bau/tutor/';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const bild = async (p, name, voll = false) => { if (process.env.SHOTS) await p.screenshot({ path: BILDER + name + '.png', fullPage: voll }); };

const SID = () => sql(`select id from "user" where username = 'schueler.a'`);
const LID = () => sql(`select id from "user" where username = 'lehrerin'`);
const BLK = JSON.stringify([{ id: 'p131', typ: 'quiz', titel: 'P131 Quiz', fragen: [{ frage: '1+1?', antworten: ['1', '2'], richtig: 1, erklaerung: '' }] }]);

function aufraeumen() {
  sql(`delete from uebungsset where titel like 'P131%';
    delete from ki_auftrag where auftrag = 'P131';
    delete from tutor_frage where user_id = '${SID()}';
    delete from tutor_chat where user_id = '${SID()}' and bereich like 'allgemein/%';
    delete from funktion_schalter where schluessel = 'wow_momente';
    delete from rate_limit; delete from login_fehlversuch`);
}
const zustand = (l) => l.first().getAttribute('data-z');

async function zustimmen(p) {
  const z = p.locator('.tutor-einwilligung');
  if (await z.count()) { await z.locator('input[type=checkbox]').check(); await z.getByRole('button').click(); await p.waitForTimeout(800); }
}
/** Frage abschicken (ohne auf die Antwort zu warten) */
async function abschicken(p, f) {
  await p.locator('.tutor-eingabe textarea').fill(f);
  await p.locator('.tutor-eingabe button[type=submit]').click();
}
const antwortDa = (p) => warte(async () => (await text(p.locator('.tutor-verlauf .blase.assistant').last())).includes('Antwort Nr.'), 20000);

/** Set im Status „laeuft“ für schueler.a (Thema Integralrechnung, Quiz + Rechnen + Fehler finden) */
const setLaeuft = (titel) =>
  sql(`insert into uebungsset (user_id, titel, fach, themen, arten, schwierigkeit, anzahl, status) values ('${SID()}', '${titel}', 'mathematik', '["mathematik/integralrechnung"]', '["quiz","rechnen","fehlersuche"]', 'gemischt', 10, 'laeuft') returning id`).split('\n')[0];

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);

    console.log('1 Tutor-Begrüßung mit Kästchen');
    await s.goto(B + '/tutor?neu=1');
    await zustimmen(s);
    const held = s.locator('.tutor-gruss .wow-kaestchen');
    pruef(await held.isVisible(), 'Kästchen über „Hallo, womit fangen wir an?“');
    pruef((await held.getAttribute('aria-hidden')) === 'true', 'Kästchen ist aria-hidden');
    pruef((await zustand(held)) === 'ruhig', 'atmet ruhig');
    const gruss = await s.locator('.tutor-gruss').evaluate((g) => [...g.children].map((c) => c.tagName));
    pruef(gruss[0] === 'svg' && gruss[1] === 'H3', 'Figur steht über der Überschrift: ' + gruss.join(','));
    await bild(s, 'tutor-begruessung-desktop-hell');
    await s.locator('.tutor-eingabe textarea').pressSequentially('Was ist', { delay: 40 });
    pruef((await zustand(held)) === 'denkt', 'beim Tippen denkt es');
    pruef(await warte(async () => (await zustand(held)) === 'ruhig', 4000), 'nach der Tipp-Pause wieder ruhig');

    console.log('2 Antwort läuft: Warten-Anzeige mit Tätigkeit');
    await abschicken(s, 'P131LANGSAM Was ist ein Integral?');
    const w = s.locator('.tutor-verlauf .wow-warten.kompakt');
    pruef(await warte(async () => w.isVisible(), 3000), 'Warten-Anzeige sichtbar');
    pruef((await w.locator('.wow-kaestchen').getAttribute('data-z')) === 'denkt', 'Kästchen denkt');
    pruef((await text(w)).includes('Lese deine Frage'), 'erste Tätigkeit: ' + (await text(w)));
    pruef((await w.getAttribute('role')) === 'status', 'role=status');
    pruef(!(await text(s.locator('.tutor-verlauf'))).includes('denkt nach'), 'kein „denkt nach …“');
    await bild(s, 'tutor-warten-desktop-hell');
    pruef(await warte(async () => (await text(w)).includes('Schau in deinem ganzen Stoff nach'), 5000), 'nächste Tätigkeit mit dem Stoff: ' + (await text(w)));
    pruef(await antwortDa(s), 'Antwort kommt');
    pruef((await w.count()) === 0, 'Warten-Anzeige ist weg, sobald Text da ist');
    pruef((await s.locator('.tutor-gruss').count()) === 0, 'Begrüßung weg');

    console.log('3 Startseite „Frag den Tutor“');
    await s.goto(B + '/');
    const fig = s.locator('.start-frage .wt-figur .wow-kaestchen');
    pruef(await fig.isVisible(), 'Kästchen im Feld');
    pruef(!(await s.locator('.start-frage .ikon-kachel').isVisible()), 'alte Sprechblase ausgeblendet');
    await s.locator('#start-frage').pressSequentially('Hilf', { delay: 40 });
    pruef((await zustand(fig)) === 'denkt', 'denkt beim Tippen');
    pruef(await warte(async () => (await zustand(fig)) === 'ruhig', 4000), 'danach wieder ruhig');
    await s.locator('#start-frage').fill('');
    await bild(s, 'heute-desktop-hell');

    console.log('4 Lernseite: Tutor-Knopf');
    await s.goto(B + '/mathematik/integralrechnung/stoff');
    const knopf = s.locator('button.tutor-knopf');
    await knopf.waitFor();
    const kk = knopf.locator('.wow-kaestchen');
    pruef(await kk.isVisible(), 'Kästchen im Tutor-Knopf');
    pruef((await zustand(kk)) === 'ruhig', 'ruhig');
    await knopf.hover();
    pruef(await warte(async () => (await zustand(kk)) === 'denkt', 2000), 'denkt bei Hover');
    await s.mouse.move(5, 5);
    pruef(await warte(async () => (await zustand(kk)) === 'ruhig', 2000), 'wieder ruhig');
    await bild(s, 'lernseite-desktop-hell');
    // Seite aus der Datenbank (Bausteine): rechte Spalte mit „Hängst du wo?“
    await s.goto(B + '/mathematik/integralrechnung/lineare-funktionen');
    const rand = s.locator('.rand-tutor');
    await rand.waitFor();
    const rk = rand.locator('.wow-kaestchen');
    pruef(await rk.isVisible(), '„Hängst du wo?“ mit Kästchen');
    await rand.locator('button').focus();
    pruef(await warte(async () => (await zustand(rk)) === 'denkt', 2000), 'denkt bei Fokus');
    await rand.scrollIntoViewIfNeeded();
    await bild(s, 'lernseite-haengst-du-desktop-hell');

    console.log('5 Übungsset wird gebaut');
    const set = setLaeuft('P131 Set');
    await s.goto(B + '/uebungen/' + set);
    const ws = s.locator('main .wow-warten');
    pruef(await ws.isVisible(), 'Warten-Show sichtbar');
    pruef((await text(ws.locator('.wow-warten-kopf'))).includes('Die KI baut dein Übungsset'), 'Titel');
    pruef((await text(ws.locator('.wow-warten-schritte li').first())).includes('Liest deinen Stoff: Integralrechnung'), 'erster Schritt mit Thema: ' + (await text(ws.locator('li').first())));
    pruef((await text(ws)).includes('Das dauert meist 20–60 Sekunden'), 'Hinweis bleibt');
    pruef((await s.locator('main .lade-balken').count()) === 0, 'kein alter Ladebalken');
    pruef(await warte(async () => (await ws.locator('li').count()) >= 2, 5000), 'zweiter Schritt kommt');
    pruef((await text(ws.locator('li').nth(1))).includes('Wählt Aufgaben für Quiz, Rechnen und Fehler finden'), 'Schritt mit Übungsarten: ' + (await text(ws.locator('li').nth(1))));
    pruef((await ws.locator('li.fertig').count()) >= 1, 'voriger Schritt abgehakt');
    await bild(s, 'uebungsset-warten-desktop-hell');
    pruef(await s.evaluate((id) => sessionStorage.getItem('wow-set-baut:' + id), set) === '1', 'Merker im sessionStorage');
    await s.evaluate(() => {
      window.__lob = 0;
      new MutationObserver((m) => m.forEach((x) => x.addedNodes.forEach((n) => { if (n.classList?.contains('wow-lob')) window.__lob++; }))).observe(document.body, { childList: true });
    });
    sql(`update uebungsset set status = 'fertig', bloecke = '${BLK}' where id = ${set}`);
    pruef(await warte(async () => (await s.locator('main .wow-warten').count()) === 0 && (await s.locator('main', { hasText: '1+1?' }).count()) === 1, 10000), 'Set fertig, Seite zeigt die Aufgaben');
    pruef(await warte(async () => (await s.evaluate(() => window.__lob)) === 1, 3000), 'einmal gefeiert');
    pruef(await s.evaluate((id) => sessionStorage.getItem('wow-set-baut:' + id), set) === null, 'Merker weg');
    await s.reload();
    await s.waitForTimeout(800);
    pruef((await s.locator('.wow-lob').count()) === 0, 'beim nächsten Öffnen keine Feier');

    console.log('6 Lehrkraft: KI-Auftrag läuft');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    sql(`insert into ki_auftrag (user_id, art, thema_id, vorlage, auftrag, status) values ('${LID()}', 'neu', 'mathematik/lineare-funktionen', 'stoff', 'P131', 'laeuft')`);
    await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
    const ka = l.locator('.ki-status .wow-warten.kompakt');
    pruef(await ka.isVisible(), 'Kästchen mit Tätigkeit statt Dreher');
    pruef((await text(ka)).includes('Lese das Material zu „Lineare Funktionen“'), 'Tätigkeit mit Thema: ' + (await text(ka)));
    pruef((await text(l.locator('.ki-status').first())).includes('dauert meist 1–3 Minuten'), 'Dauer-Hinweis bleibt');
    pruef((await l.locator('.ki-status .dreher').count()) === 0, 'kein Dreher');
    await l.keyboard.press('Escape');
    await bild(l, 'ki-auftrag-desktop-hell');

    if (process.env.SHOTS) {
      console.log('Bilder hell/dunkel, Handy');
      for (const [name, opt] of [['handy-hell', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['handy-dunkel', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark' }], ['desktop-dunkel', { colorScheme: 'dark' }]]) {
        const x = await login(b, 'schueler.a', 'schueler.apass1', opt);
        seiten.push(x);
        await x.goto(B + '/tutor?neu=1');
        await x.waitForTimeout(600);
        await bild(x, 'tutor-begruessung-' + name);
        await abschicken(x, 'P131LANGSAM Erklär mir Stammfunktionen');
        await x.locator('.wow-warten.kompakt').waitFor();
        await x.waitForTimeout(400);
        await bild(x, 'tutor-warten-' + name);
        await antwortDa(x);
        await x.goto(B + '/');
        await x.waitForTimeout(600);
        await x.locator('.start-frage').scrollIntoViewIfNeeded();
        await bild(x, 'heute-' + name);
        const id2 = setLaeuft('P131 Bild');
        await x.goto(B + '/uebungen/' + id2);
        await x.waitForTimeout(6000);
        await bild(x, 'uebungsset-warten-' + name);
        sql(`delete from uebungsset where id = ${id2}`);
        await x.goto(B + '/mathematik/integralrechnung/stoff');
        await x.waitForTimeout(800);
        await bild(x, 'lernseite-' + name);
      }
    }

    console.log('7 Schalter aus: alles wie vorher');
    sql(`insert into funktion_schalter (schluessel, stufe) values ('wow_momente', 'aus') on conflict (schluessel) do update set stufe = 'aus', schule_id = null`);
    pruef(await warte(async () => { await s.goto(B + '/tutor?neu=1'); return (await s.locator('html').getAttribute('data-wow')) === 'aus'; }, 45000), 'Schalter gilt (data-wow="aus")');
    pruef(!(await s.locator('.tutor-gruss .wow-kaestchen').isVisible()), 'kein Kästchen in der Begrüßung');
    await abschicken(s, 'P131LANGSAM Noch eine Frage');
    pruef(await warte(async () => (await text(s.locator('.tutor-verlauf .blase.assistant').last())) === 'denkt nach …', 3000), 'alter Text „denkt nach …“');
    pruef((await s.locator('.wow-warten').count()) === 0, 'keine Warten-Anzeige');
    pruef(await antwortDa(s), 'Antwort kommt');
    await s.goto(B + '/');
    pruef((await s.locator('.start-frage .ikon-kachel').isVisible()) && !(await s.locator('.start-frage .wt-figur').isVisible()), 'Startseite: alte Sprechblase');
    await s.goto(B + '/mathematik/integralrechnung/stoff');
    pruef((await s.locator('button.tutor-knopf .ikon').isVisible()) && !(await s.locator('button.tutor-knopf .wow-kaestchen').isVisible()), 'Lernseite: alter Tutor-Knopf');
    await s.goto(B + '/mathematik/integralrechnung/lineare-funktionen');
    pruef((await s.locator('.rand-tutor').isVisible()) && !(await s.locator('.rand-tutor .wow-kaestchen').isVisible()), '„Hängst du wo?“ ohne Kästchen');
    const set2 = setLaeuft('P131 Aus');
    await s.goto(B + '/uebungen/' + set2);
    pruef((await text(s.locator('main section[role=status]'))).includes('Die KI baut dein Übungsset …') && (await s.locator('main .lade-balken').count()) === 1, 'Übungsset: alter Text mit Ladebalken');
    pruef((await s.locator('.wow-warten').count()) === 0, 'keine Warten-Show');
    pruef(await s.evaluate((id) => sessionStorage.getItem('wow-set-baut:' + id), set2) === null, 'kein Merker (also später keine Feier)');
    await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
    pruef((await l.locator('.ki-status .dreher').count()) === 1 && (await text(l.locator('.ki-status').first())).includes('Die KI baut „'), 'Lehrkraft: alter Dreher und Text');

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    console.error(e);
    fail++;
  } finally {
    aufraeumen();
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
