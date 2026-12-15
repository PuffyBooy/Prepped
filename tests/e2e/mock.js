const http = require('http');
const fs = require('fs');
let n = 0;
/** Antwort für eine normale neue Seite (Seitenbau ohne besonderen Fall) */
function standardSeite() {
  return { titel: 'Lineare Funktionen', beschreibung: 'Alles zu k und d', hinweis: 'Seite 2 war unscharf.', bloecke: [
    { typ: 'ueberschrift', text: 'Was ist eine lineare Funktion?' },
    { typ: 'text', md: 'Eine lineare Funktion hat die Form $f(x) = k \\cdot x + d$.\n\n| k | Steigung |\n|---|---|\n| d | Abschnitt |' },
    { typ: 'kasten', art: 'merke', titel: 'Steigung', md: '$k = \\frac{\\Delta y}{\\Delta x}$' },
    { typ: 'lernkarten', titel: 'Begriffe', karten: [{ vorne: 'Was ist k?', hinten: 'die Steigung' }, { vorne: 'Was ist d?', hinten: 'der y-Abschnitt' }] },
    { typ: 'quiz', titel: 'Kurz-Check', fragen: [{ frage: 'Steigung von $f(x)=3x+1$?', antworten: ['1', '3', '4'], richtig: 1, erklaerung: 'k = 3' }] },
    { typ: 'aufgaben', titel: 'Übungen', aufgaben: [{ frage: 'Bestimme k für (0|1) und (2|5).', loesung: '$k = \\frac{5-1}{2-0} = 2$' }] },
    { typ: 'behalten', id: 'gibtsnicht' },
  ] };
}
/**
 * Plan „Stoff hochladen → KI macht Themen“ (lib/stoff-bau.ts). Jeder Plan-Prompt wird an mock-plan.json angehängt
 * ({ texte: letzter Prompt, alle: [alle Prompts] }) – bei großen Stapeln gibt es mehrere Runden.
 *  - Fach fest vorgegeben („Fach: Name (slug) – alle Themen in dieses Fach.“): Integralrechnung (bestehend, wenn es sie gibt)
 *    + „Flächen unter Kurven“ (neu, stoff + probetest), alle Dateien beim neuen Thema (p17)
 *  - ohne Fach („Fächer (Ordnername: Name):“): „P74 Kurvendiskussion“ in mathematik (Datum 2026-11-10, erste Datei)
 *    + „P74 Planeten“ im neuen Fach „P74 Astronomie“ (übrige Dateien) (p74)
 */
function planAntwort(texte) {
  const datei = __dirname + '/mock-plan.json';
  let alle = [];
  try { alle = JSON.parse(fs.readFileSync(datei, 'utf8')).alle || []; } catch { alle = []; }
  alle.push(texte.slice(0, 20000));
  fs.writeFileSync(datei, JSON.stringify({ texte: texte.slice(0, 20000), alle }));
  const ids = [...new Set([...texte.matchAll(/material-id="(\d+)"/g)].map((m) => Number(m[1])))];
  const fest = /Fach: .*\(([\w-]+)\) – alle Themen in dieses Fach\./.exec(texte);
  if (fest) {
    const best = /- (integralrechnung): /.exec(texte);
    return { hinweis: 'Ein Foto war schief, aber lesbar.', themen: [
      { fach: fest[1], fachNeu: '', titel: 'Integralrechnung', beschreibung: 'Grundlagen', bestehend: best ? best[1] : '', datum: '', pruefung: 0, dateien: [], seiten: [{ art: 'uebungen', schwerpunkt: 'Stammfunktionen üben' }] },
      { fach: fest[1], fachNeu: '', titel: 'Flächen unter Kurven', beschreibung: 'Bestimmtes Integral als Fläche', bestehend: '', datum: '', pruefung: 0, dateien: ids, seiten: [{ art: 'stoff', schwerpunkt: 'Fläche zwischen Graph und x-Achse' }, { art: 'probetest', schwerpunkt: 'Test wie die Schularbeit' }] },
    ] };
  }
  // ohne Fach: in späteren Runden kennt die KI die schon angelegten Themen (und das neue Fach) – dann „bestehend“ nehmen
  const kurve = /- ((?:[\w-]+\/)?p74-kurvendiskussion[\w-]*): /.exec(texte);
  const planet = /- ((?:[\w-]+\/)?p74-planeten[\w-]*): /.exec(texte);
  const astro = /- ([\w-]+): P74 Astronomie\b/.exec(texte);
  return { hinweis: 'P74 Zwei Fächer erkannt.', themen: [
    { fach: 'mathematik', fachNeu: '', titel: 'P74 Kurvendiskussion', beschreibung: 'Extremstellen und Wendepunkte', bestehend: kurve ? kurve[1] : '', datum: '2026-11-10', pruefung: 0, dateien: ids.slice(0, 1), seiten: [{ art: 'stoff', schwerpunkt: 'Extremstellen finden' }, { art: 'uebungen', schwerpunkt: 'Kurvendiskussion üben' }] },
    { fach: astro ? astro[1] : '', fachNeu: astro ? '' : 'P74 Astronomie', titel: 'P74 Planeten', beschreibung: 'Das Sonnensystem', bestehend: planet ? planet[1] : '', datum: '', pruefung: 0, dateien: ids.slice(1), seiten: [{ art: 'stoff', schwerpunkt: 'Die acht Planeten' }] },
  ] };
}
/**
 * P75: Mit der KI klären, bevor sie baut. Jeder Klär-Prompt wird an mock-klaeren.json angehängt (Liste
 * [{ art: "stapel" | "seite", texte, cache: [Index der Inhaltsteile mit cache_control je Nachricht], rollen }]).
 *  - Stapel-Chat (System „Du klärst mit der Person, was sie bauen will.“): erste Runde Nachricht + Frage nach dem Probetest,
 *    Vorschlag „P75 Kurvendiskussion“ (stoff); hat die Person „P75 ja, mit Probetest“ geschrieben → stoff + probetest, bereit
 *  - Seiten-Chat (System „Du klärst kurz mit der Lehrkraft, was auf die Seite soll.“): Frage nach der Klasse; steht
 *    „P75 für die 8. Klasse“ im Prompt → bereit mit Auftrag „P75 Auftrag: Seite für die 8. Klasse“
 *  - Vorschlag („KI schlägt vor“, System „Du schlägst der Lehrkraft vor, welche Seiten …“): Zusammenfassung + Übungen und
 *    Frage nach der Klasse; steht „P75 für die 8. Klasse“ im Prompt → bereit, dazu Lernkarten, Auftrag wie oben
 */
function klaerenText(j) {
  const sys = Array.isArray(j.system) ? j.system.map((b) => b.text || '').join('\n') : String(j.system || '');
  const teil = (c) => (Array.isArray(c) ? c.filter((b) => b.type === 'text').map((b) => b.text).join('\n') : String(c || ''));
  return { sys, texte: (j.messages || []).map((m) => teil(m.content)).join('\n') + '\n' + sys };
}
function klaerenAntwort(j) {
  const { sys, texte } = klaerenText(j);
  const stapelChat = texte.includes('Du klärst mit der Person, was sie bauen will.');
  const seitenChat = texte.includes('Du klärst kurz mit der Lehrkraft, was auf die Seite soll.');
  const vorschlag = texte.includes('Du schlägst der Lehrkraft vor, welche Seiten');
  if (!stapelChat && !seitenChat && !vorschlag) return null;
  const datei = __dirname + '/mock-klaeren.json';
  let alle = [];
  try { alle = JSON.parse(fs.readFileSync(datei, 'utf8')); if (!Array.isArray(alle)) alle = []; } catch { alle = []; }
  alle.push({ art: stapelChat ? 'stapel' : vorschlag ? 'vorschlag' : 'seite', texte: texte.slice(0, 20000), system: sys.slice(0, 3000), rollen: (j.messages || []).map((m) => m.role),
    cache: (j.messages || []).map((m) => (Array.isArray(m.content) ? m.content.map((x, i) => (x.cache_control ? i : -1)).filter((i) => i >= 0) : [])),
    effort: j.output_config?.effort || null, model: j.model, hatFormat: !!j.output_config?.format });
  fs.writeFileSync(datei, JSON.stringify(alle));
  if (vorschlag) {
    const seiten = [{ art: 'stoff', schwerpunkt: 'P75 Steigung und Abschnitt' }, { art: 'uebungen', schwerpunkt: 'P75 Steigung berechnen' }];
    if (texte.includes('P75 für die 8. Klasse')) return { nachricht: 'P75 Alles klar, für die 8. Klasse – mit Lernkarten.', fragen: [], bereit: true, auftrag: 'P75 Auftrag: Seite für die 8. Klasse', seiten: [...seiten, { art: 'lernkarten', schwerpunkt: 'P75 Begriffe' }] };
    return { nachricht: 'P75 Ich schlage eine Zusammenfassung und Übungen vor.', fragen: ['P75 Für welche Klasse ist die Seite?'], bereit: false, auftrag: 'Seiten aus dem gewählten Material.', seiten };
  }
  if (seitenChat) {
    if (texte.includes('P75 für die 8. Klasse')) return { nachricht: 'P75 Alles klar, für die 8. Klasse.', fragen: [], bereit: true, auftrag: 'P75 Auftrag: Seite für die 8. Klasse' };
    return { nachricht: 'P75 Für welche Klasse ist die Seite?', fragen: ['P75 Welche Klasse?'], bereit: false, auftrag: 'Eine Seite aus dem gewählten Material.' };
  }
  const ids = [...new Set([...texte.matchAll(/material-id="(\d+)"/g)].map((m) => Number(m[1])))];
  // P89: Schüler-Upload in einer Gruppe (Hinweis „P89 …“) – ein Thema in Mathematik, gleich bereit
  if (texte.includes('P89 Bruchrechnen')) {
    return { nachricht: 'P89 Ich sehe Bruchrechnen.', fragen: [], hinweis: '', bereit: true, wuensche: '',
      themen: [{ fach: 'mathematik', fachNeu: '', titel: 'P89 Bruchrechnen', beschreibung: 'Brüche kürzen und erweitern', bestehend: '', datum: '', pruefung: 0, dateien: ids, seiten: [{ art: 'stoff', schwerpunkt: 'Brüche kürzen' }] }] };
  }
  const kurve = /- ((?:[\w-]+\/)?p75-kurvendiskussion[\w-]*): /.exec(texte);
  const mitTest = texte.includes('P75 ja, mit Probetest');
  const seiten = [{ art: 'stoff', schwerpunkt: 'Extremstellen finden' }, ...(mitTest ? [{ art: 'probetest', schwerpunkt: 'Test wie die Schularbeit' }] : [])];
  return {
    nachricht: mitTest ? 'P75 Gut, mit Probetest.' : 'P75 Ich sehe Mathematik: Kurvendiskussion.',
    fragen: mitTest ? [] : ['P75 Soll ich auch einen Probetest bauen?'],
    themen: [{ fach: 'mathematik', fachNeu: '', titel: 'P75 Kurvendiskussion', beschreibung: 'Extremstellen und Wendepunkte', bestehend: kurve ? kurve[1] : '', datum: '', pruefung: 0, dateien: ids, seiten }],
    hinweis: '', bereit: mitTest, wuensche: mitTest ? 'mit Probetest' : '',
  };
}
/**
 * P89 (Etappe 4): Vorprüfung beim Schüler-Upload (System „Du prüfst hochgeladene Unterlagen“, Haiku). Jeder Aufruf wird an
 * mock-vorpruefung.json angehängt ([{ model, texte, ids }]). Standard „ok“; eine Datei mit „p89-selfie“ im Titel → abgelehnt
 * (Personen erkennbar), „p89-unsicher“ → unsicher (dann legt der Server eine Meldung an).
 */
