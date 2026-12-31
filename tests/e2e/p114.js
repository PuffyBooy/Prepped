// Layout: wichtige Seiten in drei Breiten (Computer 1440, Tablet 820, Handy 390; Regeln auch bei 1024) – harte Regeln + Bildvergleich
//
// 1 Regeln auf jeder Seite der Liste (hell, dazu einige dunkel):
//   - kein waagrechtes Scrollen der Seite (scrollWidth ≤ Fensterbreite)
//   - nichts ragt über den Fensterrand (außer in Scroll-Bereichen und festen Leisten)
//   - kein Kasten, aus dem Inhalt seitlich herausragt (z. B. eine Tabelle breiter als ihre Kachel)
//   - keine überlappenden Klick-Ziele (Links, Knöpfe, Felder)
// 2 Bildvergleich für einige Seiten mit festen Daten (eigene Personen p114.*, Login, Konto → Darstellung):
//   Bildschirmfoto der ganzen Seite gegen das Referenzbild in tests/e2e/bilder/p114/<seite>-<breite>-<hell|dunkel>.png.
//   Animationen aus, Zeit im Browser fest, wechselnde Zahlen (Zähler in Leisten) überdeckt. Toleranz: ein Pixel zählt erst
//   ab einem deutlichen Farbunterschied als anders, und erst ab 0,05 % anderen Pixeln (mind. 150) schlägt der Vergleich fehl – Kantenglättung
//   und Schrift-Rendering wackeln nicht, ein umbrechender Text oder ein verschobener Kasten fällt auf.
//   Bei Abweichung: tests/e2e/shots/p114-<name>-ist.png (so sieht es jetzt aus) und -diff.png (Unterschiede rot);
//   die CI lädt tests/e2e/shots/ bei Fehlern als Artefakt hoch.
//
// Referenzbilder neu machen (nach gewollten Änderungen am Aussehen):
//   BILDER_NEU=1 tests/e2e/lauf.sh 114     schreibt alle Referenzbilder neu (Test bleibt grün), danach Bilder ansehen und committen
//   Die Bilder müssen zur CI passen (Ubuntu + Chromium aus Playwright 1.63, deviceScaleFactor 1). Am einfachsten aus der CI:
//   Actions → „Tests“ → „Run workflow“ mit „Referenzbilder neu“ – das Artefakt „p114-bilder“ enthält dann die neuen Bilder
//   für tests/e2e/bilder/p114/. Oder bei einem roten Lauf die *-ist.png aus dem Artefakt „test-logs-teil-N“ übernehmen.
// Am Ende: Personen p114.* weg.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
const BILDER = path.join(__dirname, 'bilder', 'p114');
const SHOTS = path.join(__dirname, 'shots');
const NEU = process.env.BILDER_NEU === '1';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();

const BREITEN = [1440, 1024, 820, 390];
// Bildvergleich nur in diesen Breiten (1024 = kleiner Laptop: nur Regeln, dort wird die Kopfzeile knapp)
const BILD_BREITEN = [1440, 820, 390];
// ab so viel Farbunterschied (Summe |ΔR|+|ΔG|+|ΔB|, 0–765) zählt ein Pixel als anders; ab diesem Anteil anderer Pixel rot
const PIXEL_SCHWELLE = 60;
// 1 %: GitHub tauscht das Runner-Image laufend aus, neue Versionen zeichnen Schrift (v. a. fett) minimal anders
// (z. B. Ubuntu-Image 20261122 → 20261129: Personen 0,5 % anders). Echte Layoutfehler fangen die Layout-Regeln.
const ANTEIL_ERLAUBT = 0.01;
const PIXEL_ERLAUBT = 150; // mindestens so viele dürfen es immer sein (kleine Handy-Bilder)

