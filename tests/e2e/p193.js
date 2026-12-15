// „Gemeinsam lernen“ – Fehler finden (lib/lernraum-spiel.ts, app/r/[code]/FehlerFinden.tsx)
//   KI-Text von tests/e2e/mock.js (6 Sätze, Fehler in Satz 3 „Zahl“ und Satz 5 „Vertauscht“), Prüfung „Fehlertext prüfen“
// 1 Text mit 2 versteckten Fehlern: Sätze antippen, Begründung wählen (Vertauscht / Falscher Ort/Zeit / Falsche Zahl /
//   Gilt nur teilweise), höchstens so viele Markierungen wie Fehler
// 2 Abgeben: gefunden +3, Begründung richtig +2; Auflösung mit „Richtig:“ und „Dieser Satz stimmt“
// 3 „Jetzt du“: Lernseite wählen → KI baut 2 Fehler ein, zweiter Blick prüft, ob sie eindeutig sind → die anderen lösen;
//   eigener Fehler bleibt unentdeckt +3; den eigenen Text löst man nicht selbst
// 4 ohne KI-Erlaubnis: lösen ja, bauen nein
// Screenshots hell, dunkel, Handy
const { chromium } = require('playwright');
const fs = require('fs');
const H = require('./lernraum-hilfe');
const { B, sql, shot, login, warte, stufe, uid } = H;
const { pruef, stand } = H.test(193);
const MOCK = __dirname + '/mock-lernraum.json';

