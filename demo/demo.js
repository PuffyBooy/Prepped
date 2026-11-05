/*
 * SacreLernen – KLICK-DEMO für GitHub Pages
 * ------------------------------------------
 * Ein Nachbau der echten Seite NUR zum Anschauen und Ausprobieren:
 * - kein echter Login (beliebiger Name, mit "admin" sieht man den Admin-Bereich)
 * - alle Daten liegen nur im Browser (localStorage), nichts geht an einen Server
 * - der Tutor antwortet mit Beispieltexten, nicht mit echter KI
 *
 * Aussehen kommt aus globals.css (dieselbe Datei wie die echte Seite).
 * Welche Themen drin sind, steht in inhalte.json (erzeugt von scripts/demo-bauen.mjs).
 * Wenn sich die echte Seite ändert, muss diese Datei von Hand mitgezogen werden.
 */
(function () {
  "use strict";

  const SPEICHER = "sacrelernen-demo";
  const app = document.getElementById("app");

  /* ---------------- Hilfsfunktionen ---------------- */

  const esc = (t) =>
    String(t ?? "").replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]);
  const heute = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
  const datumKurz = (s) => {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? "–" : d.toLocaleDateString("de-AT", { day: "numeric", month: "short", year: "numeric" });
  };
  const datumZeit = (s) =>
    s ? new Date(s).toLocaleString("de-AT", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "nie";
  const zahl = (n) => Number(n).toLocaleString("de-AT");
  const zufall = (n) => Math.floor(Math.random() * n);

  /* ---------------- Gespeicherter Zustand (nur im Browser) ---------------- */

  let speicherOk = true;
  let zustand;

  function beispielDaten(bereiche) {
    // Ein paar erfundene Mitschüler und Aufrufe, damit Admin und Statistik nicht leer aussehen
    const namen = ["mitschueler1", "mitschueler2", "mitschueler3", "mitschueler4"];
    const jetzt = Date.now();
    const nutzer = [
      { name: "admin", rolle: "admin", registriert: jetzt - 20 * 864e5, letzterLogin: jetzt, gesperrt: false },
      ...namen.map((n, i) => ({
        name: n,
        rolle: "mitglied",
        registriert: jetzt - (18 - i * 3) * 864e5,
        letzterLogin: jetzt - (i + 1) * 5 * 36e5,
        gesperrt: false,
      })),
    ];
    const aufrufe = [];
    const fragen = [];
    for (let tag = 0; tag < 10; tag++) {
      for (const n of namen) {
        if (Math.random() < 0.45 && bereiche.length) {
          const zeit = jetzt - tag * 864e5 - zufall(8) * 36e5;
          aufrufe.push({ thema: bereiche[zufall(bereiche.length)].id, nutzer: n, zeit });
          const anzahl = zufall(4);
          for (let k = 0; k < anzahl; k++) fragen.push({ nutzer: n, tag: heute(new Date(zeit)), tokens: 900 + zufall(900) });
        }
      }
    }
    return {
      nutzer,
      aufrufe,
      fragen,
      sichtbar: {},
      klassenCode: "demo",
      tageslimit: 20,
      angemeldet: null,
      chats: {},
    };
  }

  function laden(bereiche) {
    try {
      const roh = localStorage.getItem(SPEICHER);
      if (roh) return JSON.parse(roh);
    } catch {
      speicherOk = false;
    }
    return beispielDaten(bereiche);
  }

  function speichern() {
    if (!speicherOk) return;
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(zustand));
    } catch {
      speicherOk = false;
    }
  }

  function zuruecksetzen() {
    try {
      localStorage.removeItem(SPEICHER);
    } catch {}
    zustand = beispielDaten(alleBereiche());
    speichern();
    location.hash = "#/login";
    zeichnen();
  }

  /* ---------------- Inhalte ---------------- */

  let faecher = []; // aus inhalte.json

  const alleBereiche = () => faecher.flatMap((f) => f.themen.flatMap((t) => t.bereiche));
  const istAdmin = () => zustand.angemeldet?.rolle === "admin";
  /** Gilt für Themen und Bereiche: Admin-Schalter, sonst Wert aus der Datei */
  function themaSichtbar(x) {
    return zustand.sichtbar[x.id] ?? x.sichtbar;
  }
  /** Themen eines Fachs, jeweils mit "liste" = den (sichtbaren) Bereichen */
  function themenVon(fach, { auchUnsichtbare = false } = {}) {
    return fach.themen
      .map((t) => ({ ...t, liste: t.bereiche.filter((b) => auchUnsichtbare || themaSichtbar(b)) }))
      .filter((t) => auchUnsichtbare || (themaSichtbar(t) && t.liste.length > 0))
      .sort((a, b) =>
        a.aktuelleSchularbeit !== b.aktuelleSchularbeit
          ? a.aktuelleSchularbeit
            ? -1
            : 1
          : a.datum !== b.datum
            ? a.datum < b.datum
              ? 1
              : -1
            : a.titel.localeCompare(b.titel, "de"),
      );
  }
  function sichtbareFaecher() {
    return faecher
      .map((f) => ({ ...f, liste: themenVon(f, { auchUnsichtbare: istAdmin() }) }))
      .filter((f) => f.liste.length > 0);
  }

  /* ---------------- Hell / Dunkel ---------------- */

  const MODI = ["auto", "light", "dark"];
  const MODUS_NAME = { auto: "wie am Gerät", light: "hell", dark: "dunkel" };
  function farbmodus() {
    const w = document.documentElement.getAttribute("data-theme");
    return w === "light" || w === "dark" ? w : "auto";
  }
  function farbmodusAnwenden(doc, modus) {
    if (modus === "auto") doc.documentElement.removeAttribute("data-theme");
    else doc.documentElement.setAttribute("data-theme", modus);
  }
  function symbol(modus) {
    const a = 'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    if (modus === "light")
      return `<svg ${a}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
    if (modus === "dark") return `<svg ${a}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`;
    return `<svg ${a}><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>`;
  }
  function farbmodusWechseln() {
    const neu = MODI[(MODI.indexOf(farbmodus()) + 1) % MODI.length];
    farbmodusAnwenden(document, neu);
    try {
      localStorage.setItem("sacrelernen-demo-farbmodus", neu);
    } catch {}
    const rahmen = document.querySelector("iframe.thema-rahmen");
    if (rahmen?.contentDocument?.documentElement) farbmodusAnwenden(rahmen.contentDocument, neu);
    const knopf = document.getElementById("farbmodus");
    if (knopf) {
      knopf.innerHTML = symbol(neu);
      knopf.title = `Farben: ${MODUS_NAME[neu]} (klicken zum Wechseln)`;
    }
  }

  /* ---------------- Bausteine ---------------- */

  function kopfzeile() {
    const n = zustand.angemeldet;
    const fachLinks = sichtbareFaecher()
      .map((f) => `<a href="#/${esc(f.slug)}">${f.symbol ? esc(f.symbol) + "  " : ""}${esc(f.name)}</a>`)
      .join("");
    return `
    <header class="kopf"><div class="kopf-innen">
      <a href="#/" class="logo" aria-label="Zur Startseite">Sacre<span>Lernen</span></a>
      <span class="demo-abzeichen" title="Nur zum Anschauen: kein echter Login, Daten nur in deinem Browser, Tutor ohne echte KI">DEMO</span>
      <details class="menue"><summary>Fächer</summary>
        <div class="menue-liste"><a href="#/">Alle Fächer</a><div class="menue-trenner"></div>${fachLinks || '<span class="menue-titel">Noch keine Fächer</span>'}</div>
      </details>
      <div class="kopf-abstand"></div>
      <button type="button" class="rund" id="farbmodus" title="Farben: ${MODUS_NAME[farbmodus()]} (klicken zum Wechseln)" aria-label="Farbmodus wechseln">${symbol(farbmodus())}</button>
      <details class="menue"><summary aria-label="Konto: ${esc(n.name)}"><span class="mono konto-name">${esc(n.name)}</span>${PERSON}</summary>
        <div class="menue-liste rechts">
          <span class="menue-titel">${esc(n.name)} · ${n.rolle === "admin" ? "Admin" : "Mitglied"}</span>
          <a href="#/konto">Passwort ändern</a>
          ${n.rolle === "admin" ? '<a href="#/admin">Admin-Bereich</a>' : ""}
          <div class="menue-trenner"></div>
          <button type="button" data-aktion="abmelden">Abmelden</button>
          <button type="button" data-aktion="zuruecksetzen">Demo zurücksetzen</button>
        </div>
      </details>
    </div></header>`;
  }

  const PERSON =
    '<svg class="konto-symbol" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';

  const demoHinweis = (text) => `<div class="demo-hinweis"><b>Demo</b><span>${text}</span></div>`;

  /* ---------------- Seiten ---------------- */

  function seiteLogin(fehler = "") {
    return `<main class="zentriert"><div class="karte-schmal stapel">
      <div class="stapel" style="gap:6px">
        <h1>Sacre<span style="color:var(--accent)">Lernen</span></h1></div>
      ${demoHinweis("Gib irgendeinen Benutzernamen und irgendein Passwort ein. Mit dem Namen <b class='mono'>admin</b> siehst du auch den Admin-Bereich. Alles bleibt nur in deinem Browser.")}
      <form class="panel" id="loginFormular">
        <h2>Anmelden</h2>
        <div class="feld"><label for="benutzername">Benutzername</label>
          <input class="eingabe" id="benutzername" name="benutzername" autocomplete="username" autocapitalize="none" required></div>
        <div class="feld"><label for="passwort">Passwort</label>
          <input class="eingabe" id="passwort" name="passwort" type="password" autocomplete="current-password" required></div>
        ${fehler ? `<p class="meldung fehler" role="alert">${esc(fehler)}</p>` : ""}
        <button class="knopf" type="submit">Anmelden</button>
        <p class="leise klein">Noch kein Account? <a href="#/registrieren">Mit Klassen-Code registrieren</a><br>
          Passwort vergessen? Sag dem Admin Bescheid, der setzt es zurück.</p>
      </form></div></main>`;
  }

  function seiteRegistrieren(fehler = "", name = "") {
    return `<main class="zentriert"><div class="karte-schmal stapel">
      <div class="stapel" style="gap:6px"><span class="tag">Neu hier?</span><h1>Registrieren</h1>
        <p class="leise">Du brauchst einen Klassen-Code. Den bekommst du vom Admin. <a href="#/login">Schon registriert? Zum Login</a></p></div>
      ${demoHinweis(`In der Demo lautet der Klassen-Code <b class="mono">${esc(zustand.klassenCode)}</b> (im Admin-Bereich änderbar).`)}
      <form class="panel" id="registrierFormular">
        <div class="feld"><label for="benutzername">Benutzername</label>
          <input class="eingabe" id="benutzername" name="benutzername" value="${esc(name)}" required minlength="3" maxlength="30" pattern="[A-Za-z0-9._\\-]{3,30}" autocapitalize="none">
          <span class="hilfe">3–30 Zeichen: Buchstaben, Ziffern, Punkt, Unterstrich, Bindestrich. Am besten nicht dein voller Name.</span></div>
        <div class="feld"><label for="passwort">Passwort</label>
          <input class="eingabe" id="passwort" name="passwort" type="password" required minlength="8"><span class="hilfe">Mindestens 8 Zeichen.</span></div>
        <div class="feld"><label for="passwort2">Passwort wiederholen</label>
          <input class="eingabe" id="passwort2" name="passwort2" type="password" required minlength="8"></div>
        <div class="feld"><label for="klassenCode">Klassen-Code</label>
          <input class="eingabe" id="klassenCode" name="klassenCode" required autocomplete="off" autocapitalize="none"></div>
        <div class="hinweis stapel" style="gap:8px"><b>Hinweis zur Statistik</b>
          <span>Damit die Seite verbessert werden kann, wird gespeichert, wann du dich einloggst, welche Themen-Seiten du öffnest und wie viele Fragen du dem KI-Tutor stellst. Das sieht nur der Admin der Seite.</span>
          <label class="reihe" style="gap:8px;font-weight:700"><input type="checkbox" name="hinweisGelesen" value="ja" required> Verstanden</label></div>
        ${fehler ? `<p class="meldung fehler" role="alert">${esc(fehler)}</p>` : ""}
        <button class="knopf" type="submit">Account anlegen</button>
      </form></div></main>`;
  }

  function seiteStart() {
    const liste = sichtbareFaecher();
    const kacheln = liste
      .map((f) => {
        const aktuell = f.liste.filter((t) => t.aktuelleSchularbeit && themaSichtbar(t));
        return `<a href="#/${esc(f.slug)}" class="kachel">
          <span class="symbol" aria-hidden="true">${esc(f.symbol || f.name.charAt(0))}</span>
          <h2>${esc(f.name)}</h2>
          <span class="leise klein">${f.liste.length} ${f.liste.length === 1 ? "Thema" : "Themen"}</span>
          ${aktuell.map((t) => `<span class="abzeichen">Schularbeit: ${esc(t.titel)}</span>`).join("")}</a>`;
      })
      .join("");
    return `<main class="seite">
      <header><h1>Was lernen wir heute?</h1>
        <p class="lead">Wähle ein Fach. Die aktuelle Schularbeit steht jeweils ganz oben.</p></header>
      ${liste.length ? `<div class="kacheln">${kacheln}</div>` : '<p class="panel leise">Hier gibt es noch keine Themen.</p>'}
      ${demoHinweis("Das ist eine Klick-Demo. In der echten Seite brauchst du einen Account mit Klassen-Code, und der Tutor antwortet mit echter KI.")}
    </main>`;
  }

  function themaKarte(fach, t, gross) {
    const chips = t.liste
      .map((b) => `<a href="#/${esc(fach.slug)}/${esc(t.slug)}/${esc(b.slug)}" class="bereich-chip">${b.symbol ? `<span aria-hidden="true">${esc(b.symbol)}</span>` : ""}${esc(b.titel)}</a>`)
      .join("");
    return `<section class="thema-karte${gross ? " gross" : ""}">
      <a href="#/${esc(fach.slug)}/${esc(t.slug)}" class="thema-karte-kopf">
        <div class="reihe" style="gap:8px">
          ${t.aktuelleSchularbeit ? '<span class="abzeichen">Aktuelle Schularbeit</span>' : ""}
          ${!themaSichtbar(t) ? '<span class="abzeichen grau">unsichtbar (nur Admin)</span>' : ""}
          <span class="leise klein mono">${datumKurz(t.datum)}</span></div>
        ${gross ? `<h2>${esc(t.titel)}</h2>` : `<h3>${esc(t.titel)}</h3>`}
        ${t.beschreibung ? `<p class="leise">${esc(t.beschreibung)}</p>` : ""}
      </a>
      ${chips ? `<nav class="bereich-chips">${chips}</nav>` : ""}
    </section>`;
  }

  function seiteFach(fach) {
    const themen = fach.liste;
    const aktuell = themen.filter((t) => t.aktuelleSchularbeit);
    const weitere = themen.filter((t) => !t.aktuelleSchularbeit);
    return `<main class="seite">
      <header class="stapel" style="gap:6px"><a href="#/" class="knopf geist klein" style="justify-self:start">← Alle Fächer</a><h1>${esc(fach.name)}</h1></header>
      ${aktuell.map((t) => themaKarte(fach, t, true)).join("")}
      ${weitere.length ? `<section class="stapel"><h2>${aktuell.length ? "Frühere Themen" : "Themen"}</h2><div class="themen">${weitere.map((t) => themaKarte(fach, t, false)).join("")}</div></section>` : ""}
    </main>`;
  }

  function seiteThemaUebersicht(fach, t) {
    const kacheln = t.liste
      .map(
        (b) => `<a href="#/${esc(fach.slug)}/${esc(t.slug)}/${esc(b.slug)}" class="kachel">
          <span class="symbol" aria-hidden="true">${esc(b.symbol || b.titel.charAt(0))}</span>
          <h2>${esc(b.titel)}</h2>
          ${b.beschreibung ? `<span class="leise klein">${esc(b.beschreibung)}</span>` : ""}
          ${!themaSichtbar(b) ? '<span class="abzeichen grau">unsichtbar (nur Admin)</span>' : ""}</a>`,
      )
      .join("");
    return `<main class="seite">
      <header class="stapel" style="gap:8px"><a href="#/${esc(fach.slug)}" class="knopf geist klein" style="justify-self:start">← ${esc(fach.name)}</a>
        <div class="reihe" style="gap:8px">${t.aktuelleSchularbeit ? '<span class="abzeichen">Aktuelle Schularbeit</span>' : ""}<span class="leise klein mono">${datumKurz(t.datum)}</span></div>
        <h1>${esc(t.titel)}</h1>${t.beschreibung ? `<p class="lead">${esc(t.beschreibung)}</p>` : ""}</header>
      ${kacheln ? `<div class="kacheln">${kacheln}</div>` : '<p class="panel leise">In diesem Thema gibt es noch keine Bereiche.</p>'}
    </main>`;
  }

  function fragenHeute() {
    const name = zustand.angemeldet.name;
    return zustand.fragen.filter((f) => f.nutzer === name && f.tag === heute()).length;
  }

  function seiteBereich(fach, thema, bereich) {
    const unsichtbar = !themaSichtbar(thema) || !themaSichtbar(bereich);
    return `<main class="thema-layout">
      <div class="thema-leiste">
        <a href="#/${esc(fach.slug)}/${esc(thema.slug)}" class="knopf geist klein zurueck">← <span class="ausblenden-mobil">${esc(thema.titel)}</span><span class="nur-mobil">Zurück</span></a>
        <div class="titel"><b>${esc(bereich.titel)}</b><span>${esc(fach.name)} · ${esc(thema.titel)}${unsichtbar ? " · unsichtbar (nur Admin)" : ""}</span></div>
      </div>
      <iframe class="thema-rahmen" src="${esc(bereich.pfad)}" title="${esc(bereich.titel)}"></iframe>
      <div id="tutor"></div>
    </main>`;
  }

  function seiteKonto(meldung) {
    return `<main class="seite" style="max-width:560px">
      <header><span class="tag">Mein Konto</span><h1>${esc(zustand.angemeldet.name)}</h1></header>
      <form class="panel" id="passwortFormular"><h2>Passwort ändern</h2>
        <div class="feld"><label for="alt">Aktuelles Passwort</label><input class="eingabe" id="alt" type="password" required></div>
        <div class="feld"><label for="neu">Neues Passwort</label><input class="eingabe" id="neu" type="password" minlength="8" required></div>
        <div class="feld"><label for="neu2">Neues Passwort wiederholen</label><input class="eingabe" id="neu2" type="password" minlength="8" required></div>
        ${meldung ? `<p class="meldung ${meldung.ok ? "ok" : "fehler"}" role="status">${esc(meldung.text)}</p>` : ""}
        <button class="knopf" type="submit" style="justify-self:start">Passwort ändern</button>
      </form>
      <p class="leise klein">Passwort vergessen? Dann kann der Admin dir ein neues setzen. Danach hier gleich wieder ändern.</p>
    </main>`;
  }

  /* ---------------- Admin-Bereich ---------------- */

  function adminRahmen(aktiv, inhalt) {
    const seiten = [
      ["#/admin", "Statistik"],
      ["#/admin/nutzer", "Nutzer"],
      ["#/admin/themen", "Themen"],
      ["#/admin/einstellungen", "Klassen-Code & Tutor"],
    ];
    return `<main class="seite" style="max-width:1100px">
      <header class="stapel" style="gap:10px"><span class="tag">Nur für dich</span><h1>Admin-Bereich</h1>
        <nav class="admin-nav">${seiten.map(([h, n]) => `<a href="${h}" class="${h === aktiv ? "aktiv" : ""}">${n}</a>`).join("")}</nav></header>
      ${demoHinweis("Die Zahlen hier sind teils erfundene Beispieldaten und teils deine eigenen Klicks in dieser Demo.")}
      ${inhalt}</main>`;
  }

  function tabelle(kopf, zeilen, leer) {
    if (!zeilen.length) return `<p class="leise">${leer}</p>`;
    return `<div class="tabelle-wrap"><table><thead><tr>${kopf.join("")}</tr></thead><tbody>${zeilen.join("")}</tbody></table></div>`;
  }

  function seiteAdminStatistik() {
    const titel = new Map(faecher.flatMap((f) => f.themen.flatMap((t) => t.bereiche.map((b) => [b.id, `${f.name}: ${t.titel} – ${b.titel}`]))));
    const proThema = new Map();
    const proNutzer = new Map();
    for (const a of zustand.aufrufe) {
      const t = proThema.get(a.thema) ?? { aufrufe: 0, personen: new Set() };
      t.aufrufe++;
      t.personen.add(a.nutzer);
      proThema.set(a.thema, t);
      const n = proNutzer.get(a.nutzer) ?? { aufrufe: 0, themen: new Set() };
      n.aufrufe++;
      n.themen.add(a.thema);
      proNutzer.set(a.nutzer, n);
    }
    const tokensGesamt = zustand.fragen.reduce((s, f) => s + f.tokens, 0);
    const maxAufrufe = Math.max(1, ...[...proThema.values()].map((t) => t.aufrufe));
    const tage = [...Array(14)].map((_, i) => heute(new Date(Date.now() - i * 864e5)));
    const matrix = new Map();
    const tokenNutzer = new Map();
    for (const f of zustand.fragen) {
      if (!matrix.has(f.nutzer)) matrix.set(f.nutzer, new Map());
      matrix.get(f.nutzer).set(f.tag, (matrix.get(f.nutzer).get(f.tag) ?? 0) + 1);
      const t = tokenNutzer.get(f.nutzer) ?? { fragen: 0, tokens: 0 };
      t.fragen++;
      t.tokens += f.tokens;
      tokenNutzer.set(f.nutzer, t);
    }
    const tagKurz = (t) => `${Number(t.slice(8, 10))}.${Number(t.slice(5, 7))}.`;

    return adminRahmen(
      "#/admin",
      `<div class="stapel" style="gap:20px">
      <div class="zahlen">
        <div class="zahl-kachel"><b>${zahl(zustand.nutzer.length)}</b><span>Nutzer</span></div>
        <div class="zahl-kachel"><b>${zahl(zustand.aufrufe.length)}</b><span>Seitenaufrufe</span></div>
        <div class="zahl-kachel"><b>${zahl(zustand.fragen.length)}</b><span>KI-Fragen gesamt</span></div>
        <div class="zahl-kachel"><b>${zahl(tokensGesamt)}</b><span>Tokens gesamt (geschätzt)</span></div>
      </div>
      <section class="panel"><h2>Seitenaufrufe pro Bereich</h2>${tabelle(
        ['<th>Bereich</th>', '<th class="zahl">Aufrufe</th>', '<th class="zahl">Personen</th>', '<th style="width:30%"></th>'],
        [...proThema.entries()]
          .sort((a, b) => b[1].aufrufe - a[1].aufrufe)
          .map(
            ([id, t]) =>
              `<tr><td>${esc(titel.get(id) ?? id)}</td><td class="zahl">${t.aufrufe}</td><td class="zahl">${t.personen.size}</td>
               <td><div class="balken"><i style="width:${(t.aufrufe / maxAufrufe) * 100}%"></i></div></td></tr>`,
          ),
        "Noch keine Aufrufe.",
      )}</section>
      <section class="panel"><h2>Seitenaufrufe pro Nutzer</h2>${tabelle(
        ['<th>Nutzer</th>', '<th class="zahl">Aufrufe</th>', '<th class="zahl">verschiedene Themen</th>'],
        [...proNutzer.entries()]
          .sort((a, b) => b[1].aufrufe - a[1].aufrufe)
          .map(([n, d]) => `<tr><td class="mono">${esc(n)}</td><td class="zahl">${d.aufrufe}</td><td class="zahl">${d.themen.size}</td></tr>`),
        "Noch keine Aufrufe.",
      )}</section>
      <section class="panel"><h2>KI-Fragen pro Nutzer und Tag</h2><p class="leise klein">Die letzten 14 Tage, heute ganz links.</p>${tabelle(
        ["<th>Nutzer</th>", ...tage.map((t, i) => `<th class="zahl">${i === 0 ? "heute" : tagKurz(t)}</th>`)],
        [...matrix.entries()]
          .sort((a, b) => a[0].localeCompare(b[0], "de"))
          .map(
            ([n, werte]) =>
              `<tr><td class="mono">${esc(n)}</td>${tage
                .map((t) => `<td class="zahl"${werte.get(t) ? "" : ' style="color:var(--line)"'}>${werte.get(t) ?? "·"}</td>`)
                .join("")}</tr>`,
          ),
        "In den letzten 14 Tagen keine Fragen.",
      )}</section>
      <section class="panel"><h2>Token-Verbrauch pro Nutzer (gesamt)</h2>${tabelle(
        ['<th>Nutzer</th>', '<th class="zahl">Fragen</th>', '<th class="zahl">Tokens</th>'],
        [...tokenNutzer.entries()]
          .sort((a, b) => b[1].fragen - a[1].fragen)
          .map(([n, d]) => `<tr><td class="mono">${esc(n)}</td><td class="zahl">${d.fragen}</td><td class="zahl">${zahl(d.tokens)}</td></tr>`),
        "Noch keine Fragen.",
      )}</section></div>`,
    );
  }

  function seiteAdminNutzer(meldung) {
    const ich = zustand.angemeldet.name;
    const zeilen = [...zustand.nutzer]
      .sort((a, b) => (b.letzterLogin ?? 0) - (a.letzterLogin ?? 0))
      .map((n) => {
        const aufrufe = zustand.aufrufe.filter((a) => a.nutzer === n.name).length;
        const fragen = zustand.fragen.filter((f) => f.nutzer === n.name).length;
        const istIch = n.name === ich;
        const m = meldung && meldung.name === n.name ? `<span class="meldung ${meldung.ok ? "ok" : "fehler"} klein">${meldung.html}</span>` : "";
        return `<tr${n.gesperrt ? ' style="opacity:.6"' : ""}>
          <td class="mono">${esc(n.name)}${n.gesperrt ? ' <span class="abzeichen grau">gesperrt</span>' : ""}</td>
          <td>${n.rolle}</td><td class="klein">${datumKurz(n.registriert)}</td><td class="klein">${datumZeit(n.letzterLogin)}</td>
          <td class="zahl">${aufrufe}</td><td class="zahl">${fragen}</td>
          <td><div class="stapel" style="gap:6px"><div class="reihe" style="gap:6px;flex-wrap:nowrap">
            <button type="button" class="knopf geist klein" data-aktion="pwreset" data-name="${esc(n.name)}">Passwort zurücksetzen</button>
            ${istIch ? "" : n.gesperrt ? `<button type="button" class="knopf geist klein" data-aktion="entsperren" data-name="${esc(n.name)}">Entsperren</button>` : `<button type="button" class="knopf warn klein" data-aktion="sperren" data-name="${esc(n.name)}">Sperren</button>`}
            ${istIch ? "" : `<button type="button" class="knopf warn klein" data-aktion="loeschen" data-name="${esc(n.name)}">Löschen</button>`}
          </div>${m}</div></td></tr>`;
      });
    return adminRahmen(
      "#/admin/nutzer",
      `<section class="panel"><h2>Nutzer (${zustand.nutzer.length})</h2>
      <p class="leise klein">Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt erhalten. „Passwort zurücksetzen“ erzeugt ein neues Passwort, das du der Person persönlich gibst.</p>
      ${tabelle(
        ["<th>Benutzername</th>", "<th>Rolle</th>", "<th>Registriert</th>", "<th>Letzter Login</th>", '<th class="zahl">Aufrufe</th>', '<th class="zahl">KI-Fragen</th>', "<th>Aktionen</th>"],
        zeilen,
        "Keine Nutzer.",
      )}</section>`,
    );
  }

  function schalterZelle(x) {
    const s = themaSichtbar(x);
    return `<div class="reihe" style="gap:6px;flex-wrap:nowrap"><span class="abzeichen ${s ? "" : "grau"}">${s ? "sichtbar" : "unsichtbar"}</span>
      <button type="button" class="knopf geist klein" data-aktion="sichtbar" data-thema="${esc(x.id)}" data-wert="${s ? "nein" : "ja"}">${s ? "Verstecken" : "Anzeigen"}</button>
      ${x.id in zustand.sichtbar ? `<button type="button" class="knopf geist klein" data-aktion="sichtbar" data-thema="${esc(x.id)}" data-wert="datei">wie Datei</button>` : ""}
    </div>`;
  }

  function seiteAdminThemen() {
    const bloecke = faecher
      .map(
        (f) => `<div class="stapel" style="gap:8px"><h3>${esc(f.name)}</h3>${tabelle(
          ["<th>Thema / Bereich</th>", "<th>Datum</th>", "<th>Datei</th>", "<th>Status</th>"],
          themenVon(f, { auchUnsichtbare: true }).flatMap((t) => [
            `<tr><td><b>${esc(t.titel)}</b>${t.aktuelleSchularbeit ? ' <span class="abzeichen">aktuell</span>' : ""}<div class="leise klein mono">${esc(t.id)}</div></td>
              <td class="klein">${datumKurz(t.datum)}</td><td class="klein">${t.sichtbar ? "sichtbar" : "unsichtbar"}</td><td>${schalterZelle(t)}</td></tr>`,
            ...t.bereiche.map(
              (b) => `<tr><td style="padding-left:28px"><span aria-hidden="true">↳ </span>${b.symbol ? esc(b.symbol) + " " : ""}${esc(b.titel)}<div class="leise klein mono">${esc(b.id)}</div></td>
                <td></td><td class="klein">${b.sichtbar ? "sichtbar" : "unsichtbar"}</td><td>${schalterZelle(b)}</td></tr>`,
            ),
          ]),
          "Keine Themen.",
        )}</div>`,
      )
      .join("");
    return adminRahmen(
      "#/admin/themen",
      `<section class="panel"><h2>Themen sichtbar / unsichtbar</h2>
      <p class="leise klein">Unsichtbare Themen und Bereiche sehen nur Admins. Ohne Schalter gilt der Wert „sichtbar“ aus der thema.json bzw. meta.json.</p>${bloecke}</section>`,
    );
  }

  function seiteAdminEinstellungen(meldung) {
    const m = (art) => (meldung && meldung.art === art ? `<p class="meldung ${meldung.ok ? "ok" : "fehler"}" role="status">${esc(meldung.text)}</p>` : "");
    return adminRahmen(
      "#/admin/einstellungen",
      `<form class="panel" id="codeFormular"><h2>Klassen-Code</h2>
        <p class="leise">Nur wer diesen Code kennt, kann sich registrieren. Ändere ihn, wenn er die Klasse verlassen hat. Wer schon einen Account hat, bleibt davon unberührt.</p>
        <div class="feld"><label for="klassenCode">Code</label><input class="eingabe mono" id="klassenCode" value="${esc(zustand.klassenCode)}" required minlength="4" maxlength="64" autocomplete="off"></div>
        ${m("code")}<button class="knopf" type="submit" style="justify-self:start">Code speichern</button></form>
      <form class="panel" id="limitFormular"><h2>Tutor-Tageslimit</h2>
        <p class="leise">So viele Fragen darf jede Person pro Tag an den KI-Tutor stellen (Standard 20). 0 schaltet den Tutor für alle ab. Gilt auch für dich.</p>
        <div class="feld" style="max-width:200px"><label for="tageslimit">Fragen pro Tag</label><input class="eingabe mono" id="tageslimit" type="number" min="0" max="1000" value="${zustand.tageslimit}" required></div>
        ${m("limit")}<button class="knopf" type="submit" style="justify-self:start">Limit speichern</button></form>
      <section class="panel"><h2>KI-Tutor (aus der .env)</h2>
        <p class="leise klein">In der echten Seite stehen diese Werte in der Datei .env auf dem Server.</p>
        <div class="tabelle-wrap"><table><tbody>
          <tr><th>API-Key</th><td>Demo: keine echte KI, feste Beispiel-Antworten</td></tr>
          <tr><th>Modell</th><td class="mono">claude-haiku-5-5 (in der echten Seite)</td></tr>
          <tr><th>Max. Antwortlänge</th><td class="mono">1500 Tokens</td></tr>
        </tbody></table></div></section>`,
    );
  }

  /* ---------------- Tutor (Beispiel-Antworten statt echter KI) ---------------- */

  function tutorAntwort(frage, titel) {
    const f = frage.toLowerCase();
    if (/lösung|loesung|ergebnis|sag.*antwort/.test(f))
      return `Ich verrate dir die Lösung noch nicht. 😉 Versuch zuerst den ersten Schritt selbst: Was ist bei der Aufgabe gegeben und was wird gesucht? Schreib mir deinen Ansatz, dann sage ich dir, ob du auf dem richtigen Weg bist.\n\n(Demo: In der echten Seite antwortet hier Claude passend zu „${titel}“.)`;
    if (/hallo|hi\b|servus|hey/.test(f))
      return `Hallo! Schön, dass du lernst. Frag mich zu „${titel}“, was du nicht verstehst, oder schick mir eine Aufgabe, bei der du festhängst.\n\n(Demo-Antwort, keine echte KI.)`;
    return `Gute Frage! In der echten Seite würde ich dir jetzt zu „${titel}“ eine kurze, einfache Erklärung geben und bei Übungen zuerst einen Tipp statt der fertigen Lösung.\n\nTipp zum Ausprobieren: Schreib „Sag mir die Lösung“, dann siehst du, wie ich stattdessen einen Tipp gebe.\n\n(Demo-Antwort, keine echte KI.)`;
  }

  function tutorEinbauen(thema) {
    const ort = document.getElementById("tutor");
    if (!ort) return;
    const name = zustand.angemeldet.name;
    const schluessel = `${name}:${thema.id}`;
    let offen = false;
    let laeuft = false;
    const verlauf = zustand.chats[schluessel] ?? [];

    function zeichneTutor() {
      const limit = zustand.tageslimit;
      const uebrig = Math.max(0, limit - fragenHeute());
      if (!offen) {
        ort.innerHTML = `<button type="button" class="knopf tutor-knopf" id="tutorAuf">💬 <span class="ausblenden-mobil">Frag den </span>Tutor</button>`;
        ort.querySelector("#tutorAuf").onclick = () => {
          offen = true;
          zeichneTutor();
        };
        return;
      }
      const blasen = verlauf
        .map((n, i) => `<div class="blase ${n.rolle}">${esc(n.text || (laeuft && i === verlauf.length - 1 ? "denkt nach …" : ""))}</div>`)
        .join("");
      const eingabe =
        uebrig <= 0
          ? `<p class="meldung fehler">Du hast heute alle ${limit} Fragen verbraucht. Morgen geht es weiter!</p>`
          : `<textarea class="eingabe" id="tutorFrage" rows="2" placeholder="Deine Frage …" aria-label="Deine Frage an den Tutor" maxlength="2000" ${laeuft ? "disabled" : ""}></textarea>
             <div class="tutor-fuss"><span>Noch ${uebrig} von ${limit} Fragen heute</span><button type="submit" class="knopf klein" ${laeuft ? "disabled" : ""}>${laeuft ? "…" : "Senden"}</button></div>`;
      ort.innerHTML = `<section class="tutor-fenster" role="dialog" aria-label="KI-Tutor">
        <div class="tutor-kopf"><div style="flex:1;min-width:0;display:grid"><b>KI-Tutor</b>
          <span class="leise" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(thema.titel)}</span></div>
          ${verlauf.length ? '<button type="button" class="knopf geist klein" id="tutorNeu">Neu</button>' : ""}
          <button type="button" class="rund" id="tutorZu" aria-label="Tutor schließen">✕</button></div>
        <div class="tutor-verlauf" aria-live="polite">
          <div class="hinweis blase system"><b>Bitte keine persönlichen Daten eingeben</b> (Name, Adresse, Telefonnummer …). Deine Fragen werden an einen KI-Anbieter (Anthropic) geschickt. Die KI kann Fehler machen, prüf wichtige Dinge im Lernmaterial nach.</div>
          <div class="demo-hinweis blase system"><b>Demo</b><span>Hier antwortet keine echte KI, sondern feste Beispieltexte. Es wird nichts verschickt.</span></div>
          ${verlauf.length ? "" : `<div class="blase assistant">Hallo! Ich helfe dir bei „${esc(thema.titel)}“. Frag mich, was du nicht verstehst, oder schick mir eine Aufgabe, bei der du festhängst. Ich gebe dir dann zuerst einen Tipp.</div>`}
          ${blasen}</div>
        <form class="tutor-eingabe" id="tutorFormular">${eingabe}</form></section>`;
      const liste = ort.querySelector(".tutor-verlauf");
      liste.scrollTop = liste.scrollHeight;
      ort.querySelector("#tutorZu").onclick = () => {
        offen = false;
        zeichneTutor();
      };
      const neuKnopf = ort.querySelector("#tutorNeu");
      if (neuKnopf)
        neuKnopf.onclick = () => {
          verlauf.length = 0;
          zustand.chats[schluessel] = verlauf;
          speichern();
          zeichneTutor();
        };
      const feld = ort.querySelector("#tutorFrage");
      if (feld) {
        if (!laeuft) feld.focus();
        feld.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            senden();
          }
        });
      }
      ort.querySelector("#tutorFormular").onsubmit = (e) => {
        e.preventDefault();
        senden();
      };
    }

    function senden() {
      const feld = ort.querySelector("#tutorFrage");
      const frage = feld?.value.trim();
      if (!frage || laeuft || fragenHeute() >= zustand.tageslimit) return;
      zustand.fragen.push({ nutzer: name, tag: heute(), tokens: 900 + zufall(900) });
      verlauf.push({ rolle: "user", text: frage }, { rolle: "assistant", text: "" });
      zustand.chats[schluessel] = verlauf;
      laeuft = true;
      speichern();
      zeichneTutor();
      // Antwort Wort für Wort "streamen", wie in der echten Seite
      const woerter = tutorAntwort(frage, thema.titel).split(/(\s+)/);
      let i = 0;
      const takt = setInterval(() => {
        if (i >= woerter.length) {
          clearInterval(takt);
          laeuft = false;
          speichern();
          zeichneTutor();
          return;
        }
        verlauf[verlauf.length - 1].text += woerter.slice(i, i + 3).join("");
        i += 3;
        const letzte = ort.querySelectorAll(".blase.assistant");
        if (letzte.length) letzte[letzte.length - 1].textContent = verlauf[verlauf.length - 1].text;
      }, 40);
    }

    zeichneTutor();
  }

  /* ---------------- Ablauf / Router ---------------- */

  let seitenMeldung = null; // einmalige Meldung für die nächste Anzeige

  function zeichnen() {
    const pfad = location.hash.replace(/^#/, "") || "/";
    const teile = pfad.split("/").filter(Boolean);
    const n = zustand.angemeldet;
    const m = seitenMeldung;
    seitenMeldung = null;

    // Ohne Login: nur Login und Registrieren
    if (!n) {
      if (teile[0] === "registrieren") app.innerHTML = seiteRegistrieren(m?.fehler, m?.name);
      else {
        if (teile[0] !== "login") history.replaceState(null, "", "#/login");
        app.innerHTML = seiteLogin(m?.fehler);
      }
      document.title = "Anmelden · SacreLernen Demo";
      return;
    }
    if (teile[0] === "login" || teile[0] === "registrieren") {
      history.replaceState(null, "", "#/");
      return zeichnen();
    }

    let inhalt;
    let titel = "SacreLernen Demo";
    let bereich = null;
    let bereichThema = null;
    if (teile[0] === "konto") inhalt = seiteKonto(m);
    else if (teile[0] === "admin") {
      if (!istAdmin()) {
        history.replaceState(null, "", "#/");
        return zeichnen();
      }
      titel = "Admin · SacreLernen Demo";
      inhalt =
        teile[1] === "nutzer"
          ? seiteAdminNutzer(m)
          : teile[1] === "themen"
            ? seiteAdminThemen()
            : teile[1] === "einstellungen"
              ? seiteAdminEinstellungen(m)
              : seiteAdminStatistik();
    } else if (teile.length === 0) inhalt = seiteStart();
    else {
      const fach = sichtbareFaecher().find((f) => f.slug === teile[0]);
      if (fach && teile.length === 1) {
        inhalt = seiteFach(fach);
        titel = `${fach.name} · SacreLernen Demo`;
      } else if (fach && teile.length >= 2) {
        const thema = fach.liste.find((t) => t.slug === teile[1]) ?? null;
        if (thema && teile.length === 2) {
          inhalt = seiteThemaUebersicht(fach, thema);
          titel = `${thema.titel} · SacreLernen Demo`;
        } else if (thema && teile.length === 3) {
          bereich = thema.liste.find((b) => b.slug === teile[2]) ?? null;
          if (bereich) {
            bereichThema = thema;
            inhalt = seiteBereich(fach, thema, bereich);
            titel = `${bereich.titel} · ${thema.titel} · SacreLernen Demo`;
          }
        }
      }
      if (!inhalt)
        inhalt = `<main class="seite"><h1>Nicht gefunden</h1><p class="leise">Diese Seite gibt es nicht.</p><a class="knopf" href="#/" style="justify-self:start">Zur Startseite</a></main>`;
    }
    app.innerHTML = kopfzeile() + inhalt;
    document.title = titel;
    window.scrollTo(0, 0);

    if (bereich) {
      // Seitenaufruf zählen und Farbmodus an die Seite im Rahmen weitergeben
      zustand.aufrufe.push({ thema: bereich.id, nutzer: n.name, zeit: Date.now() });
      speichern();
      const rahmen = app.querySelector("iframe.thema-rahmen");
      rahmen.addEventListener("load", () => {
        try {
          farbmodusAnwenden(rahmen.contentDocument, farbmodus());
        } catch {}
      });
      tutorEinbauen({ id: bereich.id, titel: bereichThema.titel });
    }
  }

  function neuesPasswort() {
    const k = "bdfghkmnprstvz";
    const v = "aeiou";
    const wort = () => [0, 1].map(() => k[zufall(k.length)] + v[zufall(v.length)]).join("");
    return `${wort()}-${wort()}-${wort()}-${10 + zufall(90)}`;
  }

  // Klicks (Menüs, Admin-Knöpfe, Farbmodus) an einer Stelle behandeln
  document.addEventListener("click", (e) => {
    const ziel = e.target.closest("[data-aktion], #farbmodus, .menue-liste a");
    // offene Menüs schließen, wenn man woanders hinklickt
    document.querySelectorAll("details.menue[open]").forEach((d) => {
      if (!d.contains(e.target) || e.target.closest(".menue-liste a, .menue-liste button")) d.open = false;
    });
    if (!ziel) return;
    if (ziel.id === "farbmodus") return farbmodusWechseln();
    const aktion = ziel.dataset.aktion;
    if (!aktion) return;
    const name = ziel.dataset.name;
    const person = zustand.nutzer.find((x) => x.name === name);
    if (aktion === "abmelden") {
      zustand.angemeldet = null;
      speichern();
      location.hash = "#/login";
    } else if (aktion === "zuruecksetzen") {
      if (confirm("Demo zurücksetzen? Alle Klicks, Accounts und Einstellungen dieser Demo werden gelöscht.")) zuruecksetzen();
    } else if (aktion === "pwreset" && person) {
      if (!confirm(`Neues Passwort für ${name} erzeugen? Das alte gilt dann nicht mehr.`)) return;
      seitenMeldung = { name, ok: true, html: `Neues Passwort (nur jetzt sichtbar!): <b class="mono" style="user-select:all">${neuesPasswort()}</b>` };
      zeichnen();
    } else if (aktion === "sperren" && person) {
      if (!confirm(`${name} sperren?`)) return;
      person.gesperrt = true;
      seitenMeldung = { name, ok: true, html: "Gesperrt." };
      speichern();
      zeichnen();
    } else if (aktion === "entsperren" && person) {
      person.gesperrt = false;
      seitenMeldung = { name, ok: true, html: "Entsperrt." };
      speichern();
      zeichnen();
    } else if (aktion === "loeschen" && person) {
      if (!confirm(`${name} wirklich LÖSCHEN? Das lässt sich nicht rückgängig machen.`)) return;
      zustand.nutzer = zustand.nutzer.filter((x) => x.name !== name);
      speichern();
      zeichnen();
    } else if (aktion === "sichtbar") {
      const id = ziel.dataset.thema;
      if (ziel.dataset.wert === "datei") delete zustand.sichtbar[id];
      else zustand.sichtbar[id] = ziel.dataset.wert === "ja";
      speichern();
      zeichnen();
    }
  });

  // Formulare
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (!["loginFormular", "registrierFormular", "passwortFormular", "codeFormular", "limitFormular"].includes(f.id)) return;
    e.preventDefault();
    const wert = (id) => (f.querySelector("#" + id)?.value ?? "").trim();

    if (f.id === "loginFormular") {
      const name = wert("benutzername").toLowerCase();
      let person = zustand.nutzer.find((x) => x.name === name);
      if (person?.gesperrt) {
        seitenMeldung = { fehler: "Dein Account ist gesperrt. Wende dich an den Admin." };
        return zeichnen();
      }
      if (!person) {
        // In der Demo darf man sich mit jedem Namen anmelden
        person = { name, rolle: name === "admin" ? "admin" : "mitglied", registriert: Date.now(), letzterLogin: null, gesperrt: false };
        zustand.nutzer.push(person);
      }
      person.letzterLogin = Date.now();
      zustand.angemeldet = { name: person.name, rolle: person.rolle };
      speichern();
      location.hash = "#/";
      zeichnen();
    } else if (f.id === "registrierFormular") {
      const name = wert("benutzername").toLowerCase();
      const fehler = (text) => {
        seitenMeldung = { fehler: text, name };
        zeichnen();
      };
      if (!/^[a-z0-9._-]{3,30}$/.test(name)) return fehler("Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.");
      if (wert("passwort").length < 8) return fehler("Das Passwort braucht mindestens 8 Zeichen.");
      if (wert("passwort") !== wert("passwort2")) return fehler("Die beiden Passwörter sind nicht gleich.");
      if (wert("klassenCode") !== zustand.klassenCode) return fehler("Der Klassen-Code stimmt nicht.");
      if (zustand.nutzer.some((x) => x.name === name)) return fehler("Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.");
      zustand.nutzer.push({ name, rolle: "mitglied", registriert: Date.now(), letzterLogin: Date.now(), gesperrt: false });
      zustand.angemeldet = { name, rolle: "mitglied" };
      speichern();
      location.hash = "#/";
      zeichnen();
    } else if (f.id === "passwortFormular") {
      if (wert("neu").length < 8) seitenMeldung = { ok: false, text: "Das neue Passwort braucht mindestens 8 Zeichen." };
      else if (wert("neu") !== wert("neu2")) seitenMeldung = { ok: false, text: "Die beiden neuen Passwörter sind nicht gleich." };
      else seitenMeldung = { ok: true, text: "Passwort geändert. Auf anderen Geräten wurdest du abgemeldet. (Demo: es wurde nichts gespeichert.)" };
      zeichnen();
    } else if (f.id === "codeFormular") {
      const code = wert("klassenCode");
      if (code.length < 4) seitenMeldung = { art: "code", ok: false, text: "Der Klassen-Code braucht mindestens 4 Zeichen." };
      else {
        zustand.klassenCode = code;
        seitenMeldung = { art: "code", ok: true, text: "Klassen-Code gespeichert. Ab jetzt gilt nur noch der neue Code." };
      }
      speichern();
      zeichnen();
    } else if (f.id === "limitFormular") {
      const zahlWert = Number.parseInt(wert("tageslimit"), 10);
      if (!Number.isInteger(zahlWert) || zahlWert < 0 || zahlWert > 1000) seitenMeldung = { art: "limit", ok: false, text: "Bitte eine ganze Zahl von 0 bis 1000 eingeben." };
      else {
        zustand.tageslimit = zahlWert;
        seitenMeldung = { art: "limit", ok: true, text: `Tageslimit ist jetzt ${zahlWert} Fragen pro Person.` };
      }
      speichern();
      zeichnen();
    }
  });

  window.addEventListener("hashchange", zeichnen);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll("details.menue[open]").forEach((d) => (d.open = false));
  });

  /* ---------------- Start ---------------- */

  fetch("inhalte.json", { cache: "no-store" })
    .then((r) => r.json())
    .then((daten) => {
      faecher = daten.faecher;
      zustand = laden(alleBereiche());
      speichern();
      zeichnen();
    })
    .catch(() => {
      app.innerHTML = '<main class="seite"><h1>Fehler</h1><p>Die Demo-Inhalte konnten nicht geladen werden.</p></main>';
    });
})();