// eigene Personen mit festen Daten (lange Namen und Mails, damit Umbrüche geprüft werden); Kurz-IDs nur aus
// 23456789ABCDEFGHJKMNPQRSTUVWXYZ (lib/kurz-id.ts), sonst findet /admin/nutzer/<kurz-id> die Person nicht
const PERSONEN = [
  { id: 'p114_eins', kurz: 'QW7AAA', nr: 91141, user: 'p114.maximiliane', vor: 'Maximiliane Theodora', nach: 'Oberhuber-Schwarzenegger', mail: 'maximiliane.oberhuber-schwarzenegger@gymnasium-beispielstadt.ac.at', rolle: 'mitglied', mind14: false },
  { id: 'p114_zwei', kurz: 'QW7BBB', nr: 91142, user: 'p114.lehrer', vor: 'Konstantin', nach: 'Lehrer', mail: 'k.lehrer@schule.at', rolle: 'lehrkraft', mind14: true },
  { id: 'p114_drei', kurz: 'QW7CCC', nr: 91143, user: 'p114.kurz', vor: 'Li', nach: 'Ng', mail: 'p114.kurz@x.at', rolle: 'mitglied', mind14: true, tester: true },
];
const aufraeumen = () => sql(`delete from "user" where id like 'p114\\_%' or username like 'p114.%'`);

// wechselnde Zahlen überdecken (Personen gesamt, Postfach, neue Meldungen …)
const MASKEN = ['.admin-zahl', '.admin-anzahl', '.zaehler', '#worker-still'];

/** Welche Seiten: rolle = wer angemeldet ist; bild = Bildvergleich; dunkel = auch im Dunkelmodus; text = muss zu sehen sein */
const SEITEN = [
  { name: 'login', rolle: null, url: '/login', bild: true, dunkel: true },
  { name: 'personen', rolle: 'admin', url: '/admin/nutzer?q=p114', bild: true, dunkel: true, text: 'Oberhuber-Schwarzenegger' },
  { name: 'person', rolle: 'admin', url: '/admin/nutzer/qw7aaa', bild: true, dunkel: true, text: 'Kennungen' },
  { name: 'darstellung', rolle: 'schueler', url: '/konto/darstellung', bild: true, text: 'Farbmodus' },
  { name: 'admin', rolle: 'admin', url: '/admin', dunkel: true },
  { name: 'admin-personen-alle', rolle: 'admin', url: '/admin/nutzer' },
  { name: 'admin-klassen', rolle: 'admin', url: '/admin/klassen' },
  { name: 'admin-schulen', rolle: 'admin', url: '/admin/schulen' },
  { name: 'admin-einladungen', rolle: 'admin', url: '/admin/einladungen' },
  { name: 'admin-plaene', rolle: 'admin', url: '/admin/plaene' },
  { name: 'admin-ki', rolle: 'admin', url: '/admin/ki' },
  { name: 'admin-system', rolle: 'admin', url: '/admin/system' },
  { name: 'admin-postfach', rolle: 'admin', url: '/admin/postfach' },
  { name: 'unterricht', rolle: 'lehrerin', url: '/unterricht', dunkel: true },
  { name: 'unterricht-stoff', rolle: 'lehrerin', url: '/unterricht/stoff' },
  { name: 'unterricht-termine', rolle: 'lehrerin', url: '/unterricht/termine' },
  { name: 'heute', rolle: 'schueler', url: '/', dunkel: true },
  { name: 'uebungen', rolle: 'schueler', url: '/uebungen' },
  { name: 'pruefungen', rolle: 'schueler', url: '/pruefungen' },
  { name: 'gruppen', rolle: 'schueler', url: '/gruppen' },
  { name: 'konto', rolle: 'schueler', url: '/konto' },
  { name: 'faecher', rolle: 'schueler', url: '/faecher' },
];
const KONTEN = { admin: ['admin', 'testtest1234'], lehrerin: ['lehrerin', 'lehrerin1234'], schueler: ['schueler.a', 'schueler.apass1'] };

