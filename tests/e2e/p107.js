// Etappe 12 · Mathe interaktiv (Schalter „mathe_interaktiv“, components/bloecke/Mathe.tsx, lib/mathe.ts):
// Gruppen-Lernstoff per SQL (Fach mathematik) mit den vier neuen Bausteinen, zwei eigene Personen:
//   p107.t (Tester), p107.n (kein Tester)
// 1 Rechenweg: Schritte einzeln aufdecken (mit Begründung); „Selbst probieren“: falsches Zwischenergebnis → Hinweis,
//   richtiges (anders geschrieben: „6 = 3x“ statt „3x = 6“) → Schritt aufgedeckt mit Haken
// 2 Variante: Lösung passt zu den Zahlen, richtig/falsch geprüft; „Neue Zahlen“ ändert die Werte, Lösung stimmt wieder
// 3 Graph: Regler per Tastatur → Term und SVG-Kurve ändern sich
// 4 Waage: „nur links“ wird erklärt (Waage kippt), dann auf beiden Seiten −4 und ÷3 bis x = 2
// 5 Ohne Schalter (p107.n): dieselben Bausteine als Text (Aufgabe + Lösung), kein Fehler
// Am Ende: Personen, Gruppe, Thema, Seite weg; Schalter-Stufe wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 10000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

const K = 'mathe_interaktiv';
const PW = 'schueler.apass1'; // Passwort-Hash von schueler.a wird kopiert (Grunddaten nur gelesen)
const PERSONEN = [['p107.t', true], ['p107.n', false]];
const THEMA = 'mathematik/p107-gruppe';
const SEITE = `/${THEMA}/p107-mathe`;
const uid = (n) => sql(`select id from "user" where username = '${n}'`);
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);

const BL = [
  { id: 'p107-u', typ: 'ueberschrift', text: 'P107 Mathe' },
  {
    id: 'p107-rw', typ: 'rechenweg', titel: 'P107 Rechenweg', aufgabe: 'Löse $3x + 4 = 10$.',
    schritte: [
      { rechnung: '$3x = 6$', warum: 'P107-W1 Auf beiden Seiten −4.', ergebnis: '3x = 6' },
      { rechnung: '$x = 2$', warum: 'P107-W2 Beide Seiten durch 3.', ergebnis: 'x = 2' },
    ],
  },
  {
    id: 'p107-va', typ: 'variante', titel: 'P107 Variante', aufgabe: 'Berechne {a} · {b} + {c}.',
    variablen: [{ name: 'a', min: 2, max: 30, schritt: 1 }, { name: 'b', min: 2, max: 30, schritt: 1 }, { name: 'c', min: 1, max: 99, schritt: 1 }],
    ergebnisse: [{ name: 'E', formel: 'a*b+c' }], einheit: '', stellen: 0, ganzzahlig: true,
    schritte: [{ rechnung: '{a} · {b} = {=a*b}', warum: 'Punkt vor Strich.' }, { rechnung: '{=a*b} + {c} = {=a*b+c}', warum: '' }],
  },
  { id: 'p107-gr', typ: 'graph', titel: 'P107 Graph', text: 'Verändere k.', art: 'linear', k: 1, d: 0, a: 1, b: 0, c: 0, xMin: -10, xMax: 10, yMin: -10, yMax: 10 },
  { id: 'p107-wa', typ: 'waage', titel: 'P107 Waage', text: '', links: '3x + 4', rechts: '10' },
];

