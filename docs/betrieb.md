# Betrieb: Server einrichten, aktualisieren, sichern

[← zurück zur README](../README.de.md)

Alles, was am Server passiert: vom leeren Server zur laufenden Seite, automatische Updates ohne Ausfall,
Testsystem, Alltag und Backups. Die Funktionen im Browser stehen in [funktionen.md](funktionen.md),
Härtung und Sicherheit in [sicherheit.md](sicherheit.md).

> **Namen:** Das Repository heißt auf GitHub `PuffyBooy/Prepped`. Ordner am Server (`~/SacreLernen`), Datenbank,
> Datenbank-Benutzer und Container heißen technisch weiterhin `SacreLernen` bzw. `sacrelernen`. Die Befehle unten
> verwenden deshalb diese Namen.

## Inhalt

1. [Vom leeren Server zur laufenden Seite](#vom-leeren-server-zur-laufenden-seite)
2. [Automatisch aktualisieren](#automatisch-aktualisieren-bei-jedem-push-auf-github)
3. [Alltag: Befehle, Logs, Passwort vergessen](#alltag)
4. [Backup und Wiederherstellen](#backup-und-wiederherstellen)

---

## Vom leeren Server zur laufenden Seite

### Was du brauchst

- Einen **Ubuntu-Server** (22.04 oder 24.04) mit öffentlicher IP-Adresse und SSH-Zugang.
  1 CPU und 1–2 GB RAM reichen. Beim Bauen braucht Docker kurz etwas mehr Speicher;
  bei nur 1 GB RAM richtest du am besten eine Swap-Datei ein (siehe unten).
- Eine **Domain** (oder Subdomain), z. B. `lernen.example.at`. **Keine Domain?** Siehe
  [unten](#keine-domain-kostenlose-subdomain): Eine kostenlose Subdomain reicht völlig.
- Optional einen **Anthropic-API-Key** für den KI-Tutor (siehe Schritt 7).

> **Läuft auf deinem Server schon nginx** (z. B. für andere Seiten)? Kein Problem: `install.sh`
> erkennt das. Prepped belegt dann **nicht** Port 80/443, sondern lauscht nur intern auf
> `127.0.0.1:3010`, und dein nginx leitet die Domain dorthin weiter (Schritt 4b). Deine anderen
> Seiten und deine Firewall bleiben unverändert.

#### Warum eine Domain nötig ist

Ohne Domain gibt es kein richtiges HTTPS. Ohne HTTPS gehen beim Login Benutzername und
Passwort **unverschlüsselt** durchs Netz, im Schul-WLAN könnte sie also jemand mitlesen.
Außerdem funktionieren die sicheren Login-Cookies nur über HTTPS. Deshalb läuft Prepped
absichtlich nur mit Domain und HTTPS.

#### Keine Domain? Kostenlose Subdomain

Bei [DuckDNS](https://www.duckdns.org) bekommst du kostenlos eine Adresse wie
`meineschule.duckdns.org`:

1. Auf duckdns.org mit GitHub oder Google anmelden.
2. Einen Namen eintragen (z. B. `meineschule`) und auf **add domain** klicken.
3. Bei **current ip** die IP-Adresse deines Servers eintragen und **update ip** klicken.

Fertig, die Domain zeigt jetzt auf deinen Server. Du kannst Schritt 1 überspringen.
Bei `install.sh` gibst du dann `meineschule.duckdns.org` als Domain an.

> **Oracle Cloud (Gratis-Server):** Ubuntu und Oracle Linux gehen beide; `install.sh` und `haerten.sh` erkennen das
> System selbst (apt/ufw bzw. dnf/firewalld/dnf-automatic, fail2ban aus EPEL). Zusätzlich in der Oracle-Konsole unter
> *Networking → Virtual Cloud Networks → Security Lists* TCP 80 und 443 freigeben. Benutzer zum Einloggen:
> `ubuntu` (Ubuntu) bzw. `opc` (Oracle Linux). Die internen iptables-Regeln der Oracle-Ubuntu-Images öffnet `install.sh`
> selbst; von Hand ginge das so: `sudo iptables -I INPUT 1 -p tcp -m multiport --dports 80,443 -j ACCEPT && sudo netfilter-persistent save`
>
> **Seite lädt nicht, Browser wartet ewig („Zeitüberschreitung“)?** Dann kommt nichts beim Server an: fast immer fehlt die
> Freigabe für 80/443 in der Security List oder in iptables (siehe oben). Am Server prüfen: `curl -I http://localhost`
> (antwortet Caddy, läuft die Seite und es liegt nur an der Firewall) und `docker compose ps`.

### Schritt 1: Domain auf die Server-IP zeigen lassen

Im Verwaltungsbereich deines Domain-Anbieters (dort, wo du die Domain gekauft hast) unter
„DNS“ bzw. „DNS-Einträge“:

| Typ | Name | Wert |
|---|---|---|
| `A` | `lernen` (für `lernen.example.at`), oder `@` für die Hauptdomain | die **IPv4-Adresse** deines Servers |
| `AAAA` (nur falls dein Server IPv6 hat) | wie oben | die **IPv6-Adresse** deines Servers |

Es kann ein paar Minuten bis Stunden dauern, bis das überall bekannt ist. Prüfen (auf dem
Server oder deinem Computer):

```bash
getent hosts lernen.example.at
```

Es muss die IP deines Servers herauskommen. **Erst dann** weitermachen, sonst gibt es
kein HTTPS-Zertifikat.

### Schritt 2: Auf den Server und Projekt holen

```bash
ssh deinname@DEINE-SERVER-IP
```

```bash
git clone -b main https://github.com/PuffyBooy/Prepped.git ~/SacreLernen
```

```bash
cd ~/SacreLernen
```

> **Ist das Repository privat?** Dann braucht der Server eine Leseberechtigung. Am einfachsten
> mit einem *Deploy Key*: auf dem Server `ssh-keygen -t ed25519` (alles mit Enter bestätigen),
> dann den Inhalt von `~/.ssh/id_ed25519.pub` auf GitHub unter
> *Repository → Settings → Deploy keys → Add deploy key* eintragen (ohne Schreibrecht).
> Danach mit `git clone -b main git@github.com:PuffyBooy/Prepped.git ~/SacreLernen` klonen.

### Schritt 3: Server einrichten

```bash
sudo bash scripts/install.sh
```

Das Skript schaut zuerst, ob auf Port 80/443 schon ein Webserver läuft:

- **Ja (z. B. nginx für andere Seiten):** Es installiert nur Docker (falls nötig). Firewall,
  Ports und deine anderen Seiten bleiben unverändert. Weiter geht es dann mit Schritt 4b.
- **Nein (frischer Server):** Es macht System-Updates, installiert Docker, stellt die Firewall
  ein (nur Port 22, 80 und 443 offen) und schaltet den mitgelieferten Webserver Caddy ein.

Danach fragt es dich nach:
- der **Domain** (z. B. `lernen.example.at`, ohne `https://`)
- bei vorhandenem nginx: dem **internen Port** der App (Enter = 3010, nur auf dem Server selbst erreichbar)
- dem **Anthropic-API-Key** (darf leer bleiben, dann ist der Tutor aus)
- dem **KI-Modell** (Enter = `claude-haiku-5-5`)

Datenbank-Passwort und Login-Geheimnis werden automatisch zufällig erzeugt und in `.env`
gespeichert. Die Datei ist nur für dich lesbar und kommt **nie** ins Git.

Danach **einmal ab- und wieder anmelden** (`exit`, dann wieder `ssh …`), damit du
`docker` ohne `sudo` benutzen darfst.

### Schritt 4: Seite starten

```bash
cd ~/SacreLernen && bash scripts/deploy.sh
```

Beim ersten Mal dauert das einige Minuten. Am Ende steht „Fertig! …“.

### Schritt 4b: nginx einrichten (nur wenn schon nginx läuft)

```bash
sudo bash scripts/nginx-einrichten.sh
```

Das Skript legt eine **eigene, neue** nginx-Datei nur für deine Prepped-Domain an
(`/etc/nginx/sites-available/sacrelernen.conf`) und leitet sie an die App weiter. Deine anderen
Seiten werden nicht verändert. Meldet nginx einen Fehler, wird die neue Datei sofort wieder
deaktiviert. Zum Schluss fragt es, ob es mit **certbot** ein HTTPS-Zertifikat holen soll:
Ja, das ist empfohlen. Dafür muss die Domain schon auf deinen Server zeigen.

> **Apache statt nginx?** Dann leite die Domain selbst an `http://127.0.0.1:3010` weiter
> (Modul `proxy_http`, `ProxyPass / http://127.0.0.1:3010/`) und setze die Header
> `X-Forwarded-For` und `X-Real-IP` auf die echte Besucher-IP – überschreiben, nicht anhängen
> (`RequestHeader set X-Real-IP "%{REMOTE_ADDR}s"`), sonst kann jeder Besucher eine falsche IP mitschicken.

### Schritt 5: Deinen Admin-Account anlegen

```bash
bash scripts/create-admin.sh
```

Benutzername, E-Mail-Adresse und Passwort eingeben (das Passwort wird beim Tippen nicht angezeigt).
Das ist der letzte Schritt am Server – alles Weitere geht im Browser.

### Schritt 6: Klassen-Code festlegen

1. `https://deine-domain` öffnen und mit dem Admin-Account einloggen.
2. Oben auf **Admin** → **Personen → Einladungen & Codes** → **Allgemeiner Klassen-Code**.
3. Einen Klassen-Code festlegen (z. B. `chemie-6b-2026`) und speichern.
4. Den Code der Klasse sagen. Damit kann sich jetzt jeder unter „Registrieren“ einen Account machen.

Solange kein Code festgelegt ist, ist die Registrierung geschlossen. Wenn du den Code
änderst, bleiben bestehende Accounts gültig, nur neue Registrierungen brauchen den neuen Code.

### Schritt 7: KI-Tutor einrichten (optional)

1. Auf <https://console.anthropic.com> einen Account anlegen und Guthaben aufladen.
2. Unter **API Keys** einen Key erstellen (beginnt mit `sk-ant-`).
3. **Unbedingt** unter *Limits* ein monatliches Ausgabenlimit setzen, z. B. 5 $.
4. Im Browser: **Admin → Einstellungen → KI** → Key eintragen, Modell wählen, speichern, **KI testen**.

**Kosten grob:** Der Tutor bekommt bei jeder Frage den Text des ganzen Themas mit (bei den
Kohlenwasserstoffen etwa 14 000 Tokens). Mit Claude Haiku 5.5 kostet eine Frage dadurch etwa
0,05 bis 0,2 Cent; wenn kurz vorher schon jemand zum selben Thema gefragt hat, ist es durch das
Zwischenspeichern deutlich billiger. Selbst wenn 25 Personen jeden Tag alle 20 Fragen stellen, sind
das grob 25 Cent bis 1 $ am Tag; in Wirklichkeit fragen die meisten viel weniger. Was tatsächlich verbraucht
wurde, siehst du im Admin-Bereich (Tokens) und in der Anthropic-Konsole unter *Usage*. Das
Tageslimit pro Person stellst du im Admin-Bereich ein (Standard 20). Einzelnen Personen schaltest du
unter Admin → Personen mehr Fragen frei: „+10 heute“ gilt nur bis Mitternacht, ein eigenes Limit dauerhaft.

### Schritt 8: Tägliches Backup einrichten

Siehe [Backup und Wiederherstellen](#backup-und-wiederherstellen), da steht der cron-Job.

### Nur 1 GB RAM? Swap-Datei anlegen

Falls `deploy.sh` beim Bauen abbricht („killed“ oder „out of memory“):

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```

```bash
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

---

---

## Automatisch aktualisieren (bei jedem Push auf GitHub)

Einmalig am Server, im Ordner `~/SacreLernen`:

```bash
sudo bash scripts/auto-update-einrichten.sh
```

Danach schaut der Server **alle 2 Minuten** auf GitHub nach. Gibt es auf `main` etwas Neues (auch wenn du einen
Pull Request zusammenführst), läuft automatisch `deploy.sh`: Code holen, Datenbank sichern, neu bauen, Datenbank
migrieren, austauschen. Mit dem Bauen ist es meist nach 3 bis 6 Minuten online. Der Server holt sich den Code selbst
(mit dem Deploy-Key), GitHub braucht also **keinen** Zugang zu deinem Server.

**Nicht mehr am Server bauen:** Mit einer Zeile in der `.env` (`APP_BILD_QUELLE`) baut GitHub die App und der Server
lädt nur noch das fertige Image herunter – die Seiten ruckeln beim Update nicht mehr. Einmalige Einrichtung:
[server-image-von-github.md](server-image-von-github.md).

**Ohne Ausfall:** Vor der App sitzt die „Weiche“ (kleiner Caddy-Container, `weiche/`), die Port `APP_PORT` annimmt.
Beim Update startet die neue Version zuerst nebenher; erst wenn sie antwortet (`/api/gesund`), zeigt die Weiche auf
sie, `app` wird erneuert und die Weiche zeigt wieder auf `app`. Startet die neue Version nicht, läuft die alte weiter.
Die vorige Version bleibt als Image `sacrelernen-app:vorher` (allgemein `<installation>-app:vorher`) für den Rückweg.

**Admin → Einstellungen → Updates:**
- *Automatisch* (Standard) oder *nur auf Knopfdruck* – dann stehen dort die neuen Änderungen von GitHub und
  „Jetzt aktualisieren“.
- *Zurück zur vorigen Version* – ein Klick, die Daten bleiben (Migrationen sind immer nur Ergänzungen).
- *Testsystem* – eine abgeschottete Kopie (`scripts/testsystem.sh`, Projekt `<installation>-test`, z. B. `sacrelernen-test`) mit der jetzigen oder
  der **neuen** Version, mit entschärften Daten (Schülerinnen und Schüler ohne Namen, E-Mail und Passwort; keine
  Chats, Abgaben, Mitschriften; KI und Mail aus). Erreichbar unter `test.DEINE-DOMAIN` (DNS-Eintrag nötig); mit
  nginx einmalig `sudo bash scripts/nginx-einrichten.sh --test`, mit dem mitgelieferten Caddy von selbst. Braucht
  ca. 400 MB zusätzlichen Arbeitsspeicher, solange es läuft; „Löschen“ räumt alles davon weg.
- *Test-Zweig ansehen* – das Testsystem mit einem eigenen Zweig von GitHub (`TEST_ZWEIG` in der `.env`, sonst `test`,
  bzw. `test-sc`, wenn am Server `sacre-coeur` ausgecheckt ist). Danach **folgt** es dem Zweig: Bei jedem Lauf des
  Auto-Updates schaut `scripts/testsystem.sh nachziehen` im Hintergrund nach, ob es dort einen neuen Commit gibt, baut
  ihn (ca. 10–15 Minuten auf dem kleinen Server), lässt die Migrationen laufen und startet die App des Testsystems neu –
  die Daten bleiben. Gebaut wird nie gleichzeitig mit einem echten Update (gemeinsame Sperre; ist sie belegt, beim
  nächsten Lauf). Ein Commit, der sich nicht bauen oder starten lässt, wird nicht ständig neu versucht – erst der
  nächste auf dem Zweig. Von Hand: `bash scripts/testsystem.sh start-zweig [ZWEIG]` bzw. `… nachziehen`.

**Erst grüne Tests, dann einspielen:** Das Auto-Update spielt einen neuen Stand erst ein, wenn auf GitHub der Check
„Tests fertig“ für genau diesen Commit grün ist (öffentliche GitHub-API, kein Schlüssel nötig). Solange die Tests
laufen, wartet es; sind sie rot, bleibt die bisherige Version (Hinweis unter Admin → Updates, im Protokoll nur einmal).
Gibt es 3 Stunden nach dem Commit gar keinen Testlauf, oder ist GitHub seit 3 Stunden nicht erreichbar, wird trotzdem
eingespielt (steht im Protokoll). „Jetzt aktualisieren“ und „Zurück“ warten nicht. Abschalten:
`AUTO_UPDATE_TESTS_ABWARTEN=nein` in der `.env`.

- Was passiert ist: `journalctl -u prepped-update@sacrelernen -n 50` (live: `-f` statt `-n 50`). Der Name hinter
  dem `@` ist der der Installation (`COMPOSE_PROJECT_NAME`, sonst der Ordnername klein geschrieben); ein älterer
  Dienst `prepped-update` wird beim nächsten `sudo bash scripts/auto-update-einrichten.sh` übernommen.
- Zwei Installationen auf einem Server (Sacré Coeur und das neue Prepped): [server-zwei-installationen.md](server-zwei-installationen.md)
- Schlägt ein Update fehl (z. B. Build-Fehler), läuft die alte Version weiter. Derselbe Stand wird nicht ständig neu
  versucht, erst beim nächsten Push wieder (oder mit „Jetzt aktualisieren“). Von Hand: `bash scripts/deploy.sh`,
  zurück: `bash scripts/deploy.sh --vorher`
- Ausschalten: `sudo bash scripts/auto-update-einrichten.sh aus`
- Am Server selbst bitte nichts an den Dateien ändern (außer `.env`), sonst kann `git pull` nicht weitermachen.

## Alltag

| Was | Befehl (im Ordner `~/SacreLernen`) |
|---|---|
| Neues Thema / Änderungen online stellen | auf GitHub pushen (mit Auto-Update, siehe oben), sonst `bash scripts/deploy.sh` |
| Läuft alles? | `docker compose ps` |
| Logs der Webseite ansehen (Strg+C zum Beenden) | `docker compose logs -f app` |
| Logs von Caddy (HTTPS-Probleme) | `docker compose logs caddy` |
| Alles neu starten | `docker compose restart` |
| Alles stoppen | `docker compose down` (Daten bleiben erhalten) |
| Admin-Passwort vergessen | `bash scripts/create-admin.sh` mit deinem Benutzernamen, setzt ein neues Passwort |
| Jemand hat das Passwort vergessen | Selbst über „Passwort vergessen?“ beim Login. Sonst Admin → Personen → „Passwort-Link mailen“ (oder „Passwort erzeugen“ und persönlich weitergeben). |
| Einstellungen ändern (KI, E-Mail, Impressum …) | im Browser: Admin → Einstellungen |
| Server-Updates | `sudo apt update && sudo apt upgrade -y`, ab und zu `sudo reboot` |
| Mitschriften-Upload scheitert bei größeren Dateien („413“) | einmalig `sudo bash scripts/nginx-upload-groesse.sh` (nur bei nginx, das vor diesem Update eingerichtet wurde) |
| Inaktive Konten (24 Monate ohne Anmeldung → Vorwarn-Mail → frühestens 30 Tage nach dem Versand gelöscht) | Admin → Tester & Schalter → „Inaktive Konten löschen“ (zum Start z. B. „Nur Tester“); Notbremse in der `.env`: `INAKTIV_LOESCHEN=warnen` (nur Mails) bzw. `=aus`, dann `docker compose up -d app`. Protokoll: Bereich „konten“ |
| Hochgeladene Mitschriften | Admin-Bereich → Mitschriften (herunterladen, „verarbeitet“ abhaken). Am Server liegen sie im Docker-Volume `mitschriften` |

Die Container starten nach einem Neustart des Servers automatisch wieder.

### Fehlermeldung `password authentication failed for user "sacrelernen"`

Die Datenbank hat ein anderes Passwort als die `.env`. PostgreSQL übernimmt das Passwort nur
beim allerersten Start; wurde die `.env` danach neu erzeugt, passt es nicht mehr. Reparieren,
ohne Daten zu verlieren (setzt das Passwort aus der `.env` in der Datenbank):

```bash
PW="$(grep -E '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)" && docker compose exec -T db psql -U sacrelernen -d sacrelernen -c "ALTER USER sacrelernen PASSWORD '$PW';"
```

Danach `bash scripts/deploy.sh`. (Neuere Versionen von `install.sh` behalten das alte Passwort,
wenn sie die `.env` neu anlegen.)

---

## Backup und Wiederherstellen

**Backup jetzt machen:**

```bash
bash scripts/backup.sh
```

Das speichert die Datenbank (Accounts, Einstellungen, Statistik, Wünsche, Chats …) als Datei in
`backups/` und – je nach Einstellung – alle hochgeladenen Dateien als `backups/mitschriften-….tar.gz`.
HTML-Themen aus `inhalte/` brauchen kein Backup, die liegen ja im Git.

**Wie lange, wie oft – wenig Platz am Server:** Unter **Admin → Einstellungen → Zustand & Backup → „Aufheben“**:

- **Datenbank-Backups** bleiben so viele Tage (Standard 14). Sie sind klein.
- **Kopien der hochgeladenen Dateien** sind groß (Videos!). Standard „Automatisch“: **eine** Kopie am Server –
  und **keine**, solange die verschlüsselte Sicherung auf dem zweiten Server (unten) klappt, denn die hat schon
  alle Dateien. Wahlweise immer eine, drei oder keine.
- Vor dem Einpacken prüft `backup.sh`, ob genug Platz frei ist (1 GB bleibt als Reserve). Wenn nicht, wird zuerst
  die alte Kopie gelöscht – aber nur, wenn es dann reicht; sonst bleibt sie, und im Admin steht ein Hinweis.
- Die Seite zeigt, wie viel Platz die Backups am Server brauchen und wie viel auf der Platte frei ist.

**Automatisch jede Nacht – ohne cron:** Ist das automatische Update eingerichtet
(`sudo bash scripts/auto-update-einrichten.sh`), macht der Server jede Nacht zwischen 2 und 5 Uhr
ein Backup (`scripts/server-pflege.sh`). Ob es geklappt hat, siehst du unter **Admin → Einstellungen → Zustand & Backup**; dort
gibt es auch „Backup jetzt machen“. Ein cron-Eintrag ist dann nicht nötig.

**Alternativ täglich um 3 Uhr nachts (cron):**

1. `crontab -e` eingeben. Beim ersten Mal fragt es nach einem Editor: `1` für nano.
2. Ganz unten diese Zeile einfügen (`deinname` durch deinen Benutzernamen ersetzen):

   ```
   0 3 * * * cd /home/deinname/SacreLernen && bash scripts/backup.sh >> backups/backup.log 2>&1
   ```

3. Speichern (Strg+O, Enter, Strg+X). Prüfen mit `crontab -l`.

Ob es läuft, siehst du am nächsten Tag mit `ls -l backups/` und `cat backups/backup.log`.

**Backup auf einen zweiten Server (empfohlen):** Wenn der Server kaputtgeht, sind sonst auch die
Backups weg. Unter **Admin → Einstellungen → Zustand & Backup → „Backup auf einen zweiten Server“** trägst du einen anderen
Linux-Rechner mit SSH ein (zweiter Ubuntu-Server, Raspberry Pi zu Hause, NAS …):

1. Die Seite zeigt eine Befehlszeile mit einem Schlüssel. Am **Zielserver** einmal einloggen (als der
   Benutzer, der die Backups bekommen soll) und die Zeile einfügen. Der Schlüssel ist mit `restrict`
   eingeschränkt: nur Dateien kopieren, kein Terminal, keine Weiterleitungen.
2. Adresse, Benutzer, Port und Ordner eintragen, „Eingeschaltet“ anhaken, Speichern.
3. Nach 2–3 Minuten steht dort, ob die Verbindung klappt. Danach wird jedes neue Backup (Datenbank und
   Dateien) automatisch kopiert; am Zielserver bleiben die letzten N (einstellbar).

Am Zielserver muss nichts installiert werden (nur SSH, das hat jeder Ubuntu-Server). Den Schlüssel
erzeugt der Prepped-Server selbst (`backups/.ziel_ed25519`); der geheime Teil verlässt ihn nie. Das
Kopieren macht `scripts/backup-ziel.sh` im Hintergrund, das Protokoll steht in `backups/backup-ziel.log`.
Zurückspielen: Datei vom Zielserver zurück nach `backups/` kopieren und `restore.sh` (unten) ausführen.

**Verschlüsselt, nur Änderungen (restic):** Ist der zweite Server eingerichtet, sichert der Server
zusätzlich stündlich alle hochgeladenen Dateien, das Änderungs-Archiv der Datenbank und die neueste
Grundsicherung verschlüsselt dorthin (Ordner `…/verschluesselt`, Schalter im selben Formular, standardmäßig an).
Übertragen wird nur, was neu ist; einmal am Tag werden alte Stände ausgedünnt (48 Stunden stündlich, 14 Tage
täglich, 8 Wochen wöchentlich) und die Ablage geprüft. restic läuft in einem Container – am Server und am
Zielserver muss nichts installiert werden. **Das Passwort** (`backups/.restic-passwort`) zeigt das Admin-Panel
unter „Passwort anzeigen“ – aufschreiben und getrennt vom Server aufheben, ohne es ist die Sicherung nicht lesbar.
Zurückholen auf einem beliebigen Rechner mit restic:

```bash
restic -r sftp:BENUTZER@ZIELSERVER:prepped-backups/verschluesselt restore latest --target ./zurueck
```

**Lückenlose Sicherung (auf die Minute):** Die Datenbank legt alle paar Minuten ihre Änderungen im Volume
`wal-archiv` ab (eingestellt in `docker-compose.yml`), dazu macht der Server jede Nacht eine Grundsicherung
(`backups/grund-….tar.gz`, 8 Tage). Damit lässt sich jeder Zeitpunkt der letzten 8 Tage wiederherstellen:
**Admin → Einstellungen → Zustand & Backup → Auf einen Zeitpunkt zurücksetzen** (Datum, Uhrzeit, „ZURÜCK“ eintippen).
Der jetzige Stand wird vorher gesichert (`backups/vor-zurueck-….tar.gz`, 30 Tage). Jede Nacht spielt der Server die
neueste Grundsicherung samt Archiv testweise in einen Wegwerf-Container ein und prüft sie – das Ergebnis steht
unter „Wiederherstellungstest“. Von Hand:

```bash
bash scripts/sicherung.sh status
```

```bash
bash scripts/sicherung.sh zurueck "2026-11-23 14:31:00+01"
```

Nach dem Update auf diese Version startet `deploy.sh` die Datenbank einmal mit den neuen Einstellungen neu
(wenige Sekunden). Die erste Grundsicherung entsteht dann beim nächsten Lauf der Server-Pflege.

**Backup herunterladen:** Unter **Admin → Einstellungen → Zustand & Backup → Herunterladen** legt der Server eine frische
Datenbank-Sicherung zum Herunterladen bereit (nach 24 Stunden wird sie dort wieder gelöscht).
Von Hand geht es auch – auf deinem Computer:
`scp deinname@DEINE-SERVER-IP:SacreLernen/backups/DATEINAME.dump .`

**Wiederherstellen:**

```bash
bash scripts/restore.sh backups/sacrelernen-2026-11-05_030000.dump
```

Ohne Dateiname zeigt das Skript alle vorhandenen Backups an. Vor dem Einspielen macht es zur
Sicherheit noch ein Backup vom jetzigen Stand. Gibt es eine Mitschriften-Sicherung mit demselben
Zeitstempel, wird die gleich mit eingespielt.

## Überwachung von außen

Fällt der ganze Server aus, kann Prepped selbst keine Alarm-Mail mehr schicken. Darum zusätzlich einen kostenlosen
Prüfdienst einrichten (z. B. UptimeRobot oder Better Stack):

1. **Seite erreichbar:** einen HTTP-Monitor auf `https://<domain>/api/gesund` (antwortet „ok“, solange App und Datenbank
   laufen; verrät sonst nichts). Für eine zweite Installation (z. B. Sacré Coeur) einen zweiten Monitor.
2. **Zeitplan läuft (Heartbeat):** beim Dienst einen „Heartbeat“ bzw. „Cron-Monitor“ mit 5 Minuten Takt anlegen und die
   Adresse, die der Dienst dafür gibt, unter **Admin → Server → Überwachung → Von außen prüfen** eintragen. Prepped
   meldet sich dann alle 5 Minuten aus dem Zeitplan (im Worker). Bleibt das aus – Server aus, Datenbank weg, Worker
   hängt –, schickt der Dienst eine Nachricht. Nur https-Adressen; leer = aus (`lib/herzschlag.ts`).

## Fehler-Sammler (Sentry oder GlitchTip)

Unerwartete Fehler aus Server und Browser gehen zusätzlich an einen Sentry-kompatiblen Dienst, wenn unter
**Admin → Server → Überwachung → Fehler-Sammler** ein DSN eingetragen ist (oder `SENTRY_DSN` in der `.env`, hat Vorrang;
`SENTRY_DSN=aus` schaltet alles ab). Verwendet wird das offizielle SDK `@sentry/nextjs` (`lib/fehler-sammler.ts`,
`lib/sentry-server.ts`, `lib/sentry-browser.ts`, gestartet in `instrumentation.ts` bzw. `instrumentation-client.ts`).
Im Browser wird es nur nachgeladen, wenn ein DSN da ist, und meldet über den eigenen Tunnel `/api/fehler`; der Server
säubert und schickt weiter (`lib/sentry-saeubern.ts`). Geschickt werden Fehler mit Stacktrace, Pfad als Route (ohne
Abfrage-Teil), Browser und Fehler-Nr. Im **Browser** gehen Sitzungen (Release Health), Ladezeiten (Leistungsdaten für
einen Teil der Aufrufe) und maskierte Session-Replays **nur mit Einwilligung „Statistik“** raus; ohne Einwilligung nur
Fehlerberichte ohne Sitzung (`lib/sentry-browser.ts`). Leistungsdaten vom Server (Antwortzeiten) laufen immer. Keine Namen, E-Mail-Adressen, IPs oder Eingaben; Personen nur als
undurchsichtige Kennung. Source Maps und Release lädt der Build nur hoch, wenn `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` und
`SENTRY_PROJECT` gesetzt sind (`.env.example`, `next.config.ts`).

Einrichten: bei Sentry ein Projekt (Plattform „Node.js“, Datenstandort EU) bzw. bei GlitchTip anlegen, den DSN aus den
Projekt-Einstellungen kopieren und im Admin eintragen. „Übernehmen und Testfehler schicken“ prüft die Verbindung.

**EU-Region:** Die Datenschutzerklärung sagt „Speicherort in der EU“. Bei Sentry heißt das: Organisation mit
Datenstandort **EU (Frankfurt)** – der DSN endet dann auf `ingest.de.sentry.io` (Stand 13.12.2026 auf prepped.at so
eingetragen). Zeigt der DSN auf einen anderen `sentry.io`-Host (z. B. `ingest.us.sentry.io` oder ohne Region), schreibt
der Server einmal eine Warnung ins Log (`dsnInEu` in `lib/fehler-sammler.ts`). Den Datenstandort kann man bei Sentry
nachträglich nicht ändern – dann eine neue Organisation in der EU-Region anlegen. Die Verfügbarkeits-Überwachung
(Uptime-Monitor) läuft ebenfalls bei Sentry und ruft nur die Prüfadresse auf, ohne Personendaten.