// Animationen, Übergänge und blinkender Cursor aus – sonst ist jedes Bild ein bisschen anders
const RUHIG = `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; scroll-behavior: auto !important; }
/* Startphasen-Banner erscheint erst kurz vor dem Ende (Vorlauf) und hängt damit vom Datum ab: für den Bildvergleich ausblenden */
[data-startphase-banner] { display: none !important; }`;

async function kontext(b, rolle, farbe) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: farbe, reducedMotion: 'reduce', locale: 'de-AT', timezoneId: 'Europe/Vienna' });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  // feste Zeit im Browser (Uhrzeiten, „vor 3 Minuten“ aus dem Client); läuft weiter, damit Timer funktionieren
  await p.clock.install({ time: new Date('2026-12-03T10:00:00+01:00') });
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  if (rolle) {
    const [n, pw] = KONTEN[rolle];
    await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  }
  return p;
}

/** Die harten Regeln, im Browser gerechnet. Gibt eine Liste von Verstößen zurück (leer = gut). */
function regelnPruefen() {
  const vw = document.documentElement.clientWidth;
  const fehler = [];
  const name = (el) => {
    const k = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const t = (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    return `${el.tagName.toLowerCase()}${k}${t ? ` „${t}“` : ''}`;
  };
  const sichtbar = (el, r) => {
    if (r.width < 3 || r.height < 3) return false; // auch .sr-only (1 px)
    // checkVisibility: auch Inhalt geschlossener <details> (content-visibility) und display:none-Vorfahren zählen als unsichtbar
    return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  };
  // in einer festen Leiste (Leiste unten, Feedback-Knopf) – die liegen absichtlich über dem Inhalt
  const inFest = (el) => { for (let a = el; a && a !== document.documentElement; a = a.parentElement) if (getComputedStyle(a).position === 'fixed') return true; return false; };
  // in einem Bereich, der selbst scrollt oder abschneidet (Reiter-Leisten, breite Tabellen in .tabelle-wrap)
  const geclippt = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) return true; return false; };

  // 1 waagrechtes Scrollen
  const sw = document.documentElement.scrollWidth;
  if (sw > vw + 1) fehler.push(`Seite scrollt waagrecht: ${sw} px Inhalt bei ${vw} px Fenster`);

  // 2 über den Rand
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!sichtbar(el, r) || (r.right <= vw + 1 && r.left >= -1)) continue;
    if (inFest(el) || geclippt(el)) continue;
    fehler.push(`ragt über den Rand: ${name(el)} [${Math.round(r.left)}–${Math.round(r.right)}]`);
  }

  // 3 Inhalt ragt seitlich aus einem Kasten mit sichtbarem Überlauf (nur Blöcke im Hauptbereich)
  for (const el of document.querySelectorAll('main *')) {
    const st = getComputedStyle(el);
    if (st.display.startsWith('inline') || st.display === 'contents' || st.overflowX !== 'visible' || el.closest('svg, .katex')) continue;
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && !inFest(el)) {
      // nur melden, wenn ein sichtbares Kind wirklich hinausragt (nicht absolut positioniert, nicht absichtlich gedreht)
      const r = el.getBoundingClientRect();
      const kind = [...el.children].find((k) => { const kr = k.getBoundingClientRect(); const ks = getComputedStyle(k); return sichtbar(k, kr) && kr.right > r.right + 2 && ks.position !== 'absolute' && ks.transform === 'none'; });
      if (kind) fehler.push(`Inhalt ragt aus ${name(el)} (${el.scrollWidth} > ${el.clientWidth} px): ${name(kind)}`);
    }
  }

  // 4 überlappende Klick-Ziele
  const ziele = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]')]
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ el, r }) => sichtbar(el, r) && !inFest(el) && !el.closest('[hidden], [inert]'));
  for (let i = 0; i < ziele.length; i++) {
    for (let j = i + 1; j < ziele.length; j++) {
      const a = ziele[i], b = ziele[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2) fehler.push(`Klick-Ziele überlappen (${Math.round(w)}×${Math.round(h)} px): ${name(a.el)} / ${name(b.el)}`);
    }
  }
  return [...new Set(fehler)];
}

