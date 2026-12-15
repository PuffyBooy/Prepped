// „Gemeinsam lernen“ (Schalter gemeinsam_lernen): Lernraum starten, einladen, anklopfen, reinlassen · lib/lernraum.ts, app/r/
//   KI-Antworten von tests/e2e/mock.js (lernraumAntwort), Hilfen in tests/e2e/lernraum-hilfe.js
// 1 Karte „Gemeinsam lernen“ auf der Themenseite: 4 Modi, „Raum starten“, „Code eingeben“; Desktop rechts neben den Kacheln,
//   Handy darunter ohne waagrechtes Scrollen; hell, dunkel, Handy
// 2 Raum starten: Code XXX-XXX (ohne 0/O/1/I), Link /r/<code>, QR-Code, 24 h gültig, Aufgaben von der KI im Hintergrund
// 3 Nicht angemeldet: /r/<code> → Login → zurück in den Raum; Anklopfen → „Carla möchte rein“ → Reinlassen;
//   überall nur Vornamen (Seite und /api/raum/<code>)
// 4 Code eingeben (Kleinbuchstaben, Leerzeichen), falscher Code, Raum voll (4), „Nein“, Entfernen
// 5 Melden/Blockieren im Raum: wer den Ersteller blockiert, ist draußen
// 6 Warteraum dunkel und am Handy
// 7 Ablauf: nach 24 h zu, 24 h danach samt Antworten gelöscht; Duell-Ergebnisse nach 30 Tagen; Ersteller schließt den Raum
// 8 Schalter aus: keine Karte, /r/<code> abgeschaltet
const { chromium } = require('playwright');
const H = require('./lernraum-hilfe');
const { B, THEMA, sql, shot, neu, anmelden, login, warte, stufe, uid } = H;
const { pruef, stand } = H.test(199);
const fehler = [];

