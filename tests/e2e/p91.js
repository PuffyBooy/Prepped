// Etappe 4 · Eltern-Zustimmung unter 14 (lib/eltern.ts, Schalter „eltern_zustimmung“, components/ElternBereich.tsx,
// app/eltern/bestaetigen, app/konto, app/registrieren, app/api/tutor, Admin → Personen):
// - Registrieren mit „Bist du mindestens 14?“ → Nein und E-Mail der Eltern: mind14 = false, Mail an die Eltern geht gleich
//   (seit 12/2026 unabhängig vom Schalter – die neue Person ist noch kein Tester)
// - Person wird Tester (Schalter „nur Tester“ = an für sie): Tutor gesperrt mit Text und Eltern-Formular, API antwortet 403
// - Konto → Alter und Eltern: Mail an die Eltern schicken → Mail mit Link kommt an (nur der Hash in der Datenbank);
//   gleich nochmal → „gerade erst verschickt“
// - Link ohne Login öffnen → Erklärung und Knopf, noch NICHT zugestimmt; Knopf „Ich stimme zu“ → zugestimmt, Protokoll;
//   derselbe Link danach ungültig
// - Tutor geht wieder (kein Sperr-Hinweis, Eingabefeld da, API nicht mehr 403); Admin sieht „unter 14 · Eltern: zugestimmt am …“
// - Frage noch nicht beantwortet (mind14 = null): Fenster „Bist du mindestens 14?“ über dem Tutor (API 403 „frage“),
//   „Ja“ im Fenster → Tutor frei
// Am Ende: Person p91.kind gelöscht.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map((m) => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

const NAME = 'p91.kind';
const EMAIL = 'p91.kind@example.org';
const ELTERN = 'p91.eltern@example.org';
const UID = `(select id from "user" where username = '${NAME}')`;
// Fassung der KI-Einwilligung (lib/rechtliches.ts EINWILLIGUNG_FASSUNG) – damit der Tutor nicht zuerst danach fragt
const FASSUNG = '2026-12-03';

