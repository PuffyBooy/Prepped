// Zertifikats-Prüfung für den gemeinsamen Eingang (on-demand TLS, eingang/Caddyfile): /api/intern/tls-erlaubt antwortet
// ohne Login, erlaubt nur die Basis-Domain (BASIS_DOMAIN=prepped.at, lauf.sh) und ihre festen Subdomains, und sagt
// Anfragen von außen (öffentliche IP in X-Forwarded-For / X-Real-IP) nichts: 404
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const frag = (domain, kopf = {}, methode = 'GET') =>
  fetch(B + '/api/intern/tls-erlaubt' + (domain === null ? '' : '?domain=' + encodeURIComponent(domain)), { method: methode, headers: kopf, redirect: 'manual' });
const code = async (...a) => (await frag(...a)).status;

(async () => {
  try {
    console.log('1 Erlaubte Adressen (Basis-Domain und feste Subdomains), ohne Login');
    for (const d of ['prepped.at', 'www.prepped.at', 'test.prepped.at', 'test-sc.prepped.at', 'sacrecoeur.prepped.at']) {
      pruef((await code(d)) === 200, `${d} → 200`);
    }
    const r = await frag('prepped.at');
    pruef((await r.text()) === 'ja' && r.headers.get('cache-control') === 'no-store', 'Antwort „ja“, nicht zwischengespeichert');
    pruef(!(r.headers.get('set-cookie') || '').length, 'setzt kein Cookie');
    pruef((await code('PREPPED.AT')) === 200 && (await code('sacrecoeur.prepped.at.')) === 200, 'Groß-/Kleinschreibung und Punkt am Ende egal');

    console.log('2 Nicht erlaubt → 404 (kein Zertifikat)');
    for (const d of ['evil.example.com', 'prepped.at.evil.com', 'xprepped.at', 'schule.prepped.at', 'a.test.prepped.at', 'www.sacrecoeur.prepped.at', 'prepped.at:443', '*.prepped.at', 'prepped.at/x', '', 'localhost', '127.0.0.1']) {
      pruef((await code(d)) === 404, `${JSON.stringify(d)} → 404`);
    }
    pruef((await code(null)) === 404, 'ohne domain → 404');
    pruef((await code('a'.repeat(64) + '.prepped.at')) === 404, 'zu langer Name → 404');

    console.log('3 Vom Server selbst bzw. aus dem Docker-Netz: erlaubt');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '127.0.0.1' })) === 200, 'X-Forwarded-For 127.0.0.1 → 200');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '172.18.0.1' })) === 200, 'X-Forwarded-For 172.18.0.1 (Docker) → 200');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '::1', 'X-Real-IP': '10.0.0.5' })) === 200, '::1 und 10.0.0.5 → 200');

    console.log('4 Von außen (über Eingang oder nginx): 404, auch für erlaubte Adressen');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '8.8.8.8' })) === 404, 'X-Forwarded-For 8.8.8.8 → 404');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '8.8.8.8, 172.18.0.1' })) === 404, 'öffentliche IP irgendwo in der Kette → 404');
    pruef((await code('prepped.at', { 'X-Real-IP': '203.0.113.7' })) === 404, 'X-Real-IP 203.0.113.7 (nginx) → 404');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '2001:db8::1' })) === 404, 'öffentliche IPv6 → 404');
    pruef((await code('prepped.at', { 'X-Forwarded-For': '172.32.0.1' })) === 404, '172.32.0.1 ist nicht privat → 404');
    pruef((await code('prepped.at', { 'X-Forwarded-For': 'unbekannt' })) === 404, 'unlesbare Angabe → 404');

    console.log('5 Nur GET; der Rest der Seite bleibt hinter dem Login');
    pruef((await code('prepped.at', {}, 'POST')) === 405, 'POST → 405');
    const andere = await fetch(B + '/api/intern/gibt-es-nicht', { redirect: 'manual' });
    pruef(andere.status === 401, `andere /api/intern/-Adressen brauchen weiter ein Login (${andere.status})`);
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
