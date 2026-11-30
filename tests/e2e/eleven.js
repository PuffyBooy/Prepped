// Nachbau der ElevenLabs-API für Tests: Stimmenliste und stilles MP3 (128 kbit/s, 44,1 kHz)
const http = require('http');
const fs = require('fs');
const LOG = __dirname + '/eleven.log';
const KEY = 'sk_test0123456789abcdef0123456789abcdef';
const rahmen = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x00]), Buffer.alloc(413)]);
// wie echte Encoder: ID3-Tag und ein „Info“-Rahmen mit der Länge NUR dieses Stücks am Anfang
const id3 = Buffer.concat([Buffer.from('ID3'), Buffer.from([4, 0, 0, 0, 0, 0, 20]), Buffer.alloc(20)]);
const infoRahmen = (n) => { const r = Buffer.from(rahmen); r.write('Info', 36, 'latin1'); r.writeUInt32BE(15, 40); r.writeUInt32BE(n, 44); return r; };
module.exports = { id3, infoRahmen, rahmen };
if (require.main === module) http.createServer((req, res) => {
  const stuecke = []; req.on('data', (c) => stuecke.push(c)); req.on('end', () => {
    const puffer = Buffer.concat(stuecke); const roh = puffer.length; const body = puffer.toString('utf8'); const binaer = puffer.toString('latin1');
    fs.appendFileSync(LOG, JSON.stringify({ m: req.method, url: req.url, key: req.headers['xi-api-key'], body: body.slice(0, 3000) }) + '\n');
    if (req.headers['xi-api-key'] !== KEY) { res.writeHead(401, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: { status: 'invalid_api_key' } })); return; }
    // Speech-to-Text: Wörter mit Zeitmarken (5 Sätze über 95 Sekunden)
    if (req.method === 'POST' && req.url.startsWith('/v1/speech-to-text')) {
      const feld = (n) => { const m = new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`).exec(binaer); return m ? m[1] : null; };
      const datei = /name="file"; filename="([^"]+)"\r\nContent-Type: ([^\r]+)/.exec(binaer);
      fs.writeFileSync(__dirname + '/mock-stt.json', JSON.stringify({ model_id: feld('model_id'), language_code: feld('language_code'), timestamps_granularity: feld('timestamps_granularity'), dateiname: datei && datei[1], typ: datei && datei[2], bytes: roh, ogg: binaer.includes('OggS'), opus: binaer.includes('OpusHead'), zahl: (fs.existsSync(__dirname + '/mock-stt.json') ? (JSON.parse(fs.readFileSync(__dirname + '/mock-stt.json', 'utf8')).zahl || 0) : 0) + 1 }));
      // Tutor-Spracheingabe (ohne Zeitmarken): kurzer Satz zurück; Format und Größe für die Prüfung merken
      if (feld('timestamps_granularity') === 'none') {
        fs.writeFileSync(__dirname + '/mock-stt-sprache.json', JSON.stringify({ model_id: feld('model_id'), language_code: feld('language_code'), dateiname: datei && datei[1], typ: datei && datei[2], bytes: roh, zahl: (fs.existsSync(__dirname + '/mock-stt-sprache.json') ? (JSON.parse(fs.readFileSync(__dirname + '/mock-stt-sprache.json', 'utf8')).zahl || 0) : 0) + 1 }));
        if (fs.existsSync(__dirname + '/mock-stt-fehler')) { res.writeHead(422, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: [{ msg: 'kaputt' }] })); return; }
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ language_code: 'deu', language_probability: 0.98, text: 'Weil das nicht zu seiner Zeit passt, also anonyme Anzeigen sind nicht mehr üblich und er will gerecht sein.', words: [], audio_duration_secs: 6.4 }));
        return;
      }
      // einmal „überlastet“ (für die Warteschlange: wird später wiederholt)
      if (fs.existsSync(__dirname + '/mock-stt-503')) { fs.unlinkSync(__dirname + '/mock-stt-503'); res.writeHead(503, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: 'busy' })); return; }
      if (fs.existsSync(__dirname + '/mock-stt-fehler')) { res.writeHead(422, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: [{ msg: 'kaputt' }] })); return; }
      const saetze = [[0, 'Heute schauen wir uns Integrale an.'], [12, 'Zuerst die Stammfunktion.'], [25, 'Jetzt rechnen wir das Integral von null bis zwei.'], [47, 'Der Hauptsatz der Differential- und Integralrechnung sagt uns etwas Wichtiges.'], [75, 'Zum Schluss ein Beispiel mit der Fläche.']];
      const words = [];
      for (const [t0, satz] of saetze) satz.split(' ').forEach((w, i) => { if (i) words.push({ text: ' ', start: t0 + i * 0.4 - 0.05, end: t0 + i * 0.4, type: 'spacing' }); words.push({ text: w, start: t0 + i * 0.4, end: t0 + i * 0.4 + 0.35, type: 'word', logprob: -0.1 }); });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ language_code: 'deu', language_probability: 0.99, text: saetze.map((x) => x[1]).join(' '), words, audio_duration_secs: 95 }));
      return;
    }
    if (req.method === 'GET' && req.url.startsWith('/v1/voices')) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ voices: [
        { voice_id: 'stimmeLehrerin01', name: 'Anna', category: 'premade', labels: { gender: 'female', accent: 'german' } },
        { voice_id: 'stimmeWeg000003', name: 'Zoe (gelöscht)', category: 'cloned', labels: {} },
        { voice_id: 'stimmeSchueler02', name: 'Ben', category: 'premade', labels: { gender: 'male', accent: 'german' } },
      ] }));
      return;
    }
    if (req.method === 'POST' && req.url.startsWith('/v1/text-to-dialogue/with-timestamps')) {
      const j = JSON.parse(body);
      const inputs = j.inputs || [];
      if (!inputs.length || inputs.some((x) => !['stimmeLehrerin01', 'stimmeSchueler02'].includes(x.voice_id))) { res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: { status: 'voice_not_found' } })); return; }
      const summe = inputs.reduce((s, x) => s + String(x.text).length, 0);
      if (summe > 2000) { res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: { status: 'text_too_long', message: 'max 2000' } })); return; }
      const SEK = 1152 / 44100;
      let t = 0; const segs = []; const teile = [];
      inputs.forEach((x, i) => { const n = Math.max(5, Math.ceil(String(x.text).length * 2.4)); segs.push({ voice_id: x.voice_id, start_time_seconds: +(t * SEK).toFixed(3), end_time_seconds: +((t + n) * SEK).toFixed(3), character_start_index: 0, character_end_index: String(x.text).length, dialogue_input_index: i }); teile.push(...Array(n).fill(rahmen)); t += n; });
      const mp3 = Buffer.concat([id3, infoRahmen(t), ...teile]);
      res.writeHead(200, { 'content-type': 'application/json', 'request-id': 'req_' + Math.random().toString(36).slice(2, 10) });
      res.end(JSON.stringify({ audio_base64: mp3.toString('base64'), alignment: null, normalized_alignment: null, voice_segments: segs }));
      return;
    }
    const m = /^\/v1\/text-to-speech\/([A-Za-z0-9]+)\?/.exec(req.url);
    if (req.method === 'POST' && m && !['stimmeLehrerin01', 'stimmeSchueler02'].includes(m[1])) { res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ detail: { status: 'voice_not_found' } })); return; }
    if (req.method === 'POST' && m) {
      const j = JSON.parse(body);
      const n = Math.max(5, Math.ceil(String(j.text).length * 2.4)); // ca. 16 Zeichen pro Sekunde
      res.writeHead(200, { 'content-type': 'audio/mpeg' });
      res.end(Buffer.concat([id3, infoRahmen(n), ...Array(n).fill(rahmen)]));
      return;
    }
    res.writeHead(404); res.end('nope');
  });
}).listen(4011, () => console.log('eleven on 4011'));