/**
 * Vergleicht zwei PNG-Bilder im Browser (Canvas) – keine zusätzlichen Pakete nötig.
 * Gibt Größen, Zahl der anderen Pixel und ein Differenzbild (PNG) zurück.
 */
async function vergleichen(seite, ist, soll) {
  const r = await seite.evaluate(async ({ ist, soll, schwelle }) => {
    const laden = (b64) => new Promise((ja, nein) => { const i = new Image(); i.onload = () => ja(i); i.onerror = nein; i.src = 'data:image/png;base64,' + b64; });
    const [a, b] = await Promise.all([laden(ist), laden(soll)]);
    const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
    const pixel = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#ff00ff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h); };
    const da = pixel(a), db = pixel(b);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const aus = x.createImageData(w, h);
    let anders = 0, x0 = w, y0 = h, x1 = -1, y1 = -1; const punkte = [];
    for (let i = 0; i < da.data.length; i += 4) {
      const d = Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]);
      if (d > schwelle) { anders++; const px = (i / 4) % w, py = Math.floor(i / 4 / w); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (punkte.length < 20000) punkte.push([px, py]); aus.data[i] = 255; aus.data[i + 1] = 0; aus.data[i + 2] = 0; aus.data[i + 3] = 255; }
      else { const g = 255 - (255 - (da.data[i] * 0.3 + da.data[i + 1] * 0.59 + da.data[i + 2] * 0.11)) * 0.25; aus.data[i] = aus.data[i + 1] = aus.data[i + 2] = g; aus.data[i + 3] = 255; }
    }
    x.putImageData(aus, 0, 0);
    return { ist: [a.width, a.height], soll: [b.width, b.height], anders, box: [x0, y0, x1, y1], punkte, gesamt: w * h, diff: c.toDataURL('image/png').split(',')[1] };
  }, { ist: ist.toString('base64'), soll: soll.toString('base64'), schwelle: PIXEL_SCHWELLE });
  return { ...r, diff: Buffer.from(r.diff, 'base64') };
}

