/*
 * Prepped – KLICK-DEMO für GitHub Pages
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
      pruefungen: beispielPruefungen(),
      wuensche: beispielWuensche(),
      lehrerFragen: [{ id: "f1", nutzer: "mitschueler3", fach: "mathe", thema: "prozentrechnung", text: "Wann rechne ich mit dem vermehrten Grundwert?", status: "offen", zeit: Date.now() - 864e5 }],
      mitschriften: [],
      merkzettel: {},
      tageslimit: 20,
      angemeldet: null,
      chats: {},
    };
  }

  /** Zwei Beispiel-Prüfungen relativ zu heute, damit sie immer "kommend" sind */
  function beispielPruefungen() {
    const inTagen = (n) => heute(new Date(Date.now() + n * 864e5));
    return [
      { id: "b1", fach: "mathe", art: "Test", titel: "Test Prozente", datum: inTagen(5), themen: ["prozentrechnung"], notiz: "" },
      { id: "b2", fach: "mathe", art: "Schularbeit", titel: "1. Schularbeit", datum: inTagen(14), themen: ["prozentrechnung"], notiz: "Taschenrechner mitnehmen" },
    ];
  }

  /** Zwei Beispiel-Wünsche von erfundenen Mitschülern */
  function beispielWuensche() {
    const jetzt = Date.now();
    return [
      { id: "w1", nutzer: "mitschueler2", fach: "mathe", thema: "prozentrechnung", text: "Mehr Textaufgaben mit Rabatt und Mehrwertsteuer bitte", status: "offen", antwort: "", zeit: jetzt - 2 * 864e5, erledigt: null, stimmen: ["mitschueler2", "mitschueler3", "mitschueler4"] },
      { id: "w2", nutzer: "mitschueler1", fach: null, thema: null, text: "Ein Thema zu Bruchrechnen wäre super", status: "erledigt", antwort: "Kommt nächste Woche dazu", zeit: jetzt - 6 * 864e5, erledigt: jetzt - 864e5, stimmen: ["mitschueler1"] },
    ];
  }

  function laden(bereiche) {
    try {
      const roh = localStorage.getItem(SPEICHER);
      if (roh) {
        const z = JSON.parse(roh);
        if (!Array.isArray(z.pruefungen)) z.pruefungen = beispielPruefungen(); // ältere gespeicherte Demo-Daten
        if (!Array.isArray(z.wuensche)) z.wuensche = beispielWuensche();
        if (!Array.isArray(z.lehrerFragen)) z.lehrerFragen = [];
        if (!Array.isArray(z.mitschriften)) z.mitschriften = [];
        if (!z.merkzettel || typeof z.merkzettel !== "object") z.merkzettel = {};
        return z;
      }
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
      .sort((a, b) => (a.datum !== b.datum ? (a.datum < b.datum ? -1 : 1) : a.titel.localeCompare(b.titel, "de")));
  }
  function sichtbareFaecher() {
    return faecher
      .map((f) => ({ ...f, liste: themenVon(f, { auchUnsichtbare: istAdmin() }) }))
      .filter((f) => f.liste.length > 0);
  }

  /* ---------------- Prüfungen ---------------- */

  const ARTEN = ["Schularbeit", "Test", "Stundenwiederholung", "Mündliche Prüfung", "Sonstiges"];
  const ART_KURZ = { Schularbeit: "SA", Test: "Test", Stundenwiederholung: "SWH", "Mündliche Prüfung": "Mündlich", Sonstiges: "Termin" };
  /** Prüfungen mit aufgelösten (sichtbaren) Themen, nach Datum sortiert */
  function pruefungenAlle() {
    const faecherMap = new Map(sichtbareFaecher().map((f) => [f.slug, f]));
    return zustand.pruefungen
      .map((p) => {
        const f = faecherMap.get(p.fach);
        return { ...p, fachName: f?.name ?? p.fach, themenListe: f ? f.liste.filter((t) => p.themen.includes(t.slug)) : [] };
      })
      .sort((a, b) => (a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0));
  }
  const kommendePruefungen = () => pruefungenAlle().filter((p) => p.datum >= heute());
  const fruehere = () => pruefungenAlle().filter((p) => p.datum < heute()).reverse();
  function abstand(datum) {
    const t = Math.round((new Date(datum + "T00:00:00Z") - new Date(heute() + "T00:00:00Z")) / 864e5);
    return t === 0 ? "heute" : t === 1 ? "morgen" : t === -1 ? "gestern" : t > 0 ? `in ${t} Tagen` : `vor ${-t} Tagen`;
  }
  function pruefungKarte(p, { mitFach = false, vorbei = false } = {}) {
    const chips = p.themenListe.map((t) => `<a href="#/${esc(p.fach)}/${esc(t.slug)}" class="bereich-chip">${esc(t.titel)}</a>`).join("");
    return `<section class="pruefung-karte${vorbei ? " vorbei" : ""}">
      <a href="#/pruefungen/${esc(p.id)}" class="pruefung-kopf">
        <div class="reihe" style="gap:8px"><span class="abzeichen art-${p.art === "Schularbeit" ? "sa" : "test"}">${esc(p.art)}</span>
          <span class="mono klein">${datumKurz(p.datum)} · ${abstand(p.datum)}</span></div>
        <h3>${mitFach ? `<span class="leise">${esc(p.fachName)}: </span>` : ""}${esc(p.titel)}</h3>
        ${p.notiz ? `<p class="leise klein">${esc(p.notiz)}</p>` : ""}
      </a>
      ${chips ? `<nav class="bereich-chips">${chips}</nav>` : '<p class="leise klein" style="padding:0 18px 14px">Noch keine Themen ausgewählt.</p>'}
    </section>`;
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

  const SUCHE_SVG =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  function kopfzeile() {
    const n = zustand.angemeldet;
    const kommend = kommendePruefungen().slice(0, 6);
    const pListe =
      (kommend.length ? "" : '<span class="menue-titel">Keine Prüfung in Sicht</span>') +
      kommend
        .map((p) => `<a href="#/pruefungen/${esc(p.id)}" class="menue-zweizeilig"><span>${esc(p.fachName)}: ${esc(p.titel)}</span><small>${ART_KURZ[p.art] || p.art} · ${datumKurz(p.datum)}</small></a>`)
        .join("") +
      '<a href="#/pruefungen" class="menue-mehr">Alle Prüfungen →</a>';
    const fListe = sichtbareFaecher()
      .map(
        (f) => `<div class="menue-gruppe"><a href="#/${esc(f.slug)}" class="menue-fach">${f.symbol ? esc(f.symbol) + "  " : ""}${esc(f.name)}</a>${f.liste
          .map((t) => `<a href="#/${esc(f.slug)}/${esc(t.slug)}" class="menue-thema">${esc(t.titel)}</a>`)
          .join("")}</div>`,
      )
      .join("");
    return `
    <header class="kopf"><div class="kopf-innen">
      <a href="#/" class="logo" aria-label="Zur Startseite"><svg class="logo-haken" width="30" height="30" viewBox="0 0 54 54" aria-hidden="true"><rect x="3" y="3" width="48" height="48" rx="12" stroke-width="4"></rect><path d="M15 28l8 8 16-18" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path></svg><span>prepped</span></a>
      <span class="demo-abzeichen" title="Nur zum Anschauen: kein echter Login, Daten nur in deinem Browser, Tutor ohne echte KI">DEMO</span>
      <nav class="kopf-nav nur-breit" aria-label="Hauptmenü">
        <details class="menue"><summary>Prüfungen</summary><div class="menue-liste breit">${pListe}</div></details>
        <details class="menue"><summary>Fächer</summary><div class="menue-liste breit"><a href="#/">Alle Fächer</a><div class="menue-trenner"></div>${fListe || '<span class="menue-titel">Noch keine Fächer</span>'}</div></details>
        <details class="menue"><summary>Klasse</summary><div class="menue-liste breit">${KLASSE_LISTE}</div></details>
      </nav>
      <div class="nur-schmal">
        <details class="menue"><summary aria-label="Menü: Prüfungen und Fächer">Menü</summary><div class="menue-liste breit">
          <span class="menue-titel">Nächste Prüfungen</span>${pListe}<div class="menue-trenner"></div><span class="menue-titel">Fächer und Themen</span>${fListe}<div class="menue-trenner"></div><span class="menue-titel">Klasse</span>${KLASSE_LISTE}
        </div></details>
      </div>
      <div class="kopf-abstand"></div>
      <form id="suchFormular" role="search" class="kopf-suche nur-breit">${SUCHE_SVG}<input type="search" name="q" placeholder="Suchen …" aria-label="Suchen"></form>
      <a href="#/suche" class="rund nur-schmal" aria-label="Suchen" title="Suchen">${SUCHE_SVG}</a>
      <button type="button" class="rund" id="farbmodus" title="Farben: ${MODUS_NAME[farbmodus()]} (klicken zum Wechseln)" aria-label="Farbmodus wechseln">${symbol(farbmodus())}</button>
      <details class="menue"><summary aria-label="Konto: ${esc(n.name)}"><span class="mono konto-name">${esc(n.name)}</span>${PERSON}</summary>
        <div class="menue-liste rechts">
          <span class="menue-titel">${esc(n.name)} · ${n.rolle === "admin" ? "Admin" : "Mitglied"}</span>
          <a href="#/merkzettel">⭐ Merkzettel</a>
          <a href="#/chats">💬 Meine Tutor-Chats</a>
          <a href="#/konto">Passwort ändern</a>
          ${n.rolle === "admin" ? '<a href="#/admin">Admin-Bereich</a>' : ""}
          <div class="menue-trenner"></div>
          <button type="button" data-aktion="abmelden">Abmelden</button>
          <button type="button" data-aktion="zuruecksetzen">Demo zurücksetzen</button>
        </div>
      </details>
    </div></header>`;
  }

  const KLASSE_LISTE =
    '<a href="#/wuensche" class="menue-zweizeilig"><span>💡 Stoff wünschen</span><small>Was soll es noch geben?</small></a>' +
    '<a href="#/fragen" class="menue-zweizeilig"><span>🧑‍🏫 Fragen für den Lehrer</span><small>Sammeln und in der Stunde herzeigen</small></a>' +
    '<a href="#/mitschriften" class="menue-zweizeilig"><span>📤 Mitschrift hochladen</span><small>Fotos, PDF, Word, GoodNotes</small></a>';

  const PERSON =
    '<svg class="konto-symbol" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';

  const demoHinweis = (text) => `<div class="demo-hinweis"><b>Demo</b><span>${text}</span></div>`;

  /* ---------------- Seiten ---------------- */

  function seiteLogin(fehler = "") {
    return `<main class="zentriert"><div class="karte-schmal stapel">
      <div class="stapel" style="gap:6px">
        <h1 class="logo" style="font-size:44px"><svg class="logo-haken" width="48" height="48" viewBox="0 0 54 54" aria-hidden="true"><rect x="3" y="3" width="48" height="48" rx="12" stroke-width="4"></rect><path d="M15 28l8 8 16-18" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path></svg><span>prepped</span></h1></div>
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
    const kommend = kommendePruefungen();
    const kacheln = liste
      .map((f) => {
        const naechste = kommend.find((p) => p.fach === f.slug);
        return `<a href="#/${esc(f.slug)}" class="kachel">
          <span class="symbol" aria-hidden="true">${esc(f.symbol || f.name.charAt(0))}</span>
          <h2>${esc(f.name)}</h2>
          <span class="leise klein">${f.liste.length} ${f.liste.length === 1 ? "Thema" : "Themen"}</span>
          ${naechste ? `<span class="abzeichen">${ART_KURZ[naechste.art] || naechste.art}: ${datumKurz(naechste.datum)}</span>` : ""}</a>`;
      })
      .join("");
    return `<main class="seite">
      <header><h1>Was lernen wir heute?</h1>
        <p class="lead">Die nächsten Prüfungen stehen oben, darunter alle Fächer.</p></header>
      ${
        kommend.length
          ? `<section class="stapel"><div class="reihe" style="justify-content:space-between"><h2>Nächste Prüfungen</h2><a href="#/pruefungen" class="knopf geist klein">Alle Prüfungen</a></div>${kommend
              .slice(0, 3)
              .map((p) => pruefungKarte(p, { mitFach: true }))
              .join("")}</section>`
          : ""
      }
      <section class="stapel"><h2>Fächer</h2>
      ${liste.length ? `<div class="kacheln">${kacheln}</div>` : '<p class="panel leise">Hier gibt es noch keine Themen.</p>'}</section>
      ${demoHinweis("Das ist eine Klick-Demo. In der echten Seite brauchst du einen Account mit Klassen-Code, und der Tutor antwortet mit echter KI.")}
    </main>`;
  }

  function seiteFach(fach) {
    const kommend = kommendePruefungen().filter((p) => p.fach === fach.slug);
    const zeilen = fach.liste
      .map((t, i) => {
        const bei = kommend.filter((p) => p.themen.includes(t.slug)).slice(0, 2);
        return `<li><a href="#/${esc(fach.slug)}/${esc(t.slug)}" class="themen-zeile">
          <span class="nr mono">${i + 1}</span>
          <span class="inhalt"><b>${esc(t.titel)}</b>${t.beschreibung ? `<span class="leise klein">${esc(t.beschreibung)}</span>` : ""}</span>
          <span class="rechts">${!themaSichtbar(t) ? '<span class="abzeichen grau">unsichtbar</span>' : ""}${bei
            .map((p) => `<span class="abzeichen">${esc(p.titel)}</span>`)
            .join("")}<span class="mono klein leise">${datumKurz(t.datum)}</span></span></a></li>`;
      })
      .join("");
    return `<main class="seite">
      <header class="stapel" style="gap:6px"><a href="#/" class="knopf geist klein" style="justify-self:start">← Alle Fächer</a><h1>${esc(fach.name)}</h1></header>
      ${kommend.length ? `<section class="stapel"><h2>Nächste Prüfungen</h2>${kommend.map((p) => pruefungKarte(p)).join("")}</section>` : ""}
      <section class="stapel"><h2>Alle Themen</h2><p class="leise klein">In der Reihenfolge, in der ihr sie durchnehmt.</p><ol class="themen-liste">${zeilen}</ol>
        <a href="#/wuensche?fuer=${esc(fach.slug)}" class="knopf geist klein" style="justify-self:start">💡 Fehlt ein Thema? Wünsch es dir</a></section>
    </main>`;
  }

  function seitePruefungen() {
    const k = kommendePruefungen();
    const f = fruehere();
    return `<main class="seite"><header><h1>Prüfungen</h1><p class="lead">Schularbeiten, Tests und Wiederholungen mit den Themen, die drankommen.</p></header>
      <section class="stapel"><h2>Kommende</h2>${k.length ? k.map((p) => pruefungKarte(p, { mitFach: true })).join("") : '<p class="panel leise">Gerade steht keine Prüfung an.</p>'}</section>
      ${f.length ? `<section class="stapel"><h2>Frühere</h2>${f.map((p) => pruefungKarte(p, { mitFach: true, vorbei: true })).join("")}</section>` : ""}
    </main>`;
  }

  function seitePruefung(p) {
    const themen = p.themenListe
      .map(
        (t) => `<section class="thema-karte"><a href="#/${esc(p.fach)}/${esc(t.slug)}" class="thema-karte-kopf"><h3>${esc(t.titel)}</h3>${t.beschreibung ? `<p class="leise">${esc(t.beschreibung)}</p>` : ""}</a>
          <nav class="bereich-chips">${t.liste.map((b) => `<a href="#/${esc(p.fach)}/${esc(t.slug)}/${esc(b.slug)}" class="bereich-chip">${b.symbol ? `<span aria-hidden="true">${esc(b.symbol)}</span>` : ""}${esc(b.titel)}</a>`).join("")}</nav></section>`,
      )
      .join("");
    return `<main class="seite"><header class="stapel" style="gap:8px"><a href="#/pruefungen" class="knopf geist klein" style="justify-self:start">← Alle Prüfungen</a>
      <div class="reihe" style="gap:8px"><span class="abzeichen">${esc(p.art)}</span><a href="#/${esc(p.fach)}" class="leise klein">${esc(p.fachName)}</a></div>
      <h1>${esc(p.titel)}</h1><p class="lead">${datumKurz(p.datum)} · ${abstand(p.datum)}</p>${p.notiz ? `<p class="hinweis">${esc(p.notiz)}</p>` : ""}</header>
      <section class="stapel"><h2>Das kommt dran</h2>${themen || '<p class="panel leise">Für diese Prüfung sind noch keine Themen ausgewählt.</p>'}</section></main>`;
  }

  /** Suche (in der Demo nur über Titel und Beschreibungen, nicht über den Text der Seiten) */
  function seiteSuche(q) {
    const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
    const begriffe = [...new Set(norm(q).split(/\s+/).filter((w) => w.length >= 2))];
    const passt = (t) => begriffe.every((b) => norm(t).includes(b));
    const treffer = [];
    if (begriffe.length) {
      for (const f of sichtbareFaecher()) {
        if (passt(f.name)) treffer.push(["Fach", f.name, `${f.liste.length} Themen`, `#/${f.slug}`]);
        for (const t of f.liste) {
          if (passt(`${t.titel} ${t.beschreibung} ${f.name}`)) treffer.push(["Thema", t.titel, f.name, `#/${f.slug}/${t.slug}`]);
          for (const b of t.liste) if (passt(`${b.titel} ${b.beschreibung} ${t.titel}`)) treffer.push(["Bereich", b.titel, `${f.name} · ${t.titel}`, `#/${f.slug}/${t.slug}/${b.slug}`]);
        }
      }
      for (const p of pruefungenAlle()) if (passt(`${p.titel} ${p.art} ${p.fachName} ${p.notiz}`)) treffer.push(["Prüfung", p.titel, `${p.fachName} · ${p.art} · ${datumKurz(p.datum)}`, `#/pruefungen/${p.id}`]);
    }
    return `<main class="seite" style="max-width:820px"><header class="stapel" style="gap:12px"><h1>Suche</h1>
      <form id="suchFormular" class="suchform" role="search"><input class="eingabe" type="search" name="q" value="${esc(q)}" placeholder="z. B. Prozent, Schularbeit …" aria-label="Suchbegriff"><button class="knopf" type="submit">Suchen</button></form></header>
      ${begriffe.length && !treffer.length ? `<p class="panel leise">Nichts gefunden für „${esc(q)}“.</p>` : ""}
      ${treffer.length ? `<ul class="such-liste">${treffer.map(([art, t, u, h]) => `<li><a href="${esc(h)}"><span class="abzeichen grau">${art}</span><b>${esc(t)}</b><span class="leise klein">${esc(u)}</span></a></li>`).join("")}</ul>` : ""}
      ${demoHinweis("In der Demo durchsucht die Suche nur Titel und Beschreibungen. Auf der echten Seite findet sie auch Wörter im Text der Lernseiten.")}
    </main>`;
  }

  function seiteThemaUebersicht(fach, t, meldung) {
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
        <div class="reihe" style="gap:8px">${kommendePruefungen()
          .filter((p) => p.fach === fach.slug && p.themen.includes(t.slug))
          .map((p) => `<a href="#/pruefungen/${esc(p.id)}" class="abzeichen" style="text-decoration:none">${esc(p.titel)}: ${datumKurz(p.datum)} (${abstand(p.datum)})</a>`)
          .join("")}<span class="leise klein mono">${datumKurz(t.datum)}</span></div>
        <div class="reihe" style="justify-content:space-between;align-items:flex-start"><h1>${esc(t.titel)}</h1>${merkStern({ id: `${fach.slug}/${t.slug}`, titel: t.titel, unter: fach.name, href: `#/${fach.slug}/${t.slug}` })}</div>${t.beschreibung ? `<p class="lead">${esc(t.beschreibung)}</p>` : ""}</header>
      ${kacheln ? `<div class="kacheln">${kacheln}</div>` : '<p class="panel leise">In diesem Thema gibt es noch keine Bereiche.</p>'}
      <details class="panel wunsch-box"${meldung ? " open" : ""}><summary>💡 Fehlt dir hier was? Stoff wünschen</summary>
        ${wunschFormular({ fest: `${fach.slug}/${t.slug}`, meldung })}
        <a href="#/wuensche" class="klein" style="justify-self:start">Alle Wünsche ansehen →</a></details>
    </main>`;
  }

  /* ---------------- Wunsch-Box ---------------- */

  function wunschWofuer(w) {
    if (!w.fach) return { text: "Allgemein", link: null };
    const f = faecher.find((x) => x.slug === w.fach);
    const t = w.thema ? f?.themen.find((x) => x.slug === w.thema) : null;
    if (!w.thema) return { text: f?.name ?? w.fach, link: f ? `#/${w.fach}` : null };
    return { text: `${f?.name ?? w.fach} · ${t?.titel ?? w.thema}`, link: t ? `#/${w.fach}/${w.thema}` : null };
  }

  function wunschFormular({ fest = "", start = "", meldung = null } = {}) {
    const auswahl = fest
      ? `<input type="hidden" name="fuer" value="${esc(fest)}">`
      : `<div class="feld"><label for="wunsch-fuer">Wofür?</label><select class="eingabe" id="wunsch-fuer" name="fuer">
          <option value="">Allgemein / ganz neues Thema</option>${sichtbareFaecher()
            .map((f) => `<optgroup label="${esc(f.name)}"><option value="${esc(f.slug)}" ${start === f.slug ? "selected" : ""}>${esc(f.name)} allgemein</option>${f.liste
              .map((t) => `<option value="${esc(f.slug)}/${esc(t.slug)}" ${start === f.slug + "/" + t.slug ? "selected" : ""}>${esc(t.titel)}</option>`)
              .join("")}</optgroup>`)
            .join("")}</select></div>`;
    return `<form class="stapel wunsch-formular" id="wunschFormular" style="gap:12px">${auswahl}
      <div class="feld"><label for="wunsch-text">Was soll es noch geben?</label>
        <textarea class="eingabe" id="wunsch-text" name="text" rows="${fest ? 2 : 3}" minlength="5" maxlength="500" required placeholder="z. B. mehr Übungen, Lernkarten zu …, ein neues Thema …"></textarea>
        <span class="hilfe">Bitte keine persönlichen Daten. Der Admin sieht, von wem der Wunsch ist, die anderen nicht.</span></div>
      ${meldung ? `<p class="meldung ${meldung.ok ? "ok" : "fehler"}" role="status">${esc(meldung.text)}</p>` : ""}
      <button class="knopf" type="submit" style="justify-self:start">Wunsch abschicken</button></form>`;
  }

  function wunschKopf(w, mitErledigt = false) {
    const wo = wunschWofuer(w);
    return `<div class="wunsch-kopf">${mitErledigt ? '<span class="abzeichen gruen">✓ erledigt</span>' : ""}${
      wo.link ? `<a href="${wo.link}" class="abzeichen" style="text-decoration:none">${esc(wo.text)}</a>` : `<span class="abzeichen grau">${esc(wo.text)}</span>`
    }<span class="leise klein mono">${datumKurz(new Date(mitErledigt ? w.erledigt : w.zeit))}</span></div>`;
  }

  function wuenscheSortiert() {
    return zustand.wuensche.slice().sort((a, b) => b.stimmen.length - a.stimmen.length || b.zeit - a.zeit);
  }

  function seiteWuensche(start, meldung) {
    const ich = zustand.angemeldet.name;
    const offen = wuenscheSortiert().filter((w) => w.status === "offen");
    const erledigt = zustand.wuensche.filter((w) => w.status === "erledigt").sort((a, b) => b.erledigt - a.erledigt).slice(0, 20);
    const knopf = (w) =>
      w.nutzer === ich
        ? `<div class="reihe" style="gap:6px"><span class="abzeichen grau">👍 ${w.stimmen.length}</span><button type="button" class="knopf geist klein" data-aktion="wunschZurueck" data-id="${esc(w.id)}">Zurückziehen</button></div>`
        : `<button type="button" class="knopf klein ${w.stimmen.includes(ich) ? "" : "geist"}" aria-pressed="${w.stimmen.includes(ich)}" data-aktion="wunschStimme" data-id="${esc(w.id)}">👍 Ich auch · ${w.stimmen.length}</button>`;
    return `<main class="seite">
      <header class="stapel" style="gap:6px"><h1>Stoff wünschen</h1><p class="lead">Fehlt dir etwas? Mehr Übungen, Lernkarten, ein neues Thema? Schreib es rein. Was sich viele wünschen, kommt zuerst dran.</p></header>
      <section class="panel">${wunschFormular({ start, meldung })}</section>
      <section class="stapel"><h2>Offene Wünsche</h2>${
        offen.length
          ? `<ul class="wunsch-liste">${offen
              .map((w) => `<li class="wunsch">${wunschKopf(w).replace("</div>", w.nutzer === ich ? '<span class="abzeichen art-test">von dir</span></div>' : "</div>")}<p class="wunsch-text">${esc(w.text)}</p>${knopf(w)}</li>`)
              .join("")}</ul>`
          : '<p class="leise">Noch keine. Sei die oder der Erste!</p>'
      }</section>
      ${erledigt.length ? `<section class="stapel"><h2>Erledigt</h2><ul class="wunsch-liste">${erledigt
        .map((w) => `<li class="wunsch erledigt">${wunschKopf(w, true)}<p class="wunsch-text">${esc(w.text)}</p>${w.antwort ? `<p class="wunsch-antwort">💬 ${esc(w.antwort)}</p>` : ""}</li>`)
        .join("")}</ul></section>` : ""}
    </main>`;
  }

  function seiteAdminWuensche() {
    const alle = wuenscheSortiert();
    const eintrag = (w) => `<li class="wunsch${w.status === "erledigt" ? " erledigt" : ""}">
      <div class="wunsch-kopf"><span class="abzeichen">👍 ${w.stimmen.length}</span>${(() => {
        const wo = wunschWofuer(w);
        return `<span class="abzeichen grau">${esc(wo.text)}</span>`;
      })()}<span class="leise klein">von <b class="mono">${esc(w.nutzer)}</b> · ${datumKurz(new Date(w.zeit))}</span></div>
      <p class="wunsch-text">${esc(w.text)}</p>${w.antwort ? `<p class="wunsch-antwort">💬 ${esc(w.antwort)}</p>` : ""}
      <div class="reihe" style="gap:6px">${
        w.status === "erledigt"
          ? `<button type="button" class="knopf geist klein" data-aktion="wunschOeffnen" data-id="${esc(w.id)}">Wieder öffnen</button>`
          : `<input class="eingabe klein-eingabe" id="antwort-${esc(w.id)}" maxlength="300" placeholder="Antwort (optional), z. B. „Ist jetzt bei Übungen drin“" aria-label="Antwort an die Klasse"><button type="button" class="knopf klein" data-aktion="wunschErledigen" data-id="${esc(w.id)}">Erledigt</button>`
      }<button type="button" class="knopf warn klein" data-aktion="wunschLoeschen" data-id="${esc(w.id)}">Löschen</button></div></li>`;
    const offen = alle.filter((w) => w.status === "offen");
    const erledigt = alle.filter((w) => w.status === "erledigt");
    return adminRahmen(
      "#/admin/wuensche",
      `<section class="panel"><h2>Offene Wünsche (${offen.length})</h2>
        <p class="leise klein">Die meistgewünschten stehen oben. „Erledigt“ zeigt den Wunsch (mit deiner Antwort) bei allen unter „Erledigt“ an. Die Klasse sieht nicht, wer etwas gewünscht hat, nur du.</p>
        ${offen.length ? `<ul class="wunsch-liste">${offen.map(eintrag).join("")}</ul>` : '<p class="leise">Keine offenen Wünsche.</p>'}</section>
      ${erledigt.length ? `<section class="panel"><h2>Erledigt (${erledigt.length})</h2><ul class="wunsch-liste">${erledigt.map(eintrag).join("")}</ul></section>` : ""}`,
    );
  }

  /* ---------------- Merkzettel, Lehrer-Fragen, Mitschriften, Chats ---------------- */

  function meinMerkzettel() {
    const n = zustand.angemeldet.name;
    return (zustand.merkzettel[n] = zustand.merkzettel[n] || []);
  }
  function merkStern(e, klein = false) {
    const an = meinMerkzettel().some((x) => x.id === e.id);
    return `<button type="button" class="merk-stern${klein ? " klein" : ""}${an ? " an" : ""}" aria-pressed="${an}" data-aktion="merken" data-merk="${esc(JSON.stringify(e))}" title="${an ? "Vom Merkzettel nehmen" : "Auf den Merkzettel"}">${an ? "★" : "☆"}<span class="ausblenden-mobil">${an ? " Gemerkt" : " Merken"}</span></button>`;
  }
  function seiteMerkzettel() {
    const liste = meinMerkzettel();
    return `<main class="seite"><header class="stapel" style="gap:6px"><h1>Merkzettel</h1><p class="lead">Themen und Bereiche, die du mit ☆ markiert hast. Der Merkzettel liegt nur in diesem Browser.</p></header>
      ${liste.length ? `<ul class="wunsch-liste">${liste.map((e) => `<li class="wunsch"><div class="wunsch-kopf"><span class="abzeichen grau">${esc(e.unter)}</span></div>
        <a href="${esc(e.href)}" class="wunsch-text" style="font-weight:700">★ ${esc(e.titel)}</a>
        <input class="eingabe klein-eingabe" data-merknotiz="${esc(e.id)}" value="${esc(e.notiz || "")}" maxlength="300" placeholder="Notiz, z. B. „Seite 3 nochmal anschauen“" aria-label="Notiz">
        <div class="reihe" style="gap:6px"><a href="${esc(e.href)}" class="knopf geist klein">Öffnen</a><button type="button" class="knopf warn klein" data-aktion="merkWeg" data-id="${esc(e.id)}">Entfernen</button></div></li>`).join("")}</ul>`
        : '<p class="panel leise">Noch nichts gemerkt. Drück bei einem Thema oder Bereich auf <b>☆ Merken</b>.</p>'}</main>`;
  }

  function zielAuswahl(id, start, ohne = "Allgemein") {
    return `<select class="eingabe" id="${id}" name="fuer"><option value="">${ohne}</option>${sichtbareFaecher()
      .map((f) => `<optgroup label="${esc(f.name)}"><option value="${esc(f.slug)}" ${start === f.slug ? "selected" : ""}>${esc(f.name)} allgemein</option>${f.liste
        .map((t) => `<option value="${esc(f.slug)}/${esc(t.slug)}" ${start === f.slug + "/" + t.slug ? "selected" : ""}>${esc(t.titel)}</option>`)
        .join("")}</optgroup>`)
      .join("")}</select>`;
  }

  function seiteFragen(zeigen, meldung) {
    const ich = zustand.angemeldet.name;
    const admin = istAdmin();
    const offen = zustand.lehrerFragen.filter((f) => f.status === "offen").sort((a, b) => a.zeit - b.zeit);
    const geklaert = zustand.lehrerFragen.filter((f) => f.status === "geklaert");
    const wo = (f) => wunschWofuer(f).text;
    if (zeigen) {
      return `<main class="seite herzeigen"><div class="reihe"><a href="#/fragen" class="knopf geist klein">← Zurück</a></div><h1>Unsere Fragen</h1>
        ${offen.length ? `<ol class="herzeigen-liste">${offen.map((f) => `<li><p>${esc(f.text)}</p><small>${esc(wo(f))}</small></li>`).join("")}</ol>` : '<p class="lead">Keine offenen Fragen. 🎉</p>'}</main>`;
    }
    const zeile = (f, erledigt) => `<li class="wunsch${erledigt ? " erledigt" : ""}"><div class="wunsch-kopf">${erledigt ? '<span class="abzeichen gruen">✓ geklärt</span>' : ""}<span class="abzeichen grau">${esc(wo(f))}</span>${f.nutzer === ich ? '<span class="abzeichen art-test">von dir</span>' : ""}${admin ? `<span class="leise klein">von <b class="mono">${esc(f.nutzer)}</b></span>` : ""}</div>
      <p class="wunsch-text">${esc(f.text)}</p>${f.nutzer === ich || admin ? `<div class="reihe" style="gap:6px"><button type="button" class="knopf klein ${erledigt ? "geist" : ""}" data-aktion="frageGeklaert" data-id="${esc(f.id)}">${erledigt ? "Wieder offen" : "✓ Geklärt"}</button><button type="button" class="knopf warn klein" data-aktion="frageWeg" data-id="${esc(f.id)}">Löschen</button></div>` : ""}</li>`;
    return `<main class="seite"><header class="stapel" style="gap:6px"><h1>Fragen für den Lehrer</h1><p class="lead">Etwas nicht verstanden? Schreib die Frage hier auf (oder drück im Tutor-Chat auf „Für den Lehrer merken“). In der nächsten Stunde zeigt ihr die Liste her.</p></header>
      <section class="panel"><form id="frageFormular" class="stapel" style="gap:12px"><div class="feld"><label for="frage-fuer">Fach / Thema</label>${zielAuswahl("frage-fuer", "")}</div>
        <div class="feld"><label for="frage-text">Was verstehst du nicht?</label><textarea class="eingabe" id="frage-text" name="text" rows="3" minlength="5" maxlength="1000" required placeholder="z. B. Wann rechne ich mit dem verminderten Grundwert?"></textarea><span class="hilfe">Die Klasse sieht nicht, von wem die Frage ist.</span></div>
        ${meldung ? `<p class="meldung ${meldung.ok ? "ok" : "fehler"}" role="status">${esc(meldung.text)}</p>` : ""}
        <button class="knopf" type="submit" style="justify-self:start">Auf die Liste setzen</button></form></section>
      <section class="stapel"><div class="reihe" style="justify-content:space-between"><h2>Offene Fragen (${offen.length})</h2>${offen.length ? '<a href="#/fragen?zeigen=alle" class="knopf">🖥 Herzeigen</a>' : ""}</div>
        ${offen.length ? `<ul class="wunsch-liste">${offen.map((f) => zeile(f, false)).join("")}</ul>` : '<p class="leise">Gerade keine. Gut so!</p>'}</section>
      ${geklaert.length ? `<details class="panel"><summary style="cursor:pointer;font-weight:700">Schon geklärt (${geklaert.length})</summary><ul class="wunsch-liste" style="margin-top:12px">${geklaert.map((f) => zeile(f, true)).join("")}</ul></details>` : ""}</main>`;
  }

  function mbText(b) {
    return b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace(".", ",")} MB`;
  }
  function seiteMitschriften(meldung) {
    const ich = zustand.angemeldet.name;
    const meine = zustand.mitschriften.filter((m) => m.nutzer === ich);
    return `<main class="seite"><header class="stapel" style="gap:6px"><h1>Mitschrift hochladen</h1><p class="lead">Hast du eine gute Mitschrift, ein Arbeitsblatt oder Notizen aus GoodNotes? Lad sie hoch. Daraus werden neue Seiten mit Zusammenfassung, Lernkarten und Beispielen.</p>
        <p class="hinweis">Nur der Admin sieht deine Dateien, die Klasse nicht.</p></header>
      ${demoHinweis("In der Demo wird nichts hochgeladen, es wird nur der Dateiname gemerkt.")}
      <section class="panel"><form id="mitschriftFormular" class="stapel" style="gap:12px"><div class="formular-raster"><div class="feld"><label for="ms-fuer">Fach / Thema</label>${zielAuswahl("ms-fuer", "", "Allgemein / neues Thema")}</div>
        <div class="feld"><label for="ms-notiz">Notiz (optional)</label><input class="eingabe" id="ms-notiz" name="notiz" maxlength="500" placeholder="z. B. Mitschrift vom 12.11."></div></div>
        <div class="feld"><label for="ms-datei">Dateien</label><input class="eingabe" id="ms-datei" name="datei" type="file" multiple required accept=".jpg,.jpeg,.png,.heic,.webp,.pdf,.doc,.docx,.odt,.pptx,.goodnotes,.txt"><span class="hilfe">Fotos (JPG, PNG, HEIC), PDF, Word, GoodNotes, höchstens 25 MB pro Datei.</span></div>
        ${meldung ? `<p class="meldung ${meldung.ok ? "ok" : "fehler"}" role="status">${esc(meldung.text)}</p>` : ""}
        <button class="knopf" type="submit" style="justify-self:start">Hochladen</button></form></section>
      <section class="stapel"><h2>Deine Dateien</h2>${meine.length ? `<ul class="wunsch-liste">${meine.map((m) => `<li class="wunsch"><div class="wunsch-kopf"><span class="abzeichen ${m.status === "neu" ? "" : "gruen"}">${m.status === "neu" ? "neu" : "✓ verarbeitet"}</span><span class="abzeichen grau">${esc(wunschWofuer(m).text)}</span><span class="leise klein mono">${mbText(m.groesse)}</span></div><p class="wunsch-text mono">${esc(m.dateiname)}</p></li>`).join("")}</ul>` : '<p class="leise">Noch nichts hochgeladen.</p>'}</section></main>`;
  }
  function seiteAdminMitschriften() {
    const alle = zustand.mitschriften.slice().sort((a, b) => (a.status === b.status ? b.zeit - a.zeit : a.status === "neu" ? -1 : 1));
    return adminRahmen("#/admin/mitschriften", `<section class="panel"><h2>Mitschriften (${alle.length})</h2>
      <p class="leise klein">In der echten Seite lädst du sie hier herunter, lässt sie mit Claude zusammenfassen und baust daraus Seiten. Die Klasse sieht die Dateien nicht.</p>
      ${alle.length ? `<ul class="wunsch-liste">${alle.map((m) => `<li class="wunsch${m.status === "verarbeitet" ? " erledigt" : ""}"><div class="wunsch-kopf"><span class="abzeichen grau">${esc(wunschWofuer(m).text)}</span><span class="leise klein">von <b class="mono">${esc(m.nutzer)}</b> · ${mbText(m.groesse)}</span></div>
        <p class="wunsch-text mono">${esc(m.dateiname)}</p>${m.notiz ? `<p class="wunsch-antwort">📝 ${esc(m.notiz)}</p>` : ""}
        <div class="reihe" style="gap:6px"><button type="button" class="knopf geist klein" data-aktion="mitschriftStatus" data-id="${esc(m.id)}">${m.status === "neu" ? "✓ Verarbeitet" : "Wieder auf neu"}</button><button type="button" class="knopf warn klein" data-aktion="mitschriftWeg" data-id="${esc(m.id)}">Löschen</button></div></li>`).join("")}</ul>` : '<p class="leise">Noch nichts hochgeladen.</p>'}</section>`);
  }

  function seiteChats() {
    const ich = zustand.angemeldet.name;
    const meine = Object.entries(zustand.chats).filter(([k, v]) => k.startsWith(ich + ":") && v.length);
    return `<main class="seite"><header class="stapel" style="gap:6px"><h1>Meine Tutor-Chats</h1><p class="lead">Deine Gespräche mit dem KI-Tutor. Nur du siehst sie. Nach 6 Monaten ohne neue Nachricht werden sie gelöscht.</p></header>
      ${meine.length ? `<ul class="wunsch-liste">${meine.map(([k, v]) => {
        const bereichId = k.slice(ich.length + 1);
        return `<li class="wunsch"><div class="wunsch-kopf"><span class="abzeichen grau">${esc(bereichId)}</span><span class="leise klein">${v.length} Nachrichten</span></div>
          <details><summary class="wunsch-text" style="cursor:pointer;font-weight:700">${esc((v.find((n) => n.rolle === "user") || { text: "Gespräch" }).text.slice(0, 70))}</summary>
          <div class="chat-nachlesen" style="margin-top:10px">${v.map((n) => `<div class="blase ${n.rolle}">${esc(n.text)}</div>`).join("")}</div></details>
          <div class="reihe" style="gap:6px"><a href="#/${esc(bereichId)}" class="knopf geist klein">Weiterchatten</a><button type="button" class="knopf warn klein" data-aktion="chatWeg" data-id="${esc(k)}">Löschen</button></div></li>`;
      }).join("")}</ul>` : '<p class="panel leise">Noch keine Gespräche. Öffne ein Thema und klick rechts unten auf „Frag den Tutor“.</p>'}</main>`;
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
        ${merkStern({ id: bereich.id, titel: `${bereich.titel}: ${thema.titel}`, unter: fach.name, href: `#/${fach.slug}/${thema.slug}/${bereich.slug}` }, true)}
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
      ["#/admin/pruefungen", "Prüfungen"],
      ["#/admin/wuensche", "Wünsche"],
      ["#/admin/mitschriften", "Mitschriften"],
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
            `<tr><td><b>${esc(t.titel)}</b><div class="leise klein mono">${esc(t.id)}</div></td>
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

  function themenHaken(fachSlug, gewaehlt = []) {
    const f = faecher.find((x) => x.slug === fachSlug);
    const themen = f ? themenVon(f, { auchUnsichtbare: true }) : [];
    if (!themen.length) return '<p class="leise klein">Dieses Fach hat noch keine Themen.</p>';
    return themen
      .map((t) => `<label class="haken"><input type="checkbox" name="themen" value="${esc(t.slug)}" ${gewaehlt.includes(t.slug) ? "checked" : ""}><span>${esc(t.titel)}</span></label>`)
      .join("");
  }

  function seiteAdminPruefungen(meldung, bearbeiten) {
    const v = zustand.pruefungen.find((p) => p.id === bearbeiten) || null;
    const fach = v?.fach ?? faecher[0]?.slug ?? "";
    const zeile = (p, vorbei) => `<tr${vorbei ? ' style="opacity:.7"' : ""}><td class="klein mono">${datumKurz(p.datum)}</td>
      <td><b>${esc(p.titel)}</b><div class="leise klein">${esc(p.fachName)} · ${esc(p.art)}</div></td>
      <td class="klein">${p.themenListe.map((t) => esc(t.titel)).join(", ") || '<span class="leise">keine</span>'}</td>
      <td><div class="reihe" style="gap:6px;flex-wrap:nowrap"><a href="#/admin/pruefungen/${esc(p.id)}" class="knopf geist klein">Bearbeiten</a>
        <button type="button" class="knopf warn klein" data-aktion="pruefungLoeschen" data-id="${esc(p.id)}">Löschen</button></div></td></tr>`;
    const k = kommendePruefungen();
    const f = fruehere();
    return adminRahmen(
      "#/admin/pruefungen",
      `<form class="panel" id="pruefungFormular"><h2>${v ? "Prüfung bearbeiten" : "Neue Prüfung"}</h2>
        <input type="hidden" name="pid" value="${esc(v?.id ?? "")}">
        <div class="formular-raster">
          <div class="feld"><label for="pf-fach">Fach</label><select class="eingabe" id="pf-fach" name="fach">${faecher.map((x) => `<option value="${esc(x.slug)}" ${x.slug === fach ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
          <div class="feld"><label for="pf-art">Art</label><select class="eingabe" id="pf-art" name="art">${ARTEN.map((a) => `<option ${a === (v?.art ?? "Schularbeit") ? "selected" : ""}>${a}</option>`).join("")}</select></div>
          <div class="feld"><label for="pf-titel">Titel</label><input class="eingabe" id="pf-titel" name="titel" value="${esc(v?.titel ?? "")}" placeholder="z. B. 1. Schularbeit" maxlength="80" required></div>
          <div class="feld"><label for="pf-datum">Datum</label><input class="eingabe" id="pf-datum" name="datum" type="date" value="${esc(v?.datum ?? "")}" required></div>
        </div>
        <fieldset class="themen-auswahl" id="pf-themen"><legend>Diese Themen kommen dran</legend>${themenHaken(fach, v?.themen ?? [])}</fieldset>
        <div class="feld"><label for="pf-notiz">Notiz (optional)</label><input class="eingabe" id="pf-notiz" name="notiz" value="${esc(v?.notiz ?? "")}" maxlength="500" placeholder="z. B. Taschenrechner mitnehmen"></div>
        ${meldung ? `<p class="meldung ${meldung.ok ? "ok" : "fehler"}" role="status">${esc(meldung.text)}</p>` : ""}
        <div class="reihe"><button class="knopf" type="submit">${v ? "Änderungen speichern" : "Prüfung anlegen"}</button>${v ? '<a href="#/admin/pruefungen" class="knopf geist">Abbrechen / neue Prüfung</a>' : ""}</div>
      </form>
      <section class="panel"><h2>Kommende Prüfungen</h2>${tabelle(["<th>Datum</th>", "<th>Prüfung</th>", "<th>Themen</th>", "<th></th>"], k.map((p) => zeile(p, false)), "Keine.")}</section>
      ${f.length ? `<section class="panel"><h2>Frühere Prüfungen</h2>${tabelle(["<th>Datum</th>", "<th>Prüfung</th>", "<th>Themen</th>", "<th></th>"], f.map((p) => zeile(p, true)), "")}</section>` : ""}`,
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
    let foto = null; // in der Demo nur der Dateiname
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
        .map(
          (n, i) =>
            `<div class="blase ${n.rolle}">${n.mitFoto ? '<span class="leise klein">📷 mit Foto · </span>' : ""}${esc(n.text || (laeuft && i === verlauf.length - 1 ? "denkt nach …" : ""))}${
              n.rolle === "user" && n.text && !n.text.startsWith("Stell mir bitte 5 Übungsfragen")
                ? `<div class="tutor-merken">${n.gemerkt ? "<small>✓ für den Lehrer gemerkt</small>" : `<button type="button" data-merkfrage="${i}">🧑‍🏫 Für den Lehrer merken</button>`}</div>`
                : ""
            }</div>`,
        )
        .join("");
      const eingabe =
        uebrig <= 0
          ? `<p class="meldung fehler">Du hast heute alle ${limit} Fragen verbraucht. Morgen geht es weiter!</p>`
          : `<textarea class="eingabe" id="tutorFrage" rows="2" placeholder="Deine Frage …" aria-label="Deine Frage an den Tutor" maxlength="2000" ${laeuft ? "disabled" : ""}></textarea>
             ${foto ? `<div class="tutor-foto-vorschau"><span class="klein leise">📷 ${esc(foto)} wird mit der nächsten Frage geschickt.</span><button type="button" class="rund" id="tutorFotoWeg" aria-label="Foto entfernen">✕</button></div>` : ""}
             <div class="tutor-fuss"><span>Noch ${uebrig} von ${limit} Fragen heute</span><span class="reihe" style="gap:6px;flex-wrap:nowrap"><input type="file" accept="image/*" hidden id="tutorFotoDatei"><button type="button" class="rund" id="tutorFoto" aria-label="Foto anhängen" title="Foto vom Heft anhängen" ${laeuft ? "disabled" : ""}>📷</button><button type="submit" class="knopf klein" ${laeuft ? "disabled" : ""}>${laeuft ? "…" : "Senden"}</button></span></div>`;
      ort.innerHTML = `<section class="tutor-fenster" role="dialog" aria-label="KI-Tutor">
        <div class="tutor-kopf"><div style="flex:1;min-width:0;display:grid"><b>KI-Tutor</b>
          <span class="leise" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(thema.titel)}</span></div>
          ${verlauf.length ? '<button type="button" class="knopf geist klein" id="tutorNeu">Neu</button>' : ""}
          <button type="button" class="rund" id="tutorZu" aria-label="Tutor schließen">✕</button></div>
        <div class="tutor-verlauf" aria-live="polite">
          <div class="hinweis blase system"><b>Bitte keine persönlichen Daten eingeben</b> (Name, Adresse, Telefonnummer …). Deine Fragen werden an einen KI-Anbieter (Anthropic) geschickt. Die KI kann Fehler machen, prüf wichtige Dinge im Lernmaterial nach.</div>
          <div class="demo-hinweis blase system"><b>Demo</b><span>Hier antwortet keine echte KI, sondern feste Beispieltexte. Es wird nichts verschickt.</span></div>
          ${verlauf.length ? "" : `<div class="blase assistant">Hallo! Ich helfe dir bei „${esc(thema.titel)}“. Frag mich, was du nicht verstehst, schick ein Foto von deiner Rechnung oder lass dir Übungsfragen stellen.<div class="tutor-schnell"><button type="button" class="knopf geist klein" id="tutorUebung">🎯 Übungsfragen stellen</button></div></div>`}
          ${blasen}</div>
        <form class="tutor-eingabe" id="tutorFormular">${eingabe}</form></section>`;
      const liste = ort.querySelector(".tutor-verlauf");
      liste.scrollTop = liste.scrollHeight;
      ort.querySelector("#tutorZu").onclick = () => {
        offen = false;
        zeichneTutor();
      };
      const uebung = ort.querySelector("#tutorUebung");
      if (uebung) uebung.onclick = () => senden("Stell mir bitte 5 Übungsfragen zu diesem Thema, ohne die Lösungen.");
      const fotoKnopf = ort.querySelector("#tutorFoto");
      if (fotoKnopf) {
        const datei = ort.querySelector("#tutorFotoDatei");
        fotoKnopf.onclick = () => datei.click();
        datei.onchange = () => {
          if (datei.files[0]) foto = datei.files[0].name;
          zeichneTutor();
        };
      }
      const fotoWeg = ort.querySelector("#tutorFotoWeg");
      if (fotoWeg)
        fotoWeg.onclick = () => {
          foto = null;
          zeichneTutor();
        };
      ort.querySelectorAll("[data-merkfrage]").forEach((k) => {
        k.onclick = () => {
          const n = verlauf[Number(k.dataset.merkfrage)];
          const [fach, th] = thema.id.split("/");
          zustand.lehrerFragen.push({ id: "f" + Date.now().toString(36), nutzer: name, fach, thema: th, text: n.text.slice(0, 1000), status: "offen", zeit: Date.now() });
          n.gemerkt = true;
          speichern();
          zeichneTutor();
        };
      });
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

    function senden(vorgabe) {
      const feld = ort.querySelector("#tutorFrage");
      const mitFoto = !vorgabe && foto;
      const frage = vorgabe || feld?.value.trim() || (mitFoto ? "Schau dir bitte mein Foto an und hilf mir dabei." : "");
      if (!frage || laeuft || fragenHeute() >= zustand.tageslimit) return;
      zustand.fragen.push({ nutzer: name, tag: heute(), tokens: 900 + zufall(900) });
      verlauf.push({ rolle: "user", text: frage, mitFoto: Boolean(mitFoto) }, { rolle: "assistant", text: "" });
      if (mitFoto) foto = null;
      zustand.chats[schluessel] = verlauf;
      laeuft = true;
      speichern();
      zeichneTutor();
      // Antwort Wort für Wort "streamen", wie in der echten Seite
      const woerter = (frage.startsWith("Stell mir bitte 5 Übungsfragen")
        ? `Gern! Hier sind 5 Übungsfragen zu „${thema.titel}“:\n1. …\n2. …\n3. …\n4. …\n5. …\n\n(Demo: In der echten Seite stellt Claude hier echte Fragen zum Stoff und korrigiert deine Antworten.)`
        : mitFoto
          ? "Danke für das Foto! In der echten Seite schaut sich Claude deine Rechnung an und sagt dir, wo es hakt.\n\n(Demo-Antwort, das Foto wurde nirgends hingeschickt.)"
          : tutorAntwort(frage, thema.titel)
      ).split(/(\s+)/);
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
    const [pfad, abfrage = ""] = (location.hash.replace(/^#/, "") || "/").split("?");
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
      document.title = "Anmelden · Prepped Demo";
      return;
    }
    if (teile[0] === "login" || teile[0] === "registrieren") {
      history.replaceState(null, "", "#/");
      return zeichnen();
    }

    let inhalt;
    let titel = "Prepped Demo";
    let bereich = null;
    let bereichThema = null;
    if (teile[0] === "konto") inhalt = seiteKonto(m);
    else if (teile[0] === "admin") {
      if (!istAdmin()) {
        history.replaceState(null, "", "#/");
        return zeichnen();
      }
      titel = "Admin · Prepped Demo";
      inhalt =
        teile[1] === "nutzer"
          ? seiteAdminNutzer(m)
          : teile[1] === "pruefungen"
            ? seiteAdminPruefungen(m, teile[2])
          : teile[1] === "wuensche"
            ? seiteAdminWuensche()
          : teile[1] === "mitschriften"
            ? seiteAdminMitschriften()
          : teile[1] === "themen"
            ? seiteAdminThemen()
            : teile[1] === "einstellungen"
              ? seiteAdminEinstellungen(m)
              : seiteAdminStatistik();
    } else if (teile.length === 0) inhalt = seiteStart();
    else if (teile[0] === "fragen") {
      inhalt = seiteFragen(new URLSearchParams(abfrage).get("zeigen"), m);
      titel = "Fragen für den Lehrer · Prepped Demo";
    } else if (teile[0] === "mitschriften") {
      inhalt = seiteMitschriften(m);
      titel = "Mitschrift hochladen · Prepped Demo";
    } else if (teile[0] === "merkzettel") {
      inhalt = seiteMerkzettel();
      titel = "Merkzettel · Prepped Demo";
    } else if (teile[0] === "chats") {
      inhalt = seiteChats();
      titel = "Meine Tutor-Chats · Prepped Demo";
    } else if (teile[0] === "wuensche") {
      inhalt = seiteWuensche(new URLSearchParams(abfrage).get("fuer") || "", m);
      titel = "Stoff wünschen · Prepped Demo";
    }
    else if (teile[0] === "suche") {
      inhalt = seiteSuche(new URLSearchParams(abfrage).get("q") || "");
      titel = "Suche · Prepped Demo";
    } else if (teile[0] === "pruefungen") {
      const p = teile[1] ? pruefungenAlle().find((x) => x.id === teile[1]) : null;
      if (teile[1] && !p) inhalt = `<main class="seite"><h1>Nicht gefunden</h1><a class="knopf" href="#/pruefungen" style="justify-self:start">Alle Prüfungen</a></main>`;
      else inhalt = p ? seitePruefung(p) : seitePruefungen();
      titel = `${p ? p.titel : "Prüfungen"} · Prepped Demo`;
    }
    else {
      const fach = sichtbareFaecher().find((f) => f.slug === teile[0]);
      if (fach && teile.length === 1) {
        inhalt = seiteFach(fach);
        titel = `${fach.name} · Prepped Demo`;
      } else if (fach && teile.length >= 2) {
        const thema = fach.liste.find((t) => t.slug === teile[1]) ?? null;
        if (thema && teile.length === 2) {
          inhalt = seiteThemaUebersicht(fach, thema, m);
          titel = `${thema.titel} · Prepped Demo`;
        } else if (thema && teile.length === 3) {
          bereich = thema.liste.find((b) => b.slug === teile[2]) ?? null;
          if (bereich) {
            bereichThema = thema;
            inhalt = seiteBereich(fach, thema, bereich);
            titel = `${bereich.titel} · ${thema.titel} · Prepped Demo`;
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
    } else if (aktion === "pruefungLoeschen") {
      const p = zustand.pruefungen.find((x) => x.id === ziel.dataset.id);
      if (!p || !confirm(`„${p.titel}“ wirklich löschen?`)) return;
      zustand.pruefungen = zustand.pruefungen.filter((x) => x.id !== p.id);
      speichern();
      location.hash = "#/admin/pruefungen";
      zeichnen();
    } else if (aktion === "merken") {
      const e2 = JSON.parse(ziel.dataset.merk);
      const liste = meinMerkzettel();
      const i = liste.findIndex((x) => x.id === e2.id);
      if (i >= 0) liste.splice(i, 1);
      else liste.unshift({ ...e2, zeit: Date.now() });
      speichern();
      ziel.outerHTML = merkStern(e2, ziel.classList.contains("klein"));
    } else if (aktion === "merkWeg") {
      zustand.merkzettel[zustand.angemeldet.name] = meinMerkzettel().filter((x) => x.id !== ziel.dataset.id);
      speichern();
      zeichnen();
    } else if (aktion === "frageGeklaert" || aktion === "frageWeg") {
      const f = zustand.lehrerFragen.find((x) => x.id === ziel.dataset.id);
      if (!f || (f.nutzer !== zustand.angemeldet.name && !istAdmin())) return;
      if (aktion === "frageWeg") {
        if (!confirm("Diese Frage löschen?")) return;
        zustand.lehrerFragen = zustand.lehrerFragen.filter((x) => x !== f);
      } else f.status = f.status === "offen" ? "geklaert" : "offen";
      speichern();
      zeichnen();
    } else if ((aktion === "mitschriftStatus" || aktion === "mitschriftWeg") && istAdmin()) {
      const mm = zustand.mitschriften.find((x) => x.id === ziel.dataset.id);
      if (!mm) return;
      if (aktion === "mitschriftWeg") {
        if (!confirm("Diese Datei löschen?")) return;
        zustand.mitschriften = zustand.mitschriften.filter((x) => x !== mm);
      } else mm.status = mm.status === "neu" ? "verarbeitet" : "neu";
      speichern();
      zeichnen();
    } else if (aktion === "chatWeg") {
      if (!ziel.dataset.id.startsWith(zustand.angemeldet.name + ":") || !confirm("Dieses Gespräch löschen?")) return;
      delete zustand.chats[ziel.dataset.id];
      speichern();
      zeichnen();
    } else if (aktion.startsWith("wunsch")) {
      const w = zustand.wuensche.find((x) => x.id === ziel.dataset.id);
      if (!w) return;
      const ich = zustand.angemeldet.name;
      if (aktion === "wunschStimme" && w.status === "offen" && w.nutzer !== ich) {
        w.stimmen = w.stimmen.includes(ich) ? w.stimmen.filter((x) => x !== ich) : [...w.stimmen, ich];
      } else if (aktion === "wunschZurueck" && w.nutzer === ich && w.status === "offen") {
        if (!confirm("Deinen Wunsch wirklich zurückziehen?")) return;
        zustand.wuensche = zustand.wuensche.filter((x) => x !== w);
      } else if (aktion === "wunschErledigen" && istAdmin()) {
        w.status = "erledigt";
        w.antwort = (document.getElementById("antwort-" + w.id)?.value ?? "").trim().slice(0, 300);
        w.erledigt = Date.now();
      } else if (aktion === "wunschOeffnen" && istAdmin()) {
        w.status = "offen";
        w.erledigt = null;
      } else if (aktion === "wunschLoeschen" && istAdmin()) {
        if (!confirm("Diesen Wunsch löschen?")) return;
        zustand.wuensche = zustand.wuensche.filter((x) => x !== w);
      } else return;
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
    if (!["loginFormular", "registrierFormular", "passwortFormular", "codeFormular", "limitFormular", "suchFormular", "pruefungFormular", "wunschFormular", "frageFormular", "mitschriftFormular"].includes(f.id)) return;
    e.preventDefault();
    const wert = (id) => (f.querySelector("#" + id)?.value ?? "").trim();

    if (f.id === "suchFormular") {
      const q = (f.querySelector("input[name=q]")?.value ?? "").trim();
      location.hash = "#/suche?q=" + encodeURIComponent(q);
      return;
    }
    if (f.id === "frageFormular") {
      const d = new FormData(f);
      const text = String(d.get("text") || "").trim();
      const fuer = String(d.get("fuer") || "");
      const [fach = null, thema = null] = fuer ? fuer.split("/") : [];
      if (text.length < 5) seitenMeldung = { ok: false, text: "Schreib bitte etwas mehr (mindestens 5 Zeichen)." };
      else {
        zustand.lehrerFragen.push({ id: "f" + Date.now().toString(36), nutzer: zustand.angemeldet.name, fach, thema, text: text.slice(0, 1000), status: "offen", zeit: Date.now() });
        speichern();
        seitenMeldung = { ok: true, text: "Gemerkt! Die Frage steht jetzt auf der Liste für den Lehrer." };
      }
      return zeichnen();
    }
    if (f.id === "mitschriftFormular") {
      const d = new FormData(f);
      const dateien = [...(f.querySelector("#ms-datei")?.files || [])];
      const fuer = String(d.get("fuer") || "");
      const [fach = null, thema = null] = fuer ? fuer.split("/") : [];
      const erlaubt = /\.(jpe?g|png|heic|heif|webp|pdf|docx?|odt|pptx|goodnotes|txt)$/i;
      const gut = dateien.filter((x) => erlaubt.test(x.name) && x.size <= 25 * 1048576);
      for (const x of gut) zustand.mitschriften.push({ id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nutzer: zustand.angemeldet.name, fach, thema, notiz: String(d.get("notiz") || "").trim().slice(0, 500), dateiname: x.name, groesse: x.size, status: "neu", zeit: Date.now() });
      speichern();
      seitenMeldung = gut.length === dateien.length ? { ok: true, text: `${gut.length} ${gut.length === 1 ? "Datei ist" : "Dateien sind"} angekommen. Danke!` } : { ok: false, text: `${dateien.length - gut.length} Datei(en) abgelehnt (falsche Art oder größer als 25 MB).` };
      return zeichnen();
    }
    if (f.id === "wunschFormular") {
      const d = new FormData(f);
      const text = String(d.get("text") || "").trim();
      const fuer = String(d.get("fuer") || "");
      const [fach = null, thema = null] = fuer ? fuer.split("/") : [];
      const ich = zustand.angemeldet.name;
      const heute24 = zustand.wuensche.filter((w) => w.nutzer === ich && Date.now() - w.zeit < 864e5).length;
      if (text.length < 5) seitenMeldung = { ok: false, text: "Schreib bitte etwas mehr (mindestens 5 Zeichen)." };
      else if (heute24 >= 5) seitenMeldung = { ok: false, text: "Du hast heute schon 5 Wünsche geschickt. Morgen geht's wieder." };
      else {
        zustand.wuensche.push({ id: "w" + Date.now().toString(36), nutzer: ich, fach, thema, text: text.slice(0, 500), status: "offen", antwort: "", zeit: Date.now(), erledigt: null, stimmen: [ich] });
        speichern();
        seitenMeldung = { ok: true, text: "Danke! Dein Wunsch ist angekommen." };
      }
      return zeichnen();
    }
    if (f.id === "pruefungFormular") {
      const d = new FormData(f);
      const fach = String(d.get("fach") || "");
      const fachObj = faecher.find((x) => x.slug === fach);
      const erlaubt = new Set(fachObj ? fachObj.themen.map((t) => t.slug) : []);
      const eintrag = {
        id: String(d.get("pid") || "") || "p" + Date.now().toString(36),
        fach,
        art: ARTEN.includes(String(d.get("art"))) ? String(d.get("art")) : "Sonstiges",
        titel: String(d.get("titel") || "").trim().slice(0, 80),
        datum: String(d.get("datum") || ""),
        themen: d.getAll("themen").map(String).filter((t) => erlaubt.has(t)),
        notiz: String(d.get("notiz") || "").trim().slice(0, 500),
      };
      if (!fachObj || !eintrag.titel || !/^\d{4}-\d{2}-\d{2}$/.test(eintrag.datum)) {
        seitenMeldung = { ok: false, text: "Bitte Fach, Titel und Datum ausfüllen." };
        return zeichnen();
      }
      const i = zustand.pruefungen.findIndex((x) => x.id === eintrag.id);
      if (i >= 0) zustand.pruefungen[i] = eintrag;
      else zustand.pruefungen.push(eintrag);
      speichern();
      seitenMeldung = { ok: true, text: `Gespeichert: ${eintrag.titel} (${fachObj.name}) mit ${eintrag.themen.length} ${eintrag.themen.length === 1 ? "Thema" : "Themen"}.` };
      location.hash = "#/admin/pruefungen";
      return zeichnen();
    }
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

  document.addEventListener("change", (e) => {
    if (e.target.dataset && e.target.dataset.merknotiz) {
      const eintrag = meinMerkzettel().find((x) => x.id === e.target.dataset.merknotiz);
      if (eintrag) {
        eintrag.notiz = e.target.value.trim().slice(0, 300);
        speichern();
      }
      return;
    }
    if (e.target.id === "pf-fach") {
      const ziel = document.getElementById("pf-themen");
      ziel.innerHTML = "<legend>Diese Themen kommen dran</legend>" + themenHaken(e.target.value);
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
