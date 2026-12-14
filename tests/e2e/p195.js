// „Gemeinsam lernen“ – Probetest zu zweit (lib/lernraum-spiel.ts, app/r/[code]/Probetest.tsx; Dauer und Note wie lib/probeschularbeit.ts)
//   KI-Aufgaben von tests/e2e/mock.js (2 Aufgaben mit Raster 2+1 und 1+2 Punkte), Gegenprüfung: a1 [2,0], a2 [1,2]
// 1 Zeit wählen (20/30/50 min), Uhr läuft, kein Tutor; Antworten der anderen erst bei der Auswertung sichtbar
// 2 Abgeben → Korrektur über Kreuz nach Raster (Anna korrigiert Carla, Carla korrigiert Anna), mit Musterlösung
// 3 Prepped prüft die Korrektur gegen und zeigt Uneinigkeiten; Antworten von Personen ohne KI-Erlaubnis ohne KI;
//   Kosten beim Ersteller; Punkte und Note
// Screenshots hell, dunkel, Handy
const { chromium } = require('playwright');
const H = require('./lernraum-hilfe');
const { B, sql, shot, login, warte, stufe, uid } = H;
const { pruef, stand } = H.test(195);

(async () => {
  H.aufraeumen();
  const vorher = H.stufeVorher();
  const A = uid('schueler.a'), C = uid('schueler.c');
  const b = await chromium.launch();
  const seiten = [];
  async function bewerten(p, werte) {
    const k = p.locator('[data-test="korrektur"]');
    await k.waitFor({ timeout: 10000 });
    for (const [id, punkte] of Object.entries(werte)) for (let i = 0; i < punkte.length; i++) await k.locator(`select[data-raster="${id}-${i}"]`).selectOption(String(punkte[i]));
    await k.locator('[data-test="korrektur-abgeben"]').click();
  }
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);
    const code = await H.raumStarten(a, 'probe');
    await H.inhaltFertig(a);
    await H.hereinholen(a, c, code, 'Carla');

    console.log('1 Schreiben');
    const dauern = await a.locator('[data-test="probe-dauer"] option').evaluateAll((o) => o.map((x) => x.value));
    pruef(dauern.join() === '20,30,50', `Zeit wählbar: ${dauern.join(', ')} min`);
    await a.locator('[data-test="probe-dauer"]').selectOption('30');
    await H.losgehen(a, [c], '[data-test="probe"][data-phase="schreiben"]');
    const uhr = await a.locator('[data-test="probe-uhr"]').innerText();
    pruef(/^(29|30):\d\d$/.test(uhr.trim()), `Uhr läuft (${uhr.trim()})`);
    pruef(sql(`select zustand->'probe'->>'minuten' from lernraum where code = '${code}'`) === '30', '30 Minuten gespeichert');
    pruef((await a.locator('[data-test="probe-text"]').count()) === 2, 'zwei Aufgaben zum Schreiben');
    pruef((await a.locator('main a[href^="/tutor"]').count()) === 0 && !(await a.locator('[data-test="probe"]').innerText()).includes('Tipp'), 'ohne Tutor und ohne Hinweise');
    pruef((await a.locator('[data-test="probe-vorzeitig"]').count()) === 1 && (await c.locator('[data-test="probe-vorzeitig"]').count()) === 0, 'nur der Ersteller kann die Zeit beenden');
    const ta = a.locator('[data-test="probe-text"]');
    await ta.nth(0).fill('P195 Anna Antwort eins');
    await ta.nth(1).fill('P195 Anna Antwort zwei');
    await shot(a, 'p195-schreiben');
    const ah = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(ah);
    await ah.goto(B + '/r/' + code);
    await ah.locator('[data-test="probe"]').waitFor();
    pruef(await H.keinUeberlauf(ah), 'Handy: kein waagrechtes Scrollen (Schreiben)');
    await shot(ah, 'p195-schreiben-handy');
    await ah.close();
    await a.locator('[data-test="probe-abgeben"]').click();
    await a.locator('[data-test="probe-abgegeben"]').waitFor({ timeout: 10000 });
    pruef(await warte(async () => (await c.locator('[data-test="probe-stand"]').allInnerTexts()).some((x) => x.includes('Anna: fertig'))), 'Carla sieht: Anna ist fertig');
    const json = await c.evaluate(async (u) => (await fetch(u)).text(), `/api/raum/${code}`);
    pruef(!json.includes('P195 Anna Antwort'), 'Annas Antworten noch nicht sichtbar');
    pruef(!json.includes('P195 Muster') && !json.includes('P195 Begriff genannt'), 'Musterlösung und Raster noch nicht sichtbar');
    // Carla ohne KI-Erlaubnis: ihre Antworten prüft Prepped nicht gegen
    sql(`update lernraum_mitglied set ki = false where user_id = '${C}' and raum_id = (select id from lernraum where code = '${code}')`);
    const tc = c.locator('[data-test="probe-text"]');
    await tc.nth(0).fill('P195 Carla Antwort eins');
    await tc.nth(1).fill('P195 Carla Antwort zwei');
    await c.locator('[data-test="probe-abgeben"]').click();

    console.log('2 Korrektur über Kreuz');
    for (const p of [a, c]) await p.locator('[data-test="probe"][data-phase="korrigieren"]').waitFor({ timeout: 10000 });
    const ka = await a.locator('[data-test="korrektur"]').innerText();
    pruef(ka.includes('Korrigiere Carla') && ka.includes('P195 Carla Antwort eins') && ka.includes('P195 Muster eins') && ka.includes('P195 Begriff genannt'), 'Anna korrigiert Carla: Antwort, Musterlösung, Raster');
    pruef(!ka.includes('P195 Anna Antwort'), 'Anna korrigiert nicht sich selbst');
    pruef((await c.locator('[data-test="korrektur"]').innerText()).includes('Korrigiere Anna'), 'Carla korrigiert Anna');
    pruef((await a.locator('select[data-raster="a1-0"] option').count()) === 3, 'Rasterpunkt mit 2 Punkten: 0, 1, 2');
    const cd = await login(b, 'schueler.c', 'schueler.cpass1', { colorScheme: 'dark' });
    seiten.push(cd);
    await cd.goto(B + '/r/' + code);
    await cd.locator('[data-test="korrektur"]').waitFor();
    await shot(cd, 'p195-korrektur-dunkel');
    await cd.close();
    await bewerten(a, { a1: [2, 1], a2: [1, 2] });
    await a.locator('[data-test="korrektur-abgeben"]').first().waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    await bewerten(c, { a1: [1, 1], a2: [0, 2] });

    console.log('3 Gegenprüfung und Auswertung');
    for (const p of [a, c]) await p.locator('[data-test="probe"][data-phase="auswertung"]').waitFor({ timeout: 30000 });
    const anna = a.locator('[data-test="auswertung"][data-autor="Anna"]');
    const carla = a.locator('[data-test="auswertung"][data-autor="Carla"]');
    const tA = await anna.innerText();
    pruef(tA.includes('korrigiert von Carla') && tA.includes('4 / 6 Punkte') && /Note \d/.test(tA), `Anna: 4 / 6 Punkte von Carla, Note (${(tA.match(/Note \d/) || [''])[0]})`);
    pruef((await anna.locator('[data-test="uneinig"]').count()) === 2, 'Prepped ist bei beiden Aufgaben anderer Meinung: „Uneinig“');
    pruef((await anna.locator('tr.uneinig').count()) === 3, 'drei Rasterpunkte markiert');
    pruef(tA.includes('Prepped') && tA.includes('P195 Kommentar a1'), 'Spalte „Prepped“ und Kommentar');
    const tC = await carla.innerText();
    pruef(tC.includes('korrigiert von Anna') && tC.includes('6 / 6 Punkte') && tC.includes('Note 1'), 'Carla: 6 / 6, Note 1');
    pruef(tC.includes('Ohne KI-Gegenprüfung') && (await carla.locator('[data-test="uneinig"]').count()) === 0, 'Carla ohne KI-Erlaubnis: ohne Gegenprüfung');
    pruef(tC.includes('P195 Carla Antwort eins') && (await c.locator('[data-test="auswertung"][data-autor="Anna"]').innerText()).includes('P195 Anna Antwort eins'), 'jetzt sehen alle die Antworten');
    pruef(Number(sql(`select count(*) from ki_nutzung where user_id = '${A}' and zweck = 'lernraum_gegenpruefen'`)) === 1 && Number(sql(`select count(*) from ki_nutzung where user_id = '${C}'`)) === 0, 'Gegenprüfung einmal, auf Kosten des Erstellers');
    await shot(a, 'p195-auswertung');
    const ch = await login(b, 'schueler.c', 'schueler.cpass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(ch);
    await ch.goto(B + '/r/' + code);
    await ch.locator('[data-test="auswertung"]').first().waitFor();
    pruef(await H.keinUeberlauf(ch), 'Handy: kein waagrechtes Scrollen (Auswertung)');
    await shot(ch, 'p195-auswertung-handy');
    await ch.close();

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 400) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    await H.abbruch('p195', seiten);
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
