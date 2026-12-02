/*
 * Prepped · Etappe 1b · „Checkliste verfeinert“ für die Inhaltsseiten (Dateien aus inhalte/, im iframe).
 * Die Inhalts-Route hängt dieses Skript (und public/prepped-inhalt.css) an jede index.html an, dazu
 * <script type="application/json" id="prepped-seite"> mit Fach, Reitern, nächster Prüfung und Name.
 *
 * Es ändert NUR die Darstellung – die Seiten funktionieren auch ohne dieses Skript genau wie vorher:
 *   alle Seiten   kleiner Fachpunkt vor dem Fachnamen, Titel-Markierung
 *   Stoff         Magazin-Kopf mit Prep-Liste (abhaken, nur in diesem Browser gespeichert), Kästchen vor jedem
 *                 Abschnitt, rechte Spalte „Gleich üben“ + Tutor-Karte
 *   Übungen       Übungsblatt: Übersicht der Aufgabenarten links, nummerierte Aufgabe, Rückmeldung direkt darunter
 *   Probetest     Prüfungskopf (Zeit, Punkte, Hilfsmittel, Name, Notenschlüssel), Leiste mit allen Aufgaben als
 *                 Kästchen, „Später ansehen“, Stand rechts
 *   Lernkarten    kleiner Karteikasten oben rechts, Stapel-Karte
 */
