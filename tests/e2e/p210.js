// p210 – Handy- und iPad-Rundgang: die wichtigsten Seiten jeder Rolle auf 4 Geräten, mit Chromium UND WebKit (Safari-Engine)
// (Fehlersuche 15.12.2026: viele Fehler nur auf iPad/Handy – app/mobil-*.css)
// Geräte: iPhone SE (320 px), iPhone 13 (390 px), iPad Mini hoch (768 px), iPad Pro 11 quer (1194 px)
// Je Seite wird geprüft:
//   1 kein seitliches Scrollen (Seite nicht breiter als der Bildschirm)
//   2 keine Fehler im Browser (pageerror)
//   3 keine Eingabefelder unter 16 px Schrift (iOS zoomt sonst beim Antippen in die Seite)
//   4 untere Leiste: kein Text abgeschnitten („Hochlad…“)
//   5 am Seitenende verdeckt kein schwebender Knopf (Feedback, Tutor) einen Link oder Knopf
// WebKit (auf iPhone 13 und iPad hoch): läuft, wenn Playwright-WebKit installiert ist (CI: „npx playwright install --with-deps chromium webkit“), sonst
// nur Chromium mit Handy-/iPad-Einstellungen (Hinweis in der Ausgabe). P210_BILDER=<ordner>/ speichert Bildschirmfotos.
// schueler.a wird für den Test Testerin (Schalter selbst_bauen/erste_seite auf „tester“), danach wie vorher.
// P210_SEITEN=/tutor,/konto  prüft nur diese Seiten (zum Nachsehen nach einer Änderung).
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, webkit, devices } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.TEST_BASIS || 'http://localhost:3000';
const BILDER = process.env.P210_BILDER || '';
const NUR = (process.env.P210_SEITEN || '').split(',').filter(Boolean);
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; if (!c) console.log('  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();

const GERAETE = {
  'iPhone SE': { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } },
  'iPhone 13': devices['iPhone 13'],
  'iPad hoch': devices['iPad Mini'],
  'iPad quer': devices['iPad Pro 11 landscape'],
};
const WEBKIT_GERAETE = ['iPhone 13', 'iPad hoch'];
// Seiten je Rolle (Adressen stehen hier im Quelltext – tests/e2e/auswahl.mjs wählt den Test bei Änderungen daran)
const ROLLEN = [
  { name: 'Gast', login: null, seiten: ['/', '/login', '/registrieren', '/preise', '/funktionen', '/fuer-schulen', '/kontakt', '/hilfe'] },
  {
    name: 'Schüler:in', login: ['schueler.a', 'schueler.apass1'],
    seiten: ['/', '/faecher', '/mathematik', '/hochladen', '/erste-seite', '/uebungen', '/uebungen/neu', '/uebungen/notenrechner', '/uebungen/probe-matura', '/pruefungen', '/pruefungen/eintragen', '/tutor', '/gruppen', '/mitschriften', '/postfach', '/konto', '/konto/profil', '/konto/plan', '/freunde', '/formelsammlung'],
  },
  { name: 'Lehrkraft', login: ['lehrerin', 'lehrerin1234'], seiten: ['/', '/unterricht', '/unterricht/stoff', '/unterricht/material', '/unterricht/termine', '/kurse', '/konto'] },
  { name: 'Admin', login: ['admin', 'testtest1234'], seiten: ['/admin', '/admin/nutzer', '/admin/stoff', '/admin/email', '/admin/pruefungen', '/admin/klassen', '/admin/nutzung'] },
];

/** WebKit meldet beim Weiterblättern abgebrochene Abrufe (Vorladen, Service Worker) als Seitenfehler
 *  „… due to access control checks“ – das ist kein Fehler der App, sondern der Testablauf. */
const fehlerMerken = (p, e) => { const t = String(e); if (!/due to access control checks/.test(t)) p.__fehler.push(t.slice(0, 160)); };

