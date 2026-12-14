// „Gemeinsam lernen“ – Teamaufgabe (lib/lernraum-spiel.ts, app/r/[code]/Teamaufgabe.tsx)
//   KI-Aufgaben von tests/e2e/mock.js: Aufgabe 1 Kette (4 Schritte), Aufgabe 2 Zahl (12 mol ± 0,1); je 4 Quellen
// 1 Quellen verteilt: jede Person sieht nur ihre eigenen („Nur für …“), die anderen als „Für dich verborgen“ – auch nicht im JSON
// 2 Austausch nur über Bausteine: „Aus meiner Quelle teilen“ (Kernsatz), „Schritt vorschlagen“, „Hinweis“; kein freier Chat
// 3 Kette gemeinsam legen, „Kette prüfen“ (x von 4 stimmen), herausnehmen, richtig → gelöst mit Erklärung
// 4 Zahl vorschlagen (Komma geht), Toleranz, zum Schluss „2 von 2 gelöst“
// Screenshots hell, dunkel, Handy
const { chromium } = require('playwright');
const H = require('./lernraum-hilfe');
const { B, sql, shot, login, warte, stufe } = H;
const { pruef, stand } = H.test(194);

(async () => {
  H.aufraeumen();
  const vorher = H.stufeVorher();
  const b = await chromium.launch();
  const seiten = [];
  const verlauf = (p) => p.locator('[data-test="verlauf"]').innerText();
  let CODE = '';
  const gelegt = (p) => p.locator('[data-test="kette"] .gl-kette-glied:not(.leer)').count();
  async function vorschlagen(p, text) {
    // erst, wenn die Seite den Stand der Datenbank zeigt (Abfrage alle 2,5 s)
    const n = Number(sql(`select jsonb_array_length(zustand->'team'->'loesung'->'kette') from lernraum where code = '${CODE}'`));
    if (!(await warte(async () => (await gelegt(p)) === n))) throw new Error('Stand nicht aktuell');
    if ((await p.locator('[data-test="karten"]').count()) === 0) await p.locator('[data-test="schritt-vorschlagen"]').click();
    await p.locator('[data-test="karten"] button', { hasText: text }).click();
    if (!(await warte(async () => (await gelegt(p)) === n + 1))) throw new Error('Schritt nicht gelegt: ' + text);
  }
  async function pruefen(p) {
    const vor = (await p.locator('[data-test="verlauf"] li').count());
    await p.locator('[data-test="pruefen"]').click();
    await warte(async () => (await p.locator('[data-test="verlauf"] li').count()) > vor);
    return p.locator('[data-test="team-pruefung"]');
  }
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);
    const code = await H.raumStarten(a, 'team');
    CODE = code;
    await H.inhaltFertig(a);
    await H.hereinholen(a, c, code, 'Carla');
    await H.losgehen(a, [c], '[data-test="team"][data-phase="aufgabe"]');

    console.log('1 Verteilte Quellen');
    pruef((await a.locator('[data-test="team"] h2').innerText()).includes('P194 In welcher Reihenfolge'), 'Aufgabe 1: Frage');
    pruef((await a.locator('[data-test="team"] .kicker').first().textContent()).includes('Teamaufgabe 1 von 2'), '„Teamaufgabe 1 von 2“');
    const meineA = await a.locator('[data-test="meine-quelle"] h3').allInnerTexts();
    const meineC = await c.locator('[data-test="meine-quelle"] h3').allInnerTexts();
    pruef(meineA.join() === 'P194 Quelle 1A,P194 Quelle 1C' && meineC.join() === 'P194 Quelle 1B,P194 Quelle 1D', `Anna: ${meineA.join(', ')} · Carla: ${meineC.join(', ')}`);
    pruef((await a.locator('[data-test="meine-quelle"]').first().innerText()).includes('Nur für Anna'), '„Nur für Anna“');
    const verborgen = a.locator('[data-test="andere-quelle"]');
    pruef((await verborgen.count()) === 2 && (await verborgen.first().textContent()).includes('Für dich verborgen') && (await verborgen.first().textContent()).includes('Carlas Quelle'), 'Carlas Quellen: „Für dich verborgen“');
    const seite = await a.locator('main').innerText();
    pruef(!seite.includes('P194 Text 1B') && !seite.includes('P194 Kern 1B'), 'Anna sieht Carlas Quelltext nicht');
    const json = await a.evaluate(async (u) => (await fetch(u)).text(), `/api/raum/${code}`);
    pruef(json.includes('P194 Text 1A') && !json.includes('P194 Text 1B') && !json.includes('P194 Kern 1D'), 'auch nicht in /api/raum');
    pruef(!json.includes('"schritte"') && !json.includes('P194 So hängt'), 'Lösung und Erklärung nicht im JSON');
    pruef((await a.locator('[data-test="team"] textarea').count()) === 0 && (await a.locator('[data-test="team"] input:not([data-test="zahl-feld"])').count()) === 0, 'kein freier Chat (keine Textfelder)');

    console.log('2 Bausteine');
    await a.locator('[data-test="meine-quelle"]').first().locator('[data-test="teilen"]').click();
    pruef(await warte(async () => (await verlauf(c)).includes('P194 Quelle 1A: P194 Kern 1A')), 'geteilter Kernsatz erscheint bei Carla');
    pruef((await verlauf(c)).includes('Anna teilt'), '„Anna teilt“');
    pruef(await warte(async () => (await a.locator('[data-test="meine-quelle"]').first().locator('[data-test="teilen"]').isDisabled())), 'schon geteilt: Knopf aus');
    await c.locator('[data-test="hinweis"]').click();
    pruef(await warte(async () => (await verlauf(a)).includes('Am Anfang steht die Ursache')), 'Hinweis für alle sichtbar');
    pruef(await warte(async () => c.locator('[data-test="hinweis"]').isDisabled()), 'kein Hinweis mehr übrig');

    console.log('3 Kette');
    await vorschlagen(a, 'P194 Schritt zwei');
    await vorschlagen(c, 'P194 Schritt eins');
    await vorschlagen(a, 'P194 Schritt drei');
    await vorschlagen(c, 'P194 Schritt vier');
    await shot(a, 'p194-kette-hell');
    let p = await pruefen(c);
    pruef((await p.innerText()).includes('2 von 4 stimmen') && (await p.getAttribute('data-richtig')) === 'nein', 'Kette prüfen: 2 von 4 stimmen');
    await a.locator('[data-test="kette"] .gl-kette-glied').nth(0).locator('button').click();
    await warte(async () => (await a.locator('[data-test="kette"] .gl-kette-glied:not(.leer)').count()) === 3);
    await a.locator('[data-test="kette"] .gl-kette-glied').nth(0).locator('button').click();
    await warte(async () => (await a.locator('[data-test="kette"] .gl-kette-glied:not(.leer)').count()) === 2);
    await a.locator('[data-test="kette"] .gl-kette-glied').nth(0).locator('button').click();
    await warte(async () => (await a.locator('[data-test="kette"] .gl-kette-glied:not(.leer)').count()) === 1);
    await a.locator('[data-test="kette"] .gl-kette-glied').nth(0).locator('button').click();
    pruef(await warte(async () => (await a.locator('[data-test="kette"] .gl-kette-glied:not(.leer)').count()) === 0), 'Schritte herausnehmen');
    await vorschlagen(c, 'P194 Schritt eins');
    await vorschlagen(a, 'P194 Schritt zwei');
    await vorschlagen(c, 'P194 Schritt drei');
    await vorschlagen(a, 'P194 Schritt vier');
    p = await pruefen(a);
    pruef((await p.getAttribute('data-richtig')) === 'ja', 'richtige Kette: gelöst');
    pruef(await warte(async () => (await c.locator('[data-test="team-loesung"]').innerText()).includes('P194 So hängt alles zusammen')), 'Erklärung für alle');
    const cd = await login(b, 'schueler.c', 'schueler.cpass1', { colorScheme: 'dark' });
    seiten.push(cd);
    await cd.goto(B + '/r/' + code);
    await cd.locator('[data-test="team"]').waitFor();
    await shot(cd, 'p194-geloest-dunkel');
    await cd.close();
    const ah = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(ah);
    await ah.goto(B + '/r/' + code);
    await ah.locator('[data-test="team"]').waitFor();
    pruef(await H.keinUeberlauf(ah), 'Handy: kein waagrechtes Scrollen');
    await shot(ah, 'p194-handy');
    await ah.close();

    console.log('4 Zahl');
    await c.locator('[data-test="team-weiter"]').click();
    await a.locator('[data-test="team"][data-nr="1"]').waitFor({ timeout: 10000 });
    pruef((await a.locator('[data-test="team"] h2').innerText()).includes('P194 Wie viel'), 'Aufgabe 2: Zahl');
    pruef((await verlauf(a)).includes('Noch nichts geteilt'), 'neue Aufgabe: Verlauf leer');
    const zahl = async (pp, w) => {
      if ((await pp.locator('[data-test="zahl-feld"]').count()) === 0) await pp.locator('[data-test="schritt-vorschlagen"]').click();
      await pp.locator('[data-test="zahl-feld"]').fill(w);
      await pp.locator('[data-test="zahl-vorschlagen"]').click();
      await warte(async () => (await pp.locator('[data-test="team-zahl"]').innerText()).startsWith(w.replace(',', '.')));
    };
    await zahl(c, '11');
    p = await pruefen(c);
    pruef((await p.innerText()).includes('0 von 1'), '11 mol: falsch');
    await zahl(a, '12,05');
    pruef((await c.locator('[data-test="team-zahl"]').innerText()).includes('12.05 mol') || (await warte(async () => (await c.locator('[data-test="team-zahl"]').innerText()).includes('12.05 mol'))), 'Vorschlag mit Komma, Einheit dabei');
    p = await pruefen(a);
    pruef((await p.getAttribute('data-richtig')) === 'ja', '12,05 mol: in der Toleranz, gelöst');
    await a.locator('[data-test="team-weiter"]').click();
    await c.locator('[data-test="team"][data-phase="fertig"]').waitFor({ timeout: 10000 });
    pruef((await c.locator('[data-test="team"]').innerText()).includes('2 von 2'), 'Fertig: 2 von 2 Aufgaben gelöst');
    pruef(sql(`select (zustand->'team'->>'geloest') from lernraum where code = '${code}'`).replace(/\s/g, '') === '[0,1]', 'Stand im Raum gespeichert');

    const fehler = seiten.flatMap((pp) => pp.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 400) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    await H.abbruch('p194', seiten);
    pruef(false, 'Abbruch');
  } finally {
    H.aufraeumen();
    H.stufeZurueck(vorher);
    await b.close();
  }
  const { ok, fail } = stand();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
