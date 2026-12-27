// Lernhilfen: Schreibaufgabe mit KI-Korrektur, gestufte Tipps, Foto der Rechnung, Funktion mit Schiebereglern,
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
// Anpassen-Modus, typische Fehler, Probe-Schularbeit aus Fehlern, Texte für die Lehrkraft
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const THEMA = 'mathematik/lineare-funktionen';
const SLUG = 'p45-lernhilfen';
// Zahlen aus einer Angabe „Berechne 7 · 4“
const zahlen = (t) => (t.match(/-?\d+(?:,\d+)?/g) || []).map((x) => Number(x.replace(',', '.')));

const BLOECKE = [
  { id: 'auf1', typ: 'aufgaben', titel: 'P45 Aufgaben', aufgaben: [{ frage: 'Löse $2x+3=7$.', loesung: '$x=2$', tipps: ['P45 Tipp eins: Bring die 3 auf die andere Seite.', 'P45 Tipp zwei: Dann durch 2 teilen.'] }] },
  { id: 'rech1', typ: 'rechnen', titel: 'P45 Rechnen', aufgaben: [
    { frage: 'Berechne {a} · {b}', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 2, max: 9, schritt: 1 }], ergebnis: 'a*b', einheit: '', stellen: 0, loesung: '{a} · {b} = {=a*b}', tipps: ['P45 Rechentipp: {a} mal {b}'] },
    { frage: 'Berechne {a} · {b} zum Zweiten', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 2, max: 9, schritt: 1 }], ergebnis: 'a*b', einheit: '', stellen: 0, loesung: '' },
  ] },
  { id: 'fun1', typ: 'funktion', titel: 'P45 Gerade', text: 'Verschiebe k.', terme: [{ term: 'k*x+d', name: 'f' }], regler: [{ name: 'k', min: -5, max: 5, schritt: 0.5, start: 1 }, { name: 'd', min: -5, max: 5, schritt: 1, start: 0 }], xMin: -10, xMax: 10, yMin: -10, yMax: 10 },
  { id: 'sch1', typ: 'schreiben', titel: 'P45 Correo', auftrag: 'Escribe un correo sobre ti.', sprache: 'Spanisch', minWoerter: 15, maxWoerter: 60, kriterien: ['Aufgabenerfüllung', 'Aufbau und Textstruktur', 'Wortschatz', 'Grammatik und Rechtschreibung'] },
];

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const A = sql(`select id from "user" where username='schueler.a'`);
  sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version=excluded.version`);
  sql(`delete from stoff_seite where slug='${SLUG}'`);
  const seite = sql(`insert into stoff_seite (thema_id, slug, titel, bloecke, sichtbar) values ('${THEMA}', '${SLUG}', 'P45 Lernhilfen', '${JSON.stringify(BLOECKE).replace(/'/g, "''")}', true) returning id`).split('\n')[0];
  const Q = `seite:${seite}`;
  const vorKosten = sql(`select coalesce(max(id),0) from ki_nutzung`);
  const vorFragen = Number(sql(`select count(*) from tutor_frage where user_id='${A}'`));
  sql(`delete from fehlerheft where user_id='${A}'; delete from uebungsset where user_id='${A}' and fokus is not null`);
  for (const f of ['mock-foto.json', 'mock-schreiben.json', 'mock-fehlerset.json']) try { fs.unlinkSync(__dirname + '/' + f); } catch {}
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Gestufte Tipps und Selbsteinschätzung');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(`${B}/${THEMA}/${SLUG}`);
    // Erst klicken, wenn die Seite fertig geladen ist (sonst geht der Klick vor dem Hydrieren ins Leere)
    await s.waitForLoadState('networkidle').catch(() => {});
    const auf = s.locator('.bk-aufgaben');
    await auf.getByRole('button', { name: /Tipp \(1\/2\)/ }).click();
    await auf.locator('.bk-tipp').first().waitFor({ timeout: 5000 }).catch(() => {});
    pruef((await auf.locator('.bk-tipp').count()) === 1 && (await auf.innerText()).includes('P45 Tipp eins'), 'Tipp 1 aufgedeckt');
    await auf.getByRole('button', { name: /Noch ein Tipp \(2\/2\)/ }).click();
    pruef((await auf.locator('.bk-tipp').count()) === 2 && (await auf.getByRole('button', { name: /Tipp/ }).count()) === 0, 'Tipp 2, dann keine weiteren');
    await auf.locator('summary', { hasText: 'Lösung anzeigen' }).click();
    await auf.getByRole('button', { name: '✗ Noch nicht' }).click();
    await s.waitForTimeout(1200);
    const fa = sql(`select deine||'|'||tipps from fehlerheft where user_id='${A}' and schluessel='${Q}:auf1:0'`);
    pruef(fa === 'falsch (selbst eingeschätzt)|2', `Selbsteinschätzung „noch nicht“ mit 2 Tipps im Fehlerheft (${fa})`);

    console.log('2 Rechnen: Tipps mit Zahlen, typische Fehler');
    const re = s.locator('.bk-rechnen');
    const angabe1 = await re.locator('ol > li').nth(0).locator('.md, p').first().innerText();
    const [a1, b1] = zahlen(angabe1);
    await re.locator('ol > li').nth(0).getByRole('button', { name: /Tipp/ }).click();
    pruef((await re.locator('.bk-tipp').first().innerText()).includes(`P45 Rechentipp: ${a1} mal ${b1}`), 'Tipp mit eingesetzten Zahlen');
    const angabe2 = await re.locator('ol > li').nth(1).locator('.md, p').first().innerText();
    const [a2, b2] = zahlen(angabe2);
    await re.locator('input.bk-zahl').nth(0).fill(String(-a1 * b1));
    await re.locator('input.bk-zahl').nth(1).fill(String(a2 * b2 * 10));
    await re.getByRole('button', { name: 'Prüfen', exact: true }).click();
    await s.waitForTimeout(1200);
    const arten = sql(`select string_agg(fehlerart||':'||tipps, ',' order by schluessel) from fehlerheft where user_id='${A}' and schluessel like '${Q}:rech1:%'`);
    pruef(arten === 'vorzeichen:1,komma:0', `Fehlerart erkannt: Vorzeichen (mit 1 Tipp) und Komma (${arten})`);

    console.log('3 Anpassen-Modus');
    await re.getByRole('button', { name: 'Nochmal' }).click();
    await re.getByRole('button', { name: '🎯 Anpassen' }).click();
    const an = s.locator('.bk-anpassen');
    pruef(await an.isVisible() && (await an.locator('.bk-stufe').getAttribute('aria-label')) === 'Stufe 1 von 3', 'Anpassen startet auf Stufe 1');
    const loesen = async (richtig) => {
      const t = await an.locator('.md, p').first().innerText();
      const [x, y] = zahlen(t);
      await an.locator('input.bk-zahl').fill(String(richtig ? x * y : x * y + 1));
      await an.getByRole('button', { name: 'Prüfen', exact: true }).click();
      await s.waitForTimeout(250);
      const txt = await an.locator('.bk-erklaerung').innerText();
      await an.getByRole('button', { name: 'Nächste Aufgabe' }).click();
      return { x, y, txt };
    };
    const r1 = await loesen(true);
    pruef(r1.x <= 4 && r1.y <= 4, `Stufe 1: kleine Zahlen (${r1.x} · ${r1.y})`);
    const r2 = await loesen(true);
    pruef(r2.txt.includes('Stufe 2') && (await an.locator('.bk-stufe').getAttribute('aria-label')) === 'Stufe 2 von 3', 'zwei richtig → Stufe 2');
    const r3 = await loesen(false);
    pruef(r3.txt.includes('Zurück auf Stufe 1') && (await an.locator('.bk-stufe').getAttribute('aria-label')) === 'Stufe 1 von 3', 'falsch → zurück auf Stufe 1');
    pruef((await an.innerText()).includes('2 von 3 richtig'), 'Zähler 2 von 3');
    await an.getByRole('button', { name: 'Zurück zu allen Aufgaben' }).click();
    // Varianten aus dem Anpassen-Modus: eigener Eintrag, der Eintrag der Aufgabe selbst bleibt (Meldungen kommen gesammelt)
    let variante = '';
    for (let i = 0; i < 20 && !variante; i++) { variante = sql(`select fehlerart from fehlerheft where user_id='${A}' and schluessel='${Q}:rech1:0:anpassen'`); if (!variante) await s.waitForTimeout(250); }
    pruef(variante !== '' && sql(`select fehlerart from fehlerheft where user_id='${A}' and schluessel='${Q}:rech1:0'`) === 'vorzeichen', `falsche Variante: eigener Eintrag (${variante}), Aufgabe selbst unverändert`);

    console.log('4 Foto der Rechnung');
    const vorFoto = Number(sql(`select count(*) from tutor_frage where user_id='${A}'`));
    const foto = re.locator('ol > li').nth(0).locator('.bk-foto');
    pruef((await foto.getByRole('button', { name: '📷 Meine Rechnung prüfen' }).count()) === 1, 'Knopf „📷 Meine Rechnung prüfen“');
    await foto.locator('input[type=file]').setInputFiles(__dirname + '/heft.png');
    await foto.locator('.bk-foto-ergebnis').waitFor({ timeout: 15000 });
    const ft = await foto.locator('.bk-foto-ergebnis').innerText();
    pruef(ft.includes('Da steckt ein Fehler') && ft.includes('P45 Schau dir das Minus') && ft.includes('P45 in der 2. Zeile'), 'Hinweis der KI mit Stelle');
    const mf = JSON.parse(fs.readFileSync(__dirname + '/mock-foto.json', 'utf8'));
    pruef(mf.typen.includes('image') && mf.texte.includes('nur_fuer_dich') && mf.texte.includes('Verrate NIE'), 'an die KI: Foto, Angabe, Lösung nur für die KI, Regel „keine Lösung“');
    const nRech = await re.locator('ol > li').nth(0).locator('.md, p').first().innerText();
    const [fa1, fb1] = zahlen(nRech);
    pruef(mf.texte.includes(`Berechne ${fa1} · ${fb1}`) && mf.texte.includes(`Ergebnis: ${fa1 * fb1}`), 'dieselben Zahlen wie auf dem Bildschirm, Ergebnis am Server berechnet');
    pruef(Number(sql(`select count(*) from tutor_frage where user_id='${A}'`)) === vorFoto + 1, 'zählt als 1 Tutor-Frage');
    // wird nach der Rückmeldung gespeichert – darauf warten (auf langsamen Rechnern kommt es etwas später)
    let imHeft = '';
    for (let i = 0; i < 20 && imHeft !== 'vorzeichen|📷 P45'; i++) { imHeft = sql(`select fehlerart||'|'||left(deine,6) from fehlerheft where user_id='${A}' and schluessel='${Q}:rech1:0'`); if (imHeft !== 'vorzeichen|📷 P45') await s.waitForTimeout(500); }
    pruef(imHeft === 'vorzeichen|📷 P45', 'Fehler aus dem Foto im Fehlerheft (Vorzeichen)');
    if (imHeft !== 'vorzeichen|📷 P45') console.log('    Fehlerheft:', sql(`select schluessel||' | '||coalesce(fehlerart,'-')||' | '||left(deine,30)||' | '||aktualisiert_am from fehlerheft where user_id='${A}' order by aktualisiert_am`).replace(/\n/g, '\n      '), '\n    Ergebnis:', ft.slice(0, 200));

    console.log('5 Funktion mit Schiebereglern');
    const fu = s.locator('.bk-funktion');
    const pfad1 = await fu.locator('svg path').getAttribute('d');
    pruef(pfad1 && pfad1.startsWith('M') && (await fu.locator('.bk-terme').innerText()).includes('f(x) = 1·x+0'), 'Graph gezeichnet, Term mit Startwerten');
    await fu.locator('input[type=range]').first().evaluate((el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, '2.5'); el.dispatchEvent(new Event('input', { bubbles: true })); });
    await s.waitForTimeout(200);
    const pfad2 = await fu.locator('svg path').getAttribute('d');
    pruef(pfad2 !== pfad1 && (await fu.innerText()).includes('k = 2,5') && (await fu.locator('.bk-terme').innerText()).includes('2,5·x'), 'Schieberegler k = 2,5 verändert Graph und Term');

    console.log('6 Schreibaufgabe mit KI-Korrektur');
    const sc = s.locator('.bk-schreiben');
    pruef((await sc.innerText()).includes('Deine Lehrkraft sieht deinen Text'), 'Hinweis: Lehrkraft sieht den Text');
    await sc.locator('textarea').fill('Hola amigo. yo soy 15 años y mi casa esta en Viena. Me gusta jugar al fútbol con mis amigos.');
    pruef((await sc.innerText()).includes('20 Wörter'), 'Wörter werden gezählt');
    await sc.getByRole('button', { name: 'Korrigieren lassen' }).click();
    await sc.locator('.bk-korrektur').waitFor({ timeout: 15000 });
    const kt = await sc.locator('.bk-korrektur').innerText();
    pruef(kt.includes('8 von 12 Punkten') && kt.includes('Wortschatz') && kt.includes('P45 Du schreibst schon flüssig'), 'Punkte je Kriterium und Gesamteindruck');
    pruef((await sc.locator('.bk-fehlerliste li').count()) === 2 && (await sc.locator('.bk-falsch').first().innerText()) === 'yo soy 15 años', 'Fehlerliste mit Korrektur');
    const ms = JSON.parse(fs.readFileSync(__dirname + '/mock-schreiben.json', 'utf8')).texte;
    pruef(ms.includes('Sprache: Spanisch') && ms.includes('Kriterien: Aufgabenerfüllung | Aufbau und Textstruktur') && ms.includes('<text>'), 'an die KI: Auftrag, Sprache, Kriterien, Text markiert');
    pruef(sql(`select punkte||'/'||max_punkte from schreibversuch where user_id='${A}' and seite_id=${seite}`) === '8/12', 'Text mit Korrektur gespeichert');
    pruef(sql(`select string_agg(fehlerart, ',' order by fehlerart) from fehlerheft where user_id='${A}' and schluessel like '${Q}:sch1:t:%'`) === 'akzente,grammatik', 'Fehler aus dem Text im Fehlerheft (Grammatik, Akzente)');
    fehler.push(...s.__fehler);

    console.log('7 Fehlerheft: typische Fehler, gezielt üben, Probe-Schularbeit');
    await s.goto(`${B}/uebungen/fehlerheft`);
    const ty = s.locator('#typisch');
    pruef((await ty.innerText()).includes('Vorzeichen') && (await ty.innerText()).includes('Minus vor einer Klammer'), '„Deine typischen Fehler“ mit Vorzeichen und Tipp');
    pruef((await s.locator('.abzeichen.gold', { hasText: '2 Tipps' }).count()) === 1, 'Eintrag zeigt „2 Tipps“');
    await ty.getByRole('button', { name: 'Gezielt üben: Vorzeichen' }).click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 10000 });
    const setId = Number(/uebungen\/(\d+)/.exec(s.url())[1]);
    let st = '';
    for (let i = 0; i < 30 && st !== 'fertig'; i++) { await s.waitForTimeout(500); st = sql(`select status from uebungsset where id=${setId}`); }
    pruef(st === 'fertig' && sql(`select fokus from uebungsset where id=${setId}`) === 'fehlerart:vorzeichen', 'Set „Gezielt üben: Vorzeichen“ gebaut');
    const mfs = JSON.parse(fs.readFileSync(__dirname + '/mock-fehlerset.json', 'utf8')).texte;
    pruef(mfs.includes('<meine_fehler>') && mfs.includes('art="Vorzeichen"') && mfs.includes('Übe gezielt den typischen Fehler „Vorzeichen“'), 'an die KI: meine Fehler (nur Vorzeichen) und Auftrag');
    pruef(!mfs.includes('yo soy 15'), 'andere Fehlerarten sind nicht dabei');
    await s.reload();
    pruef(/P45 Falle/i.test(await s.locator('main').innerText()) && (await s.locator('h1').innerText()) === 'Gezielt üben: Vorzeichen', 'Set mit Achtung-Kasten und Titel');
    await s.goto(`${B}/uebungen/fehlerheft`);
    await s.locator('#probe').getByRole('button', { name: 'Probe-Schularbeit bauen' }).click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 10000 });
    const probeId = Number(/uebungen\/(\d+)/.exec(s.url())[1]);
    st = '';
    for (let i = 0; i < 30 && st !== 'fertig'; i++) { await s.waitForTimeout(500); st = sql(`select status from uebungsset where id=${probeId}`); }
    await s.reload();
    pruef(st === 'fertig' && sql(`select fokus||'|'||fach||'|'||schwierigkeit from uebungsset where id=${probeId}`) === 'fehler|mathematik|schwer', 'Probe-Schularbeit (Mathematik, schwer) gebaut');
    pruef((await s.locator('main').innerText()).includes('Deine Probe-Schularbeit aus dem Fehlerheft') && (await s.getByRole('button', { name: 'Prüfungsmodus starten' }).count()) === 1, 'Hinweis und Prüfungsmodus');
    fehler.push(...s.__fehler);

    console.log('8 Lehrkraft: Editor und Texte');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    // networkidle: erst tippen, wenn das Skript der Seite da ist, sonst prüft der Editor den Term nicht
    await l.goto(`${B}/unterricht/stoff/seite/${seite}`, { waitUntil: 'networkidle' });
    const ed = await l.locator('main').innerText();
    pruef((await l.locator('input[aria-label="Tipp 1"]').count()) >= 2, 'Editor: Tipp-Felder bei Aufgaben und Rechnen');
    pruef((await l.locator('input[aria-label="Term 1"]').inputValue()) === 'k*x+d' && (await l.locator('input[aria-label="Kriterium 1"]').inputValue()) === 'Aufgabenerfüllung', 'Editor: Funktion und Schreibaufgabe');
    pruef(ed.includes('Schreibaufgabe (KI-Korrektur)') && ed.includes('Funktion mit Schiebereglern'), 'neue Bausteine wählbar');
    await l.locator('input[aria-label="Term 1"]').fill('k*x+');
    const termFehler = await l.locator('main').getByText('Term „k*x+“', { exact: false }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
    pruef(termFehler, 'kaputter Term: Fehlermeldung');
    await l.goto(`${B}/unterricht`);
    await l.getByRole('link', { name: 'Texte' }).click();
    await l.waitForURL(B + '/unterricht/texte');
    const tx = l.locator('main');
    pruef((await tx.innerText()).includes('P45 Lernhilfen') && (await tx.innerText()).includes('Anna Albrecht') && (await tx.innerText()).includes('8/12 Punkte'), 'Texte: Seite, Schülerin, Punkte');
    await tx.locator('summary', { hasText: 'Anna Albrecht' }).click();
    pruef((await tx.innerText()).includes('yo soy 15 años y mi casa esta') && (await tx.locator('.bk-korrektur').count()) === 1, 'Text und Korrektur aufklappbar');
    const l2 = await login(b, 'lehrer.b', 'lehrer.bpass1').catch(() => null);
    if (l2) {
      await l2.goto(`${B}/unterricht/texte`);
      pruef(!(await l2.locator('main').innerText()).includes('Anna Albrecht'), 'andere Lehrkraft sieht die Texte nicht');
      await l2.context().close();
    }
    pruef(sql(`select count(*) from tutor_frage where user_id='${A}'`) === String(vorFragen + 2), 'insgesamt 2 Tutor-Fragen (Foto, Text)');
    fehler.push(...l.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from schreibversuch where seite_id=${seite}; delete from fehlerheft where user_id='${A}'; delete from uebungsset where user_id='${A}' and fokus is not null; delete from stoff_seite where id=${seite}`);
    sql(`delete from tutor_frage where user_id='${A}' and erstellt_am > now() - interval '10 minutes'`);
    sql(`delete from ki_nutzung where id > ${vorKosten}`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