/** Prüfungen 1, 3, 4, 5 im Browser (2 über pageerror) */
async function messen(p) {
  return p.evaluate(async () => {
    const W = document.documentElement.clientWidth;
    const sichtbar = (e) => {
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
      const b = e.getBoundingClientRect();
      return b.width > 2 && b.height > 2;
    };
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' „' + (e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim().slice(0, 30) + '“';
    const r = { breite: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W, klein: [], leiste: [], verdeckt: [], raus: [] };
    if (r.breite > 1) {
      // die äußersten Elemente, die rechts über den Bildschirm ragen (ohne solche in eigenen Scroll-Bereichen)
      const imScroller = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(x).overflowX)) return true; return false; };
      for (const e of document.querySelectorAll('body *')) {
        if (!sichtbar(e) || imScroller(e)) continue;
        const b = e.getBoundingClientRect();
        if (b.right > W + 1 && !(e.parentElement && e.parentElement.getBoundingClientRect().right > W + 1)) r.raus.push(name(e) + (typeof e.className === 'string' && e.className ? ' .' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ` bis ${Math.round(b.right)}px`);
      }
      // nichts Sichtbares gefunden: dann auch unsichtbare/winzige Elemente nennen (z. B. versteckte Eingabefelder)
      if (!r.raus.length) for (const e of document.querySelectorAll('body *')) { const b = e.getBoundingClientRect(); if (b.right > W + 1 && !imScroller(e)) r.raus.push('(unsichtbar) ' + name(e) + ` bis ${Math.round(b.right)}px`); }
      r.raus = r.raus.slice(0, 4);
    }
    for (const e of document.querySelectorAll('input, select, textarea')) {
      if (/^(checkbox|radio|range|file|hidden|submit|button|color|image)$/.test(e.type) || !sichtbar(e) || e.closest('[aria-hidden="true"]')) continue;
      const b = e.getBoundingClientRect();
      if (b.right < 0 || b.left > W) continue; // z. B. Honigtopf-Felder neben dem Bildschirm
      if (parseFloat(getComputedStyle(e).fontSize) < 15.5) r.klein.push(name(e) + ' ' + getComputedStyle(e).fontSize);
    }
    for (const e of document.querySelectorAll('.unten-text')) if (sichtbar(e) && e.scrollWidth > e.clientWidth + 1) r.leiste.push(e.textContent.trim());
    // ans Seitenende: verdeckt ein schwebender Knopf etwas Anklickbares?
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((x) => setTimeout(x, 250));
    const schwebend = [...document.querySelectorAll('body *')].filter((e) => {
      const s = getComputedStyle(e);
      return s.position === 'fixed' && sichtbar(e) && e.matches('button, a, [role=button]') && !e.closest('nav, .unten-leiste, header, dialog, [role=dialog]');
    });
    const H = window.innerHeight;
    for (const k of schwebend) {
      const kb = k.getBoundingClientRect();
      if (kb.width > W * 0.6) continue; // breite Leisten (Cookie-Hinweis o. Ä.) sind keine schwebenden Knöpfe
      for (const z of document.querySelectorAll('main a, main button, footer a, footer button, main select, main input')) {
        if (z === k || k.contains(z) || z.contains(k) || !sichtbar(z) || getComputedStyle(z).position === 'fixed') continue;
        const zb = z.getBoundingClientRect();
        if (zb.bottom < 0 || zb.top > H) continue;
        const ueber = Math.max(0, Math.min(kb.right, zb.right) - Math.max(kb.left, zb.left)) * Math.max(0, Math.min(kb.bottom, zb.bottom) - Math.max(kb.top, zb.top));
        if (ueber > 0.3 * zb.width * zb.height) {
          const mitte = document.elementFromPoint((Math.max(kb.left, zb.left) + Math.min(kb.right, zb.right)) / 2, (Math.max(kb.top, zb.top) + Math.min(kb.bottom, zb.bottom)) / 2);
          if (mitte && (k === mitte || k.contains(mitte))) r.verdeckt.push(name(k) + ' über ' + name(z));
        }
      }
    }
    r.klein = [...new Set(r.klein)].slice(0, 3);
    r.verdeckt = [...new Set(r.verdeckt)].slice(0, 3);
    return r;
  });
}

/** Promise mit Zeitlimit – ein hängender Browser-Befehl darf den Test nie anhalten (CI-Job-Limit) */
const frist = (pr, ms, was) => Promise.race([pr, new Promise((_, nein) => setTimeout(() => nein(new Error(`${was}: keine Antwort nach ${ms / 1000}s`)), ms))]);

async function anmelden(b, geraet, login) {
  const ctx = await b.newContext({ ...geraet, locale: 'de-AT', timezoneId: 'Europe/Vienna', reducedMotion: 'reduce' });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => fehlerMerken(p, e));
  p.on('dialog', (d) => d.accept());
  if (login) {
    sql(`delete from rate_limit; delete from login_fehlversuch`);
    await p.goto(B + '/login', { waitUntil: 'networkidle' });
    await p.fill('#benutzername', login[0]);
    await p.click('#mit-passwort');
    // WebKit: kam der Klick vor dem Laden des JavaScripts an, lädt die Seite neu – dann noch einmal
    if (!(await p.locator('#passwort').waitFor({ timeout: 8000 }).then(() => true, () => false))) {
      await p.goto(B + '/login', { waitUntil: 'networkidle' });
      await p.fill('#benutzername', login[0]);
      await p.click('#mit-passwort');
    }
    await p.fill('#passwort', login[1]);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
  }
  return p;
}