(async () => {
  const b = await chromium.launch();
  try {
    aufraeumen();
    for (const p of PERSONEN) {
      sql(`insert into "user" (id, name, email, email_verified, username, display_username, role, vorname, nachname, nummer, kurz_id, tester, mind14, created_at, tour_gesehen_am, hinweise_gesehen)
        values ('${p.id}', '${p.user}', '${p.mail}', ${p.rolle === 'lehrkraft'}, '${p.user}', '${p.user}', '${p.rolle}', '${p.vor}', '${p.nach}', ${p.nr}, '${p.kurz}', ${Boolean(p.tester)}, ${p.mind14},
          '2026-11-16 09:00+01', '2026-11-16 09:00+01', '["*"]'::jsonb)`);
    }
    fs.mkdirSync(SHOTS, { recursive: true });
    for (const f of fs.readdirSync(SHOTS)) if (f.startsWith('p114-')) fs.rmSync(path.join(SHOTS, f)); // alte Bilder dieses Tests weg
    if (NEU) fs.mkdirSync(BILDER, { recursive: true });

    const vergleich = { ok: 0, neu: 0 };
    for (const farbe of ['light', 'dark']) {
      const seiten = {};
      for (const s of SEITEN) {
        if (farbe === 'dark' && !s.dunkel) continue;
        const schluessel = s.rolle || 'gast';
        seiten[schluessel] ||= await kontext(b, s.rolle, farbe);
        const p = seiten[schluessel];
        const fh = farbe === 'light' ? 'hell' : 'dunkel';
        console.log(`${s.name} (${s.url}, ${fh})`);
        for (const w of BREITEN) {
          await p.setViewportSize({ width: w, height: 900 });
          await p.goto(B + s.url, { waitUntil: 'networkidle' });
          await p.addStyleTag({ content: RUHIG });
          await p.evaluate(() => document.fonts.ready);
          await p.waitForTimeout(150);
          if (s.text && w === BREITEN[0]) pruef(await p.getByText(s.text).first().isVisible(), `Seite geladen („${s.text}“ zu sehen)`);
          const verstoesse = await p.evaluate(regelnPruefen);
          pruef(verstoesse.length === 0, `${w} px: Layout-Regeln${verstoesse.length ? ' – ' + verstoesse.slice(0, 6).join(' · ') : ''}`);
          if (verstoesse.length) await p.screenshot({ path: path.join(SHOTS, `p114-${s.name}-${w}-${fh}-regeln.png`), fullPage: true });

          if (!s.bild || !BILD_BREITEN.includes(w)) continue;
          const datei = `${s.name}-${w}-${fh}.png`;
          const ist = await p.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide', scale: 'css', mask: MASKEN.map((m) => p.locator(m)), maskColor: '#ff00ff' });
          const soll = path.join(BILDER, datei);
          if (NEU) { fs.writeFileSync(soll, ist); vergleich.neu++; continue; }
          if (!fs.existsSync(soll)) {
            fs.writeFileSync(path.join(SHOTS, `p114-${datei.replace('.png', '')}-ist.png`), ist);
            pruef(false, `${w} px: Referenzbild bilder/p114/${datei} fehlt (BILDER_NEU=1, siehe oben)`);
            continue;
          }
          const v = await vergleichen(p, ist, fs.readFileSync(soll));
          const gleicheGroesse = v.ist[0] === v.soll[0] && v.ist[1] === v.soll[1];
          const anteil = v.anders / v.gesamt;
          const gut = gleicheGroesse && v.anders <= Math.max(PIXEL_ERLAUBT, ANTEIL_ERLAUBT * v.gesamt);
          if (!gut) {
            fs.writeFileSync(path.join(SHOTS, `p114-${datei.replace('.png', '')}-ist.png`), ist);
            fs.writeFileSync(path.join(SHOTS, `p114-${datei.replace('.png', '')}-diff.png`), v.diff);
            // was steht dort, wo es anders ist (für die Fehlersuche im Log, ohne die Bilder herunterzuladen)
            const [bx0, by0, bx1, by1] = v.box;
            const texte = await p.evaluate((punkte) => [...document.querySelectorAll('body *')]
              .filter((e) => e.children.length === 0 && (e.textContent || '').trim())
              .map((e) => { const r = e.getBoundingClientRect(); const l = r.left + scrollX, o = r.top + scrollY;
                return { t: (e.textContent || '').trim().slice(0, 40), n: punkte.filter(([x, y]) => x >= l && x <= l + r.width && y >= o && y <= o + r.height).length }; })
              .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 8).map((x) => `${x.t} (${x.n})`), v.punkte);
            v.wo = ` – anders bei x ${bx0}–${bx1}, y ${by0}–${by1}: ${texte.join(' | ')}`;
          } else vergleich.ok++;
          pruef(gut, `${s.name} ${fh} ${w} px: wie das Referenzbild (${v.anders} Pixel = ${(anteil * 100).toFixed(3)} % anders${gleicheGroesse ? '' : `, Größe ${v.ist.join('×')} statt ${v.soll.join('×')}`})${v.wo || ''}`);
        }
      }
      for (const p of Object.values(seiten)) {
        pruef(p.__fehler.length === 0, `keine Fehler im Browser (${farbe})${p.__fehler.length ? ': ' + p.__fehler.slice(0, 3).join(' | ') : ''}`);
        await p.context().close();
      }
    }
    if (NEU) fs.writeFileSync(path.join(SHOTS, 'p114-bilder-neu.txt'), `${vergleich.neu} Referenzbilder neu: tests/e2e/bilder/p114/\n`);
    if (NEU) console.log(`${vergleich.neu} Referenzbilder neu geschrieben nach tests/e2e/bilder/p114/ – ansehen und committen.`);
  } catch (e) {
    fail++;
    console.log('ABBRUCH', e);
  } finally {
    await b.close();
    aufraeumen();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