(async () => {
  H.aufraeumen();
  const vorher = H.stufeVorher();
  const A = uid('schueler.a'), C = uid('schueler.c'), LB = uid('lehrer.b'), ADMIN = uid('admin');
  const vornameLB = sql(`select coalesce(vorname, '') from "user" where id = '${LB}'`).split(/\s+/)[0] || 'Jemand';
  const b = await chromium.launch();
  const seiten = [];
  try {
    const admin = await login(b, 'admin', 'testtest1234');
    seiten.push(admin);
    await stufe(admin, 'alle');

    console.log('1 Karte auf der Themenseite');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(a);
    await a.goto(B + '/' + THEMA);
    const karte = a.locator('[data-test="gemeinsam-karte"]');
    await karte.waitFor({ timeout: 10000 });
    pruef((await karte.locator('.gl-modus').count()) === 4, 'vier Modi');
    pruef((await karte.locator('.gl-modus').allInnerTexts()).join('|').match(/Kopf an Kopf.*Fehler finden.*Teamaufgabe.*Probetest zu zweit/s) !== null, 'Kopf an Kopf, Fehler finden, Teamaufgabe, Probetest zu zweit');
    pruef(await karte.locator('[data-test="raum-starten"]').isEnabled(), '„Raum starten“ (mit KI)');
    pruef((await karte.locator('[data-test="code-eingeben"]').count()) === 1, '„Code eingeben“');
    const kk = await karte.boundingBox();
    const kacheln = await a.locator('.thema-mit-raum > .stapel').first().boundingBox();
    pruef(kk && kacheln && kk.x >= kacheln.x + kacheln.width - 2 && kk.y < kacheln.y + 300, `Desktop: Karte rechts neben den Kacheln (${Math.round(kk?.x)} ≥ ${Math.round((kacheln?.x || 0) + (kacheln?.width || 0))})`);
    const txt = await karte.innerText();
    pruef(!/wer lernt|freunde|gruppe/i.test(txt), 'keine Listen von Gruppen/Freunden auf der Karte');
    await karte.scrollIntoViewIfNeeded();
    await shot(a, 'p199-karte-hell');
    const ad = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(ad);
    await ad.goto(B + '/' + THEMA);
    await ad.locator('[data-test="gemeinsam-karte"]').waitFor();
    await shot(ad, 'p199-karte-dunkel');
    const ah = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(ah);
    await ah.goto(B + '/' + THEMA);
    const kh = ah.locator('[data-test="gemeinsam-karte"]');
    await kh.waitFor();
    const kb = await kh.boundingBox();
    const tb = await ah.locator('.thema-mit-raum > .stapel').first().boundingBox();
    pruef(kb && tb && kb.y >= tb.y + tb.height - 2, 'Handy: Karte unter den Kacheln');
    pruef(await H.keinUeberlauf(ah), 'Handy: kein waagrechtes Scrollen (Themenseite)');
    await shot(ah, 'p199-karte-handy');

    console.log('2 Raum starten');
    const code = await H.raumStarten(a, 'kopf');
    pruef(/^[A-HJ-NP-Z2-9]{6}$/.test(code), `Code ${code} ohne 0/O/1/I`);
    const anzeige = code.slice(0, 3) + '-' + code.slice(3);
    pruef((await a.locator('[data-test="raum-code"]').innerText()).trim() === anzeige, `Code als ${anzeige}`);
    pruef((await a.locator('[data-test="raum-link"]').inputValue()).endsWith('/r/' + code), 'Link /r/<code>');
    pruef((await a.locator('.gl-qr svg').count()) === 1, 'QR-Code');
    const std = Number(sql(`select extract(epoch from gueltig_bis - erstellt_am) / 3600 from lernraum where code = '${code}'`));
    pruef(std > 23.9 && std < 24.1, `24 h gültig (${std.toFixed(2)} h)`);
    await H.inhaltFertig(a);
    pruef(true, 'Aufgaben fertig (KI im Hintergrund)');
    pruef(sql(`select inhalt->'kopf'->>'status' from lernraum where code = '${code}'`) === 'fertig', 'Inhalt gespeichert (einmal pro Raum)');
    pruef(Number(sql(`select count(*) from ki_nutzung where user_id = '${A}' and zweck = 'lernraum_kopf'`)) >= 1, 'KI-Kosten beim Ersteller (ki_nutzung)');
    pruef((await a.locator('[data-test="raum-los"]').isDisabled()), '„Los geht\'s“ erst mit einer zweiten Person');

    console.log('3 Nicht angemeldet → Login → zurück, Anklopfen, Reinlassen');
    const c = await neu(b);
    seiten.push(c);
    await c.goto(B + '/r/' + code);
    await c.waitForURL((u) => u.pathname.startsWith('/login'), { timeout: 10000 });
    pruef(true, 'ohne Anmeldung → Login');
    await anmelden(c, 'schueler.c', 'schueler.cpass1');
    pruef(new URL(c.url()).pathname === '/r/' + code, 'nach dem Login zurück im Raum');
    const beitreten = c.locator('[data-test="raum-beitreten"]');
    await beitreten.waitFor({ timeout: 10000 });
    const bt = await beitreten.innerText();
    pruef(bt.includes('Anna') && !bt.includes('Albrecht'), 'Einladung nennt nur den Vornamen');
    await shot(c, 'p199-anklopfen');
    await c.locator('[data-test="anklopfen"]').click();
    await c.locator('[data-test="raum-klopft"]').waitFor({ timeout: 10000 });
    pruef((await c.locator('[data-test="raum-klopft"]').innerText()).includes('Anna'), '„Warte, bis Anna dich hereinlässt“');
    const zeile = a.locator('[data-klopft="Carla"]');
    pruef(await warte(() => zeile.isVisible(), 10000), 'Ersteller sieht die Anfrage (Abfrage alle 2,5 s)');
    pruef((await zeile.innerText()).includes('Carla möchte rein'), '„Carla möchte rein“');
    pruef((await zeile.locator('[data-test="reinlassen"]').count()) === 1 && (await zeile.locator('[data-test="ablehnen"]').count()) === 1, 'Reinlassen / Nein');
    await shot(a, 'p199-warteraum-klopft');
    await zeile.locator('[data-test="reinlassen"]').click();
    await c.locator('[data-test="raum-wartet"]').waitFor({ timeout: 10000 });
    pruef(true, 'Carla ist drin und wartet auf den Start');
    pruef(await warte(async () => (await a.locator('[data-test="raum-leute"] li').count()) === 2), 'Ersteller sieht zwei Personen');
    for (const [p, wer] of [[a, 'Anna'], [c, 'Carla']]) {
      const leute = await p.locator('[data-test="raum-leute"] li').evaluateAll((l) => l.map((x) => x.dataset.person));
      pruef(leute.includes('Anna') && leute.includes('Carla'), `${wer} sieht Anna und Carla`);
      const body = await p.locator('main').innerText();
      pruef(!/Albrecht|Clever|schueler\.|@x\.at/.test(body), `${wer}: keine Nachnamen, Benutzernamen oder Adressen auf der Seite`);
    }
    const json = await c.evaluate(async (u) => (await fetch(u)).text(), `/api/raum/${code}`);
    pruef(json.includes('"Anna"') && !/Albrecht|Clever|schueler\.|@x\.at/.test(json), '/api/raum: nur Vornamen');
    pruef((await c.locator('[data-test="raum-los"]').count()) === 0, 'nur der Ersteller startet');
    await shot(c, 'p199-warteraum-gast');

    console.log('4 Code eingeben, voll, Nein, Entfernen');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    seiten.push(l);
    await l.goto(B + '/' + THEMA);
    await l.locator('[data-test="code-eingeben"]').click();
    await l.locator('[data-test="code-feld"]').fill('zzz zzz');
    await l.locator('[data-test="code-los"]').click();
    await l.waitForURL((u) => u.pathname === '/r/ZZZZZZ', { timeout: 10000 });
    pruef((await l.locator('[data-test="raum-nicht-da"]').count()) === 1, 'falscher Code: „Diesen Raum gibt es nicht“');
    await l.goto(B + '/' + THEMA);
    await l.locator('[data-test="code-eingeben"]').click();
    await l.locator('[data-test="code-feld"]').fill(`${code.slice(0, 3).toLowerCase()} ${code.slice(3).toLowerCase()}`);
    await l.locator('[data-test="code-los"]').click();
    await l.waitForURL((u) => u.pathname === '/r/' + code, { timeout: 10000 });
    pruef(true, 'Code in Kleinbuchstaben mit Leerzeichen → /r/<code>');
    const rid = sql(`select id from lernraum where code = '${code}'`);
    sql(`insert into lernraum_mitglied (raum_id, user_id, vorname, status) values (${rid}, '${ADMIN}', 'Adam', 'drin'), (${rid}, '${LB}', 'Ludwig', 'drin')`);
    await l.locator('[data-test="anklopfen"]').click();
    pruef(await warte(async () => /voll/.test(await l.locator('[data-test="raum-beitreten"] .meldung.fehler').innerText())), 'mit 4 Personen: „Der Raum ist voll“');
    sql(`delete from lernraum_mitglied where raum_id = ${rid} and user_id in ('${ADMIN}', '${LB}')`);
    await l.reload();
    await l.locator('[data-test="anklopfen"]').click();
    await l.locator('[data-test="raum-klopft"]').waitFor({ timeout: 10000 });
    const zl = a.locator('[data-klopft="Lena"]');
    await zl.waitFor({ timeout: 10000 });
    await zl.locator('[data-test="ablehnen"]').click();
    pruef(await warte(async () => (await l.locator('[data-test="raum-draussen"]').innerText()).includes('nicht hereingelassen')), '„Nein“: Lena ist draußen');
    await l.reload();
    pruef((await l.locator('[data-test="raum-draussen"]').count()) === 1, 'abgelehnt bleibt abgelehnt (auch nach Neuladen)');
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');
    seiten.push(lb);
    await H.hereinholen(a, lb, code, vornameLB);
    pruef(true, `${vornameLB} hereingelassen`);
    const person = a.locator(`[data-test="raum-leute"] li[data-person="${vornameLB}"]`);
    await person.waitFor({ timeout: 10000 });
    await person.locator('[data-test="entfernen"]').click();
    pruef(await warte(async () => (await lb.locator('[data-test="raum-draussen"]').innerText()).includes('nicht mehr')), 'Entfernen: draußen');
    pruef(sql(`select status from lernraum_mitglied where raum_id = ${rid} and user_id = '${LB}'`) === 'entfernt', 'in der DB „entfernt“');

    console.log('5 Melden/Blockieren');
    const annaBeiC = c.locator('[data-test="raum-leute"] li[data-person="Anna"]');
    pruef((await annaBeiC.locator('[data-melden="person"]').count()) === 1, 'Melden bei Anna');
    pruef((await annaBeiC.locator('[data-blockieren="blockieren"]').count()) === 1, 'Blockieren bei Anna');
    await annaBeiC.locator('[data-melden="person"]').click();
    pruef(await c.locator('[data-test="melden-fenster"]').isVisible(), 'Melden-Fenster geht auf');
    await c.keyboard.press('Escape');
    await annaBeiC.locator('[data-blockieren="blockieren"]').click();
    pruef(await warte(async () => (await c.locator('[data-test="raum-draussen"]').count()) === 1, 10000), 'wer den Ersteller blockiert, ist draußen');
    pruef(await warte(async () => (await a.locator('[data-test="raum-leute"] li').count()) === 1, 10000), 'Ersteller: Carla nicht mehr im Raum');
    sql(`delete from blockierung where user_id = '${C}'`);
    sql(`update lernraum_mitglied set status = 'drin' where raum_id = ${rid} and user_id = '${C}'`);
    sql(`update lernraum set version = version + 1 where id = ${rid}`);

    console.log('6 Warteraum dunkel und am Handy');
    await ad.goto(B + '/r/' + code);
    await ad.locator('[data-test="raum-code"]').waitFor();
    const farben = await ad.evaluate(() => { const s = getComputedStyle(document.querySelector('.gl-code')); return [s.color, getComputedStyle(document.body).backgroundColor]; });
    pruef(farben[0] !== farben[1], `dunkel: Code lesbar (${farben.join(' auf ')})`);
    await shot(ad, 'p199-warteraum-dunkel');
    const ch = await login(b, 'schueler.c', 'schueler.cpass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(ch);
    await ch.goto(B + '/r/' + code);
    await ch.locator('[data-test="raum-wartet"]').waitFor({ timeout: 10000 });
    pruef(await H.keinUeberlauf(ch), 'Handy: kein waagrechtes Scrollen (Warteraum)');
    await shot(ch, 'p199-warteraum-handy');
    await ah.goto(B + '/r/' + code);
    await ah.locator('[data-test="raum-code"]').waitFor();
    pruef(await H.keinUeberlauf(ah), 'Handy: kein waagrechtes Scrollen (Ersteller)');
    await shot(ah, 'p199-warteraum-ersteller-handy');

    console.log('7 Ablauf und Löschen');
    sql(`update lernraum set gueltig_bis = now() - interval '1 minute', version = version + 1 where id = ${rid}`);
    await c.goto(B + '/r/' + code);
    pruef((await c.locator('[data-test="raum-abgelaufen"]').count()) === 1, 'nach 24 h: „Raum ist abgelaufen“');
    const st = await c.evaluate(async (u) => (await fetch(u)).json(), `/api/raum/${code}`);
    pruef(st.sicht?.abgelaufen === true && st.sicht?.spiel === null, 'API: abgelaufen, kein Inhalt mehr');
    sql(`insert into lernraum_antwort (raum_id, user_id, schritt, antwort) values (${rid}, '${C}', 'kopf:1:0', '{}')`);
    sql(`insert into lernraum_ergebnis (user_id, thema_id, modus, niveau, richtig, gesamt, punkte, gewonnen, erstellt_am) values ('${A}', '${THEMA}', 'kopf', 2, 5, 8, 15, true, now() - interval '31 days'), ('${A}', '${THEMA}', 'kopf', 3, 6, 8, 27, true, now() - interval '2 days')`);
    sql(`update lernraum set gueltig_bis = now() - interval '23 hours' where id = ${rid}`);
    const code2 = await H.raumStarten(a, 'fehler');
    pruef(sql(`select count(*) from lernraum where id = ${rid}`) === '1', '23 h nach Ablauf noch da');
    sql(`update lernraum set gueltig_bis = now() - interval '25 hours' where id = ${rid}`);
    await a.goto(B + '/r/' + code2);
    await a.locator('[data-test="raum-verlassen"]').click();
    pruef(await warte(async () => (await a.locator('[data-test="raum-abgelaufen"]').count()) === 1), 'Ersteller schließt den Raum: für alle zu');
    pruef(sql(`select status from lernraum where code = '${code2}'`) === 'fertig', 'geschlossener Raum: Status fertig');
    const code3 = await H.raumStarten(a, 'kopf');
    pruef(sql(`select count(*) from lernraum where id = ${rid}`) === '0', '24 h nach Ablauf gelöscht (beim nächsten Anlegen bzw. Aufräumen)');
    pruef(sql(`select count(*) from lernraum_mitglied where raum_id = ${rid}`) === '0' && sql(`select count(*) from lernraum_antwort where raum_id = ${rid}`) === '0', 'Mitglieder und Antworten mit gelöscht');
    pruef(sql(`select string_agg(niveau::text, ',') from lernraum_ergebnis where user_id = '${A}'`) === '3', 'Duell-Ergebnisse nach 30 Tagen gelöscht, jüngere bleiben');
    pruef(Number(sql(`select niveau from lernraum_mitglied m join lernraum r on r.id = m.raum_id where r.code = '${code3}' and m.user_id = '${A}'`)) === 3, 'Start-Niveau aus dem letzten Ergebnis (3)');
    await H.inhaltFertig(a);

    console.log('8 Schalter aus');
    await stufe(admin, 'aus');
    await a.goto(B + '/' + THEMA);
    await a.locator('main').waitFor();
    pruef((await a.locator('[data-test="gemeinsam-karte"]').count()) === 0, 'aus: keine Karte auf der Themenseite');
    await a.goto(B + '/r/' + code3);
    pruef((await a.locator('[data-abgeschaltet]').count()) === 1 && (await a.locator('[data-test="raum-code"]').count()) === 0, 'aus: /r/<code> abgeschaltet');
    const api = await a.evaluate(async (u) => (await fetch(u)).status, `/api/raum/${code3}`);
    pruef(api >= 400, `aus: /api/raum antwortet ${api}`);

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ').slice(0, 400) : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    await H.abbruch('p199', seiten);
    pruef(false, 'Abbruch');
  } finally {
    sql(`delete from blockierung where user_id = '${C}'`);
    H.aufraeumen();
    H.stufeZurueck(vorher);
    await b.close();
  }
  const { ok, fail } = stand();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