function aufraeumen() {
  sql(`delete from seitenaufruf where thema_id like '%/p107-%';
    delete from seiten_ansicht where seite_id in (select id from stoff_seite where slug like 'p107-%');
    delete from stoff_seite where slug like 'p107-%';
    delete from thema_info where thema_id = '${THEMA}';
    delete from stoff_thema where fach = 'mathematik' and slug = 'p107-gruppe';
    delete from klasse where name = 'p107-Lerngruppe';
    delete from "user" where username like 'p107.%';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Stufe des Schalters über die Admin-Seite setzen (leert auch den Zwischenspeicher am Server) */
async function stufe(admin, wert) {
  await admin.goto(B + '/admin/tester');
  const sel = admin.locator(`select[name="stufe-${K}"]`);
  if ((await sel.inputValue()) === wert) {
    await sel.selectOption(wert === 'alle' ? 'tester' : 'alle');
    await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
    await admin.goto(B + '/admin/tester');
  }
  await admin.locator(`select[name="stufe-${K}"]`).selectOption(wert);
  await admin.locator(`tr[data-schalter="${K}"] .meldung.ok`).waitFor({ timeout: 10000 });
  await admin.waitForTimeout(300);
}

/** Zahlen der Variante aus dem angezeigten Text */
async function varianteLesen(p) {
  const t = await p.locator('[data-mathe="variante"] .mathe-aufgabe').innerText();
  const m = /Berechne (\d+) · (\d+) \+ (\d+)/.exec(t);
  return m ? { text: t, a: +m[1], b: +m[2], c: +m[3], e: +m[1] * +m[2] + +m[3] } : null;
}

(async () => {
  aufraeumen();
  for (const [n, tester] of PERSONEN) {
    const id = n.replace('.', '_');
    sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, haupt_schule_id, tester, mind14, tour_gesehen_am, hinweise_gesehen)
      select '${id}-id', '${n}', '${n}@example.org', true, '${n}', '${n}', 'mitglied', 'P107', '${n.split('.')[1]}', haupt_schule_id, ${tester}, true, now(), '["*"]'::jsonb from "user" where username = 'schueler.a'`);
    sql(`insert into account (id, account_id, provider_id, user_id, password) select '${id}-acc', '${id}-id', 'credential', '${id}-id', password from account where provider_id = 'credential' and user_id = (select id from "user" where username = 'schueler.a')`);
  }
  const T = uid('p107.t'), N = uid('p107.n');
  const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p107-Lerngruppe', '2026/27', 'P107-MATH', 'gruppe', '${T}') returning id`).split('\n')[0]);
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${T}', 'gruppen_admin'), (${G}, '${N}', 'schueler')`);
  sql(`insert into stoff_thema (fach, slug, titel, datum, beschreibung, sichtbar, erstellt_von) values ('mathematik', 'p107-gruppe', 'P107 Gruppenstoff', '2026-12-01', '', true, '${T}')`);
  sql(`insert into thema_info (thema_id, besitzer_id, klasse_id, ki) values ('${THEMA}', '${T}', ${G}, false)`);
  // Start-Ansicht „kapitel“ (falls lernseiten_ansichten an ist): alles im Lesefluss
  sql(`insert into stoff_seite (thema_id, slug, titel, beschreibung, ordner, bloecke, sichtbar, reihenfolge, erstellt_von, aktualisiert_von, ansicht_vorschlag)
    values ('${THEMA}', 'p107-mathe', 'P107 Mathe', '', '', '${JSON.stringify(BL).replace(/'/g, "''")}'::jsonb, true, 10, '${T}', '${T}', 'kapitel')`);

  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'tester');

    const t = await login(b, 'p107.t', PW);
    seiten.push(t);
    await t.goto(B + SEITE);
    await t.waitForSelector('[data-mathe="rechenweg"]', { timeout: 15000 });
    pruef((await t.locator('section[data-mathe]:not([data-mathe="text"])').count()) === 4, 'vier interaktive Mathe-Bausteine');

    console.log('1 Rechenweg');
    const rw = t.locator('[data-mathe="rechenweg"]');
    pruef((await rw.locator('.mathe-schritte > li').count()) === 0, 'am Anfang kein Schritt sichtbar');
    await rw.getByRole('button', { name: /Nächster Schritt \(1 von 2\)/ }).click();
    pruef((await rw.locator('.mathe-schritte > li').count()) === 1, 'Schritt 1 aufgedeckt');
    pruef((await rw.locator('.mathe-warum').first().innerText()).includes('P107-W1'), 'mit Begründung („Warum?“)');
    await rw.getByRole('button', { name: /Nächster Schritt \(2 von 2\)/ }).click();
    pruef((await rw.locator('.mathe-schritte > li').count()) === 2 && (await rw.innerText()).includes('Alle Schritte aufgedeckt'), 'beide Schritte aufgedeckt');
    await rw.getByRole('button', { name: 'Selbst probieren' }).click();
    pruef((await rw.getByRole('button', { name: 'Selbst probieren' }).getAttribute('aria-pressed')) === 'true', 'Modus „Selbst probieren“ gedrückt');
    pruef((await rw.locator('.mathe-schritte > li').count()) === 0, 'Selbst probieren beginnt von vorn');
    const feld = rw.getByLabel(/Schritt 1: Was kommt heraus/);
    await feld.fill('3x = 5');
    await rw.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await rw.locator('.meldung.fehler').count()) === 1), 'falsches Zwischenergebnis: Hinweis');
    pruef((await rw.locator('.meldung.fehler').innerText()).includes('P107-W1'), 'Hinweis nennt die Begründung');
    pruef((await rw.locator('.mathe-schritte > li').count()) === 0, 'Schritt bleibt verdeckt');
    await feld.fill('6 = 3x');
    await feld.press('Enter');
    pruef(await warte(async () => (await rw.locator('.mathe-schritte > li.selbst').count()) === 1), 'richtig (anders geschrieben: 6 = 3x) → Schritt aufgedeckt mit Haken');
    pruef((await rw.locator('.meldung.ok').count()) === 1, 'Meldung „Richtig“');
    await rw.getByLabel(/Schritt 2: Was kommt heraus/).fill('2');
    await rw.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await rw.innerText()).includes('2 von 2 Schritten selbst gerechnet')), '„x = 2“ als „2“ getippt: fertig, 2 von 2 selbst gerechnet');

    console.log('2 Variante');
    const va = t.locator('[data-mathe="variante"]');
    const v1 = await varianteLesen(t);
    pruef(v1 !== null, 'Aufgabe mit Zahlen: ' + (v1 && v1.text));
    pruef(Number(await va.locator('.mathe-loesung').getAttribute('data-loesung')) === v1.e, `Lösung per Formel stimmt (${v1.e})`);
    await va.locator('input.eingabe').fill(String(v1.e + 1));
    await va.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await va.locator('.meldung.fehler').count()) === 1), 'falsches Ergebnis erkannt');
    await va.locator('input.eingabe').fill(String(v1.e));
    await va.getByRole('button', { name: 'Prüfen' }).click();
    pruef(await warte(async () => (await va.locator('.meldung.ok').innerText().catch(() => '')).includes('Richtig')), 'richtiges Ergebnis erkannt');
    pruef((await va.locator('.mathe-zaehler').innerText()).includes('1× allein gelöst'), 'Zähler „1× allein gelöst“');
    let v2 = v1;
    for (let i = 0; i < 5 && v2.text === v1.text; i++) {
      await va.getByRole('button', { name: /Neue Zahlen/ }).click();
      await t.waitForTimeout(150);
      v2 = await varianteLesen(t);
    }
    pruef(v2 && v2.text !== v1.text, 'Neue Zahlen: ' + (v2 && v2.text));
    pruef(Number(await va.getAttribute('data-runde')) >= 1 && (await va.locator('.mathe-kopf .mathe-art').innerText()).match(/Variante [2-6]/i), 'Variante 2+ im Kopf');
    pruef(Number(await va.locator('.mathe-loesung').getAttribute('data-loesung')) === v2.e, `Lösung passt zu den neuen Zahlen (${v2.e})`);
    pruef((await va.locator('input.eingabe').inputValue()) === '' && (await va.locator('.meldung').count()) === 0, 'Eingabe und Meldung zurückgesetzt');
    await va.locator('summary').click();
    pruef((await va.locator('.mathe-weg').innerText()).includes(`${v2.a} · ${v2.b} = ${v2.a * v2.b}`), 'Rechenweg mit den neuen Zahlen');

    console.log('3 Graph');
    const gr = t.locator('[data-mathe="graph"]');
    const d1 = await gr.locator('path.mathe-kurve').getAttribute('d');
    pruef((await gr.locator('.mathe-term').innerText()).trim() === 'f(x) = x', 'Term am Anfang f(x) = x');
    await gr.locator('input[data-param="k"]').focus();
    await t.keyboard.press('ArrowRight');
    await t.keyboard.press('ArrowRight');
    pruef(await warte(async () => (await gr.locator('.mathe-term').innerText()).trim() === 'f(x) = 1,5x'), 'Regler k per Tastatur: f(x) = 1,5x');
    const d2 = await gr.locator('path.mathe-kurve').getAttribute('d');
    pruef(d1 && d2 && d1 !== d2, 'SVG-Kurve hat sich geändert');
    await gr.locator('input[data-param="d"]').focus();
    await t.keyboard.press('ArrowRight');
    pruef(await warte(async () => (await gr.locator('.mathe-term').innerText()).trim() === 'f(x) = 1,5x + 0,5'), 'Regler d: f(x) = 1,5x + 0,5');
    pruef((await gr.locator('svg').getAttribute('aria-label')).includes('1,5x + 0,5'), 'SVG mit aria-label (Term)');
    await gr.getByRole('button', { name: 'Zurücksetzen' }).click();
    pruef((await gr.locator('path.mathe-kurve').getAttribute('d')) === d1, 'Zurücksetzen: Kurve wie am Anfang');

    console.log('4 Waage');
    const wa = t.locator('[data-mathe="waage"]');
    await wa.locator('.mw-zahl').fill('4');
    await wa.locator('.mw-seite-wahl:has-text("nur links") input').check();
    await wa.locator('button[data-op="-"]').click();
    pruef(await warte(async () => (await wa.locator('.mw-falsch').count()) === 1), 'nur links: wird erklärt');
    pruef((await wa.locator('.mw-falsch').innerText()).includes('auch rechts'), 'Erklärung: „… musst du auch rechts machen“');
    pruef((await wa.locator('.mw-waage.kippt').count()) === 1, 'Waage kippt');
    pruef((await wa.locator('.mw-verlauf li').count()) === 1, 'falsche Umformung nicht übernommen');
    await wa.locator('.mw-seite-wahl:has-text("auf beiden Seiten") input').check();
    await wa.locator('button[data-op="-"]').click();
    pruef(await warte(async () => (await wa.locator('.mw-verlauf li').count()) === 2), 'auf beiden Seiten −4: neue Zeile');
    pruef((await wa.locator('.mw-verlauf li').nth(1).innerText()).includes('3x = 6'), 'Umformung gezeigt: 3x = 6 | − 4');
    pruef((await wa.locator('.mw-waage.kippt').count()) === 0 && (await wa.locator('.mw-falsch').count()) === 0, 'Waage wieder im Gleichgewicht');
    await wa.locator('.mw-zahl').fill('0');
    await wa.locator('button[data-op="/"]').click();
    pruef(await warte(async () => (await wa.locator('.mw-falsch').innerText().catch(() => '')).includes('Durch 0')), '÷ 0 wird erklärt');
    await wa.locator('.mw-zahl').fill('3');
    await wa.locator('button[data-op="/"]').click();
    pruef(await warte(async () => (await wa.locator('.mw-geschafft').count()) === 1), 'nach ÷ 3: geschafft');
    pruef((await wa.locator('.mw-geschafft').innerText()).includes('x = 2'), 'Ergebnis x = 2 (mit Probe)');
    pruef((await wa.locator('.mw-verlauf li').last().innerText()).includes('x = 2'), 'letzte Zeile x = 2');

    console.log('5 Ohne Schalter: Text-Fallback');
    const n = await login(b, 'p107.n', PW);
    seiten.push(n);
    await n.goto(B + SEITE);
    await n.waitForSelector('.bk-seite', { timeout: 15000 });
    pruef((await n.locator('[data-mathe="text"]').count()) === 4, 'vier Bausteine als Text');
    pruef((await n.locator('section[data-mathe]:not([data-mathe="text"])').count()) === 0, 'nichts Interaktives');
    const txt = await n.locator('.bk-seite').innerText();
    pruef(txt.includes('P107-W1') && txt.includes('P107-W2'), 'Rechenweg: alle Schritte als Lösung');
    pruef(/Berechne \d+ · \d+ \+ \d+/.test(txt) && /E = \d+/.test(txt), 'Variante: Aufgabe mit Zahlen und Lösung');
    pruef(txt.includes('f(x) = x') && txt.includes('Steigung k = 1'), 'Graph: Term und Kennwerte');
    pruef(txt.includes('3x + 4 = 10') && (await n.locator('[data-typ="waage"] .mathe-text-loesung').innerText()).includes('x = 2'), 'Waage: Gleichung und Lösung x = 2');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