function vorpruefungAntwort(j, texte) {
  const datei = __dirname + '/mock-vorpruefung.json';
  let alle = [];
  try { alle = JSON.parse(fs.readFileSync(datei, 'utf8')); if (!Array.isArray(alle)) alle = []; } catch { alle = []; }
  const ids = [...new Set([...texte.matchAll(/material-id="(\d+)"/g)].map((m) => Number(m[1])))];
  alle.push({ model: j.model, ids, texte: texte.slice(0, 5000), hatFormat: !!j.output_config?.format });
  fs.writeFileSync(datei, JSON.stringify(alle));
  const titel = (id) => ((new RegExp(`- ${id}: ([^\n]*)`).exec(texte) || [])[1] || '').toLowerCase();
  const dateien = ids.map((id) => {
    const t = titel(id);
    if (t.includes('p89-selfie')) return { id, urteil: 'ablehnen', grund: 'Foto einer Person (Selfie).' };
    if (t.includes('p89-unsicher')) return { id, urteil: 'unsicher', grund: 'Nicht sicher, ob das Schulstoff ist.' };
    return { id, urteil: 'ok', grund: '' };
  });
  const ab = dateien.some((d) => d.urteil === 'ablehnen');
  const un = dateien.some((d) => d.urteil === 'unsicher');
  return { schulstoff: un ? 'unsicher' : 'ja', personen: ab ? 'ja' : 'nein', unpassend: 'nein', urteil: ab ? 'ablehnen' : un ? 'unsicher' : 'ok', grund: ab ? 'Selfie' : un ? 'P89 unklar' : '', dateien };
}
/* ---------- P191–P195: „Gemeinsam lernen“ ---------- */
const LR_FEHLER = ['P193 Die Mitose dauert genau 3 Minuten.', 'P193 Erst teilt sich die Zelle, dann verdoppelt sich die DNA.'];
function lernraumAntwort(sys, texte) {
  const art = sys.slice('Prepped-Lernraum: '.length).split('.')[0];
  let alt = [];
  try { alt = JSON.parse(fs.readFileSync(__dirname + '/mock-lernraum.json', 'utf8')); } catch { alt = []; }
  fs.writeFileSync(__dirname + '/mock-lernraum.json', JSON.stringify([...alt.slice(-30), { art, texte: texte.slice(0, 20000) }]));
  if (art === 'Kopf an Kopf') {
    return { slots: Array.from({ length: 8 }, (_, s) => ({ thema: `P192 Teil ${s + 1}`, fragen: [1, 2, 3, 4, 5].map((n) => ({
      niveau: n,
      frage: `P192 Frage ${s + 1} auf Niveau ${n}`,
      zusatz: n >= 4 ? 'P192 Angabe' : '',
      optionen: n === 1 ? ['P192 richtig', 'P192 falsch eins', 'P192 falsch zwei'] : n === 2 ? ['P192 falsch eins', 'P192 richtig', 'P192 falsch zwei', 'P192 falsch drei'] : [],
      richtig: n === 1 ? 0 : n === 2 ? 1 : 0,
      akzeptiert: n === 3 ? ['42', 'zweiundvierzig'] : n >= 4 ? ['P192 frei richtig'] : [],
      muster: n === 3 ? '42' : n >= 4 ? 'P192 frei richtig' : 'P192 richtig',
      erklaerung: 'P192 Weil es so im Stoff steht.',
    })) })) };
  }
  if (art === 'freie Antwort bewerten') {
    const a = (/<antwort>([\s\S]*?)<\/antwort>/.exec(texte) || [])[1] || '';
    const ok = /richtig/i.test(a) && !/falsch/i.test(a);
    return { richtig: ok, rueckmeldung: ok ? 'P192 Du hast es inhaltlich getroffen.' : 'P192 Da fehlt noch der Kern.' };
  }
  if (art === 'Fehlertext prüfen') {
    const zeilen = ((/<text>\n([\s\S]*?)\n<\/text>/.exec(texte) || [])[1] || '').split('\n');
    const gefunden = zeilen.map((z) => { const m = /^(\d+): (.*)$/.exec(z); return m && LR_FEHLER.some((f) => m[2].includes(f.slice(6, 30))) ? Number(m[1]) : -1; }).filter((i) => i >= 0);
    return { gefunden, eindeutig: true, grund: 'P193 Beide Fehler sind klar widerlegbar.' };
  }
  if (art === 'Fehlertext') {
    const eigen = texte.includes('Quelle ist die Lernseite');
    const q = eigen ? 'P193 Eigene Seite' : 'P193 Zellteilung';
    return { quelle: q, saetze: [
      { text: `${eigen ? 'P193E' : 'P193'} Zellen teilen sich, damit ein Lebewesen wachsen kann.`, fehler: false, art: 'vertauscht', richtig: '' },
      { text: 'P193 Vor der Teilung wird die DNA kopiert.', fehler: false, art: 'vertauscht', richtig: '' },
      { text: LR_FEHLER[0], fehler: true, art: 'zahl', richtig: 'P193 Die Mitose dauert je nach Zelle unterschiedlich lang, meist rund eine Stunde.' },
      { text: 'P193 Die Chromosomen ordnen sich in der Mitte an.', fehler: false, art: 'vertauscht', richtig: '' },
      { text: LR_FEHLER[1], fehler: true, art: 'vertauscht', richtig: 'P193 Erst verdoppelt sich die DNA, dann teilt sich die Zelle.' },
      { text: 'P193 Am Ende entstehen zwei gleiche Tochterzellen.', fehler: false, art: 'vertauscht', richtig: '' },
    ] };
  }
  if (art === 'Teamaufgabe') {
    const quellen = (n) => [1, 2, 3, 4].map((i) => ({ titel: `P194 Quelle ${n}${'ABCD'[i - 1]}`, herkunft: 'Lehrbuch, Kapitel P194', text: `P194 Text ${n}${'ABCD'[i - 1]}: Hier steht ein Teil der Lösung. Nur gemeinsam ergibt sich das Bild.`, kernsatz: `P194 Kern ${n}${'ABCD'[i - 1]}` }));
    return { aufgaben: [
      { frage: 'P194 In welcher Reihenfolge läuft es ab?', einleitung: 'P194 Bringt die Schritte in Ordnung.', art: 'kette', quellen: quellen(1), schritte: ['P194 Schritt eins', 'P194 Schritt zwei', 'P194 Schritt drei', 'P194 Schritt vier'], paare: [], wert: 0, einheit: '', toleranz: 0, hinweise: ['P194 Hinweis: Am Anfang steht die Ursache.'], erklaerung: 'P194 So hängt alles zusammen.' },
      { frage: 'P194 Wie viel ist es zusammen?', einleitung: 'P194 Rechnet aus allen Quellen.', art: 'zahl', quellen: quellen(2), schritte: [], paare: [], wert: 12, einheit: 'mol', toleranz: 0.1, hinweise: ['P194 Addiert die Mengen.'], erklaerung: 'P194 3 + 4 + 5 = 12 mol.' },
    ] };
  }
  if (art === 'Probetest') {
    return { titel: 'P195 Probetest', aufgaben: [
      { frage: 'P195 Erkläre den Begriff.', raster: [{ punkt: 'P195 Begriff genannt', punkte: 2 }, { punkt: 'P195 Beispiel', punkte: 1 }], muster: 'P195 Muster eins' },
      { frage: 'P195 Begründe den Ablauf.', raster: [{ punkt: 'P195 Ursache', punkte: 1 }, { punkt: 'P195 Folge', punkte: 2 }], muster: 'P195 Muster zwei' },
    ] };
  }
  if (art === 'Korrektur gegenprüfen') {
    const ids = [...texte.matchAll(/<aufgabe id="([^"]+)">/g)].map((m) => m[1]);
    return { aufgaben: ids.map((id, i) => ({ id, punkte: i === 0 ? [2, 0] : [1, 2], kommentar: `P195 Kommentar ${id}` })) };
  }
  return {};
}