(async () => {
  // Schüler-Seiten hinter Schaltern (/hochladen = selbst_bauen, /erste-seite = erste_seite): schueler.a als Testerin, mind. 14
  const vorher = sql(`select tester::text || '|' || coalesce(mind14::text, '') from "user" where username = 'schueler.a'`);
  const schalterVorher = sql(`select schluessel || '|' || stufe || '|' || coalesce(schule_id::text, '') from funktion_schalter where schluessel in ('selbst_bauen', 'erste_seite')`).split('\n').filter(Boolean);
  sql(`update "user" set tester = true, mind14 = true where username = 'schueler.a'`);
  for (const k of ['selbst_bauen', 'erste_seite']) sql(`insert into funktion_schalter (schluessel, stufe) values ('${k}', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  const engines = [['Chromium', chromium]];
  try { const w = await webkit.launch(); await w.close(); engines.push(['WebKit', webkit]); } catch { console.log('(WebKit nicht installiert – nur Chromium mit Handy-/iPad-Einstellungen)'); }
  if (BILDER) fs.mkdirSync(BILDER, { recursive: true });
  try {
    for (const [ename, engine] of engines) {
      const b = await engine.launch();
      for (const rolle of ROLLEN) {
        const seiten = NUR.length ? rolle.seiten.filter((s) => NUR.includes(s)) : rolle.seiten;
        if (!seiten.length) continue;
        for (const [gname, g] of Object.entries(GERAETE)) {
          // WebKit nur auf iPhone 13 und iPad hoch (die Breiten deckt Chromium ab; spart Zeit in der CI)
          if (ename === 'WebKit' && !WEBKIT_GERAETE.includes(gname)) continue;
          const geraet = g;
          console.log(`${ename} · ${rolle.name} · ${gname}`);
          let p;
          try { p = await frist(anmelden(b, geraet, rolle.login), 90000, 'Anmelden'); } catch (e) { pruef(false, `${rolle.name} anmelden (${gname}): ${e.message.split('\n')[0]}`); continue; }
          for (const s of seiten) {
            const wo = `${ename} ${gname} ${rolle.name} ${s}`;
            p.__fehler = [];
            try {
              const antw = await frist(p.goto(B + s, { waitUntil: 'load', timeout: 30000 }), 40000, 'Seite laden');
              await p.waitForTimeout(500);
              pruef(antw && antw.status() < 400, `${wo}: Seite lädt (${antw && antw.status()})`);
              const m = await frist(messen(p), 30000, 'Messen');
              pruef(m.breite <= 1, `${wo}: ${m.breite}px breiter als der Bildschirm – ${m.raus.join(', ')}`);
              pruef(m.klein.length === 0, `${wo}: Felder unter 16 px (iOS zoomt): ${m.klein.join(', ')}`);
              pruef(m.leiste.length === 0, `${wo}: untere Leiste abgeschnitten: ${m.leiste.join(', ')}`);
              pruef(m.verdeckt.length === 0, `${wo}: schwebender Knopf verdeckt ${m.verdeckt.join(', ')}`);
              pruef(p.__fehler.length === 0, `${wo}: Fehler im Browser ${p.__fehler.slice(0, 2).join(' | ')}`);
              // Bildschirmfoto ist nur zum Ansehen (kein Testfehler); über 32767 px Höhe nur der sichtbare Teil
              if (BILDER) {
                const pfad = `${BILDER}${ename}-${gname.replace(/\s/g, '')}-${rolle.login ? rolle.login[0] : 'gast'}${s.replace(/\//g, '_')}.png`;
                await frist(p.screenshot({ path: pfad, fullPage: true, timeout: 20000 }), 30000, 'Foto').catch(() => frist(p.screenshot({ path: pfad, timeout: 10000 }), 15000, 'Foto').catch(() => {}));
              }
            } catch (e) {
              pruef(false, `${wo}: ${e.message.split('\n')[0]}`);
              // nach einem Hänger mit einer frischen Seite weiter (gleiche Anmeldung)
              if (/keine Antwort/.test(e.message)) { const alt = p; p = await alt.context().newPage(); p.__fehler = []; p.on('pageerror', (x) => fehlerMerken(p, x)); p.on('dialog', (d) => d.accept()); alt.close().catch(() => {}); }
            }
          }
          await frist(p.context().close(), 20000, 'Schließen').catch(() => {});
        }
      }
      await b.close();
    }
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    sql(`delete from rate_limit; delete from login_fehlversuch`);
    const [t, m] = vorher.split('|');
    sql(`update "user" set tester = ${t === 'true'}, mind14 = ${m === '' ? 'null' : m === 'true'} where username = 'schueler.a'`);
    sql(`delete from funktion_schalter where schluessel in ('selbst_bauen', 'erste_seite')`);
    for (const z of schalterVorher) { const [k, st, sch] = z.split('|'); sql(`insert into funktion_schalter (schluessel, stufe, schule_id) values ('${k}', '${st}', ${sch || 'null'})`); }
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