(function () {
  "use strict";
  var d = document;
  var root = d.documentElement;
  var imRahmen = window.parent !== window;

  function $(s, el) {
    return (el || d).querySelector(s);
  }
  function $$(s, el) {
    return Array.prototype.slice.call((el || d).querySelectorAll(s));
  }
  function neu(tag, cls, text) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function lesen(k, vorgabe) {
    try {
      var r = localStorage.getItem(k);
      return r ? JSON.parse(r) : vorgabe;
    } catch {
      return vorgabe;
    }
  }
  function schreiben(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* privater Modus: gilt bis zum Neuladen */
    }
  }

  var info = null;
  try {
    info = JSON.parse(($("#prepped-seite") || {}).textContent || "null");
  } catch {
    info = null;
  }

  function tutorOeffnen() {
    try {
      window.parent.postMessage({ typ: "prepped-tutor-oeffnen" }, location.origin);
    } catch {
      /* egal */
    }
  }

  /* ---------- alle Seiten ---------- */
  function allgemein() {
    root.classList.add("p-fein");
    if (info) {
      root.style.setProperty("--fach-hell", info.fach.farbe.hell);
      root.style.setProperty("--fach-dunkel", info.fach.farbe.dunkel);
      root.setAttribute("data-p-art", info.bereich.art);
    }
    var kicker = $("header .kicker");
    if (kicker && !kicker.querySelector(".p-fachpunkt")) {
      if (kicker.children.length === 0) {
        var teile = kicker.textContent.split(" · ");
        kicker.textContent = "";
        var b = neu("b", null, teile.shift());
        kicker.appendChild(b);
        if (teile.length) kicker.appendChild(d.createTextNode(" · " + teile.join(" · ")));
      }
      var punkt = neu("span", "p-fachpunkt");
      punkt.setAttribute("aria-hidden", "true");
      kicker.insertBefore(punkt, kicker.firstChild);
    }
  }

  function titelMarkieren(h1) {
    if (!h1 || h1.children.length || h1.textContent.indexOf(": ") < 0) return;
    var t = h1.textContent;
    var i = t.indexOf(": ");
    h1.textContent = t.slice(0, i + 1) + " ";
    h1.appendChild(neu("mark", "p-mark", t.slice(i + 2)));
  }

  function chip(text, cls, ikon) {
    var c = neu("span", "p-chip" + (cls ? " " + cls : ""));
    if (ikon) c.appendChild(strichIkon(ikon));
    c.appendChild(document.createTextNode(text));
    return c;
  }

  /* Strich-Icons wie components/Ikon.tsx (statt Glyphen ◷ ☑ ▭ ✎ →) */
  var IKON_PFADE = {
    uhr: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5M10 3h4"/>',
    liste: '<path d="M9.5 7h10M9.5 12h10M9.5 17h10"/><path d="M4 7l1.2 1.2L7 6.2M4 12l1.2 1.2L7 11.2M4 17l1.2 1.2L7 16.2"/>',
    kalender: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    karten: '<rect x="3.5" y="6.5" width="13" height="14" rx="2.5"/><path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v11"/>',
    ziel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8"/>',
    stoff: '<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12.2l8.5 4.5 8.5-4.5M3.5 16.2l8.5 4.5 8.5-4.5"/>',
    weiter: '<path d="M9.5 6l6 6-6 6"/>',
    flagge: '<path d="M5.5 21V4.5M5.5 4.5h11l-2.2 4 2.2 4h-11"/>',
  };
  function strichIkon(name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("class", "p-ikon");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.8");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.innerHTML = IKON_PFADE[name] || IKON_PFADE.stoff;
    return s;
  }

  function fristText() {
    if (!info || !info.pruefung || info.pruefung.tage < 0) return null;
    var p = info.pruefung;
    var wer = p.art === "Sonstiges" ? p.titel : p.art;
    return wer + (p.tage === 0 ? " heute" : p.tage === 1 ? " morgen" : " in " + p.tage + " Tagen");
  }

  /** rechte Spalte „Gleich üben“ + Tutor-Karte */
  function randSpalte() {
    var rand = neu("aside", "p-rand");
    rand.setAttribute("aria-label", "Gleich üben");
    var andere = info ? info.reiter.filter(function (r) { return !r.aktiv; }).slice(0, 4) : [];
    var UNTER = { lernkarten: "umdrehen und bewerten", uebungen: "immer neue Zahlen", probetest: "mit Uhr und Note", stoff: "zum Nachschlagen" };
    var SYM = { lernkarten: "karten", uebungen: "ziel", probetest: "uhr", stoff: "stoff" };
    if (andere.length) {
      var k = neu("div", "p-rand-karte");
      k.appendChild(neu("h4", null, "Gleich üben"));
      andere.forEach(function (r) {
        var a = neu("a", "p-lern-link");
        a.href = r.href;
        a.target = "_top";
        var s = neu("span", "p-sym");
        s.appendChild(strichIkon(SYM[r.art] || "stoff"));
        s.setAttribute("aria-hidden", "true");
        var t = neu("span");
        t.appendChild(neu("b", null, r.titel));
        t.appendChild(neu("small", null, UNTER[r.art] || "öffnen"));
        var pf = neu("span", "p-pfeil");
        pf.appendChild(strichIkon("weiter"));
        pf.setAttribute("aria-hidden", "true");
        a.appendChild(s);
        a.appendChild(t);
        a.appendChild(pf);
        k.appendChild(a);
      });
      rand.appendChild(k);
    }
    if (imRahmen) {
      var tk = neu("div", "p-rand-karte p-tutor-karte");
      tk.appendChild(neu("h4", null, "Hängst du wo?"));
      tk.appendChild(neu("span", null, "Der Tutor erklärt jeden Abschnitt nochmal anders – mit deinen Worten."));
      var knopf = neu("button", "p-knopf", "Frag den Tutor");
      knopf.type = "button";
      knopf.addEventListener("click", tutorOeffnen);
      tk.appendChild(knopf);
      rand.appendChild(tk);
    }
    return rand;
  }

  /** alles in .wrap nach dem Kopf in ein Raster mit rechter Spalte stellen */
  function rasterBauen(wrap, nachKopf, rand, links) {
    var raster = neu("div", "p-raster" + (links ? " p-raster-3" : ""));
    var haupt = neu("div", "p-haupt");
    var e = nachKopf.nextElementSibling;
    while (e) {
      var weiter = e.nextElementSibling;
      if (e.tagName !== "SCRIPT" && e.tagName !== "FOOTER") haupt.appendChild(e);
      e = weiter;
    }
    if (links) raster.appendChild(links);
    raster.appendChild(haupt);
    if (rand && rand.children.length) raster.appendChild(rand);
    else raster.classList.add("p-ohne-rand");
    nachKopf.insertAdjacentElement("afterend", raster);
    wrap.classList.add("p-breit");
    return haupt;
  }

  /* ---------- Stoff: Magazin-Kopf, Prep-Liste, Abschnitts-Kästchen ---------- */
  function stoff() {
    var kopf = $(".wrap > header");
    var abschnitte = $$("section.ch").filter(function (s) { return s.id && $(".ch-head h2", s); });
    if (!kopf || abschnitte.length < 2) return false;
    root.classList.add("p-stoff");
    var wrap = kopf.parentElement;
    titelMarkieren($("h1", kopf));

    var links = neu("div", "p-kopf-links");
    while (kopf.firstChild) links.appendChild(kopf.firstChild);
    kopf.appendChild(links);
    kopf.classList.add("p-kopfteil");

    var woerter = (wrap.textContent || "").split(/\s+/).length;
    var meta = neu("div", "p-meta");
    meta.appendChild(chip("ca. " + Math.max(1, Math.round(woerter / 180)) + " Min.", null, "uhr"));
    meta.appendChild(chip(abschnitte.length + (abschnitte.length === 1 ? " Abschnitt" : " Abschnitte"), null, "liste"));
    var frist = fristText();
    if (frist) meta.appendChild(chip(frist, "p-frist", "kalender"));
    links.appendChild(meta);

    var schluessel = "prepped-seite-" + (info ? info.bereich.id : location.pathname);
    var erledigt = lesen(schluessel, []);
    if (!Array.isArray(erledigt)) erledigt = [];

    var prep = neu("section", "p-prep");
    prep.setAttribute("aria-label", "Deine Prep-Liste");
    var pk = neu("div", "p-prep-kopf");
    pk.appendChild(neu("span", null, "Deine Prep-Liste"));
    var stand = neu("b");
    pk.appendChild(stand);
    prep.appendChild(pk);
    var ol = neu("ol");
    var balken = neu("div", "p-balken");
    balken.setAttribute("role", "progressbar");
    balken.setAttribute("aria-label", "Abgehakt");
    balken.setAttribute("aria-valuemin", "0");
    balken.setAttribute("aria-valuemax", String(abschnitte.length));
    var fuell = neu("i");
    balken.appendChild(fuell);
    prep.appendChild(balken);
    prep.appendChild(ol);
    kopf.appendChild(prep);

    var zeilen = [];
    var haken = [];
    abschnitte.forEach(function (s, nr) {
      var titel = $(".ch-head h2", s).textContent.trim();
      var li = neu("li");
      var box = neu("input");
      box.type = "checkbox";
      box.id = "p-prep-" + s.id;
      box.addEventListener("change", function () { umschalten(s.id); });
      var a = neu("a", null, titel);
      a.href = "#" + s.id;
      li.appendChild(box);
      li.appendChild(a);
      ol.appendChild(li);
      zeilen.push({ id: s.id, li: li, box: box });

      // Kästchen vor der Abschnitts-Überschrift
      var head = $(".ch-head", s);
      var nrEl = $(".ch-no", head);
      if (nrEl && /^\d+$/.test(nrEl.textContent.trim())) nrEl.textContent = String(nr + 1).padStart(2, "0");
      var hk = neu("button", "p-haken");
      hk.type = "button";
      hk.setAttribute("aria-label", "„" + titel + "“ abhaken");
      hk.addEventListener("click", function () { umschalten(s.id); });
      head.insertBefore(hk, $("h2", head));
      haken.push({ id: s.id, el: hk });
    });

    function umschalten(id) {
      var i = erledigt.indexOf(id);
      if (i >= 0) erledigt.splice(i, 1);
      else erledigt.push(id);
      schreiben(schluessel, erledigt);
      zeichnen();
    }
    function zeichnen() {
      var fertig = 0;
      var naechster = -1;
      zeilen.forEach(function (z, i) {
        var ist = erledigt.indexOf(z.id) >= 0;
        if (ist) fertig++;
        else if (naechster < 0) naechster = i;
        z.box.checked = ist;
        z.li.classList.toggle("p-fertig", ist);
      });
      var start = naechster > 0 ? naechster - 1 : naechster === 0 ? 0 : Math.max(0, zeilen.length - 3);
      zeilen.forEach(function (z, i) {
        z.li.classList.toggle("p-hier", i === naechster);
        z.li.classList.toggle("p-zu", i < start || i > start + 2);
      });
      haken.forEach(function (h) {
        var ist = erledigt.indexOf(h.id) >= 0;
        h.el.classList.toggle("an", ist);
        h.el.setAttribute("aria-pressed", String(ist));
      });
      stand.textContent = fertig + " / " + zeilen.length;
      fuell.style.width = (zeilen.length ? (fertig / zeilen.length) * 100 : 0) + "%";
      balken.setAttribute("aria-valuenow", String(fertig));
    }
    zeichnen();

    var toc = $(".wrap > nav.toc");
    if (toc) toc.classList.add("p-weg");
    var rand = randSpalte();
    rasterBauen(wrap, toc || kopf, rand);
    // Etappe 6.3: am Desktop steht die Prep-Liste oben in der rechten Spalte, am Handy im Kopf
    if (rand.parentElement && window.matchMedia) {
      var breit = window.matchMedia("(min-width: 861px)");
      var platzieren = function () {
        if (breit.matches) rand.insertBefore(prep, rand.firstChild);
        else kopf.appendChild(prep);
        kopf.classList.toggle("p-prep-rechts", breit.matches);
      };
      platzieren();
      if (breit.addEventListener) breit.addEventListener("change", platzieren);
    }
    return true;
  }

  /* ---------- Übungen: Arbeitsblatt ---------- */
  function uebungen() {
    var kopf = $(".wrap > header");
    var sektionen = $$(".wrap > section").filter(function (s) { return s.id && $(":scope > .head > .tag", s); });
    if (!kopf || sektionen.length < 2 || !$(".panel.uebung")) return false;
    root.classList.add("p-uebungen");
    var wrap = kopf.parentElement;

    var nav = neu("nav", "p-blatt-nav");
    nav.setAttribute("aria-label", "Übungsblatt");
    nav.appendChild(neu("span", "p-kopfz", "Übungsblatt"));
    var eintraege = [];
    sektionen.forEach(function (s) {
      s.classList.add("p-blatt");
      var tag = $(":scope > .head > .tag", s);
      var h2 = $(":scope > .head > h2", s);
      var score = $(":scope > .head > .score", s);
      var a = neu("a");
      a.href = "#" + s.id;
      a.appendChild(neu("span", "p-bst", tag.textContent.trim()));
      a.appendChild(neu("span", "p-name", h2 ? h2.textContent.trim() : s.id));
      var em = neu("em");
      a.appendChild(em);
      nav.appendChild(a);
      eintraege.push({ s: s, a: a, em: em, score: score });
      // Regel-Kasten: ruhig wie „Merke“ auf der Lernseite
      var regel = $(":scope > .regel", s);
      if (regel && !$(".p-kasten-titel", regel)) regel.insertBefore(neu("div", "p-kasten-titel", "Merke"), regel.firstChild);
    });
    var bal = neu("div", "p-balken");
    var bi = neu("i");
    bal.appendChild(bi);
    nav.appendChild(bal);

    function zahlen(score) {
      var m = /(\d+)\s*\/\s*(\d+)/.exec(score ? score.textContent : "");
      return m ? [Number(m[1]), Number(m[2])] : null;
    }
    function standZeichnen() {
      var mitRichtig = 0;
      var mitScore = 0;
      eintraege.forEach(function (e) {
        var z = zahlen(e.score);
        e.em.textContent = z ? z[0] + "/" + z[1] : "";
        if (z) {
          mitScore++;
          if (z[0] > 0) mitRichtig++;
        }
        e.a.classList.toggle("p-fertig", Boolean(z && z[0] > 0));
      });
      bi.style.width = (mitScore ? (mitRichtig / mitScore) * 100 : 0) + "%";
    }
    eintraege.forEach(function (e) {
      if (e.score) new MutationObserver(standZeichnen).observe(e.score, { childList: true, characterData: true, subtree: true });
    });
    standZeichnen();

    // aktuelle Aufgabenart in der Übersicht markieren
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (eintr) {
          eintr.forEach(function (x) {
            if (!x.isIntersecting) return;
            eintraege.forEach(function (e) { e.a.classList.toggle("p-hier", e.s === x.target); });
          });
        },
        { rootMargin: "-30% 0px -60% 0px" },
      );
      eintraege.forEach(function (e) { io.observe(e.s); });
    }

    // jede Übung: nummerierte Aufgabe, Rückmeldung direkt unter der Eingabe
    $$(".panel.uebung").forEach(function (host) {
      var sektion = host.closest("section");
      var score = sektion ? $(":scope > .head > .score", sektion) : null;
      function einrichten() {
        var task = $(".task", host);
        if (!task || host.querySelector(".p-anr")) return Boolean(task);
        var anr = neu("span", "p-anr", "1");
        anr.setAttribute("aria-hidden", "true");
        host.insertBefore(anr, task);
        var fbx = $(".fbx", host);
        var felder = $(".felder", host);
        if (fbx && felder) felder.insertAdjacentElement("afterend", fbx);
        var meldung = $(".meldung", host);
        if (meldung && fbx) fbx.insertAdjacentElement("afterend", meldung);
        function nummer() {
          var z = zahlen(score);
          anr.textContent = String(z ? z[1] + 1 : 1);
          host.classList.remove("p-richtig", "p-falsch");
        }
        new MutationObserver(nummer).observe(task, { childList: true });
        nummer();
        if (fbx) {
          new MutationObserver(function () {
            host.classList.toggle("p-richtig", fbx.classList.contains("ok"));
            host.classList.toggle("p-falsch", fbx.classList.contains("no") && fbx.textContent !== "Füll zuerst alle Felder aus.");
          }).observe(fbx, { attributes: true, attributeFilter: ["class"] });
        }
        return true;
      }
      if (!einrichten()) {
        var mo = new MutationObserver(function () {
          if (einrichten()) mo.disconnect();
        });
        mo.observe(host, { childList: true });
      }
    });

    var toc = $(".wrap > nav.toc");
    if (toc) toc.classList.add("p-weg");
    var vorlage = $("template#prepped-rand");
    var rand = null;
    if (vorlage) {
      rand = neu("aside", "p-rand");
      rand.appendChild(vorlage.content.cloneNode(true));
      if (typeof window.renderMathInElement === "function") {
        try {
          window.renderMathInElement(rand, { delimiters: [{ left: "\\(", right: "\\)", display: false }], throwOnError: false });
        } catch {
          /* TeX bleibt lesbar stehen */
        }
      }
    }
    rasterBauen(wrap, toc || kopf, rand, nav);
    return true;
  }

  /* ---------- Probetest-Start (Etappe 6): Options-Kacheln, Schalter „Mit Zeitlimit“, „So läuft's“ ---------- */
  function startBauen() {
    var start = $("#start");
    var radios = start ? $$('input[name="laenge"]', start) : [];
    if (!start || !radios.length || start.classList.contains("p-start")) return;
    start.classList.add("p-start");
    var kopf = $(".wrap > header");
    var h1 = kopf ? $("h1", kopf) : null;
    if (h1 && !h1.children.length && /^Probetest\s+\S/.test(h1.textContent)) {
      var rest = h1.textContent.replace(/^Probetest\s+/, "");
      h1.textContent = "Probetest ";
      h1.appendChild(neu("mark", "p-mark", rest));
    }
    var wahl = radios[0].closest(".wahl") || radios[0].parentElement.parentElement;
    wahl.classList.add("p-optionen");
    radios.forEach(function (r) {
      var lab = r.closest("label");
      if (!lab) return;
      var klein = $("small", lab);
      var name = "";
      Array.prototype.forEach.call(lab.childNodes, function (n) {
        if (n.nodeType === 3) name += n.textContent;
      });
      name = name.trim();
      var teile = klein ? klein.textContent.split("·").map(function (t) { return t.trim(); }).filter(Boolean) : [];
      lab.classList.add("p-option");
      lab.textContent = "";
      lab.appendChild(r);
      lab.appendChild(neu("b", "p-option-name", name));
      var chips = neu("span", "p-option-chips");
      teile.forEach(function (t) { chips.appendChild(neu("span", "p-mono-chip", t)); });
      lab.appendChild(chips);
      r.setAttribute("data-p-name", name);
      r.setAttribute("data-p-teile", teile.join("|"));
    });
    var zeit = $("#mitZeit");
    var zeitLabel = zeit ? zeit.closest("label") : null;
    if (zeitLabel) {
      zeitLabel.classList.add("p-schalter-zeile");
      zeit.setAttribute("role", "switch");
      var txt = "";
      Array.prototype.forEach.call(zeitLabel.childNodes, function (n) {
        if (n.nodeType === 3) txt += n.textContent;
      });
      zeitLabel.textContent = "";
      zeitLabel.appendChild(zeit);
      var t = neu("span", "p-schalter-text");
      t.appendChild(neu("b", null, txt.trim() || "Mit Zeitlimit"));
      t.appendChild(neu("small", null, "Die Uhr läuft wie bei der Schularbeit."));
      zeitLabel.appendChild(t);
    }
    var knopf = $("#los");
    var summe = neu("span", "p-start-summe");
    if (knopf) {
      knopf.classList.add("p-los");
      knopf.parentElement.classList.add("p-los-zeile");
      knopf.insertAdjacentElement("afterend", summe);
    }
    function summeZeigen() {
      var r = $('input[name="laenge"]:checked', start);
      if (!r) return;
      var teile = (r.getAttribute("data-p-teile") || "").split("|");
      var aufgaben = teile[0] ? teile[0].match(/\d+/g) : null;
      var anzahl = aufgaben ? aufgaben.reduce(function (a, b) { return a + Number(b); }, 0) : 0;
      var min = teile.filter(function (x) { return /min/.test(x); })[0];
      summe.textContent = [r.getAttribute("data-p-name"), anzahl ? anzahl + " Aufgaben" : null, zeit && !zeit.checked ? "ohne Zeitlimit" : min].filter(Boolean).join(" · ");
    }
    start.addEventListener("change", summeZeigen);
    summeZeigen();

    var raster = neu("div", "p-start-raster");
    start.parentElement.insertBefore(raster, start);
    raster.appendChild(start);
    var so = neu("aside", "p-so-laeuft");
    so.setAttribute("aria-label", "So läuft's");
    so.appendChild(neu("h4", null, "So läuft's"));
    var ol = neu("ol");
    [
      ["Bearbeiten", "Alle Aufgaben in Ruhe lösen. Was du nochmal ansehen willst, markierst du."],
      ["Uhr im Blick", "Mit Zeitlimit läuft oben die Uhr. Ist die Zeit um, wird abgegeben."],
      ["Abgeben", "Erst wenn alles bearbeitet ist."],
      ["Note und Lösungen", "Du siehst deine Punkte, die ungefähre Note und jeden Lösungsweg."],
    ].forEach(function (z) {
      var li = neu("li");
      li.appendChild(neu("b", null, z[0]));
      li.appendChild(neu("span", null, z[1]));
      ol.appendChild(li);
    });
    so.appendChild(ol);
    var noten = neu("div", "p-noten");
    noten.setAttribute("aria-hidden", "true");
    ["1", "2", "3", "4", "5"].forEach(function (n, i) { noten.appendChild(neu("span", i === 0 ? "an" : null, n)); });
    so.appendChild(noten);
    raster.appendChild(so);
  }

  /* ---------- Probetest: Prüfungskopf, Aufgaben-Leiste, „Später ansehen“ ---------- */
  function probetest() {
    var test = $("#test");
    var leiste = test ? $(".leiste", test) : null;
    var uhr = $("#uhr");
    var aufgaben = $("#aufgaben");
    if (!leiste || !uhr || !aufgaben) return false;
    root.classList.add("p-probetest");
    startBauen();
    var kopf = $(".wrap > header");
    var grenzen = ((kopf && kopf.getAttribute("data-notengrenzen")) || "88,75,63,50").split(",").map(Number);
    var hilfsmittel = kopf ? kopf.getAttribute("data-hilfsmittel") : null;

    var nummern = neu("span", "p-nummern");
    nummern.setAttribute("role", "group");
    nummern.setAttribute("aria-label", "Aufgaben");
    uhr.insertAdjacentElement("afterend", nummern);

    var stand = neu("aside", "p-stand");
    stand.setAttribute("aria-label", "Stand");
    test.appendChild(stand);

    var testkopf = neu("div", "p-testkopf");
    test.insertBefore(testkopf, test.firstChild);

    var markiert = {};
    var aktuell = 0;

    function liste() {
      return $$("article.aufgabe", aufgaben);
    }
    function bearbeitet(a) {
      return $$("input, select, textarea", a).some(function (x) {
        if (x.type === "radio" || x.type === "checkbox") return x.checked;
        return x.value.trim() !== "";
      });
    }
    function punkteVon(a) {
      var p = $(".pkt", a);
      var m = p ? /(\d+)/.exec(p.textContent) : null;
      return m ? Number(m[1]) : 0;
    }

    function kopfBauen() {
      var arts = liste();
      var p1 = 0;
      var p2 = 0;
      arts.forEach(function (a) {
        if (a.classList.contains("t2")) p2 += punkteVon(a);
        else p1 += punkteVon(a);
      });
      var gesamt = p1 + p2;
      var laenge = $('input[name="laenge"]:checked');
      var min = laenge && laenge.parentElement ? /(\d+)\s*min/.exec(laenge.parentElement.textContent) : null;
      testkopf.textContent = "";
      var l = neu("div");
      var kick = neu("span", "kicker");
      var punkt = neu("span", "p-fachpunkt");
      punkt.setAttribute("aria-hidden", "true");
      kick.appendChild(punkt);
      kick.appendChild(neu("b", null, info ? info.fach.name : ""));
      kick.appendChild(d.createTextNode(" · Probetest"));
      l.appendChild(kick);
      l.appendChild(neu("h1", null, kopf && $("h1", kopf) ? $("h1", kopf).textContent : "Probetest"));
      var felder = neu("div", "p-felder");
      function feld(name, wert) {
        if (!wert) return;
        var f = neu("div");
        f.appendChild(neu("small", null, name));
        f.appendChild(neu("b", null, wert));
        felder.appendChild(f);
      }
      feld("Zeit", $("#mitZeit") && !$("#mitZeit").checked ? "ohne Zeitlimit" : min ? min[1] + " Minuten" : null);
      feld("Punkte", p2 ? gesamt + " (" + p1 + " + " + p2 + ")" : String(gesamt));
      feld("Hilfsmittel", hilfsmittel);
      feld("Name", info ? info.name : null);
      l.appendChild(felder);
      testkopf.appendChild(l);
      // Notenschlüssel
      var namen = ["Sehr gut", "Gut", "Befriedigend", "Genügend"];
      var tab = neu("table", "p-notenschluessel");
      var kz = neu("tr");
      kz.appendChild(neu("th", null, "Note"));
      kz.appendChild(neu("th", null, "Punkte"));
      tab.appendChild(kz);
      var oben = gesamt;
      grenzen.forEach(function (g, i) {
        var unten = Math.ceil((g / 100) * gesamt - 1e-9);
        if (unten > oben) return;
        var tr = neu("tr");
        tr.appendChild(neu("td", null, namen[i] || ""));
        tr.appendChild(neu("td", null, unten === oben ? String(oben) : unten + "–" + oben));
        tab.appendChild(tr);
        oben = unten - 1;
      });
      testkopf.appendChild(tab);

      // Nummern-Kästchen
      nummern.textContent = "";
      var teil = 0;
      arts.forEach(function (a, i) {
        var t = a.classList.contains("t2") ? 2 : 1;
        if (t !== teil) {
          teil = t;
          nummern.appendChild(neu("span", "p-teil", "Teil " + t));
        }
        var k = neu("button", "p-nr", String(i + 1));
        k.type = "button";
        k.setAttribute("aria-label", "Aufgabe " + (i + 1));
        k.addEventListener("click", function () { a.scrollIntoView({ behavior: "smooth", block: "start" }); });
        nummern.appendChild(k);
        // „Später ansehen“
        var kp = $(".kopf", a);
        if (kp && !$(".p-spaeter", kp)) {
          var sp = neu("button", "p-spaeter");
          sp.appendChild(strichIkon("flagge"));
          sp.appendChild(document.createTextNode("Später ansehen"));
          sp.type = "button";
          sp.setAttribute("aria-pressed", "false");
          sp.addEventListener("click", function () {
            markiert[a.id] = !markiert[a.id];
            zeichnen();
          });
          kp.appendChild(sp);
        }
      });
      markiert = {};
      zeichnen();
    }

    function zeichnen() {
      var arts = liste();
      var knoepfe = $$(".p-nr", nummern);
      var fertig = 0;
      var anzahlMarkiert = 0;
      arts.forEach(function (a, i) {
        var ist = bearbeitet(a);
        if (ist) fertig++;
        if (markiert[a.id]) anzahlMarkiert++;
        var k = knoepfe[i];
        if (k) {
          k.classList.toggle("da", ist);
          k.classList.toggle("jetzt", i === aktuell);
          k.classList.toggle("markiert", Boolean(markiert[a.id]));
        }
        var sp = $(".p-spaeter", a);
        if (sp) {
          sp.setAttribute("aria-pressed", String(Boolean(markiert[a.id])));
          sp.classList.toggle("an", Boolean(markiert[a.id]));
        }
      });
      stand.textContent = "";
      var karte = neu("div", "p-rand-karte");
      karte.appendChild(neu("h4", null, "Stand"));
      function zeile(t, w) {
        var z = neu("div", "p-plan-zeile");
        z.appendChild(neu("span", null, t));
        z.appendChild(neu("b", null, w));
        karte.appendChild(z);
      }
      zeile("Bearbeitet", fertig + " / " + arts.length);
      zeile("Zum Ansehen markiert", String(anzahlMarkiert));
      var m = /(\d+):(\d\d)/.exec(uhr.textContent);
      if (m) {
        var ende = new Date(Date.now() + (Number(m[1]) * 60 + Number(m[2])) * 1000);
        zeile("Abgabe automatisch", "um " + ende.getHours() + ":" + String(ende.getMinutes()).padStart(2, "0"));
      }
      stand.appendChild(karte);
      var tipp = neu("div", "p-kasten p-tipp");
      tipp.appendChild(neu("div", "p-kasten-titel", "Wie bei der Schularbeit"));
      tipp.appendChild(d.createTextNode("Zuerst alles bearbeiten, dann abgeben. Danach siehst du Punkte, ungefähre Note und alle Lösungswege."));
      stand.appendChild(tipp);
    }

    function aktuellFinden() {
      var arts = liste();
      var grenze = (leiste.getBoundingClientRect().bottom || 0) + 20;
      var neuAktuell = 0;
      arts.forEach(function (a, i) {
        if (a.getBoundingClientRect().top <= grenze + 40) neuAktuell = i;
      });
      if (neuAktuell !== aktuell) {
        aktuell = neuAktuell;
        zeichnen();
      }
    }

    function modus() {
      root.classList.toggle("p-im-test", !test.hidden);
    }
    new MutationObserver(function () {
      kopfBauen();
    }).observe(aufgaben, { childList: true });
    new MutationObserver(modus).observe(test, { attributes: true, attributeFilter: ["hidden"] });
    aufgaben.addEventListener("input", zeichnen);
    aufgaben.addEventListener("change", zeichnen);
    window.addEventListener("scroll", aktuellFinden, { passive: true });
    modus();
    if (liste().length) kopfBauen();
    return true;
  }

  /* ---------- Lernkarten: kleiner Karteikasten oben rechts ---------- */
  function lernkarten() {
    var karte = $("#karte");
    var faecher = $("#faecher");
    var kopf = $(".wrap > header");
    if (!karte || !faecher || !kopf) return false;
    root.classList.add("p-lernkarten");
    var links = neu("div", "p-kopf-links");
    while (kopf.firstChild) links.appendChild(kopf.firstChild);
    kopf.appendChild(links);
    kopf.classList.add("p-kopfteil", "p-schmal");
    var kasten = neu("div", "p-kasten-faecher");
    kasten.setAttribute("title", "Dein Karteikasten");
    kasten.appendChild(faecher);
    kopf.appendChild(kasten);
    var buehne = karte.closest(".buehne");
    if (buehne) buehne.classList.add("p-stapel");
    return true;
  }

  function los() {
    allgemein();
    if (!stoff() && !uebungen() && !probetest()) lernkarten();
    root.setAttribute("data-p-fertig", "1");
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", los);
  else los();
})();