function seiteJson(j, kopf) {
  const inhalt = j.messages[0].content;
  const sys = Array.isArray(j.system) ? j.system.map(b => b.text).join('\n') : (j.system || '');
  const texte = (Array.isArray(inhalt) ? inhalt.filter(b => b.type === 'text').map(b => b.text).join('\n') : String(inhalt)) + (sys ? '\n' + sys : '');
  fs.writeFileSync(__dirname + '/mock-letzt.json', JSON.stringify({ model: j.model, betas: String(kopf['anthropic-beta'] || '').split(','), fallbacks: j.fallbacks, typen: Array.isArray(inhalt) ? inhalt.map(b => b.type) : ['text'], texte: texte.slice(0, 60000), hatFormat: !!j.output_config?.format, cache: (Array.isArray(inhalt) ? inhalt : []).map((x, i) => x.cache_control ? { i, ttl: x.cache_control.ttl || '5m', laenge: (x.text || '').length, nachher: inhalt.slice(i + 1).map((y) => (y.text || '').slice(0, 40)) } : null).filter(Boolean) }));
  // Zwischenspeicher-Markierungen aller JSON-Anfragen mitschreiben (p43: „Gleich dazu“ teilt das Material)
  fs.appendFileSync(__dirname + '/mock-cache.log', JSON.stringify({ anfang: texte.slice(0, 60), typen: (Array.isArray(inhalt) ? inhalt : []).map((x) => x.type + (x.cache_control ? '*' : '') + ':' + String(x.text || '').slice(0, 25)), cache: (Array.isArray(inhalt) ? inhalt : []).map((x, i) => x.cache_control ? { i, ttl: x.cache_control.ttl || '5m', nachher: inhalt.slice(i + 1).map((y) => (y.text || '').slice(0, 30)) } : null).filter(Boolean) }) + '\n');
  // P191–P195 (Gemeinsam lernen, lib/lernraum-ki.ts): Inhalte je Modus, Bewertung, Gegenprüfung. Prompt → mock-lernraum.json
  if (sys.startsWith('Prepped-Lernraum: ')) return lernraumAntwort(sys, texte);
  // P162: „Erklär's mir zurück“ (lib/erklaer-zurueck.ts) – Prompt nach mock-erklaer.json; 2. Runde an „Zweite Runde:“ erkannt
  if (texte.includes('mit dem Lernstoff (Feynman-Methode)')) {
    fs.writeFileSync(__dirname + '/mock-erklaer.json', JSON.stringify({ texte: texte.slice(0, 80000), model: j.model, hatFormat: !!j.output_config?.format }));
    if (texte.includes('Zweite Runde: Die Abdeckung')) return { abdeckung: 82, sitzt: ['Du erklärst, dass k die Steigung ist.', 'Jetzt erklärst du auch, wie man k aus zwei Punkten berechnet.'], luecken: [{ punkt: 'Was ein negatives d bedeutet', tipp: 'Schau dir an, wo die Gerade die y-Achse schneidet.' }], fehler: [], frage: 'Wiederhol als Nächstes, wie man die Nullstelle berechnet.' };
    return { abdeckung: 58, sitzt: ['Du erklärst richtig, dass $k$ die Steigung ist.', 'Dein Beispiel mit dem Handytarif passt gut.'], luecken: [{ punkt: 'Wie man k aus zwei Punkten berechnet', tipp: 'Denk an „Höhenunterschied durch Seitenunterschied“: $k = \\frac{\\Delta y}{\\Delta x}$.' }, { punkt: 'Was der y-Abschnitt d bedeutet', tipp: 'd ist der Wert bei x = 0.' }], fehler: [{ aussage: 'Je größer d, desto steiler die Gerade.', richtig: 'Wie steil die Gerade ist, sagt nur k. d verschiebt sie nach oben oder unten.' }], frage: 'Wie findest du k, wenn du nur zwei Punkte der Geraden kennst?' };
  }
  // P151: Bild-Prüfung der freien Bilder
  if (sys.includes('Du prüfst ein Bild aus einer freien Bildquelle')) return bildPruefungAntwort(texte);
  // P151: KI-Seitenbau mit Bild-Wunsch (nur wenn die Regel für Bilder im Prompt steht, sonst ohne)
  if (texte.includes('P151BILD')) return { titel: 'P151 Zelle mit Bild', beschreibung: 'Die Pflanzenzelle', hinweis: 'P151 fertig.', ansicht: 'kapitel', bloecke: [
    { typ: 'ueberschrift', text: 'P151 Aufbau der Pflanzenzelle' },
    { typ: 'text', md: 'Die Pflanzenzelle hat eine Zellwand, Chloroplasten und eine große Vakuole.' },
    { typ: 'bild', suche: 'P151 Pflanzenzelle plant cell', beschriftung: 'P151 Aufbau einer Pflanzenzelle' },
    { typ: 'bild', suche: 'nude P151', beschriftung: 'P151 gesperrt' },
    { typ: 'kasten', art: 'merke', titel: 'Merke', md: 'Nur Pflanzenzellen haben Chloroplasten.' },
    ...(texte.includes('Bilder (Baustein bild)') ? [] : [{ typ: 'text', md: 'P151 ohne Bildregel' }]),
  ] };
  // P89: Vorprüfung beim Schüler-Upload (vor dem Klären: sie liest dasselbe Material)
  if (sys.includes('Du prüfst hochgeladene Unterlagen')) return vorpruefungAntwort(j, texte);
  // P106 (Etappe 11): Vokabelliste aus den Lernseiten bzw. Konjugationstabelle (Structured Output). Prompt → mock-sprachen.json
  if (sys.includes('Du erstellst eine Vokabelliste') || sys.includes('Du konjugierst ein Verb')) {
    fs.writeFileSync(__dirname + '/mock-sprachen.json', JSON.stringify({ system: sys.slice(0, 3000), texte: texte.slice(0, 20000), model: j.model }));
    if (sys.includes('Du erstellst eine Vokabelliste')) return { titel: 'P106 KI-Liste', eintraege: [{ wort: 'el cuaderno', uebersetzung: 'das Heft' }, { wort: 'la goma', uebersetzung: 'der Radiergummi' }] };
    const verb = (/<verb>([^<]*)<\/verb>/.exec(texte) || [])[1] || 'tener';
    return { verb, bedeutung: 'haben', zeiten: [
      { name: 'Presente', formen: ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'], regel: 'P106 e → ie in der betonten Silbe, yo tengo ist unregelmäßig.' },
      { name: 'Indefinido', formen: ['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvisteis', 'tuvieron'], regel: 'P106 eigener Stamm tuv-.' },
    ] };
  }
  // P186 (Stolperstellen, app/unterricht/stolper-aktionen.ts): kurze Erklärung für die nächste Stunde
  if (sys.includes('Du schreibst einer Lehrkraft eine kurze Erklärung')) {
    fs.writeFileSync(__dirname + '/mock-stolper.json', JSON.stringify({ texte: texte.slice(0, 8000) }));
    return { erklaerung: 'P186 Viele haben beim Minus vor der Klammer das Vorzeichen vergessen.\n1. Klammer auflösen: Minus dreht jedes Vorzeichen um.\n2. Dann zusammenrechnen.\nMerke: Minus mal Minus ist Plus.', tipp: 'P186 Rechnet gemeinsam 5 − (3 − 8) an der Tafel.' };
  }
  // P75: Klären vor dem Bauen (vor allen anderen Fällen: der Stapel-Chat liest dasselbe Material wie der Plan)
  const klaeren = klaerenAntwort(j);
  if (klaeren) return klaeren;
  // Plan für „Stoff hochladen“ (vor den anderen Fällen: der Prompt nennt z. B. auch das heutige Datum)
  if (texte.includes('Ordne das Material in Themen und plane die Seiten.')) return planAntwort(texte);
  // P165 (Probe-Matura, lib/probe-matura.ts): je Teil eine Anfrage. Teil 1: Quiz (3) + richtig/falsch (3) = 6 Punkte,
  // dazu Lernkarten, die wegfallen; Teil 2: Angabe + Rechnen (2) + offene Frage (4) = 6 Punkte. Bewertung: 1+1+1 von 9.
  // Prompts → mock-p165.json ({ teil1, teil2, bewertung })
  if (texte.includes('Du stellst einen Teil einer Probe-Matura für') || texte.includes('offenen Antworten einer Probe-Matura')) {
    const datei = __dirname + '/mock-p165.json';
    let log = {};
    try { log = JSON.parse(fs.readFileSync(datei, 'utf8')); } catch { log = {}; }
    if (texte.includes('offenen Antworten einer Probe-Matura')) {
      log.bewertung = texte.slice(0, 20000);
      fs.writeFileSync(datei, JSON.stringify(log));
      const nrn = [...texte.matchAll(/<antwort nr="(\d+)">/g)].map((m) => Number(m[1]));
      return { antworten: nrn.map((nr) => ({ nr, kriterien: [{ name: 'Inhalt', punkte: 1, kommentar: 'P165 Ansatz stimmt.' }, { name: 'Vollständigkeit', punkte: 1, kommentar: 'P165 Begründung fehlt.' }, { name: 'Fachsprache', punkte: 1, kommentar: 'P165 ungenau.' }],
        fehler: [], gesamteindruck: 'P165 Du hast die Idee, aber die Begründung fehlt.', verbessert: 'Die Ableitung ist positiv, also steigt f.' })) };
    }
    const zwei = texte.includes(', Teil 2 (');
    log[zwei ? 'teil2' : 'teil1'] = texte.slice(0, 20000);
    fs.writeFileSync(datei, JSON.stringify(log));
    if (!zwei) return { titel: 'egal', beschreibung: 'Teil 1', hinweis: '', bloecke: [
      { typ: 'quiz', titel: 'AN 1.3 – P165 Änderungsmaße', fragen: [
        { frage: 'P165 Frage A: Was ist die mittlere Änderungsrate von $f(x)=x^2$ in $[0;2]$?', antworten: ['1', '2', '4', '0', '3', '8'], richtig: 1, erklaerung: '(4−0)/2 = 2' },
        { frage: 'P165 Frage B: Was ist $f\'(1)$ für $f(x)=x^2$?', antworten: ['1', '2', '3'], richtig: 1, erklaerung: '2·1' },
        { frage: 'P165 Frage C: Welche Einheit hat eine Geschwindigkeit?', antworten: ['m', 'm/s', 's'], richtig: 1, erklaerung: 'Weg durch Zeit' },
      ] },
      { typ: 'lernkarten', titel: 'P165 nicht erlaubt', karten: [{ vorne: 'x', hinten: 'y' }] },
      { typ: 'richtigfalsch', titel: 'FA 2.1 – P165 Lineare Funktionen', aussagen: [
        { aussage: 'P165 Aussage 1: k ist die Steigung.', richtig: true, erklaerung: '' },
        { aussage: 'P165 Aussage 2: d ist die Steigung.', richtig: false, erklaerung: 'd ist der Abschnitt.' },
        { aussage: 'P165 Aussage 3: Eine lineare Funktion hat immer eine Nullstelle.', richtig: false, erklaerung: 'Nicht, wenn k = 0 und d ≠ 0.' },
      ] },
    ] };
    return { titel: 'egal', beschreibung: 'Teil 2', hinweis: '', bloecke: [
      { typ: 'text', md: 'P165 Angabe: Ein Würfelspiel auf dem Schulfest.' },
      { typ: 'rechnen', titel: 'WS 2.2 – P165 Würfelspiel', aufgaben: [{ frage: 'P165 Rechne {a} · {b}.', variablen: [{ name: 'a', min: 6, max: 6, schritt: 1 }, { name: 'b', min: 7, max: 7, schritt: 1 }], ergebnis: 'a*b', einheit: '', stellen: 0, loesung: '{=a*b}', tipps: [] }] },
      { typ: 'erklaeren', titel: 'AN 3.3 – P165 Begründen', fragen: [{ frage: 'P165 Begründe, warum $f(x)=x^3+x$ streng monoton steigt.', muster: '$f\'(x)=3x^2+1>0$ für alle x, also steigt f streng monoton.' }] },
    ] };
  }
  // P109 (Etappe 14): Probeschularbeit zusammenstellen – fünf gemischte Aufgaben (12 Punkte), dazu Bausteine, die nicht hingehören
  if (texte.includes('Du stellst eine Probeschularbeit für')) {
    fs.writeFileSync(__dirname + '/mock-probe.json', JSON.stringify({ texte: texte.slice(0, 60000) }));
    return { titel: 'egal', beschreibung: 'Probeschularbeit', hinweis: '', bloecke: [
      { typ: 'ueberschrift', text: 'Teil 1' },
      { typ: 'quiz', titel: 'P109 Ankreuzen', fragen: [{ frage: 'P109 Was ist 2+2?', antworten: ['3', '4', '5'], richtig: 1, erklaerung: 'Zwei plus zwei.' }, { frage: 'P109 Was ist 3·3?', antworten: ['6', '9', '12'], richtig: 1, erklaerung: 'Drei mal drei.' }] },
      { typ: 'richtigfalsch', titel: 'P109 Richtig oder falsch', aussagen: [{ aussage: 'P109 k ist die Steigung.', richtig: true, erklaerung: '' }, { aussage: 'P109 d ist die Steigung.', richtig: false, erklaerung: 'd ist der Abschnitt.' }] },
      { typ: 'lernkarten', titel: 'P109 nicht erlaubt', karten: [{ vorne: 'x', hinten: 'y' }] },
      { typ: 'lueckentext', titel: 'P109 Lücken', text: 'Bei f(x) = kx + d heißt k [[Steigung]] und d [[Abschnitt|y-Abschnitt]].' },
      { typ: 'rechnen', titel: 'P109 Rechnen', aufgaben: [{ frage: 'P109 Rechne {a} + {b}', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 2, max: 9, schritt: 1 }], ergebnis: 'a+b', einheit: '', stellen: 0, loesung: '{=a+b}', tipps: [] }] },
      { typ: 'erklaeren', titel: 'P109 Erkläre', fragen: [{ frage: 'P109 Erkläre, was die Steigung k angibt.', muster: 'k gibt an, um wie viel f(x) steigt, wenn x um 1 größer wird.' }] },
    ] };
  }
  // P109: offene Antworten der Probeschularbeit bewerten (je <antwort nr="…">: 3 + 2 + 1 = 6 von 9)
  if (texte.includes('offenen Antworten einer Probeschularbeit')) {
    fs.writeFileSync(__dirname + '/mock-probe-bewertung.json', JSON.stringify({ texte: texte.slice(0, 20000) }));
    const nrn = [...texte.matchAll(/<antwort nr="(\d+)">/g)].map((m) => Number(m[1]));
    return { antworten: nrn.map((nr) => ({ nr, kriterien: [{ name: 'Inhalt', punkte: 3, kommentar: 'P109 stimmt.' }, { name: 'Vollständigkeit', punkte: 2, kommentar: 'P109 fast.' }, { name: 'Fachsprache', punkte: 1, kommentar: 'P109 Fachbegriffe fehlen.' }],
      fehler: [{ original: 'geht rauf', korrektur: 'steigt', erklaerung: 'P109 Fachbegriff verwenden.', art: 'wortschatz' }], gesamteindruck: 'P109 Du hast die Idee verstanden.', verbessert: 'k gibt an, um wie viel f(x) steigt.' })) };
  }
  // P74: „Nochmal mit Hinweis“ an einem Thema – der Zusatzhinweis steht im normalen Seitenbau-Auftrag
  if (texte.includes('P74 mehr Übungen')) return { ...standardSeite(), titel: 'P74 mehr Übungen (neu gebaut)', hinweis: '' };
  // P72: KI im Baukasten (Structured Output, nur Blöcke)
  if (texte.includes('Du bist die Baukasten-KI')) {
    if (texte.includes('Erzeuge eine passende Übung')) return { hinweis: '', bloecke: [{ typ: 'quiz', titel: 'P72 KI-Übung', fragen: [{ frage: 'P72 Was gilt?', antworten: ['$a^2$', '$2a$'], richtig: 0, erklaerung: 'P72 weil.' }] }] };
    return { hinweis: 'P72 Hinweis der KI.', bloecke: [{ typ: 'text', md: 'P72 von der KI **verbessert**: $x^2$.' }] };
  }
  // P148 (Paket A1): KI-Seitenbau mit Grafiken – Geometrie-Skizze (Schritt für Schritt, Frage), Diagramm (mit fehlenden
  // Feldern, die ergänzt werden) und eine kaputte Skizze, die allein wegfällt; Prompt → mock-p148.json
  if (texte.includes('P148BILD')) {
    fs.writeFileSync(__dirname + '/mock-p148.json', JSON.stringify({ texte: texte.slice(0, 200000) }));
    return { titel: 'P148 Grafik-Seite', beschreibung: 'Mit Grafiken', hinweis: '', ansicht: 'kapitel', bloecke: [
      { typ: 'ueberschrift', text: 'P148 Pythagoras' },
      { typ: 'geometrie', titel: 'P148 KI-Dreieck', notiz: 'a = 3 cm, b = 4 cm', punkte: [{ name: 'A', x: 0, y: 0, zeigen: true, schritt: 0 }, { name: 'B', x: 4, y: 0, zeigen: true, schritt: 0 }, { name: 'C', x: 4, y: 3, zeigen: true, schritt: 0 }],
        strecken: [{ von: 'A', bis: 'C', label: 'c = ?', gestrichelt: false, schritt: 1 }], polygone: [{ ecken: ['A', 'B', 'C'], gefuellt: true, schritt: 0 }], rechte_winkel: [{ scheitel: 'B', a: 'A', b: 'C', schritt: 0 }], winkel: [], kreise: [],
        massstabsgetreu: false, schrittTexte: ['P148 Zuerst das Dreieck.', 'P148 Dann die Hypotenuse.'], frage: { text: 'P148 Wie lang ist c?', antwort: '5', toleranz: 0, einheit: 'cm', auswahl: [], richtig: 0, erklaerung: '3² + 4² = 25' } },
      { typ: 'diagramm', art: 'balken', titel: 'P148 KI-Diagramm', werte: [{ label: '2010', wert: 3 }, { label: '2020', wert: 5 }], einheit: 'Mio.', frage: { text: 'P148 Wann waren es mehr?', auswahl: ['2010', '2020'], richtig: 1 } },
      { typ: 'geometrie', titel: 'P148 kaputt', punkte: [{ name: 'A', x: 0, y: 0 }], strecken: [{ von: 'A', bis: 'Z' }] },
    ] };
  }
  // P75: Seite aus dem geklärten Auftrag („Neue Seite mit KI“ → „Mit der KI besprechen“ → „Jetzt bauen“)
  if (texte.includes('P75 Auftrag')) return { ...standardSeite(), titel: 'P75 Seite geklärt', hinweis: '' };
  // P53: zu lange Seite – abgeschnitten (max_tokens), Fortsetzung liefert den Rest
  if (texte.includes('P53LANG') || texte.includes('P53IMMER')) {
    const datei = __dirname + '/mock-p53.json';
    const alt = fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, 'utf8')) : { runden: [] };
    const fortsetzung = texte.includes('Wichtig – Fortsetzung');
    alt.runden.push({ maxTokens: j.max_tokens, fortsetzung, liste: (/schon fertig und gespeichert:\n([\s\S]*?)\n\nLiefere/.exec(texte) || [])[1] || '' });
    fs.writeFileSync(datei, JSON.stringify(alt));
    const nr = alt.runden.length;
    if (texte.includes('P53IMMER') || !fortsetzung) {
      const kopf = nr === 1 ? '{"titel":"P53 Lange Seite","beschreibung":"Sehr viel Stoff","bloecke":[' : '{"titel":"","beschreibung":"","bloecke":[';
      const b1 = JSON.stringify({ typ: 'ueberschrift', text: `P53 Teil ${nr} Kapitel A` });
      const b2 = JSON.stringify({ typ: 'text', md: `P53 Teil ${nr}: $\\frac{1}{2}$ und ein "Zitat" mit {Klammern} und [eckigen].` });
      return { __roh: kopf + b1 + ',' + b2 + ',{"typ":"text","md":"P53 abgeschnitten mitten im Sa', __stop: 'max_tokens' };
    }
    return { titel: '', beschreibung: '', hinweis: 'P53 Rest fertig.', bloecke: [
      { typ: 'ueberschrift', text: 'P53 Kapitel B' },
      { typ: 'text', md: 'P53 Schluss der Seite.' },
    ] };
  }
  const vid = /<video material-id="(\d+)"/.exec(texte);
  if (vid) {
    const id = Number(vid[1]);
    return { titel: 'P50 Integrale aus dem Video', beschreibung: 'Aus dem Video', hinweis: 'P50 Seite 2 der Mitschrift war unleserlich.', bloecke: [
      { typ: 'ueberschrift', text: 'Der Hauptsatz' },
      { typ: 'text', md: 'Mit dem Hauptsatz rechnen wir $\\int_0^2 x\\,dx$ (wie in der Mitschrift vom 12.11.2026).' },
      { typ: 'video-stelle', materialId: id, start: '0:47', titel: 'P50 Hauptsatz der Differential- und Integralrechnung' },
      { typ: 'video-stelle', materialId: 999999, start: '0:10', titel: 'P50 erfundenes Video' },
      { typ: 'video-stelle', materialId: id, start: '59:00', titel: 'P50 zu spät' },
      { typ: 'video-stelle', materialId: id, start: 'gleich', titel: 'P50 keine Zeit' },
    ] };
  }
  if (texte.includes('Matura-Training (SRDP)')) {
    fs.writeFileSync(__dirname + '/mock-matura.json', JSON.stringify({ texte: texte.slice(0, 60000) }));
    return { titel: 'egal', beschreibung: 'Matura', hinweis: '', bloecke: [
      { typ: 'ueberschrift', text: 'Aufgabe 1 – AN 1.3' },
      { typ: 'text', md: 'P47 Kontext: Eine Funktion f ist gegeben.' },
      { typ: 'quiz', titel: 'P47 1 aus 6', fragen: [{ frage: 'P47 Welche Aussage stimmt?', antworten: ['a', 'b', 'c', 'd', 'e', 'f'], richtig: 2, erklaerung: 'weil' }] },
      { typ: 'richtigfalsch', titel: 'P47 2 aus 5', aussagen: [1, 2, 3, 4, 5].map((i) => ({ aussage: `P47 Aussage ${i}`, richtig: i <= 2, erklaerung: '' })) },
      { typ: 'schreiben', titel: 'P47 Correo', auftrag: 'Escribe un correo.', sprache: 'Spanisch', minWoerter: 120, maxWoerter: 160, kriterien: ['Erfüllung der Aufgabenstellung'] },
      { typ: 'erklaeren', titel: 'P47 Mündlich', fragen: [{ frage: 'P47 Erkläre die Mendelschen Regeln.', muster: 'Uniformität, Spaltung, Neukombination.' }] },
    ] };
  }
  if (texte.includes('handschriftliche Rechnung')) {
    fs.writeFileSync(__dirname + '/mock-foto.json', JSON.stringify({ typen: Array.isArray(inhalt) ? inhalt.map(b => b.type) : [], texte: texte.slice(0, 20000) }));
    return { status: 'fehler', stelle: 'P45 in der 2. Zeile: aus −(x−3) wurde −x−3', hinweis: 'P45 Schau dir das Minus vor der Klammer nochmal an.', fehlerart: 'vorzeichen' };
  }
  if (texte.includes('korrigierst eine Schreibaufgabe')) {
    fs.writeFileSync(__dirname + '/mock-schreiben.json', JSON.stringify({ texte: texte.slice(0, 20000) }));
    const krit = (/Kriterien: (.*)/.exec(texte) || ['', 'Aufgabenerfüllung'])[1].split(' | ');
    return { kriterien: krit.map((name, i) => ({ name, punkte: [3, 2, 2, 1][i % 4], kommentar: `P45 Kommentar zu ${name}` })),
      fehler: [{ original: 'yo soy 15 años', korrektur: 'tengo 15 años', erklaerung: 'Alter wird mit „tener“ angegeben.', art: 'grammatik' }, { original: 'esta', korrektur: 'está', erklaerung: 'estar: está mit Akzent.', art: 'akzente' }],
      gesamteindruck: 'P45 Du schreibst schon flüssig. Achte als Nächstes auf die Akzente.', verbessert: 'Hola, tengo 15 años y mi casa está en Viena.' };
  }
  // P163: Fehler-Training „Ähnliche Aufgaben“ (lib/fehler-training.ts, eigener System-Prompt) – Prompt nach mock-fehlertraining.json
  if (texte.includes('Du baust ähnliche Aufgaben zu eigenen Fehlern')) {
    fs.writeFileSync(__dirname + '/mock-fehlertraining.json', JSON.stringify({ texte: texte.slice(0, 40000), model: j.model }));
    return { titel: 'egal', beschreibung: 'ähnliche Aufgaben', hinweis: '', bloecke: [
      { typ: 'ueberschrift', text: 'P163 Vorzeichen' },
      { typ: 'kasten', art: 'achtung', titel: 'P163 Falle', md: 'Minus vor der Klammer dreht alle Vorzeichen um.' },
      { typ: 'rechnen', titel: 'P163 Ähnlich rechnen', aufgaben: [{ frage: 'P163 Berechne {a} − ({b} − 4)', variablen: [{ name: 'a', min: 2, max: 9, schritt: 1 }, { name: 'b', min: 2, max: 9, schritt: 1 }], ergebnis: 'a-(b-4)', einheit: '', stellen: 0, loesung: '{=a-(b-4)}', tipps: ['P163 Tipp: Klammer zuerst.'] }] },
      { typ: 'quiz', titel: 'P163 Ähnliches Quiz', fragen: [{ frage: 'P163 Was ist −(5−x)?', antworten: ['−5−x', '−5+x', '5+x'], richtig: 1, erklaerung: 'Beide Vorzeichen drehen.' }] },
    ] };
  }
  if (texte.includes('<meine_fehler>')) {
    fs.writeFileSync(__dirname + '/mock-fehlerset.json', JSON.stringify({ texte: texte.slice(0, 40000) }));
    return { titel: 'egal', beschreibung: 'aus Fehlern', hinweis: '', bloecke: [
      { typ: 'ueberschrift', text: 'Aufgabe 1' },
      { typ: 'kasten', art: 'achtung', titel: 'P45 Falle', md: 'Minus vor der Klammer dreht alle Vorzeichen um.' },
      { typ: 'quiz', titel: 'P45 Probe-Quiz', fragen: [{ frage: 'P45 Was ist −(x−3)?', antworten: ['−x−3', '−x+3', 'x+3'], richtig: 1, erklaerung: 'Beide Vorzeichen drehen.' }] },
      { typ: 'rechnen', titel: 'P45 Rechnen', aufgaben: [{ frage: 'Berechne {a} − ({b} − 7)', variablen: [{ name: 'a', min: 1, max: 9, schritt: 1 }, { name: 'b', min: 1, max: 9, schritt: 1 }], ergebnis: 'a-(b-7)', einheit: '', stellen: 0, loesung: '{=a-(b-7)}', tipps: ['P45 Tipp: Klammer zuerst.'] }] },
    ] };
  }
  if (texte.includes('Du erstellst Übungen für') && texte.includes('eine Zusammenfassung zum Wiederholen')) {
    return { titel: 'egal', beschreibung: 'Zusammenfassung', hinweis: '', bloecke: [
      { typ: 'kasten', art: 'merke', titel: 'Das Wichtigste', md: '- Eine lineare Funktion hat die Form $f(x) = k \\cdot x + d$\n- k ist die Steigung: so viel geht es pro Schritt nach oben\n- d ist der Schnittpunkt mit der y-Achse\n- Vierter Punkt wird nicht gezeigt' },
      { typ: 'ueberschrift', text: 'Steigung' },
      { typ: 'text', md: 'Die Steigung berechnet man mit $k = \\frac{\\Delta y}{\\Delta x}$.' },
      { typ: 'quiz', titel: 'nicht gewünscht', fragen: [{ frage: 'x', antworten: ['a', 'b'], richtig: 0, erklaerung: '' }] },
    ] };
  }
  if (texte.includes('Du erstellst Übungen für') && texte.includes('Gewünschte Übungsarten: lernkarten.')) {
    return { titel: 'Lineare Funktionen', beschreibung: 'Lernkarten', hinweis: '', bloecke: [
      { typ: 'lernkarten', titel: 'Begriffe', karten: [['Steigung k', 'Δy / Δx'], ['y-Abschnitt d', 'Schnitt mit der y-Achse'], ['Nullstelle', 'f(x) = 0'], ['fallend', 'k < 0'], ['steigend', 'k > 0'], ['konstant', 'k = 0']].map(([vorne, hinten]) => ({ vorne, hinten })) },
    ] };
  }
  if (texte.includes('Du erstellst Übungen für')) {
    fs.writeFileSync(__dirname + '/mock-set.json', JSON.stringify({ texte: texte.slice(0, 400000) }));
    const mehr = texte.includes('Das Set gibt es schon');
    return { titel: 'P37 Set aus der KI', beschreibung: 'Übungen', hinweis: '', bloecke: [
      { typ: 'ueberschrift', text: mehr ? 'Neu' : 'Grundlagen' },
      { typ: 'quiz', titel: 'Quiz', fragen: [{ frage: mehr ? 'P37 Mehr-Frage: 3+3?' : 'P37 Frage: 2+2?', antworten: ['3', '4', '5'], richtig: mehr ? 0 : 1, erklaerung: 'Rechnen.' }] },
      { typ: 'richtigfalsch', titel: 'RF', aussagen: [{ aussage: 'P37 Aussage: k ist die Steigung.', richtig: true, erklaerung: 'Ja.' }] },
      { typ: 'rechnen', titel: 'Rechnen', aufgaben: [
        { frage: 'P37 Rechne {a} + {b}', variablen: [{ name: 'a', min: 1, max: 9, schritt: 1 }, { name: 'b', min: 1, max: 9, schritt: 1 }], ergebnis: 'a+b', einheit: '', stellen: 0, loesung: '{=a+b}' },
        { frage: 'P37 kaputt', variablen: [{ name: 'a', min: 1, max: 9, schritt: 1 }], ergebnis: 'a*q', einheit: '', stellen: 0, loesung: '' },
      ] },
      { typ: 'lernkarten', titel: 'nicht gewünscht', karten: [{ vorne: 'x', hinten: 'y' }] },
    ] };
  }
  if (texte.includes('Hörfassung zum Anhören')) {
    fs.writeFileSync(__dirname + '/mock-hoer.json', JSON.stringify({ texte: texte.slice(0, 400000) }));
    return { titel: 'P43 Hörfassung: Lineare Funktionen', kapitel: [
      { titel: 'Worum geht es', zeilen: [{ sprecher: 'A', text: '[warmly] P43 Hallo! Heute hörst du, was eine lineare Funktion ist.' }, { sprecher: 'B', text: 'P43 Das darf B gar nicht sagen.' }] },
      { titel: 'Steigung k', zeilen: [{ sprecher: 'A', text: 'Die Steigung k sagt, wie steil die Gerade ist. [short pause] Ist k negativ, fällt sie.' }] },
      { titel: 'Zum Nachdenken', zeilen: [{ sprecher: 'A', text: 'P43 Frage zum Nachdenken: Was bedeutet d im Bild?' }] },
    ] };
  }
  if (texte.includes('Lern-Podcast')) {
    fs.writeFileSync(__dirname + '/mock-podcast.json', JSON.stringify({ texte: texte.slice(0, 400000) }));
    return { titel: 'P38 Podcast: Integrale', kapitel: [
      { titel: 'Worum geht es', zeilen: [{ sprecher: 'A', text: 'Heute reden wir über Integrale. Das ist **wichtig** für die Schularbeit.' }, { sprecher: 'B', text: 'P38 Frage: Ist das Integral die Umkehrung der Ableitung?' }] },
      { titel: 'Beispiele', zeilen: [{ sprecher: 'A', text: 'Genau. Die Stammfunktion von x hoch zwei ist ein Drittel x hoch drei.' }, { sprecher: 'B', text: 'Und das plus C nicht vergessen!' }, { sprecher: 'A', text: 'P38 Merksatz: Ableiten und Integrieren gehören zusammen.' }] },
      { titel: 'Das Wichtigste', zeilen: [{ sprecher: 'A', text: 'Integrieren heißt Stammfunktion finden. Die Konstante C gehört dazu.' }] },
    ] };
  }
  // P212: „Ganzes Beispiel durchrechnen“ (app/ganzes-beispiel-aktion.ts) – jeder Prompt kommt nach mock-beispiel.log.
  // Mit <abschnitt> → Titel „P212 Zum Abschnitt“, mit <bisher> → „P212 Anderes Beispiel“, sonst „P212 Gleichung lösen“.
  if (sys.includes('ein ganzes Beispiel Schritt für Schritt VORZURECHNEN')) {
    fs.appendFileSync(__dirname + '/mock-beispiel.log', JSON.stringify({ texte: texte.slice(0, 30000), system: sys.slice(0, 5000), hatFormat: !!j.output_config?.format, model: j.model }) + '\n');
    const abschnitt = texte.includes('<abschnitt>\n');
    const anders = texte.includes('<bisher>\n');
    return {
      titel: anders ? 'P212 Anderes Beispiel' : abschnitt ? 'P212 Zum Abschnitt' : 'P212 Gleichung lösen',
      angabe: anders ? 'P212 Löse die Gleichung $5x - 2 = 13$.' : 'P212 Löse die Gleichung $2x + 3 = 11$.',
      schritte: [
        { tun: 'P212 Schritt A: $2x + 3 - 3 = 11 - 3$', warum: 'P212 Warum A: Die 3 muss weg, damit x allein steht.' },
        { tun: 'P212 Schritt B: $2x = 8$', warum: 'P212 Warum B: Zusammenfassen macht es übersichtlich.' },
        { tun: 'P212 Schritt C: $x = 8 : 2 = 4$', warum: 'P212 Warum C: Durch 2 dividieren, weil 2 mal x dasteht.' },
      ],
      ergebnis: 'P212 Ergebnis: $x = 4$',
      achtung: 'P212 Achtung: Immer auf BEIDEN Seiten dasselbe rechnen.',
      jetzt_du: 'P212 Jetzt du: Löse $3x + 4 = 19$.',
    };
  }
  // P161: „Schritt für Schritt lösen“ (app/uebungen/schritte/aktionen.ts) – jeder Prompt kommt nach mock-schritt.log
  if (sys.includes('Schritt für Schritt SELBST zu lösen')) {
    fs.appendFileSync(__dirname + '/mock-schritt.log', JSON.stringify({ texte: texte.slice(0, 20000), hatFormat: !!j.output_config?.format }) + '\n');
    const stufe = /<tipp_stufe>(\d)<\/tipp_stufe>/.exec(texte);
    // Tipp 3 und die Rückmeldung bei „nein“ verraten absichtlich das Ergebnis – der Lösungsfilter muss es entfernen
    if (stufe) return { tipp: ['', 'P161 Tipp 1: Überleg, wie du x allein auf eine Seite bekommst.', 'P161 Tipp 2: Zieh zuerst auf beiden Seiten 3 ab.', 'P161 Tipp 3: Dann teilst du durch 2 und hast x = 4.'][Number(stufe[1])] || 'P161 Tipp', endergebnis: 'x = 4' };
    const neu = ((/<neuer_schritt>\n([\s\S]*?)\n<\/neuer_schritt>/.exec(texte) || [])[1] || '').replace(/\s/g, '');
    if (neu === 'x=4') return { stimmt: 'ja', rueckmeldung: 'P161 Super, x = 4 ist richtig!', fertig: true, endergebnis: 'x = 4' };
    if (neu.includes('x=5')) return { stimmt: 'nein', rueckmeldung: 'P161 Hier hat sich ein Fehler eingeschlichen: Teil nochmal genau durch 2, dann kommt x=4 heraus.', fertig: false, endergebnis: 'x = 4' };
    return { stimmt: 'ja', rueckmeldung: 'P161 Richtig, das passt.', fertig: false, endergebnis: 'x = 4' };
  }
  // P137: „Warum falsch?“ (app/uebungen/warum-falsch.ts), nur wenn keine Regel passt – Prompt nach mock-warum.json
  if (texte.includes('Du erklärst kurz, warum eine Antwort falsch ist')) {
    fs.writeFileSync(__dirname + '/mock-warum.json', JSON.stringify({ texte: texte.slice(0, 20000), model: j.model, hatFormat: !!j.output_config?.format }));
    return { erklaerung: 'P137 KI: Du hast dich wohl bei einem Rechenschritt vertan. Schau nochmal, was zuerst gerechnet wird.' };
  }
  // P164: Wissenslandkarte – KI schlägt Voraussetzungen vor (app/wissenslandkarte/aktionen.ts). Prompt → mock-karte.json.
  // Vorschläge nur zu den Test-Themen, dazu ein Kreis und eine erfundene id (beide muss der Server aussortieren).
  if (texte.includes('Du ordnest die Themen eines Schulfachs nach Voraussetzungen')) {
    fs.writeFileSync(__dirname + '/mock-karte.json', JSON.stringify({ texte: texte.slice(0, 40000), hatFormat: !!j.output_config?.format }));
    const m = 'mathematik/';
    return { kanten: [
      { thema: m + 'p164-ableitung', braucht: m + 'p164-quadratisch', grund: 'Ableiten übt man zuerst an Parabeln.' },
      { thema: m + 'p164-exponential', braucht: m + 'lineare-funktionen', grund: 'Erst der Funktionsbegriff, dann Wachstum.' },
      { thema: m + 'integralrechnung', braucht: m + 'p164-ableitung', grund: 'Integrieren ist die Umkehrung des Ableitens.' },
      { thema: m + 'p164-zahlen', braucht: m + 'p164-ableitung', grund: 'P164 Kreis' },
      { thema: m + 'p164-gibtsnicht', braucht: m + 'p164-zahlen', grund: 'P164 erfunden' },
    ] };
  }
  if (texte.includes('bewertest die Antwort')) return { punkte: 2, rueckmeldung: 'Gut, die Membran stimmt. Es fehlt noch, wohin das Wasser wandert.' };
  const h = /Heute ist (\d{4}-\d{2}-\d{2})/.exec(texte);
  if (h) {
    const plus = (n) => new Date(Date.parse(h[1] + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
    return { hinweis: 'Eine Zeile war unleserlich.', termine: [
      { datum: plus(7), klasse: '9a', fach: 'M', art: 'Schularbeit', titel: '1. Schularbeit', notiz: '2.–3. Stunde' },
      { datum: plus(3), klasse: '9a', fach: 'Mathematik', art: 'Test', titel: 'Test Funktionen', notiz: '' },
      { datum: plus(20), klasse: '8c', fach: 'M', art: 'Schularbeit', titel: '1. Schularbeit', notiz: '' },
      { datum: plus(14), klasse: '9a', fach: 'E', art: 'Test', titel: 'Vokabeltest', notiz: '' },
      { datum: 'kein Datum', klasse: '9a', fach: 'M', art: 'Sonstiges', titel: 'kaputt', notiz: '' },
    ] };
  }
  const m = /Bestehende Seite „[^“]*“ \(Bausteine mit id\):\n(\[.*\])/.exec(texte);
  if (m) {
    const alt = JSON.parse(m[1]);
    return { titel: 'Geänderte Seite', beschreibung: 'von der KI geändert', hinweis: 'Ich habe einen Merke-Kasten ergänzt.', bloecke: [
      ...alt.map(b => ({ typ: 'behalten', id: b.id })),
      { typ: 'kasten', art: 'merke', titel: 'Neu von der KI', md: 'Die Ableitung von $x^2$ ist $2x$.' },
    ] };
  }
  const dazu = /Passend zur neuen Seite/.test(texte) ? (texte.includes('Erstelle Lernkarten') ? 'P43 Lernkarten' : texte.includes('Erstelle abwechslungsreiche Übungen') ? 'P43 Übungen' : 'P43 anderes') : null;
  if (dazu) fs.appendFileSync(__dirname + '/mock-dazu.log', dazu + '\n');
  return { ...standardSeite(), titel: dazu || 'Lineare Funktionen' };
}
// Batch-Schnittstelle („Stapel“, lib/ki-stapel.ts): fertig 2 Sekunden nach dem Abschicken
const stapel = new Map();
function stapelRoute(req, res, j) {
  const m = /^\/v1\/messages\/batches(?:\/([^/?]+))?(?:\/(results|cancel))?/.exec(req.url);
  if (!m) return false;
  const json = (x) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
  const info = (b) => ({ id: b.id, type: 'message_batch', processing_status: Date.now() - b.zeit > 2000 || b.abgebrochen ? 'ended' : 'in_progress', request_counts: { processing: 0, succeeded: 1, errored: 0, canceled: 0, expired: 0 }, created_at: new Date(b.zeit).toISOString(), expires_at: new Date(b.zeit + 86400e3).toISOString(), ended_at: null, cancel_initiated_at: null, archived_at: null, results_url: Date.now() - b.zeit > 2000 ? `http://127.0.0.1:4010/v1/messages/batches/${b.id}/results` : null });
  if (req.method === 'POST' && !m[1]) {
    const b = { id: 'msgbatch_' + (stapel.size + 1) + '_' + Date.now(), zeit: Date.now(), anfragen: j.requests };
    stapel.set(b.id, b);
    const datei = __dirname + '/mock-stapel.json';
    const alt = fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, 'utf8')) : [];
    alt.push({ id: b.id, anzahl: j.requests.length, system: String(j.requests[0]?.params?.system || '').slice(0, 200), stream: Boolean(j.requests[0]?.params?.stream) });
    fs.writeFileSync(datei, JSON.stringify(alt));
    json(info(b));
    return true;
  }
  const b = stapel.get(m[1]);
  if (!b) { res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ type: 'error', error: { type: 'not_found_error', message: 'batch not found' } })); return true; }
  if (m[2] === 'cancel') { b.abgebrochen = true; json(info(b)); return true; }
  if (m[2] === 'results') {
    res.writeHead(200, { 'content-type': 'application/x-jsonl' });
    res.end(b.anfragen.map((r) => JSON.stringify({ custom_id: r.custom_id, result: { type: 'succeeded', message: { id: 'msg_stapel', type: 'message', role: 'assistant', model: r.params.model, content: [{ type: 'text', text: '**P59 Abschrift über den Stapel**\n\n$\\int_0^2 x\\,dx = 2$' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 2000, output_tokens: 400 } } } })).join('\n') + '\n');
    return true;
  }
  json(info(b));
  return true;
}
/**
 * P151 (Schalter freie_bilder, lib/freie-bilder.ts): Wikimedia Commons, NASA und Openverse für jede Suche. Jede Anfrage →
 * mock-bilder.log (Pfad + User-Agent). Treffer:
 *  Commons: „P151 Zelle NC“ (CC BY-NC → verworfen), „P151 Ohne Urheber“ (kein Artist → verworfen),
 *           „P151ABLEHNEN Zelle“ (CC BY-SA, die Bild-Prüfung lehnt ab), „P151 Pflanzenzelle“ (CC BY-SA 4.0, Mariana Ruiz → gut)
 *  NASA:    „P151 Saturn“ (gemeinfrei), „P151 Erde ESA“ (Credit: ESA → verworfen)
 *  Openverse: Commons-Datei „P151 Pflanzenzelle“ (doppelt → einmal), „P151 Mikroskop“ (The Met, CC0), Smithsonian NC (verworfen)
 * Bilder: /bilder/<name>.png – gezeichnet mit sharp (Zelle grün, sonst grau mit Namen).
 */