async function neu(b, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 }, ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL(B + '/', { timeout: 15000 });
  return p;
}
/** Tutor-Frage über die API (wie der Browser) – gibt den Status und die JSON-Antwort (falls eine) zurück */
const tutorFragen = (p) =>
  p.evaluate(async () => {
    const a = await fetch('/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bereich: 'allgemein/alle', verlauf: [{ rolle: 'user', text: 'P91 Hallo' }] }) });
    const t = await a.text();
    let j = {};
    try { j = JSON.parse(t); } catch { /* Antwort als Strom */ }
    return { st: a.status, j };
  });

function aufraeumen() {
  sql(`delete from "user" where username = '${NAME}' or email = '${EMAIL}'`);
  sql(`delete from rate_limit; delete from login_fehlversuch`);
}

(async () => {
  aufraeumen();
  // Der Schalter soll auf „nur Tester“ stehen (wie in den Grunddaten; ohne Zeile gilt die Vorgabe „fertig“). Steht er anders
  // (und war schon im Speicher), 30 s warten.
  const stufeVorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'eltern_zustimmung'), '')`);
  if (stufeVorher !== 'tester') {
    sql(`insert into funktion_schalter (schluessel, stufe) values ('eltern_zustimmung', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
    await warte(31000);
  }
  const klassenCode = sql(`select code from klasse where code is not null order by id limit 1`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Registrieren: „Bist du mindestens 14?“ → Nein, E-Mail der Eltern');
    const k = await neu(b);
    await k.goto(B + '/registrieren');
    await k.fill('#vorname', 'Pia'); await k.fill('#nachname', 'Test');
    await k.fill('#benutzername', NAME); await k.fill('#email', EMAIL);
    await k.fill('#passwort', 'p91passwort1');
    await k.click('#weiter');
    await k.locator('#schulSuche').waitFor({ state: 'visible', timeout: 8000 });
    if (klassenCode) await k.fill('#klassenCode', klassenCode);
    pruef((await text(k, 'form')).includes('Bist du mindestens 14 Jahre alt?'), 'Frage im Schritt „Schule und Klasse“');
    pruef((await k.locator('#elternEmail').count()) === 0, 'Feld für die Eltern erst nach „Nein“');
    await k.locator('input[name=mind14][value=nein]').check();
    await k.locator('#elternEmail').waitFor({ timeout: 4000 });
    await k.fill('#elternEmail', ELTERN);
    await k.locator('input[name=hinweisGelesen]').check();
    const mv = mails().length;
    await k.getByRole('button', { name: /Account anlegen/ }).click();
    await k.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    await k.click('#spaeter');
    await k.waitForURL((u) => !u.pathname.startsWith('/registrieren'), { timeout: 15000 });
    const [m14, el, angefragt] = sql(`select coalesce(mind14::text, 'null'), coalesce(eltern_email, ''), coalesce(eltern_angefragt_am::text, '') from "user" where username = '${NAME}'`).split('|');
    pruef(m14 === 'false' && el === ELTERN, `gespeichert: mind14 = ${m14}, Eltern-Adresse ${el}`);
    await warte(1000);
    let regMail = null;
    for (let i = 0; i < 40 && !regMail; i++) { regMail = mails().slice(mv).find((m) => m.to.includes(ELTERN)); if (!regMail) await warte(250); }
    pruef(angefragt !== '' && Boolean(regMail) && /eltern\/bestaetigen\?token=/.test(regMail.msg), 'Mail an die Eltern gleich beim Registrieren (Schalter für die Person aus)');

    console.log('2 Schalter an (Tester): Tutor gesperrt');
    sql(`update "user" set tester = true, tour_gesehen_am = now(), hinweise_gesehen = '["*"]'::jsonb where username = '${NAME}'`);
    sql(`insert into ki_einwilligung (user_id, version) select id, '${FASSUNG}' from "user" where username = '${NAME}' on conflict (user_id) do update set version = excluded.version`);
    await k.goto(B + '/tutor');
    const sperre = k.locator('.tutor-ki-sperre');
    await sperre.waitFor({ timeout: 15000 }).catch(() => {});
    const sperrText = (await sperre.count()) ? await text(k, '.tutor-ki-sperre') : '';
    pruef(/Zustimmung deiner Eltern|Eltern haben eine Mail|Eltern am .* eine Mail geschickt/.test(sperrText), 'Tutor zeigt den Hinweis: ' + sperrText.slice(0, 90));
    pruef((await k.locator('.tutor-eingabe textarea').count()) === 0, 'kein Eingabefeld');
    let r = await tutorFragen(k);
    pruef(r.st === 403 && r.j.kiSperre === 'eltern' && /Eltern/.test(r.j.fehler || ''), `API: ${r.st} ${r.j.kiSperre} (${r.j.fehler})`);

    console.log('3 Konto → Alter und Eltern: Mail an die Eltern');
    await k.goto(B + '/konto/daten#eltern');
    const bereich = k.locator('#eltern');
    await bereich.waitFor({ timeout: 10000 });
    pruef((await text(k, '#eltern')).includes('unter 14'), 'Bereich „Alter und Eltern“: unter 14');
    pruef((await k.locator('#eltern-email').inputValue()) === ELTERN, 'Adresse aus der Registrierung steht schon drin');
    // die Mail vom Registrieren ist gerade erst raus – für „nochmal schicken“ 11 Minuten zurückdatieren
    sql(`update "user" set eltern_angefragt_am = now() - interval '11 minutes' where username = '${NAME}'`);
    const mv2 = mails().length;
    await k.click('#eltern-senden');
    await k.locator('#eltern .meldung').waitFor({ timeout: 10000 });
    pruef((await text(k, '#eltern .meldung')).includes('unterwegs'), 'Meldung: ' + (await text(k, '#eltern .meldung')));
    let mail = null;
    for (let i = 0; i < 40 && !mail; i++) { mail = mails().slice(mv2).find((m) => m.to.includes(ELTERN)); if (!mail) await warte(250); }
    const token = mail?.msg.match(/eltern\/bestaetigen\?token=([A-Za-z0-9_-]{20,})/)?.[1];
    pruef(Boolean(token), 'Mail an die Eltern mit Link kam an');
    pruef(Boolean(mail) && mail.msg.includes('Anthropic') && mail.msg.includes('Pia'), 'Mail erklärt, wohin die Daten gehen, und nennt das Kind');
    const hash = sql(`select coalesce(eltern_token_hash, '') from "user" where username = '${NAME}'`);
    pruef(/^[0-9a-f]{64}$/.test(hash) && hash !== token, 'in der Datenbank nur der Hash des Tokens');
    await k.click('#eltern-senden');
    await k.waitForFunction(() => /gerade erst/.test(document.querySelector('#eltern .meldung')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    pruef((await text(k, '#eltern .meldung')).includes('gerade erst'), 'gleich nochmal → „gerade erst verschickt“');

    console.log('4 Link öffnen (ohne Login): noch nicht zugestimmt, erst mit dem Knopf');
    const e = await neu(b);
    await e.goto(B + '/eltern/bestaetigen?token=' + token);
    pruef(e.url().includes('/eltern/bestaetigen'), 'Seite ohne Login erreichbar');
    pruef((await text(e)).includes('Darf Pia die KI-Funktionen nutzen?') && (await e.locator('#eltern-ja').count()) === 1, 'Erklärung und Knopf „Ich stimme zu“');
    pruef(sql(`select coalesce(eltern_ok_am::text, '') from "user" where username = '${NAME}'`) === '', 'Öffnen allein stimmt nicht zu');
    await e.click('#eltern-ja');
    await e.waitForURL(/fertig=ja/, { timeout: 10000 });
    pruef((await text(e)).includes('Zustimmung ist gespeichert'), 'Bestätigung angezeigt');
    pruef(sql(`select coalesce(eltern_ok_am::text, '') from "user" where username = '${NAME}'`) !== '', 'eltern_ok_am gesetzt');
    pruef(sql(`select count(*) from protokoll where text = 'Eltern von ${NAME} haben der KI-Nutzung zugestimmt' and ziel_id = ${UID}`) === '1', 'Protokoll: Eltern haben zugestimmt');
    await e.goto(B + '/eltern/bestaetigen?token=' + token);
    pruef((await text(e)).includes('Link ungültig'), 'derselbe Link danach ungültig');
    await e.goto(B + '/eltern/bestaetigen?token=falsch-falsch-falsch-falsch-123');
    pruef((await text(e)).includes('Link ungültig'), 'falscher Link: ungültig');
    fehler.push(...e.__fehler);
    await e.context().close();

    console.log('5 Tutor geht wieder');
    await k.goto(B + '/tutor');
    await k.locator('.tutor-eingabe textarea').waitFor({ timeout: 15000 }).catch(() => {});
    pruef((await k.locator('.tutor-ki-sperre').count()) === 0 && (await k.locator('.tutor-eingabe textarea').count()) === 1, 'kein Hinweis mehr, Eingabefeld da');
    r = await tutorFragen(k);
    pruef(r.st !== 403, `API nicht mehr gesperrt (${r.st})`);
    await k.goto(B + '/konto/daten#eltern');
    pruef((await text(k, '#eltern')).includes('zugestimmt'), 'Konto: „Deine Eltern haben am … zugestimmt“');

    console.log('6 Admin sieht den Stand');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/nutzer?q=' + NAME);
    const zeile = a.locator('[data-eltern-admin]');
    await zeile.first().waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await zeile.count()) === 1 && (await zeile.innerText()).includes('unter 14 · Eltern: zugestimmt am'), 'Personen: „unter 14 · Eltern: zugestimmt am …“');
    fehler.push(...a.__fehler);
    await a.context().close();

    console.log('7 Frage noch nicht beantwortet: Fenster über dem Tutor, „Ja“ → frei');
    sql(`update "user" set mind14 = null, eltern_ok_am = null where username = '${NAME}'`);
    await k.goto(B + '/tutor');
    await k.locator('[data-test="alter-frage"] #alterfrage-ja').waitFor({ timeout: 15000 }).catch(() => {});
    pruef((await k.locator('#alterfrage-ja').count()) === 1 && (await text(k, '.tutor-ki-sperre')).includes('mindestens 14'), 'Fenster „Bist du mindestens 14?“, der Tutor darunter fragt auch');
    r = await tutorFragen(k);
    pruef(r.st === 403 && r.j.kiSperre === 'frage', `API: ${r.st} ${r.j.kiSperre}`);
    await k.click('#alterfrage-ja');
    await k.locator('[data-test="alter-frage"]').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    pruef((await k.locator('[data-test="alter-frage"]').count()) === 0, '„Ja“ → Fenster zu');
    await k.goto(B + '/tutor');
    await k.locator('.tutor-eingabe textarea').waitFor({ timeout: 10000 }).catch(() => {});
    pruef((await k.locator('.tutor-ki-sperre').count()) === 0 && (await k.locator('.tutor-eingabe textarea').count()) === 1, 'nach „Ja“: Tutor frei');
    pruef(sql(`select mind14 from "user" where username = '${NAME}'`) === 't', 'mind14 = true gespeichert');

    fehler.push(...k.__fehler);
    await k.context().close();
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
