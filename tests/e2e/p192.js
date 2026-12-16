// „Gemeinsam lernen“ – Kopf an Kopf (lib/lernraum-spiel.ts, app/r/[code]/KopfAnKopf.tsx)
//   KI-Fragen von tests/e2e/mock.js („P192 Frage <n> auf Niveau <k>“), freie Antworten bewertet die KI (mock: „richtig“ ja, „falsch“ nein)
// 1 Niveau im Warteraum: vorgeschlagen, selbst wählbar (Anna 1 = ankreuzen, Carla 4 = freie Antwort)
// 2 Runde mit 8 Fragen: jede Person auf ihrem Niveau, Rückmeldung, Zwischenstand (Richtig, Ø Zeit, Niveau, Punkte),
//   schwerere Fragen zählen mehr; freie Antworten ohne exakten Treffer bewertet die KI
// 3 Nach der Runde: Sieger, „Fehler gemeinsam durchgehen“ (erst jetzt sehen alle die Antworten), Ergebnis gespeichert
// 4 „Revanche mit der schwersten Frage“ (1 Frage), zweiter Sieg → ein Niveau hinauf; neue Runde auf dem neuen Niveau
// 5 Ersteller beendet eine Runde; nur der Ersteller startet Runden
// Screenshots hell, dunkel, Handy
const { chromium } = require('playwright');
const H = require('./lernraum-hilfe');
const { B, THEMA, sql, shot, login, warte, stufe, uid } = H;
const { pruef, stand } = H.test(192);