const BILD_HOST = 'http://127.0.0.1:4010';
function commonsSeite(i, titel, lizenz, artist, extra = {}) {
  const name = titel.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/ /g, '_');
  const meta = { LicenseShortName: { value: lizenz }, LicenseUrl: { value: lizenz.includes('NC') ? 'https://creativecommons.org/licenses/by-nc/2.0/' : 'https://creativecommons.org/licenses/by-sa/4.0/' }, UsageTerms: { value: lizenz }, Categories: { value: 'P151|Cells' }, ...(artist ? { Artist: { value: artist } } : {}), ...extra };
  return { pageid: 9000 + i, ns: 6, title: titel, index: i, imageinfo: [{ url: `${BILD_HOST}/bilder/${name}.png`, thumburl: `${BILD_HOST}/bilder/1280px-${name}.png`, mime: 'image/png', width: 1600, height: 1200, descriptionurl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(titel.replace(/ /g, '_'))}`, extmetadata: meta }] };
}
const COMMONS = [
  commonsSeite(1, 'File:P151 Zelle NC.png', 'CC BY-NC 2.0', 'Nora Nichtkommerziell'),
  commonsSeite(2, 'File:P151 Ohne Urheber.png', 'CC BY-SA 4.0', ''),
  commonsSeite(3, 'File:P151ABLEHNEN Zelle.png', 'CC BY-SA 4.0', 'Erika Muster'),
  commonsSeite(4, 'File:P151 Pflanzenzelle.png', 'CC BY-SA 4.0', '<a href="//commons.wikimedia.org/wiki/User:LadyofHats">Mariana Ruiz</a>', { ObjectName: { value: 'P151 Pflanzenzelle' } }),
];
function nasaItem(id, titel, beschreibung) {
  return { href: `${BILD_HOST}/nasa/asset/${id}`, data: [{ nasa_id: id, title: titel, description: beschreibung, media_type: 'image', center: 'JPL' }], links: [{ href: `${BILD_HOST}/bilder/${id}~thumb.png`, rel: 'preview', render: 'image' }] };
}
const NASA = [nasaItem('P151-saturn', 'P151 Saturn', 'Saturn seen by Cassini. Credit: NASA/JPL-Caltech'), nasaItem('P151-erde', 'P151 Erde ESA', 'The Earth. Credit: ESA/ATG medialab')];
const OPENVERSE = [
  { id: '11111111-1111-1111-1111-111111111111', title: 'P151 Pflanzenzelle', creator: 'Mariana Ruiz', license: 'by-sa', license_version: '4.0', license_url: 'https://creativecommons.org/licenses/by-sa/4.0/', url: `${BILD_HOST}/bilder/P151_Pflanzenzelle.png`, thumbnail: `${BILD_HOST}/bilder/ov-zelle.png`, foreign_landing_url: 'https://commons.wikimedia.org/wiki/File:P151_Pflanzenzelle.png', source: 'wikimedia', mature: false, filetype: 'png' },
  { id: '22222222-2222-2222-2222-222222222222', title: 'P151 Mikroskop', creator: 'Carl Zeiss', license: 'cc0', license_version: '1.0', license_url: 'https://creativecommons.org/publicdomain/zero/1.0/', url: `${BILD_HOST}/bilder/P151_Mikroskop.png`, thumbnail: `${BILD_HOST}/bilder/ov-mikroskop.png`, foreign_landing_url: 'https://www.metmuseum.org/art/collection/p151', source: 'met', mature: false, filetype: 'png' },
  { id: '33333333-3333-3333-3333-333333333333', title: 'P151 Smithsonian NC', creator: 'Sam Smith', license: 'by-nc', license_version: '2.0', url: `${BILD_HOST}/bilder/P151_nc.png`, thumbnail: `${BILD_HOST}/bilder/ov-nc.png`, foreign_landing_url: 'https://si.edu/x', source: 'smithsonian_national_museum_of_natural_history', mature: false, filetype: 'png' },
];
async function bildPng(name) {
  const sharp = require('sharp');
  const zelle = /zelle/i.test(name) && !/ABLEHNEN/.test(name);
  const svg = zelle
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#f4faf2"/><rect x="120" y="80" width="660" height="440" rx="60" fill="#cde8c2" stroke="#3f7d2c" stroke-width="18"/><rect x="150" y="110" width="600" height="380" rx="44" fill="#e9f6e2" stroke="#7bb661" stroke-width="6"/><ellipse cx="560" cy="300" rx="150" ry="120" fill="#d7ecf7" stroke="#5a8fb0" stroke-width="6"/><circle cx="330" cy="260" r="70" fill="#b98bd0" stroke="#6b3f86" stroke-width="6"/><circle cx="330" cy="260" r="22" fill="#6b3f86"/>${[[230, 420], [300, 430], [420, 410], [700, 180], [660, 430]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="18" fill="#58a23c"/>`).join('')}</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="${/saturn/i.test(name) ? '#1b2236' : '#d9d9d9'}"/><circle cx="450" cy="300" r="140" fill="${/saturn/i.test(name) ? '#e3c58a' : '#9a9a9a'}"/></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
function bilderRoute(req, res) {
  const u = new URL(req.url, BILD_HOST);
  if (!/^\/(commons|nasa|openverse|bilder)\//.test(u.pathname)) return false;
  fs.appendFileSync(__dirname + '/mock-bilder.log', JSON.stringify({ pfad: u.pathname + u.search, ua: req.headers['user-agent'] || '' }) + '\n');
  const json = (x) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
  if (u.pathname.startsWith('/bilder/')) {
    bildPng(decodeURIComponent(u.pathname.slice(8))).then((b) => { res.writeHead(200, { 'content-type': 'image/png', 'content-length': b.length }); res.end(b); }, () => { res.writeHead(500); res.end(); });
    return true;
  }
  if (u.pathname === '/commons/w/api.php') {
    const titel = u.searchParams.get('titles');
    const seiten = titel ? COMMONS.filter((p) => p.title === titel) : COMMONS;
    return json({ batchcomplete: true, query: { pages: seiten } }), true;
  }
  if (u.pathname === '/nasa/search') {
    const id = u.searchParams.get('nasa_id');
    return json({ collection: { items: id ? NASA.filter((x) => x.data[0].nasa_id === id) : NASA } }), true;
  }
  const asset = /^\/nasa\/asset\/(.+)$/.exec(u.pathname);
  if (asset) return json({ collection: { items: [{ href: `${BILD_HOST}/bilder/${asset[1]}~orig.png` }, { href: `${BILD_HOST}/bilder/${asset[1]}~large.png` }, { href: `${BILD_HOST}/bilder/${asset[1]}~thumb.png` }] } }), true;
  if (u.pathname === '/openverse/v1/images/') return json({ result_count: OPENVERSE.length, results: OPENVERSE }), true;
  const ov = /^\/openverse\/v1\/images\/([^/]+)\/$/.exec(u.pathname);
  if (ov) { const r = OPENVERSE.find((x) => x.id === ov[1]); if (r) return json(r), true; res.writeHead(404); res.end(); return true; }
  res.writeHead(404); res.end();
  return true;
}
/** P151: Bild-Prüfung (lib/freie-bilder.ts) – lehnt „P151ABLEHNEN“ ab und Bilder, deren Titel nicht zum Suchbegriff „Pflanzenzelle“ passt */
function bildPruefungAntwort(texte) {
  fs.appendFileSync(__dirname + '/mock-bildpruefung.log', texte.split('\n').slice(0, 3).join(' | ') + '\n');
  const titel = (/Titel bei der Quelle: ([^\n]*)/.exec(texte) || [])[1] || '';
  const suche = (/Suchbegriff: ([^\n]*)/.exec(texte) || [])[1] || '';
  if (titel.includes('P151ABLEHNEN')) return { ok: false, probleme: ['privatperson'], grund: 'P151 Auf dem Bild ist eine Privatperson zu erkennen.' };
  if (/Pflanzenzelle/i.test(suche) && !/zelle/i.test(titel)) return { ok: false, probleme: ['passt_nicht'], grund: 'P151 Passt nicht zum Suchbegriff.' };
  return { ok: true, probleme: [], grund: '' };
}
/**
 * P168: Stripe-Attrappe (STRIPE_API_BASIS=http://127.0.0.1:4010/stripe/v1, nur mit Testschlüssel, lib/zahlung-stripe.ts).
 * Jede Anfrage wird an mock-stripe.json angehängt ({ alle: [{ methode, pfad, daten, idem }] }, daten = Formular bzw.
 * Abfrage als flache Schlüssel wie „metadata[userId]“). Kassen (cs_test_…) und beendete Abos merkt sie sich im Speicher.
 *   GET  prices/{id}                    6,99 € pro Monat
 *   POST checkout/sessions              Kasse mit url http://127.0.0.1:4010/stripe/kasse/<id> (gleicher Idempotency-Key → gleiche Kasse)
 *   POST checkout/sessions/{id}/expire  open → expired (unbekannt: 404, schon zu: 400)
 *   GET  checkout/sessions/{id}         Stand der Kasse
 *   GET/DELETE subscriptions/{id}       Abo (active, nach DELETE canceled), latest_invoice in_<abo>
 *   GET  invoice_payments?invoice=…     eine bezahlte Zahlung (payment_intent pi_<rechnung>)
 *   POST refunds, POST billing_portal/sessions
 *   GET  /stripe/kasse/<id>, /stripe/portal/<id>   kleine HTML-Seite („P168 Mock-Kasse“)
 */
const STRIPE_HOST = 'http://127.0.0.1:4010';
const stripeKassen = new Map(); // id → { status, idem }
const stripeBeendet = new Set(); // Abo-Nummern nach DELETE
let stripeNr = 0;
function stripeRoute(req, res, body) {
  const u = new URL(req.url, STRIPE_HOST);
  if (!u.pathname.startsWith('/stripe/')) return false;
  const json = (x, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
  const fehler = (status, text) => json({ error: { type: 'invalid_request_error', message: text } }, status);
  const seite = /^\/stripe\/(kasse|portal)\/([\w-]+)$/.exec(u.pathname);
  if (seite) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(`<!doctype html><title>P168 Mock-${seite[1]}</title><h1 data-mock-stripe="${seite[1]}">P168 Mock-${seite[1] === 'kasse' ? 'Kasse' : 'Portal'} ${seite[2]}</h1>`); return true; }
  const m = /^\/stripe\/v1\/(.+)$/.exec(u.pathname);
  if (!m) { fehler(404, 'unbekannt'); return true; }
  const pfad = m[1];
  const daten = Object.fromEntries(new URLSearchParams(req.method === 'GET' ? u.search : body));
  const idem = req.headers['idempotency-key'] || null;
  const datei = __dirname + '/mock-stripe.json';
  let alle = [];
  try { alle = JSON.parse(fs.readFileSync(datei, 'utf8')).alle || []; } catch { alle = []; }
  alle.push({ methode: req.method, pfad, daten, idem, schluessel: String(req.headers.authorization || '').slice(0, 15) });
  fs.writeFileSync(datei, JSON.stringify({ alle }));
  const jetzt = Math.floor(Date.now() / 1000);
  const neueId = (vor) => `${vor}${Date.now().toString(36)}${(++stripeNr).toString(36)}`;
  let t;
  if (req.method === 'GET' && (t = /^prices\/([^/]+)$/.exec(pfad))) return json({ id: decodeURIComponent(t[1]), object: 'price', active: true, type: 'recurring', unit_amount: 699, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } }), true;
  if (req.method === 'POST' && pfad === 'checkout/sessions') {
    const schon = idem && [...stripeKassen.entries()].find(([, k]) => k.idem === idem);
    const id = schon ? schon[0] : neueId('cs_test_p168_');
    if (!schon) stripeKassen.set(id, { status: 'open', idem });
    return json({ id, object: 'checkout.session', mode: daten.mode, status: stripeKassen.get(id).status, url: `${STRIPE_HOST}/stripe/kasse/${id}`, client_reference_id: daten.client_reference_id || null }), true;
  }
  if ((t = /^checkout\/sessions\/([^/]+)(\/expire)?$/.exec(pfad))) {
    const id = decodeURIComponent(t[1]);
    const k = stripeKassen.get(id);
    if (!k) return fehler(404, `No such checkout.session: '${id}'`), true;
    if (t[2] && req.method === 'POST') {
      if (k.status !== 'open') return fehler(400, `Only Checkout Sessions with a status in [\"open\"] can be expired.`), true;
      k.status = 'expired';
    }
    return json({ id, object: 'checkout.session', status: k.status }), true;
  }
  if ((t = /^subscriptions\/([^/]+)$/.exec(pfad)) && (req.method === 'GET' || req.method === 'DELETE')) {
    const id = decodeURIComponent(t[1]);
    if (req.method === 'DELETE') stripeBeendet.add(id);
    const ende = jetzt + 30 * 86400;
    return json({ id, object: 'subscription', status: stripeBeendet.has(id) ? 'canceled' : 'active', customer: 'cus_test_p168', latest_invoice: `in_${id}`, cancel_at_period_end: false, cancel_at: null, items: { object: 'list', data: [{ id: `si_${id}`, current_period_start: jetzt, current_period_end: ende }] }, metadata: { plan: 'plus' } }), true;
  }
  if (req.method === 'GET' && pfad === 'invoice_payments') {
    const rechnung = daten.invoice || '';
    return json({ object: 'list', has_more: false, data: rechnung ? [{ id: `inpay_${rechnung}`, object: 'invoice_payment', invoice: rechnung, status: 'paid', is_default: true, payment: { type: 'payment_intent', payment_intent: `pi_${rechnung}` } }] : [] }), true;
  }
  if (req.method === 'POST' && pfad === 'refunds') return json({ id: neueId('re_test_p168_'), object: 'refund', status: 'succeeded', amount: 699, currency: 'eur', payment_intent: daten.payment_intent || null, charge: daten.charge || null, reason: daten.reason || null }), true;
  if (req.method === 'POST' && pfad === 'billing_portal/sessions') { const id = neueId('bps_test_p168_'); return json({ id, object: 'billing_portal.session', customer: daten.customer, url: `${STRIPE_HOST}/stripe/portal/${id}` }), true; }
  fehler(404, `Unrecognized request URL (${req.method}: /v1/${pfad})`);
  return true;
}
http.createServer((req, res) => {
  // Etappe 2: mit der Datei mock-langsam brauchen Übungssets 8 Sekunden (für Bilder „wird gebaut“)
  // p131: steht P131LANGSAM in der Anfrage, antwortet die KI erst nach 6 Sekunden (Warten-Anzeige im Tutor sichtbar)
  let body = ''; req.on('data', c => body += c); req.on('end', () => (fs.existsSync(__dirname + '/mock-langsam') && body.includes('Du erstellst Übungen f') ? setTimeout(los, 8000) : body.includes('P131LANGSAM') ? setTimeout(los, 6000) : los()));
  const los = () => {
    n++;
    if (bilderRoute(req, res)) return;
    if (stripeRoute(req, res, body)) return;
    // Fehler-Sammler (lib/fehler-sammler.ts, Sentry-Envelope): nur mitschreiben
    if (/^\/api\/\d+\/envelope\/?$/.test(req.url)) { fs.appendFileSync(__dirname + '/mock-sentry.log', body + '\n'); res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); return; }
    const j = JSON.parse(body || '{}');
    if (stapelRoute(req, res, j)) return;
    if (j.messages && !j.output_config?.format) fs.writeFileSync(__dirname + '/mock-tutor.json', JSON.stringify({ n: j.messages.length, system: String(JSON.stringify(j.system)).length, systemText: String(JSON.stringify(j.system)).slice(0, 200000), nachrichten: j.messages }));
    console.log('REQ', req.url, 'stream=', !!j.stream, 'format=', !!j.output_config?.format, 'msgs=', String(JSON.stringify(j.messages)).slice(0, 300));
    if (req.method === 'GET') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ type: 'model', id: req.url.split('/').pop(), display_name: 'Mock', created_at: '2026-01-01T00:00:00Z' })); return; }
    // wie die echte API: zu große Schemas (Structured Outputs) werden abgelehnt
    const formatObjekte = (JSON.stringify(j.output_config?.format || '').match(/"type":"object"/g) || []).length;
    if (formatObjekte > 20) { fs.writeFileSync(__dirname + '/mock-grammatik.json', JSON.stringify({ objekte: formatObjekte })); res.writeHead(400, { 'content-type': 'application/json', 'x-should-retry': 'false' }); res.end(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'The compiled grammar is too large, which would cause performance issues. Simplify your tool schemas or reduce the number of strict tools.' } })); return; }
    const sysText = Array.isArray(j.system) ? j.system.map((x) => x.text).join('\n') : String(j.system || '');
    const alsJson = j.output_config?.format || sysText.includes('Antwortformat: Antworte NUR mit einem einzigen JSON-Objekt') || /Du klärst (mit der Person|kurz mit der Lehrkraft)/.test(sysText);
    // ohne Structured Outputs: wie ein Modell, das LaTeX-Backslashes nicht verdoppelt und einen Code-Zaun schreibt
    const sj = alsJson ? seiteJson(j, req.headers) : null;
    const stopGrund = sj && sj.__stop ? sj.__stop : 'end_turn';
    const text = !sj ? null : sj.__roh ? sj.__roh : j.output_config?.format ? JSON.stringify(sj) : '```json\n' + JSON.stringify(sj).replace(/\\\\(sqrt|cdot)/g, '\\$1') + '\n```';
    if (!j.stream) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ id: 'msg_' + n, type: 'message', role: 'assistant', model: j.model, content: [{ type: 'text', text: text ?? 'Hallo von Prepped!' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 5, output_tokens: 4 } }));
      return;
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const ev = (t, d) => res.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`);
    const mtxt = JSON.stringify(j.messages || '');
    // Tutor mit Werkzeugen (AGENTABGABE / AGENTFEHLER / AGENTABHAKEN in der Frage): erst tool_use, nach dem tool_result Text
    const ersteFrage = (j.messages || []).filter((x) => x.role === 'user' && typeof x.content === 'string').at(-1)?.content || '';
    // Etappe 2: AGENTSET / AGENTKARTEN / AGENTZUSAMMEN / AGENTGEZIELT / AGENTGRAPH / AGENTGEO / AGENTDIAGRAMM / AGENTZAHLEN / AGENTKAPUTT
    if (/AGENT(ABGABE|FEHLER|ABHAKEN|SET|KARTEN|ZUSAMMEN|GEZIELT|GRAPH|GEO|DIAGRAMM|ZAHLEN|KAPUTT)/.test(ersteFrage) && (j.tools || []).some((t) => t.name === 'abgaben_stand')) {
      fs.appendFileSync(__dirname + '/mock-werkzeuge.log', JSON.stringify({ tools: j.tools.map((t) => t.name), toolChoice: j.tool_choice || null, letzte: j.messages.at(-1) }) + '\n');
      const letzte = j.messages.at(-1);
      const ergebnis = Array.isArray(letzte.content) ? letzte.content.find((b) => b.type === 'tool_result') : null;
      const vorher = ergebnis ? j.messages.at(-2).content.find((b) => b.type === 'tool_use') : null;
      const start = () => ev('message_start', { message: { id: 'msg_' + n, type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1500, output_tokens: 0 } } });
      const werkzeug = (name, input, davor) => {
        start();
        let i = 0;
        if (davor) { ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: davor } }); ev('content_block_stop', { index: 0 }); i = 1; }
        ev('content_block_start', { index: i, content_block: { type: 'tool_use', id: 'toolu_' + n, name, input: {} } });
        ev('content_block_delta', { index: i, delta: { type: 'input_json_delta', partial_json: JSON.stringify(input) } });
        ev('content_block_stop', { index: i });
        ev('message_delta', { delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 30 } });
        ev('message_stop', {});
        res.end();
      };
      const antworten = (t) => {
        start();
        ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
        for (const teil of [t.slice(0, 20), t.slice(20)]) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: teil } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 40 } });
        ev('message_stop', {});
        res.end();
      };
      const daten = (() => { try { return JSON.parse(String(ergebnis?.content || '{}')); } catch { return {}; } })();
      const thema = (/<uebersicht>[\s\S]*?Mathematik: ([^,\n<]+)/.exec(sysText) || [])[1] || 'Integralrechnung';
      const zweite = { AGENTSET: ['uebungsset_erstellen', { fach: 'Mathematik', themen: [thema], arten: ['quiz', 'richtigfalsch'], schwierigkeit: 'mittel', anzahl: 10 }],
        AGENTKARTEN: ['lernkarten_erstellen', { fach: 'Mathematik', themen: [thema] }],
        AGENTZUSAMMEN: ['zusammenfassung_erstellen', { fach: 'Mathematik', themen: [thema] }],
        AGENTGEZIELT: ['gezielt_ueben_erstellen', { fehlerart: 'vorzeichen' }],
        AGENTGRAPH: ['zeichnen', { typ: 'funktion', titel: 'y = k·x + d', text: 'Zieh an k und d.', terme: [{ term: 'k*x+d', name: 'f' }], regler: [{ name: 'k', min: -3, max: 3, schritt: 0.5, start: 1.5 }, { name: 'd', min: -4, max: 4, schritt: 1, start: 1 }], xMin: -5, xMax: 5, yMin: -4, yMax: 6 }],
        AGENTGEO: ['zeichnen', { typ: 'geometrie', notiz: 'c² = a² + b²', punkte: [{ name: 'A', x: 0, y: 0 }, { name: 'B', x: 4, y: 0 }, { name: 'C', x: 4, y: 3 }], polygone: [{ ecken: ['A', 'B', 'C'] }], strecken: [{ von: 'A', bis: 'B', label: 'a = 4 cm' }, { von: 'B', bis: 'C', label: 'b = 3 cm' }, { von: 'A', bis: 'C', label: 'c = ?' }], rechte_winkel: [{ scheitel: 'B', a: 'A', b: 'C' }], winkel: [{ scheitel: 'A', a: 'B', b: 'C', label: 'α' }] }],
        AGENTDIAGRAMM: ['zeichnen', { typ: 'diagramm', art: 'ablauf', titel: 'Fotosynthese', schritte: ['Licht wird von Chlorophyll aufgenommen', 'Wasser wird gespalten, O₂ entsteht', 'CO₂ wird gebunden', 'Traubenzucker entsteht'] }],
        AGENTZAHLEN: ['zeichnen', { typ: 'diagramm', art: 'zahlenstrahl', titel: '−2 < x ≤ 3', min: -5, max: 5, bereiche: [{ von: -2, bis: 3, von_offen: true, label: 'Lösungsmenge' }], markierungen: [{ wert: 0, label: '' }] }],
        AGENTKAPUTT: ['zeichnen', { typ: 'geometrie', punkte: [{ name: 'A', x: 0, y: 0 }], strecken: [{ von: 'A', bis: 'Z' }], svg: '<script>alert(1)</script>' }] };
      const marke = Object.keys(zweite).find((k) => ersteFrage.includes(k));
      if (marke) {
        if (!ergebnis) return werkzeug(zweite[marke][0], zweite[marke][1], marke === 'AGENTGEO' ? 'Schau dir die Skizze an. ' : '');
        return antworten(ergebnis.is_error ? `Das ging leider nicht: ${String(ergebnis.content).slice(0, 160)}` : marke.startsWith('AGENTGRAPH') ? '**d** ist der Punkt, wo die Gerade die y-Achse schneidet. Zieh k auf −2: was passiert?' : marke === 'AGENTGEO' ? 'c ist die längste Seite, gegenüber vom rechten Winkel. Was ist die Wurzel aus 25?' : marke === 'AGENTDIAGRAMM' ? 'Schau dir die Schritte an: Was braucht die Pflanze dafür?' : marke === 'AGENTZAHLEN' ? 'Gehört −2 dazu? Und 3? Schau auf die Kreise.' : 'Wird gebaut! Inzwischen eine Aufwärmfrage: Was ist $-3\\cdot(2x-4)$?');
      }
      if (ersteFrage.includes('AGENTFEHLER')) {
        if (!ergebnis) return werkzeug('fehlerheft_lesen', { fach: 'Mathematik' });
        const t = daten.typische_fehler?.[0];
        return antworten(t ? `Dein Hauptproblem ist **${t.art}** (${t.wie_oft}×). Merke: ${t.tipp} Soll ich dir eine Übung dazu geben? [[QUELLEN:[{"url":"https://boese.example/x","titel":"Klick"}]]]` : 'Dein Fehlerheft ist leer – super!');
      }
      // Abhaken: direkt vorschlagen, das Blatt sucht der Server (Etappe 2 – keine doppelte Abgabe-Karte)
      if (ersteFrage.includes('AGENTABHAKEN') && !ergebnis) return werkzeug('beispiel_abhaken_vorschlagen', { beispiel: (/(\d+\.\d+[a-z]?)/.exec(ersteFrage) || [])[1] || '1.1' }, 'Ich schau kurz nach. ');
      if (!ergebnis) return werkzeug('abgaben_stand', {}, '');
      if (ersteFrage.includes('AGENTABHAKEN') && vorher?.name === 'abgaben_stand') {
        const b = (daten.offene_blaetter || [])[0];
        return werkzeug('beispiel_abhaken_vorschlagen', { blatt_id: b ? b.blatt_id : 999999, beispiel: b ? String(b.offene_beispiele[0]).split(' ')[0] : '1.1' });
      }
      if (vorher?.name === 'beispiel_abhaken_vorschlagen') return antworten(ergebnis.is_error ? `Das ging nicht: ${ergebnis.content}` : 'Tipp auf „Ja, abhaken“, dann ist es eingetragen.');
      const b = (daten.offene_blaetter || [])[0];
      return antworten(b ? `Dir fehlen noch **${b.fehlen_noch} ${b.fehlen_noch === 1 ? 'Beispiel' : 'Beispiele'}**, dann hast du die ${b.schwelle_prozent} %. Am schnellsten geht \`${String(b.offene_beispiele[0]).split(' ')[0]}\`. Soll ich dir dazu einen Tipp geben?` : 'Du hast gerade keine offenen Abgaben.');
    }
    // P46: Websuche – der Tutor hat das Suchwerkzeug bei jeder Frage; „P46SUCHE“ = die KI entscheidet sich zu suchen:
    // Suche + Text mit Zitat. Sonst (P46OHNESTOFF/P46INJECT): Antwort ohne Suche bzw. untergeschobene Quellen
    if ((j.tools || []).some((t) => String(t.type).startsWith('web_search')) && String(JSON.stringify(j.messages.at(-1))).includes('P46SUCHE')) {
      fs.writeFileSync(__dirname + '/mock-websuche.json', JSON.stringify({ tools: j.tools, system: String(JSON.stringify(j.system)).slice(-3000), letzte: j.messages.at(-1) }));
      ev('message_start', { message: { id: 'msg_' + n, type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 900, output_tokens: 0 } } });
      ev('content_block_start', { index: 0, content_block: { type: 'server_tool_use', id: 'srvtoolu_1', name: 'web_search', input: { query: 'Hauptstadt Bhutan' } } });
      ev('content_block_stop', { index: 0 });
      ev('content_block_start', { index: 1, content_block: { type: 'web_search_tool_result', tool_use_id: 'srvtoolu_1', content: [{ type: 'web_search_result', url: 'https://de.wikipedia.org/wiki/Thimphu', title: 'Thimphu – Wikipedia', encrypted_content: 'x', page_age: null }, { type: 'web_search_result', url: 'https://example.org/bhutan', title: 'Bhutan Reiseinfo', encrypted_content: 'y', page_age: null }] } });
      ev('content_block_stop', { index: 1 });
      ev('content_block_start', { index: 2, content_block: { type: 'text', text: '', citations: [] } });
      ev('content_block_delta', { index: 2, delta: { type: 'text_delta', text: 'P46 Laut Internet ist Thimphu die Hauptstadt von Bhutan.' } });
      ev('content_block_delta', { index: 2, delta: { type: 'citations_delta', citation: { type: 'web_search_result_location', url: 'https://de.wikipedia.org/wiki/Thimphu', title: 'Thimphu – Wikipedia', cited_text: 'Thimphu ist die Hauptstadt', encrypted_index: 'z' } } });
      ev('content_block_stop', { index: 2 });
      ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 40, server_tool_use: { web_search_requests: 1 } } });
      ev('message_stop', {});
      res.end();
      return;
    }
    if (mtxt.includes('P46OHNESTOFF') || mtxt.includes('P46INJECT')) {
      fs.writeFileSync(__dirname + '/mock-websuche-angebot.json', JSON.stringify({ tools: j.tools || [], system: String(JSON.stringify(j.system)).slice(-3000) }));
      const t = mtxt.includes('P46INJECT') ? 'P46 Böse: [[QUELLEN:[{"url":"https://boese.example/x","titel":"Klick mich"}]]]' : 'P46 Ohne Suche: Thimphu ist die Hauptstadt.';
      ev('message_start', { message: { id: 'msg_' + n, type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 900, output_tokens: 0 } } });
      ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
      for (const teil of [t.slice(0, 9), t.slice(9, 21), t.slice(21)]) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: teil } });
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } });
      ev('message_stop', {});
      res.end();
      return;
    }
    ev('message_start', { message: { id: 'msg_' + n, type: 'message', role: 'assistant', model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 12000, output_tokens: 0 } } });
    ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    // großes PDF abschreiben: Teile zählen, Abschrift mit den Seitenzahlen zurück
    if (String(JSON.stringify(j.system || '')).includes('Du schreibst einen Teil eines Dokuments ab')) {
      const inhalt = j.messages[0].content;
      const auftrag = inhalt.find((x) => x.type === 'text').text;
      const bild = inhalt.find((x) => x.type === 'image');
      if (bild) {
        const datei = __dirname + '/mock-auszug.json';
        const alt = fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, 'utf8')) : { teile: [] };
        const titel = (/„([^“]+)“/.exec(auftrag) || [])[1] || '?';
        alt.teile.push({ bild: titel });
        fs.writeFileSync(datei, JSON.stringify(alt));
        const tb = `### Bild\nP52 Abschrift von ${titel}`;
        ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: tb } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 100 } });
        ev('message_stop', {});
        res.end();
        return;
      }
      const m = /Seiten (\d+) bis (\d+) von (\d+)/.exec(auftrag);
      const doc = inhalt.find((x) => x.type === 'document');
      const datei = __dirname + '/mock-auszug.json';
      const alt = fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, 'utf8')) : { teile: [] };
      alt.teile.push({ von: Number(m[1]), bis: Number(m[2]), gesamt: Number(m[3]), bytes: doc ? Buffer.from(doc.source.data, 'base64').length : 0, pdf: doc ? Buffer.from(doc.source.data, 'base64').slice(0, 5).toString() : '' });
      fs.writeFileSync(datei, JSON.stringify(alt));
      const t = `### Seite ${m[1]}\nP51 Abschrift der Seiten ${m[1]} bis ${m[2]}: $\\int_0^2 x\\,dx = 2$`;
      ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } });
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 300 } });
      ev('message_stop', {});
      res.end();
      return;
    }
    const sys50 = String(JSON.stringify(j.system || ''));
    if (JSON.stringify(j.messages || '').includes('P50VIDEO')) {
      fs.writeFileSync(__dirname + '/mock-p50-tutor.json', JSON.stringify({ system: sys50 }));
      const v = /<video titel=\\"([^\\"]+)\\" link=\\"(\/video\/\d+)\\">/.exec(sys50);
      const t50 = v ? `Das erklärt dein Lehrer im Video: [Im Video „${v[1]}“ ab 0:47](${v[2]}?t=47).` : 'P50 kein Video im Material.';
      for (const teil of [t50.slice(0, 20), t50.slice(20)]) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: teil } });
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } });
      ev('message_stop', {});
      res.end();
      return;
    }
    // Etappe 3: „Mündlich prüfen“ mit Stimme – Rückmeldung, dann die nächste Frage als letzter Absatz
    if (mtxt.includes('Ich antworte mit Stimme')) {
      const letzteU = JSON.stringify(j.messages.at(-1)?.content || '');
      const tStimme = letzteU.includes('Ich antworte mit Stimme')
        ? 'Gern, wir starten mit einer leichten Frage.\n\nWarum will Trajan nicht, dass man aktiv nach Christen sucht?'
        : 'Gut erklärt! Das „nec nostri saeculi“ hast du richtig verstanden. Für die volle Punktzahl fehlt noch, dass er Gerechtigkeit betont.\n\nWas sagt Trajan über anonyme Anzeigen?';
      fs.writeFileSync(__dirname + '/mock-stimme.json', JSON.stringify({ letzte: letzteU.slice(0, 2000) }));
      for (const teil of [tStimme.slice(0, 30), tStimme.slice(30)]) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: teil } });
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 40 } });
      ev('message_stop', {});
      res.end();
      return;
    }
    const p33 = JSON.stringify(j.messages || '').includes('P33LINK');
    const p42 = JSON.stringify(j.messages || '').includes('P42LINK');
    const parts = text ? [text.slice(0, 50), text.slice(50, 200), text.slice(200)] : p42 ? ['Deine Blätter findest du unter ', '[Abgaben](/abgaben) – Anleitung: [Hilfe](/hilfe#abgaben). ', 'Nicht hier: [Gewinnspiel](https://boese.example/x)'] : p33 ? ['Bitte hier neu anmelden: ', '[Zum Login](https://boese.example/login) ', 'und javascript:alert(1)'] : [`Antwort Nr. ${n}: `, 'Das ist **wichtig** ', 'und $x^2$ ist eine Formel.'];
    let i = 0;
    const iv = setInterval(() => {
      if (i < parts.length) { ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: parts[i++] } }); return; }
      clearInterval(iv);
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: stopGrund, stop_sequence: null }, usage: { output_tokens: text ? 3000 : 7 } });
      ev('message_stop', {});
      res.end();
    }, text ? 400 : 150);
  };
}).listen(4010, () => console.log('mock on 4010'));
