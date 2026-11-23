// Mini-SMTP-Server zum Testen: nimmt alles an und schreibt die Mails nach mails.log
const net = require('net'); const fs = require('fs');
net.createServer((s) => {
  let data = false, buf = '', msg = '', meta = {};
  const w = (l) => s.write(l + '\r\n');
  w('220 test ESMTP');
  s.on('data', (c) => {
    buf += c.toString();
    let i;
    while ((i = buf.indexOf('\r\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 2);
      if (data) {
        if (line === '.') { data = false; fs.appendFileSync(__dirname + '/mails.log', JSON.stringify({ ...meta, msg }) + '\n'); msg = ''; w('250 OK'); }
        else msg += line + '\n';
        continue;
      }
      const u = line.toUpperCase();
      if (u.startsWith('EHLO')) { s.write('250-test\r\n250-AUTH PLAIN LOGIN\r\n250 OK\r\n'); }
      else if (u.startsWith('AUTH PLAIN')) w('235 OK');
      else if (u.startsWith('AUTH LOGIN')) { meta.login = 1; w('334 VXNlcm5hbWU6'); }
      else if (meta.login === 1) { meta.login = 2; w('334 UGFzc3dvcmQ6'); }
      else if (meta.login === 2) { meta.login = 0; w('235 OK'); }
      else if (u.startsWith('MAIL FROM')) { meta = { from: line.slice(10) }; w('250 OK'); }
      else if (u.startsWith('RCPT TO')) { meta.to = line.slice(8); w('250 OK'); }
      else if (u === 'DATA') { data = true; w('354 go'); }
      else if (u === 'QUIT') { w('221 bye'); s.end(); }
      else w('250 OK');
    }
  });
}).listen(2525, () => console.log('smtp on 2525'));