(async () => {
  H.aufraeumen();
  const vorher = H.stufeVorher();
  const A = uid('schueler.a'), C = uid('schueler.c');
  const b = await chromium.launch();
  const seiten = [];
  const anzahl = (u, runde) => Number(sql(`select count(*) from lernraum_antwort a join lernraum r on r.id = a.raum_id where a.user_id = '${u}' and a.schritt like 'kopf:${runde}:%'`));
  async function antworte(p, u, runde, i, w) {
    if (w.option !== undefined) await p.locator(`.gl-option[data-option="${w.option}"]`).click();
    else await p.locator('[data-test="kopf-text"]').fill(w.text);
    await p.locator('[data-test="kopf-antworten"]').click();
    if (!(await warte(async () => anzahl(u, runde) === i + 1, 15000))) throw new Error(`Antwort ${i + 1} kam nicht an`);
    // Rückmeldung – nach der letzten Antwort der Runde geht es gleich in die Auswertung
    await warte(async () => (await p.locator('[data-test="kopf-rueckmeldung"]').count()) > 0 || (await p.locator('[data-test="kopf"][data-phase="auswertung"]').count()) > 0, 10000);
    // erst weiter, wenn die Seite schon die nächste Frage zeigt – sonst löscht der Wechsel ein schon getipptes Textfeld
    // (der Knopf bleibt dann gesperrt) und die Rückmeldung könnte noch die der vorigen Frage sein
    if (i + 1 < 8) await warte(async () => (await p.locator('[data-test="kopf"][data-phase="auswertung"]').count()) > 0 || ((await p.locator('[data-test="kopf-nr"]').innerText().catch(() => '')).startsWith(`Frage ${i + 2} `)), 10000);
  }
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);

    console.log('1 Niveau wählen');
    const code = await H.raumStarten(a, 'kopf');
    await H.inhaltFertig(a);
    await H.hereinholen(a, c, code, 'Carla');
    for (const [p, wer, n] of [[a, 'Anna', 1], [c, 'Carla', 4]]) {
      const wahl = p.locator('[data-test="niveau-wahl"]');
      await wahl.waitFor();
      pruef((await wahl.locator('[data-niveau][aria-checked="true"]').count()) === 1, `${wer}: Niveau vorgeschlagen (${await wahl.locator('[aria-checked="true"]').getAttribute('data-niveau')})`);
      await wahl.locator(`[data-niveau="${n}"]`).click();
      pruef(await warte(async () => (await wahl.locator(`[data-niveau="${n}"]`).getAttribute('aria-checked')) === 'true'), `${wer} wählt Niveau ${n}`);
    }
    await shot(a, 'p192-warteraum');

    console.log('2 Runde');
    await H.losgehen(a, [c], '[data-test="kopf"][data-phase="runde"]');
    pruef((await a.locator('[data-test="kopf-nr"]').innerText()).includes('Frage 1 von 8'), 'Frage 1 von 8');
    const aFrage = await a.locator('.gl-spieler.ich .gl-frage').innerText();
    const cFrage = await c.locator('.gl-spieler.ich .gl-frage').innerText();
    pruef(aFrage.includes('Frage 1 auf Niveau 1') && cFrage.includes('Frage 1 auf Niveau 4'), 'gleiche Frage-Nummer, jede Person auf ihrem Niveau');
    pruef((await a.locator('.gl-spieler.ich .gl-option').count()) === 3, 'Niveau 1: ankreuzen (3 Antworten)');
    pruef((await c.locator('textarea[data-test="kopf-text"]').count()) === 1, 'Niveau 4: freie Antwort');
    pruef((await a.locator('.gl-spieler:not(.ich) .gl-frage-klein').innerText()).includes('Niveau 4'), 'Anna sieht, woran Carla gerade ist');
    await shot(a, 'p192-runde-hell');
    const ah = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const cd = await login(b, 'schueler.c', 'schueler.cpass1', { colorScheme: 'dark' });
    seiten.push(ah, cd);
    await ah.goto(B + '/r/' + code);
    await ah.locator('[data-test="kopf"]').waitFor();
    pruef(await H.keinUeberlauf(ah), 'Handy: kein waagrechtes Scrollen (Runde)');
    await shot(ah, 'p192-runde-handy');
    await cd.goto(B + '/r/' + code);
    await cd.locator('[data-test="kopf"]').waitFor();
    await shot(cd, 'p192-runde-dunkel');
    await ah.close(); await cd.close();

    // Anna: alles richtig außer Frage 3
    for (let i = 0; i < 8; i++) await antworte(a, A, 1, i, { option: i === 2 ? 1 : 0 });
    pruef((await a.locator('[data-test="kopf-rueckmeldung"]').getAttribute('data-richtig')) === 'ja', 'Rückmeldung „Richtig“');
    pruef((await a.locator('.gl-warten-text').innerText()).includes('Warte auf die anderen'), 'Anna fertig: wartet auf die anderen');
    const zeileA = a.locator('[data-test="zwischenstand"] tr.ich');
    const za = await zeileA.innerText();
    pruef(za.includes('7 / 8 richtig') && za.includes('Ø') && za.includes('Niveau 1') && za.includes('21 Punkte'), `Zwischenstand: Richtig, Ø Zeit, Niveau, Punkte (${za.replace(/\s+/g, ' ')})`);
    pruef(sql(`select punkte from lernraum_antwort where user_id = '${A}' and schritt = 'kopf:1:0'`) === '3', 'Niveau 1: 3 Punkte je richtige Antwort');
    // Carla: exakt, frei richtig (KI), falsch (KI), dann exakt
    const cAntw = ['P192 frei richtig', 'Ich glaube, das ist richtig so', 'Das ist falsch', 'P192 frei richtig', 'p192 FREI richtig', 'P192 frei richtig', 'P192 frei richtig', 'P192 frei richtig'];
    for (let i = 0; i < 8; i++) {
      await antworte(c, C, 1, i, { text: cAntw[i] });
      if (i === 1) {
        const r = c.locator('[data-test="kopf-rueckmeldung"]');
        pruef((await r.getAttribute('data-richtig')) === 'ja' && (await r.innerText()).includes('P192 Du hast es inhaltlich getroffen'), 'freie Antwort: KI bewertet „richtig“ mit Rückmeldung');
      }
      if (i === 2) pruef(await warte(async () => (await c.locator('[data-test="kopf-rueckmeldung"]').getAttribute('data-richtig')) === 'nein', 8000), 'freie Antwort: KI bewertet „nicht ganz“, Lösung steht dabei');
    }
    pruef(sql(`select punkte from lernraum_antwort where user_id = '${C}' and schritt = 'kopf:1:0'`) === '12', 'Niveau 4: 12 Punkte je richtige Antwort');
    pruef(Number(sql(`select count(*) from ki_nutzung where user_id = '${C}' and zweck = 'lernraum_bewerten'`)) === 2, 'nur nicht exakte freie Antworten gehen an die KI (2×, auf Carlas Konto)');

    console.log('3 Nach der Runde');
    for (const p of [a, c]) await p.locator('[data-test="kopf"][data-phase="auswertung"]').waitFor({ timeout: 10000 });
    pruef((await a.locator('[data-test="kopf-ergebnis"]').innerText()).includes('Carla gewinnt'), 'Carla gewinnt (84 gegen 21 Punkte)');
    await a.locator('[data-test="fehler-durchgehen"]').click();
    const liste = a.locator('[data-test="durchgehen-liste"]');
    await liste.waitFor();
    const lt = await liste.textContent();
    pruef(lt.includes('P192 Teil 3') && lt.includes('Anna') && lt.includes('Carla') && lt.includes('Das ist falsch'), 'Fehler gemeinsam durchgehen: beide Antworten zu Teil 3 (auch Carlas freie Antwort)');
    pruef(!lt.includes('P192 Teil 1'), 'nur Fragen, bei denen jemand falsch lag');
    await shot(a, 'p192-auswertung');
    pruef(sql(`select string_agg(richtig || '/' || gesamt || ':' || gewonnen, ',' order by user_id) from lernraum_ergebnis where thema_id = '${THEMA}' and user_id in ('${A}', '${C}')`).split(',').sort().join(',') === '7/8:false,7/8:true', 'Ergebnisse gespeichert (für das nächste Start-Niveau)');
    pruef((await c.locator('[data-test="revanche"]').isDisabled()) && (await c.locator('[data-test="neue-runde"]').count()) === 0, 'Carla startet keine Runde (nur der Ersteller)');

    console.log('4 Revanche und Aufstieg');
    await a.locator('[data-test="revanche"]').click();
    for (const p of [a, c]) await p.locator('[data-test="kopf"][data-phase="runde"]').waitFor({ timeout: 10000 });
    pruef((await a.locator('[data-test="kopf-nr"]').innerText()).includes('Frage 1 von 1'), 'Revanche: eine Frage');
    pruef((await c.locator('.gl-spieler.ich .gl-frage').innerText()).includes('Frage 3 auf Niveau 4'), 'die schwerste Frage (Teil 3, dort lagen beide falsch)');
    await antworte(a, A, 2, 0, { option: 0 });
    await antworte(c, C, 2, 0, { text: 'P192 frei richtig' });
    await a.locator('[data-test="kopf"][data-phase="auswertung"]').waitFor({ timeout: 10000 });
    const erg = await a.locator('[data-test="kopf-ergebnis"]').innerText();
    pruef(erg.includes('Carla gewinnt') && erg.includes('Carla steigt ein Niveau auf'), 'zweiter Sieg: Carla steigt ein Niveau auf');
    pruef(sql(`select niveau || '/' || siege from lernraum_mitglied m join lernraum r on r.id = m.raum_id where r.code = '${code}' and m.user_id = '${C}'`) === '5/2', 'Carla: Niveau 5, 2 Siege');
    pruef(Number(sql(`select count(*) from lernraum_ergebnis where user_id in ('${A}', '${C}')`)) === 2, 'Revanche zählt nicht als eigenes Ergebnis');
    await a.locator('[data-test="neue-runde"]').click();
    await c.locator('[data-test="kopf"][data-phase="runde"]').waitFor({ timeout: 10000 });
    pruef(await warte(async () => (await c.locator('.gl-spieler.ich .gl-frage').innerText()).includes('Frage 1 auf Niveau 5')), 'neue Runde: Carla auf Niveau 5');
    pruef((await c.locator('[data-test="kopf-nr"]').innerText()).includes('Frage 1 von 8'), 'wieder 8 Fragen');

    console.log('5 Ersteller beendet die Runde');
    pruef((await c.locator('[data-test="kopf-beenden"]').count()) === 0, 'Carla kann die Runde nicht beenden');
    await a.locator('[data-test="kopf-beenden"]').click();
    await c.locator('[data-test="kopf"][data-phase="auswertung"]').waitFor({ timeout: 10000 });
    pruef((await c.locator('[data-test="kopf-ergebnis"]').innerText()).includes('Unentschieden'), 'beendet ohne Antworten: unentschieden');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 400) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    await H.abbruch('p192', seiten);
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