(async () => {
  H.aufraeumen();
  try { fs.unlinkSync(MOCK); } catch {}
  const vorher = H.stufeVorher();
  const A = uid('schueler.a'), C = uid('schueler.c');
  const b = await chromium.launch();
  const seiten = [];
  const punkte = (u, code) => Number(sql(`select m.punkte from lernraum_mitglied m join lernraum r on r.id = m.raum_id where r.code = '${code}' and m.user_id = '${u}'`));
  async function markiere(p, satz, art) {
    const t = p.locator('[data-test="fehlertext"]');
    await t.locator(`.gl-satz[data-satz="${satz}"]`).click();
    await t.locator(`.gl-gruende [data-art="${art}"]`).click();
  }
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    seiten.push(a, c);
    const code = await H.raumStarten(a, 'fehler');
    await H.inhaltFertig(a);
    await H.hereinholen(a, c, code, 'Carla');
    await H.losgehen(a, [c], '[data-test="fehlertext"]');

    console.log('1 Markieren');
    const t = c.locator('[data-test="fehlertext"]');
    pruef((await t.locator('h2').innerText()).includes('Finde die 2 Fehler'), '„Finde die 2 Fehler“');
    pruef((await t.locator('.gl-satz').count()) === 6, '6 Sätze zum Antippen');
    pruef((await t.innerText()).includes('P193 Zellteilung'), 'Quelle des Texts');
    await t.locator('.gl-satz[data-satz="2"]').click();
    const gruende = await t.locator('.gl-gruende [data-art]').allInnerTexts();
    pruef(gruende.join('|') === 'Vertauscht|Falscher Ort/Zeit|Falsche Zahl|Gilt nur teilweise', `vier Begründungen (${gruende.join(', ')})`);
    pruef(await t.locator('[data-test="fehler-abgeben"]').isDisabled(), 'ohne Begründung: Abgeben aus');
    await shot(c, 'p193-markieren');
    await t.locator('.gl-gruende [data-art="zahl"]').click();
    await markiere(c, 4, 'ort_zeit');
    await t.locator('.gl-satz[data-satz="0"]').click();
    pruef((await t.locator('.gl-satz.an').count()) === 2, 'höchstens 2 Markierungen (so viele wie Fehler)');
    pruef((await c.locator('[data-test="markiert-zahl"]').innerText()).includes('2 von 2'), '„2 von 2 markiert“');
    const ch = await login(b, 'schueler.c', 'schueler.cpass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(ch);
    await ch.goto(B + '/r/' + code);
    await ch.locator('[data-test="fehlertext"]').waitFor();
    await ch.locator('.gl-satz[data-satz="2"]').click();
    pruef(await H.keinUeberlauf(ch), 'Handy: kein waagrechtes Scrollen');
    await shot(ch, 'p193-handy');
    await ch.close();

    console.log('2 Abgeben und Auflösung');
    await t.locator('[data-test="fehler-abgeben"]').click();
    const erg = c.locator('[data-test="fehler-ergebnis"]');
    await erg.waitFor({ timeout: 10000 });
    pruef((await erg.innerText()).includes('Fehler 2 von 2 gefunden'), 'Carla: beide Fehler gefunden');
    pruef(punkte(C, code) === 8, `Carla: 3 + 2 (Zahl, richtig begründet) + 3 (falsche Begründung) = ${punkte(C, code)}`);
    pruef((await erg.locator('.gl-satz-ergebnis[data-gefunden="ja"]').count()) === 2, 'beide Fehler als gefunden markiert');
    pruef((await erg.innerText()).replace(/\s+/g, ' ').includes('Richtig: P193 Erst verdoppelt sich die DNA'), 'Auflösung mit „Richtig:“');
    await markiere(a, 0, 'vertauscht');
    await markiere(a, 2, 'zahl');
    await a.locator('[data-test="fehler-abgeben"]').click();
    await a.locator('[data-test="fehler-ergebnis"]').waitFor({ timeout: 10000 });
    const ea = await a.locator('[data-test="fehler-ergebnis"]').innerText();
    pruef(ea.includes('Fehler 1 von 2 gefunden') && ea.includes('Dieser Satz stimmt'), 'Anna: 1 von 2, ein richtiger Satz als „stimmt“ erklärt');
    pruef(punkte(A, code) === 5, 'Anna: 5 Punkte');
    pruef((await a.locator('[data-test="wertung"]').innerText()).match(/\+3[\s\S]*\+2[\s\S]*\+3/) !== null, 'Wertung +3 / +2 / +3');
    await shot(a, 'p193-aufloesung');

    console.log('3 Jetzt du');
    const jd = c.locator('[data-test="jetzt-du"]');
    const optionen = await jd.locator('[data-test="jetzt-du-seite"] option').evaluateAll((o) => o.map((x) => [x.value, x.textContent]));
    pruef(optionen.length >= 2, `Lernseiten zur Wahl (${optionen.length - 1})`);
    const [seite, seiteTitel] = optionen[1];
    await jd.locator('[data-test="jetzt-du-seite"]').selectOption(seite);
    await jd.locator('[data-test="jetzt-du-bauen"]').click();
    await jd.locator('[data-test="eigener-text"]').waitFor({ timeout: 30000 });
    pruef((await jd.locator('[data-test="eigener-text"]').innerText()).includes(seiteTitel.trim()), `eigener Fehlertext aus „${seiteTitel.trim()}“`);
    const prompts = JSON.parse(fs.readFileSync(MOCK, 'utf8'));
    const bau = prompts.filter((x) => x.art === 'Fehlertext').at(-1);
    const pr = prompts.filter((x) => x.art === 'Fehlertext prüfen').at(-1);
    pruef(bau && bau.texte.includes('Quelle ist die Lernseite') && bau.texte.includes(seiteTitel.trim()), 'Prompt: Text der gewählten Lernseite');
    pruef(pr && /<text>\n0: /.test(pr.texte) && !pr.texte.includes('"fehler"'), 'zweiter Blick: nummerierter Text ohne Lösung');
    pruef(Number(sql(`select count(*) from ki_nutzung where user_id = '${C}' and zweck like 'lernraum_fehler%'`)) === 2, 'Kosten auf Carlas Konto (bauen + prüfen)');
    pruef((await c.locator('[data-test="alle-geloest"]').count()) === 1, 'Carla löst ihren eigenen Text nicht selbst');
    await shot(c, 'p193-jetzt-du');
    const neuText = a.locator('[data-test="fehlertext"]');
    pruef(await warte(async () => (await neuText.innerText()).includes('Carla hat dir einen Text vorbereitet'), 10000), 'Anna bekommt Carlas Text');
    await markiere(a, 2, 'zahl');
    await a.locator('[data-test="fehler-abgeben"]').click();
    pruef(await warte(async () => punkte(C, code) === 11), 'ein Fehler blieb unentdeckt: Carla +3');
    pruef(punkte(A, code) === 10, 'Anna: +5 für den gefundenen Fehler');
    pruef(await warte(async () => (await jd.locator('[data-test="eigener-text"]').innerText()).includes('1 Fehler noch unentdeckt'), 10000), 'Carla sieht: 1× gelöst, 1 Fehler unentdeckt');
    const cd = await login(b, 'schueler.c', 'schueler.cpass1', { colorScheme: 'dark' });
    seiten.push(cd);
    await cd.goto(B + '/r/' + code);
    await cd.locator('[data-test="wertung"]').waitFor();
    await shot(cd, 'p193-dunkel');
    await cd.close();

    console.log('4 ohne KI-Erlaubnis');
    sql(`update lernraum_mitglied set ki = false where user_id = '${A}' and raum_id = (select id from lernraum where code = '${code}')`);
    sql(`update lernraum set version = version + 1 where code = '${code}'`);
    await a.reload();
    await a.locator('[data-test="jetzt-du"]').waitFor();
    pruef((await a.locator('[data-test="jetzt-du-bauen"]').count()) === 0 && (await a.locator('[data-test="jetzt-du"]').innerText()).includes('Ohne KI-Erlaubnis'), 'ohne KI: kein Fehlertext bauen, Hinweis');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 400) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    await H.abbruch('p193', seiten);
    pruef(false, 'Abbruch');
  } finally {
    H.aufraeumen();
    try { fs.unlinkSync(MOCK); } catch {}
    H.stufeZurueck(vorher);
    await b.close();
  }
  const { ok, fail } = stand();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
