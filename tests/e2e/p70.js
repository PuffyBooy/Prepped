// Gruppen (Etappe 1): anlegen, per Link und per Code beitreten, Rechte (Fremde sehen nichts, Mitglieder dürfen nicht
// umbenennen/löschen, der Gruppen-Admin schon), Prüfung in der Gruppe, Wunsch/Frage/Datei in der Gruppe, Verknüpfung mit
// einer Klasse, Mitglied entfernen, verlassen, löschen mit Bestätigung – und die alten Seiten laufen weiter.
// Testdaten sind erfunden (Gruppen „p70-…“).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const B = 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, viewport = { width: 1200, height: 900 }) { const c = await b.newContext({ viewport }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); p.on('dialog', (d) => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const id = (name) => sql(`select id from "user" where username='${name}'`);
const aufraeumen = () => sql(`delete from pruefung where titel like 'p70-%'; delete from wunsch where text like 'p70%'; delete from lehrer_frage where text like 'p70%'; delete from mitschrift where dateiname like 'p70-%'; delete from klasse where name like 'p70-%'`);
const inTagen = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  aufraeumen();
  const b = await chromium.launch();
  try {
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    const lb = await login(b, 'lehrer.b', 'lehrer.bpass1');
    const fremd = await login(b, 'lehrerin', 'lehrerin1234');

    console.log('1 Gruppe anlegen');
    await a.goto(B + '/gruppen');
    pruef((await a.locator('h1').innerText()) === 'Gruppen', '/gruppen lädt');
    await a.locator('#neue-gruppe input[name=name]').fill('p70-Lerngruppe');
    await a.locator('#neue-gruppe button[type=submit]').click();
    // Etappe 8: Gruppen-Links sind /gruppen/<name>-<kurzid> (lib/kurz-id.ts gruppenPfad)
    await a.waitForURL(/\/gruppen\/p70-lerngruppe-[0-9a-z]{6,7}$/);
    const G = Number(sql(`select id from klasse where name = 'p70-Lerngruppe'`));
    const GP = '/gruppen/p70-lerngruppe-' + sql(`select lower(kurz_id) from klasse where id = ${G}`);
    pruef(new URL(a.url()).pathname === GP, 'neue Gruppe: Link mit Name und Kurz-ID');
    const [art, besitzer, schule, code] = sql(`select art, besitzer_id, coalesce(schule_id::text, 'null'), code from klasse where id=${G}`).split('|');
    pruef(art === 'gruppe' && besitzer === id('schueler.a') && schule === 'null', 'art = gruppe, Besitzerin = Ersteller, ohne Schule');
    pruef(sql(`select rolle from klassen_mitglied where klasse_id=${G} and user_id='${id('schueler.a')}'`) === 'gruppen_admin', 'Ersteller ist Gruppen-Admin');
    pruef((await a.locator('h1').innerText()) === 'p70-Lerngruppe', 'Gruppenseite zeigt den Namen');
    pruef((await a.locator('[data-test=gruppen-code]').innerText()).trim() === code, 'Code steht auf der Seite');
    const link = await a.getByLabel('Link zum Beitreten').inputValue();
    pruef(link.endsWith(`/gruppen/beitreten?code=${code}`), `Link zum Beitreten (${link})`);
    for (const pfad of ['/gruppen/neu', '/gruppen/beitreten']) pruef((await a.goto(B + pfad)).status() === 200, `${pfad} erreichbar`);

    console.log('2 Fremde sehen nichts');
    pruef((await c.goto(B + `/gruppen/${G}`)).status() === 404, 'Schülerin ohne Mitgliedschaft: 404');
    pruef((await fremd.goto(B + `/gruppen/${G}`)).status() === 404, 'Lehrkraft ohne Mitgliedschaft: 404');
    pruef((await fremd.goto(B + `/wuensche?gruppe=${G}`)).status() === 404, 'Wünsche der Gruppe: 404');
    pruef((await fremd.goto(B + `/fragen?gruppe=${G}`)).status() === 404, 'Fragen der Gruppe: 404');
    pruef((await fremd.goto(B + `/mitschriften?gruppe=${G}`)).status() === 404, 'Dateien der Gruppe: 404');

    console.log('3 Per Link beitreten (schueler.c)');
    await c.goto(link.replace(/^https?:\/\/[^/]+/, B));
    pruef((await c.locator('h1').innerText()) === 'p70-Lerngruppe beitreten', 'Link zeigt, welcher Gruppe man beitritt');
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${G}`) === '1', 'der Link allein tritt noch nicht bei');
    await c.getByRole('button', { name: 'Beitreten' }).click();
    await c.waitForURL(B + GP);
    pruef(sql(`select rolle from klassen_mitglied where klasse_id=${G} and user_id='${id('schueler.c')}'`) === 'schueler', 'Mitglied (Rolle schueler)');

    console.log('4 Per Code beitreten (lehrer.b, Code klein und ohne Bindestrich)');
    await lb.goto(B + '/gruppen');
    await lb.locator('#code-einloesen input[name=code]').fill(code.replace('-', '').toLowerCase());
    await lb.locator('#code-einloesen button[type=submit]').click();
    await lb.waitForURL(B + GP);
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${G}`) === '3', 'drei Mitglieder');
    await lb.goto(B + '/gruppen');
    pruef(/p70-Lerngruppe/.test(await lb.locator('[data-test=gruppen-liste]').innerText()), '/gruppen listet die Gruppe');
    await lb.goto(B + `/gruppen/beitreten?code=${code}`);
    pruef(/schon in der Gruppe/.test(await lb.locator('main').innerText()), 'Link nochmal: „schon in der Gruppe“');

    console.log('5 Normales Mitglied: nicht umbenennen, nicht löschen, nicht entfernen');
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.locator('#bearbeiten').count()) === 0, 'kein Bereich „Gruppe bearbeiten“');
    pruef((await c.getByRole('button', { name: /Gruppe löschen/ }).count()) === 0, 'kein „Gruppe löschen“');
    pruef((await c.getByRole('button', { name: 'Entfernen' }).count()) === 0, 'kein „Entfernen“');
    pruef((await c.getByRole('button', { name: 'Gruppe verlassen' }).count()) === 1, '„Gruppe verlassen“ da');
    pruef((await c.locator('[data-test=gruppen-code]').count()) === 1, 'darf einladen (Vorgabe: alle)');

    console.log('6 Prüfung in der Gruppe (eingetragen von einem Mitglied)');
    await c.locator('#pruefung-eintragen summary').click();
    await c.locator('#gp-fach').selectOption('mathematik');
    await c.locator('#gp-art').selectOption('Test');
    await c.fill('#gp-titel', 'p70-Test Funktionen');
    await c.fill('#gp-datum', inTagen(9));
    await c.getByRole('button', { name: 'Eintragen' }).click();
    await c.locator('#pruefung-eintragen .meldung.ok').waitFor();
    const P = sql(`select id from pruefung where titel='p70-Test Funktionen'`);
    pruef(sql(`select klasse_id from pruefung_klasse where pruefung_id=${P}`) === String(G), 'Prüfung gilt nur für die Gruppe');
    await a.goto(B + `/gruppen/${G}`);
    pruef(/p70-Test Funktionen/.test(await a.locator('#naechste').innerText()), 'Admin sieht sie oben als nächste Prüfung');
    pruef(/Mathematik/.test(await a.locator('#faecher').innerText()), 'Fach Mathematik unter „Fächer“');
    await a.goto(B + '/pruefungen');
    pruef(/p70-Test Funktionen/.test(await a.locator('main').innerText()), 'Mitglied sieht sie unter /pruefungen');
    await fremd.goto(B + '/pruefungen');
    pruef(!/p70-Test Funktionen/.test(await fremd.locator('main').innerText()), 'Lehrkraft außerhalb der Gruppe sieht sie nicht');
    pruef((await fremd.goto(B + `/pruefungen/${P}`)).status() === 404, '… auch nicht direkt');
    // Suche + Filter
    await a.goto(B + `/gruppen/${G}?q=nichtda`);
    pruef(/Nichts gefunden/.test(await a.locator('#naechste').innerText()), 'Suche ohne Treffer');
    await a.goto(B + `/gruppen/${G}?q=funktionen&fach=mathematik`);
    pruef(/p70-Test Funktionen/.test(await a.locator('#naechste').innerText()), 'Suche + Fach-Filter findet sie');

    console.log('7 Wunsch und Frage in der Gruppe');
    // Etappe 6.3: kein Link mehr in der Oberfläche („Stoff wünschen“ ist raus), die Seite selbst gibt es weiter
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.getByRole('link', { name: 'Wünsche der Gruppe' }).count()) === 0, 'Gruppenseite: kein Link „Wünsche der Gruppe“ mehr');
    await c.goto(B + `/wuensche?gruppe=${G}`);
    await c.fill('#wunsch-text', 'p70 Bitte Lernkarten zu linearen Funktionen');
    await c.getByRole('button', { name: 'Wunsch abschicken' }).click();
    await c.locator('.meldung.ok').waitFor();
    pruef(sql(`select klasse_id from wunsch where text like 'p70 Bitte%'`) === String(G), 'Wunsch hat klasse_id der Gruppe');
    await a.goto(B + `/wuensche?gruppe=${G}`);
    pruef(/p70 Bitte Lernkarten/.test(await a.locator('main').innerText()), 'anderes Mitglied sieht den Wunsch in der Gruppe');
    await a.goto(B + '/wuensche');
    pruef(!/p70 Bitte Lernkarten/.test(await a.locator('main').innerText()), '… aber nicht in der allgemeinen Liste');
    await c.goto(B + '/wuensche');
    pruef(/p70 Bitte Lernkarten/.test(await c.locator('main').innerText()), 'die Schreiberin sieht ihn auch unter /wuensche');
    await a.goto(B + `/fragen?gruppe=${G}`);
    await a.fill('#frage-text', 'p70 Was ist die Steigung genau?');
    await a.getByRole('button', { name: 'Auf die Liste setzen' }).click();
    await a.locator('.meldung.ok').waitFor();
    pruef(sql(`select klasse_id from lehrer_frage where text like 'p70 Was%'`) === String(G), 'Frage hat klasse_id der Gruppe');
    await c.goto(B + `/gruppen/${G}`);
    const wf = await c.locator('#wuensche-fragen').innerText();
    pruef(/p70 Was ist die Steigung/.test(wf) && !/p70 Bitte Lernkarten/.test(wf), 'Gruppenseite zeigt die Frage (Wünsche nicht mehr)');
    await fremd.goto(B + '/fragen');
    pruef(!/p70 Was ist die Steigung/.test(await fremd.locator('main').innerText()), 'Fremde sehen die Frage nicht unter /fragen');

    console.log('8 Datei in der Gruppe teilen');
    const r = await a.context().request.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ name: 'p70-mitschrift.pdf', fuer: 'mathematik', kurs: '', notiz: '', gruppe: String(G), eigen: '1' })}`, { data: Buffer.from('%PDF-1.4\np70\n%%EOF\n') });
    pruef(r.status() === 200, `hochgeladen (${r.status()})`);
    const M = sql(`select id from mitschrift where dateiname='p70-mitschrift.pdf'`);
    pruef(sql(`select klasse_id from mitschrift where id=${M}`) === String(G), 'Mitschrift hat klasse_id der Gruppe');
    await c.goto(B + `/gruppen/${G}`);
    pruef(/p70-mitschrift\.pdf/.test(await c.locator('#dateien').innerText()), 'Mitglied sieht die Datei auf der Gruppenseite');
    pruef((await c.context().request.get(`${B}/api/mitschriften/${M}`)).status() === 200, 'Mitglied lädt sie herunter');
    pruef((await fremd.context().request.get(`${B}/api/mitschriften/${M}`)).status() === 404, 'Fremde Lehrkraft nicht');
    const r2 = await fremd.context().request.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ name: 'p70-fremd.pdf', fuer: '', gruppe: String(G) })}`, { data: Buffer.from('%PDF-1.4\n') });
    pruef(r2.status() === 403, `Fremde können nichts in die Gruppe hochladen (${r2.status()})`);

    console.log('9 Gruppen-Admin: umbenennen, Rechte, verknüpfen, entfernen');
    await a.goto(B + `/gruppen/${G}`);
    await a.locator('#bearbeiten input[aria-label=Name]').fill('p70-Lerngruppe Mathe');
    await a.getByRole('button', { name: 'Umbenennen' }).click();
    // Etappe 8: der Link hängt am Namen – nach dem Umbenennen geht die Seite gleich auf den neuen Pfad
    await a.waitForURL((u) => u.pathname.startsWith('/gruppen/p70-lerngruppe-mathe-'));
    pruef(sql(`select name from klasse where id=${G}`) === 'p70-Lerngruppe Mathe', 'umbenannt');
    // Mitglieder dürfen keine Prüfungen mehr eintragen
    await a.getByLabel('Prüfungen und Termine eintragen').uncheck();
    await a.getByRole('button', { name: 'Rechte speichern' }).click();
    await a.locator('#bearbeiten .meldung.ok').waitFor();
    pruef(sql(`select rechte->>'pruefungen' from klasse where id=${G}`) === 'admins', 'Recht „Prüfungen eintragen“ nur für Admins');
    await c.goto(B + `/gruppen/${G}`);
    pruef((await c.locator('#pruefung-eintragen').count()) === 0, 'Mitglied sieht „Prüfung eintragen“ nicht mehr');
    // Verknüpfen: schueler.a ist in der Klasse 9a (Grunddaten)
    await a.reload();
    await a.locator('#gruppe-verknuepfen').selectOption({ label: '9a' });
    await a.getByRole('button', { name: 'Verknüpfung speichern' }).click();
    await a.locator('#bearbeiten .meldung.ok').waitFor();
    pruef(sql(`select k.name from klasse g join klasse k on k.id = g.verknuepft_mit_klasse_id where g.id=${G}`) === '9a', 'mit Klasse 9a verknüpft');
    await a.reload();
    pruef(/9a/.test(await a.locator('[data-test=verknuepft]').innerText()), 'Seite zeigt „verknüpft mit der Klasse 9a“');
    pruef(sql(`select count(*) from wunsch where klasse_id=${G}`) === '1', 'Inhalte bleiben in der Gruppe');
    // lehrer.b entfernen
    await a.locator('#mitglieder li', { hasText: 'Bernd' }).getByRole('button', { name: 'Entfernen' }).click();
    await a.waitForFunction(() => !document.querySelector('#mitglieder')?.textContent?.includes('Bernd'));
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${G} and user_id='${id('lehrer.b')}'`) === '0', 'lehrer.b entfernt');
    pruef((await lb.goto(B + `/gruppen/${G}`)).status() === 404, '… und sieht die Gruppe nicht mehr');

    console.log('10 Verlassen');
    await c.goto(B + `/gruppen/${G}`);
    await c.getByRole('button', { name: 'Gruppe verlassen' }).click();
    await c.waitForURL(B + '/gruppen');
    pruef(sql(`select count(*) from klassen_mitglied where klasse_id=${G} and user_id='${id('schueler.c')}'`) === '0', 'schueler.c ist ausgetreten');
    pruef((await c.goto(B + `/gruppen/${G}`)).status() === 404, '… und sieht die Gruppe nicht mehr');
    await a.goto(B + `/gruppen/${G}`);
    pruef((await a.getByRole('button', { name: 'Gruppe verlassen' }).count()) === 1, 'letztes Mitglied hat den Knopf');
    await a.getByRole('button', { name: 'Gruppe verlassen' }).click();
    await a.locator('#mitglieder .meldung.fehler').waitFor();
    pruef(/letzte Mitglied/.test(await a.locator('#mitglieder .meldung.fehler').innerText()), 'letztes Mitglied kann nicht gehen (soll löschen)');

    console.log('11 Alte Seiten laufen weiter');
    for (const [pfad, h1] of [['/wuensche', 'Stoff wünschen'], ['/fragen', 'Fragen für den Lehrer'], ['/mitschriften', 'Mitschrift hochladen'], ['/merkzettel', 'Merkzettel'], ['/abgaben', null]]) {
      const res = await a.goto(B + pfad);
      pruef(res.status() === 200 && (!h1 || (await a.locator('h1').first().innerText()) === h1), `${pfad} (${res.status()})`);
    }
    await a.goto(B + '/fragen');
    await a.fill('#frage-text', 'p70 Allgemeine Frage ohne Gruppe');
    await a.getByRole('button', { name: 'Auf die Liste setzen' }).click();
    await a.locator('.meldung.ok').waitFor();
    pruef(sql(`select coalesce(klasse_id::text, 'null') from lehrer_frage where text like 'p70 Allgemeine%'`) === 'null', 'Frage auf /fragen bleibt ohne Gruppe');
    const adm = await login(b, 'admin', 'testtest1234');
    await adm.goto(B + '/admin/klassen');
    pruef(!/p70-Lerngruppe/.test(await adm.locator('main').innerText()), 'Gruppen stehen nicht in Admin → Klassen');

    console.log('12 Löschen (mit Bestätigung)');
    await a.goto(B + `/gruppen/${G}`);
    await a.screenshot({ path: S + 'p70-gruppe.png', fullPage: true });
    await a.getByRole('button', { name: /Gruppe löschen/ }).click();
    pruef(await a.getByRole('button', { name: 'Endgültig löschen' }).isDisabled(), 'ohne Namen: Knopf aus');
    await a.getByLabel('Name zur Bestätigung').fill('p70-Lerngruppe Mathe');
    await a.getByRole('button', { name: 'Endgültig löschen' }).click();
    await a.waitForURL(B + '/gruppen');
    pruef(sql(`select count(*) from klasse where id=${G}`) === '0', 'Gruppe gelöscht');
    pruef(sql(`select count(*) from pruefung where id=${P}`) === '0', 'Prüfung der Gruppe mitgelöscht (nicht „für alle“)');
    pruef(sql(`select count(*) from wunsch where text like 'p70 Bitte%'`) === '0', 'Wunsch der Gruppe mitgelöscht');
    pruef(sql(`select coalesce(klasse_id::text, 'null') from mitschrift where id=${M}`) === 'null', 'geteilte Datei bleibt bei der Person');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { width: 390, height: 844 });
    await h.goto(B + '/gruppen');
    pruef(await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Handy: nichts ragt seitlich hinaus');
    const fehler = [a, c, lb, fremd, adm, h].flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser ${fehler.join(' | ')}`);
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    const dateien = sql(`select datei from mitschrift where dateiname like 'p70-%'`).split('\n').filter(Boolean);
    aufraeumen();
    for (const d of dateien) require('fs').rmSync(path.join(__dirname, '../../uploads', d), { force: true });
    sql(`delete from protokoll where text like '%Gruppe%#%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
