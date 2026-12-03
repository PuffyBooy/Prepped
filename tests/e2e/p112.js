// Schulsuche (lib/schulsuche.ts, lib/schulen.ts schulenSuchen, app/api/schulen/suche, app/schulen):
// 1 Einheitstest der Suche (tests/einheit/schulsuche.ts): Akzente, Umlaute, Adresse, Wiener Bezirke, Tippfehler, Tempo
// 2 Suche ohne Login über /api/schulen/suche: „sacre coeur“ findet „Sacré-Cœur“, auch per Straße, PLZ, Wiener Bezirk,
//   „St Polten“, „Mueller“ und mit Tippfehler; Antwort enthält die Straße; aufgelassene Schulen nicht
// 3 Neue Schule per SQL: sofort auffindbar (die Suche im Speicher merkt Änderungen)
// 4 /schulen?q=…: Treffer mit Adresse
// Am Ende: Test-Schulen weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { execFileSync } = require('child_process');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const REPO = path.resolve(__dirname, '../..');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();

async function suche(q) {
  const r = await fetch(B + '/api/schulen/suche?q=' + encodeURIComponent(q));
  const j = r.ok ? await r.json() : { schulen: [] };
  return j.schulen;
}
const findet = async (q, slug) => (await suche(q)).some((s) => s.slug === slug);

const aufraeumen = () => sql(`delete from schule where slug like 'p112-%'`);

(async () => {
  try {
    console.log('1 Einheitstest der Suche');
    let ausgabe = '';
    let einheitOk = true;
    try {
      ausgabe = execFileSync('npx', ['tsx', 'tests/einheit/schulsuche.ts'], { cwd: REPO, stdio: ['pipe', 'pipe', 'pipe'] }).toString();
    } catch (e) {
      einheitOk = false;
      ausgabe = String(e.stdout ?? '') + String(e.stderr ?? '');
    }
    pruef(einheitOk, 'tests/einheit/schulsuche.ts läuft durch' + (einheitOk ? '' : ': ' + ausgabe.slice(-600)));

    aufraeumen();
    sql(`insert into schule (slug, name, ort, plz, strasse, bundesland, schultyp, status) values
      ('p112-sacre-coeur', 'P112 Privatgymnasium Sacré-Cœur', 'Wien', '1030', 'Rennweg 31', 'Wien', 'AHS', 'verzeichnis'),
      ('p112-mueller', 'P112 Bundesgymnasium Müllergasse', 'St. Pölten', '3100', 'Schulgasse 2', 'Niederösterreich', 'AHS', 'verzeichnis')`);
    sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status, aufgelassen_am) values
      ('p112-alt', 'P112 Alte Sacré-Cœur Schule', 'Wien', '1030', 'Wien', 'AHS', 'verzeichnis', current_date)`);

    console.log('2 Suche ohne Login');
    const j = await suche('p112 sacre coeur');
    pruef(j.some((s) => s.slug === 'p112-sacre-coeur'), '„p112 sacre coeur“ findet „Sacré-Cœur“');
    pruef(j.find((s) => s.slug === 'p112-sacre-coeur')?.strasse === 'Rennweg 31', 'Antwort enthält die Straße');
    pruef(!j.some((s) => s.slug === 'p112-alt'), 'aufgelassene Schule nicht dabei');
    for (const [q, slug, was] of [
      ['P112 SACRÉ-CŒUR', 'p112-sacre-coeur', 'Großbuchstaben, Akzente, Bindestrich'],
      ['p112 Sacre-Coeur Wien', 'p112-sacre-coeur', 'mit Ort'],
      ['p112 rennweg', 'p112-sacre-coeur', 'Straße'],
      ['p112 rennweg 31', 'p112-sacre-coeur', 'Straße mit Hausnummer'],
      ['p112 1030', 'p112-sacre-coeur', 'PLZ'],
      ['p112 landstrasse', 'p112-sacre-coeur', 'Wiener Bezirk (3., Landstraße)'],
      ['p112 wien 3', 'p112-sacre-coeur', '„wien 3“'],
      ['p112 sacre ceur', 'p112-sacre-coeur', 'Tippfehler'],
      ['p112 st polten', 'p112-mueller', '„St Polten“ = „St. Pölten“'],
      ['p112 sankt pölten', 'p112-mueller', '„Sankt Pölten“ = „St. Pölten“'],
      ['p112 muellergasse', 'p112-mueller', '„Mueller“ = „Müller“'],
      ['p112 schulg', 'p112-mueller', 'Anfang der Straße'],
      ['p112 bundesgymnasuim', 'p112-mueller', 'Tippfehler „bundesgymnasuim“'],
    ]) pruef(await findet(q, slug), `„${q}“ findet ${slug} (${was})`);
    pruef(!(await findet('p112 1040', 'p112-sacre-coeur')), 'andere PLZ findet sie nicht');
    pruef(!(await findet('p112 graz', 'p112-sacre-coeur')), 'anderer Ort findet sie nicht');

    console.log('3 Änderung per SQL: sofort auffindbar');
    sql(`update schule set strasse = 'Neue Gasse 7' where slug = 'p112-mueller'`);
    pruef(await findet('p112 neue gasse', 'p112-mueller'), 'geänderte Straße sofort gefunden');
    sql(`insert into schule (slug, name, ort, plz, bundesland, schultyp, status) values ('p112-neu', 'P112 Höhere Lehranstalt Ödenburg', 'Graz', '8010', 'Steiermark', 'BHS', 'verzeichnis')`);
    pruef(await findet('p112 hohere lehranstalt odenburg', 'p112-neu'), 'neue Schule sofort gefunden (ohne Umlaute getippt)');

    console.log('4 /schulen?q=…');
    const r = await fetch(B + '/schulen?q=' + encodeURIComponent('p112 sacre coeur'));
    const html = r.ok ? await r.text() : '';
    pruef(r.ok && html.includes('Sacré-Cœur') && html.includes('Rennweg 31'), '/schulen zeigt den Treffer mit Adresse');
  } catch (e) {
    fail++;
    console.log('  ✗ Fehler:', e);
  } finally {
    try { aufraeumen(); } catch {}
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
