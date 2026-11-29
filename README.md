# Prepped

> Das Projekt hieß früher „SacreLernen“ und danach „Prepped“. Repository, Ordner (`~/SacreLernen`), Datenbank
> und Container heißen technisch weiterhin so; nur der sichtbare Name der Seite ist „Prepped“.
>
> **Öffentliche Startseite:** Ohne Login zeigt `/` eine Startseite (was Prepped ist, Funktionen, Datenschutz, Fragen) mit
> dem Formular „Als Schule anfragen“; Anfragen landen unter *Admin → Postfach → Anfragen* und werden nach 12 Monaten gelöscht.
>
> **Datenschutz & Sicherheit:** Datenschutzerklärung (`/datenschutz`) und Impressum (`/impressum`) mit Angaben aus
> *Admin → Einstellungen → Impressum & Datenschutz* (je nach Betreiber: Privatperson, Verein mit ZVR-Zahl, Unternehmen mit
> Firmenbuch/UID, Schule mit Schulkennzahl und Schulerhalter; Blattlinie, Datenschutzbeauftragte:r), Einwilligung vor der
> ersten KI-Frage (Übermittlung an Anthropic, USA; neu gefragt nur, wenn sich bei der KI etwas ändert),
> „Meine Daten herunterladen“ und „Konto löschen“ unter *Mein Konto*, einstellbare Löschfrist für Chats, Statistik nach
> 30 Tagen ohne Personenbezug, keine externen Schriften/CDNs, strenge Sicherheits-Header (CSP). Server: `scripts/haerten.sh`
> (automatische Sicherheitsupdates, fail2ban), Backups vom Heimserver abholen: `scripts/backup-abholen.sh`.
>
> **Klassen und Abgaben:** Der Admin macht Personen unter *Admin → Personen* zur **Lehrkraft**. Lehrkräfte legen unter
> *Klasse ▾ → Unterricht* Klassen an (jede hat einen eigenen Klassen-Code), legen Schüler-Accounts an oder lassen sie mit dem
> Code selbst beitreten, und erstellen **Aufgabenblätter** („2.16a-d 2.18 3.1-3.4“, mit Frist und 80-%-Regel wie in
> Abgabemathe). Schüler haken unter *Abgaben* ab, was sie gerechnet haben, und stellen Fragen zu einzelnen Beispielen. Die
> Lehrkraft sieht pro Blatt, wer was hat, die Fragen gesammelt (meistgefragte zuerst) und kann alles als CSV exportieren.
>
> **Aussehen:** Design „Prepped 1 · Checkliste“: Schwarz auf hellem Grau, Limettengrün als Markierung,
> Schriften Inter Tight und Inter. Die Startseite zeigt die nächste Prüfung als Checkliste zum Abhaken
> (gespeichert nur im Browser). Die Inhaltsseiten bekommen die Farben automatisch über
> `public/prepped-inhalt.css`, die die Inhalts-Route an jede HTML-Seite anhängt.

Eine selbst gehostete Lernseite für unsere Klasse. Aufbau: **Fach → Thema → Bereiche** wie
„Kompletter Stoff“, „Lernkarten“ oder „Übungen“. Jeder Bereich ist eine fertige, interaktive
HTML-Seite. Dazu gibt es einen KI-Tutor, der bei Fragen zum Thema hilft.

- **Navigation oben:** „Prüfungen“ (die nächsten Schularbeiten, Tests, Stundenwiederholungen …),
  „Fächer“ (mit allen Themen, nach Datum sortiert) und eine **Suche** über alle Inhalte.
  Am Handy gibt es unten eine Leiste (siehe unten), die Suche steckt hinter der Lupe.
- **Prüfungen** legt der Admin unter Admin → Prüfungen an und hakt die Themen an, die drankommen
  (oder per Datei `inhalte/<fach>/pruefungen.json`, siehe [NEUES-THEMA.md](NEUES-THEMA.md)).
  Optional **nur für bestimmte Klassen**: Dann sehen sie nur Schüler dieser Klassen (auch ohne das Fach), und nur die
  bekommen die Erinnerungs-Mails. Nichts angehakt = für alle mit dem Fach.
- **Probetest:** ein Bereich `probetest` im Thema (z. B. bei den Kohlenwasserstoffen), wie eine
  kleine Schularbeit mit Zeitlimit, Punkten, ungefährer Note und Lösungen. Läuft nur im Browser.
- **Klasse ▾** (oben in der Leiste):
  - **Wünsche:** Die Klasse schreibt rein, welcher Stoff noch fehlt, und drückt „Ich auch“.
  - **Fragen für den Lehrer:** sammeln, was man nicht versteht (auch direkt aus dem Tutor-Chat),
    und in der nächsten Stunde mit „Herzeigen“ groß anzeigen. Danach als „geklärt“ abhaken.
  - **Mitschrift hochladen:** Fotos, PDF, Word oder GoodNotes. Nur der Admin sieht sie
    (Admin → Postfach → Mitschriften), lädt sie herunter und baut daraus neue Seiten.
- **KI-Tutor:** Gespräche werden gespeichert (nur für dich, Konto-Menü → „Meine Tutor-Chats“),
  man kann ein **Foto vom Heft** mitschicken, sich **Übungsfragen** stellen lassen und im
  Probetest bei falschen Antworten „**Erklär mir den Fehler**“ drücken.
- **Latein: Übersetzungs-Trainer:** Jedes Wort lässt sich antippen und zeigt Grundform, Bedeutung,
  Form und Satzglied. Dazu kommen die Einrückmethode, farbige Satzglieder, die eigene Übersetzung,
  Tipps, Musterübersetzung, „Tutor: prüf meine Übersetzung“ und ein Satzglied-Quiz. Die Vokabeln
  der Texte stehen im Karteikasten. Neue Texte: siehe NEUES-THEMA.md.
- **Mathematik:** Stoff, Lernkarten, Übungen mit Zufallsaufgaben (Eingabe von Termen, Lösungsweg
  Schritt für Schritt) und Probetest; Formeln werden mit KaTeX gesetzt (selbst ausgeliefert, kein CDN).
- **Latein: Übungen zur Schularbeit:** Arbeitsblätter mit Lösungen, Syntax-Training (HS/GS/sK),
  Verbformen und Partizipien zum Ausfüllen mit Prüfen-Knopf und ein Probetest im Schularbeits-Stil.
- **Formelsammlung** pro Fach (oben im Fach als Knopf 📐), **Lernkarten mit Karteikasten**
  (falsche Karten kommen öfter dran) und ein **Merkzettel ⭐** für Themen und Bereiche.

- Ohne Login sieht man nur **Login** und **Registrierung**.
- Registrieren geht nur mit dem **Klassen-Code**, den der Admin festlegt, oder mit dem Code einer Klasse
  (dann ist man gleich in dieser Klasse).
- **Neue Themen** = Ordner in `inhalte/` anlegen, committen, `deploy.sh` → [NEUES-THEMA.md](NEUES-THEMA.md)

---

## Inhalt

1. [Was wo liegt](#was-wo-liegt)
2. [Vom leeren Server zur laufenden Seite](#vom-leeren-server-zur-laufenden-seite)
3. [Alltag: Updates, Logs, Passwort vergessen](#alltag)
4. [Backup und Wiederherstellen](#backup-und-wiederherstellen)
5. [Lokal entwickeln](#lokal-entwickeln)
6. [Klick-Demo auf GitHub Pages](#klick-demo-auf-github-pages)
7. [Warum es so gebaut ist (kurz erklärt)](#warum-es-so-gebaut-ist)
8. [Datenschutz und Sicherheit](#datenschutz-und-sicherheit)

---

## Was wo liegt

```
SacreLernen/
├── inhalte/              ← DIE LERNINHALTE: ein Ordner pro Fach, darin ein Ordner pro Thema
├── vorlagen/             ← Original-Vorlagen für neue Themen-Seiten (Design-Beispiel)
├── demo/                 ← Klick-Demo für GitHub Pages (Nachbau zum Anschauen, ohne Server)
├── app/                  ← die Seiten der Webseite (Next.js)
│   ├── login/ registrieren/ konto/
│   ├── [fach]/           ← ein Fach: nächste Prüfungen + alle Themen (nach Datum)
│   ├── pruefungen/       ← alle Prüfungen und die Seite einer Prüfung („Das kommt dran“)
│   ├── suche/            ← Suche über Fächer, Themen, Prüfungen und Seitentexte
│   ├── wuensche/         ← Wunsch-Box: Stoff wünschen, „Ich auch“, erledigte Wünsche
│   ├── fragen/           ← Fragen für den Lehrer (mit großer „Herzeigen“-Ansicht)
│   ├── mitschriften/     ← Mitschriften hochladen (nur der Admin sieht sie)
│   ├── chats/            ← Meine Tutor-Chats (gespeicherte Gespräche, nur die eigenen)
│   ├── merkzettel/       ← Merkzettel (liegt nur im Browser)
│   ├── [fach]/[thema]/   ← Bereiche eines Themas als Kacheln
│   ├── [fach]/[thema]/[bereich]/ ← die Seite eines Bereichs mit Kopfzeile und Tutor
│   ├── admin/            ← Admin-Bereich: Fächer, Klassen, Kurse, Personen … (lib/admin-menue.ts)
│   └── api/              ← Server-Routen: Login, Themen-Dateien, KI-Tutor, Mitschriften (Upload/Download)
├── components/           ← Bausteine: Kopfzeile, Tutor-Chat, Hell/Dunkel-Knopf …
├── lib/                  ← Logik: Datenbank, Login, Inhalte einlesen, Tutor
├── drizzle/              ← Datenbank-Migrationen (werden beim Deploy ausgeführt)
├── scripts/              ← install.sh, deploy.sh, create-admin.sh, backup.sh, restore.sh
├── docker-compose.yml    ← App + PostgreSQL + Caddy (HTTPS)
├── Caddyfile             ← Webserver-Einstellungen
├── .env.example          ← Vorlage für die Einstellungen (mit Erklärungen)
└── NEUES-THEMA.md        ← Anleitung: neues Thema hinzufügen
```

### Datenbank-Tabellen

| Tabelle | Inhalt |
|---|---|
| `user`, `session`, `account` | Accounts (mit Vor- und Nachname und fester Nummer #1001 …), Logins (Session-Cookies), Passwort-Hashes. Verwaltet von der Login-Bibliothek. |
| `rate_limit`, `login_fehlversuch` | Zähler für das Login-Limit (gegen Passwort-Raten) |
| `einstellung` | Klassen-Code und Tutor-Tageslimit |
| `tutor_freischaltung` | Mehr Tutor-Fragen für einzelne Personen: eigenes Tageslimit und Extra-Fragen für heute |
| `thema_sichtbarkeit` | Dein Admin-Schalter „sichtbar/unsichtbar“ pro Thema |
| `pruefung` | Im Admin angelegte Prüfungen: Fach, Art, Titel, Datum, Themen, Notiz |
| `pruefung_klasse` | Für welche Klassen eine Prüfung gilt (keine Zeile = für alle) |
| `wunsch`, `wunsch_stimme` | Stoff-Wünsche (Text, wofür, von wem, Status, Antwort des Admins) und die „Ich auch“-Stimmen |
| `seitenaufruf` | Wer hat wann welches Thema geöffnet (Statistik) |
| `besuch` | Besucherstatistik – nur mit Einwilligung im Cookie-Banner, ohne IP, 14 Monate |
| `tutor_frage` | Eine Zeile pro KI-Frage: wer, wann, welches Thema, wie viele Tokens (für Limit und Statistik), ohne Text. |
| `tutor_chat`, `tutor_nachricht` | Gespeicherte Tutor-Gespräche. **Nur die Person selbst sieht sie** (nicht im Admin-Bereich), löschbar, nach 6 Monaten automatisch gelöscht. Fotos werden nie gespeichert. |
| `klasse`, `klassen_mitglied` | Klassen (Name, Schuljahr, Code) und wer darin Schüler bzw. Lehrkraft ist |
| `aufgabenblatt` | Aufgabenblätter einer Klasse: Titel, Eingabe, erkannte Beispiele, freiwillige Bonus-Stufen (`bonus`: Belohnung + Beispiele), Frist, was nach der Frist gilt, Schwelle in % |
| `abgabe`, `abgabe_frage`, `abgabe_kommentar` | Abgehakte Beispiele (mit „verspätet“), Fragen zu einzelnen Beispielen und Kommentare zum Blatt |
| `protokoll` | Protokoll für den Admin (was, wer, wann, gekürzte IP), 1 Jahr |
| `mail_ausgang` | Warteschlange der E-Mails (mit Versuchen und Fehler), verschickte nach 30 Tagen gelöscht |
| `kurs`, `kurs_klasse`, `kurs_lehrkraft`, `kurs_thema` | Kurse, ihre Klassen und Lehrkräfte, zugewiesener Stoff |
| `thema_info` | Wem ein Thema gehört, ob es alle sehen dürfen |
| `abgabe_datei` | Hochgeladene Fotos/PDFs zu Aufgabenblättern (Dateien im Upload-Ordner) |
| `einladung` | Einladungen: Link-Token und Zugangscode, Rolle, Klasse, E-Mail (falls verschickt), Gültigkeit, Nutzungen |
| `demo_welt` | Demo zum Ausprobieren: eine Zeile pro laufender Demo (Lehrkraft, Schüler:in, Ablaufzeit). Demo-Nutzer, -Klassen und -Kurse tragen die Nummer in `demo_welt`; nach 2 Stunden wird alles gelöscht. |
| `lehrer_frage` | „Fragen für den Lehrer“: Text, Fach/Thema, offen/geklärt, von wem (nur Admin sieht Namen) |
| `mitschrift` | Hochgeladene Mitschriften (Einreichungen): Dateiname, Größe, Kurs, Fach/Thema, Notiz, von wem, Status, Rückmeldung der Lehrkraft. Die Dateien selbst liegen im Docker-Volume `mitschriften`. |
| `fach_info`, `stoff_thema` | Im Browser angelegte Fächer und Themen (Baukasten) |
| `stoff_seite`, `stoff_seite_version` | Lernseiten aus Bausteinen (JSON) und ihre früheren Fassungen (die letzten 30) |
| `material` | Material der Lehrkräfte: Dateien, Videos, YouTube/Vimeo-Links, ausgelesener Text für die KI (Dateien unter `uploads/material`) |
| `erinnerung_versand` | Welche Erinnerungs-Mail an wen ging (damit keine doppelt kommt), 60 Tage |
| `mail_abmeldung` | Erinnerungen, die jemand unter „Mein Konto“ abbestellt hat |
| `ki_auftrag`, `ki_nutzung` | KI-Seitenbau: Aufträge (30 Tage) und Kosten pro Anfrage (für das Monatsbudget, 13 Monate) |
| `uebungsset`, `uebungs_versuch` | Eigene Übungssets der Schüler:innen (Themen, Übungsarten, Aufgaben als Bausteine) und Ergebnisse im Prüfungsmodus. Nur die Person selbst (Row Level Security). |
| `fehlerheft` | Falsch beantwortete Aufgaben (aus Sets und Lernseiten) mit der eigenen Antwort, zum gezielten Wiederholen. Nur die Person selbst. |
| `podcast` | Ein Podcast pro Thema: Skript mit Zeitmarken, MP3 unter `uploads/podcasts`, Status, wer ihn erstellt hat |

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
`sacrelernen.duckdns.org`:

1. Auf duckdns.org mit GitHub oder Google anmelden.
2. Einen Namen eintragen (z. B. `sacrelernen`) und auf **add domain** klicken.
3. Bei **current ip** die IP-Adresse deines Servers eintragen und **update ip** klicken.

Fertig, die Domain zeigt jetzt auf deinen Server. Du kannst Schritt 1 überspringen.
Bei `install.sh` gibst du dann `sacrelernen.duckdns.org` als Domain an.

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
git clone -b main https://github.com/PuffyBooy/SacreLernen.git ~/SacreLernen
```

```bash
cd ~/SacreLernen
```

> **Ist das Repository privat?** Dann braucht der Server eine Leseberechtigung. Am einfachsten
> mit einem *Deploy Key*: auf dem Server `ssh-keygen -t ed25519` (alles mit Enter bestätigen),
> dann den Inhalt von `~/.ssh/id_ed25519.pub` auf GitHub unter
> *Repository → Settings → Deploy keys → Add deploy key* eintragen (ohne Schreibrecht).
> Danach mit `git clone -b main git@github.com:PuffyBooy/SacreLernen.git ~/SacreLernen` klonen.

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
> (Modul `proxy_http`, `ProxyPass / http://127.0.0.1:3010/`) und setze den Header
> `X-Forwarded-For` auf die echte Besucher-IP.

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

## Alles im Admin-Panel

Nach der Installation brauchst du den Server nicht mehr. Der Admin-Bereich hat links ein Menü:

| Menüpunkt | Was dort ist |
|---|---|
| **Übersicht** | Zahlen (Fächer, Klassen, Kurse, Personen, je mit „+ neu“) und was zu tun ist |
| **Fächer** | alle Fächer; pro Fach eine Seite mit den Tabs **Stoff** (nach Klasse 8 → 1, Klasse direkt umstellen, sichtbar/versteckt), **Kurse**, **Prüfungen**. Dazu „Stoff hochladen“ und „Alle Themen“ |
| **Klassen** | alle Klassen mit Stufe; pro Klasse eine Seite: Kurse, Lehrkräfte, Schüler, Einladen, Code, Schuljahr |
| **Kurse** | alle Kurse nach Fach; die Kursseite ist dieselbe wie bei der Lehrkraft, nur im Admin |
| **Personen** | alle Accounts · Einladungen & Codes (auch der allgemeine Klassen-Code) |
| **Prüfungen** | alle Prüfungen der Schule |
| **Postfach** | Anfragen von Schulen · Vorschläge freigeben · Mitschriften · Wünsche |
| **Einstellungen** (unten) | E-Mail · KI · Zustand & Backup · Impressum & Datenschutz · Nutzung · Protokoll |

Oben rechts ist immer **„+ Neu“**: Fach, Thema, Klasse und Kurs legst du in einem kleinen Fenster an und landest gleich
auf der neuen Seite. Stoff hochladen, Person einladen und Prüfung führen auf ihre Seite. Kurse und Klassen kannst du
auch ohne Lehrkraft anlegen und die Lehrkraft später dazugeben.

- **E-Mail**: Zugang zu deinem Postfach (SMTP), Test-Mail, wer welche Benachrichtigungen bekommt, Liste der letzten Mails.
  Anleitung: **[docs/email.md](docs/email.md)**.
- **KI**: API-Key, Modelle, Antwortlänge, Denk-Aufwand, „KI testen“, Tageslimit, Löschfrist der Chats, Budget.

Passwörter und Keys liegen verschlüsselt in der Datenbank. **Admin → Protokoll** zeigt, was passiert ist
(Anmeldungen, neue Accounts, Einladungen, Rollen, Passwörter, Einstellungen, E-Mail-Fehler; 1 Jahr aufgehoben).

**Accounts:** Jeder Account hat eine E-Mail-Adresse (Willkommens-Mail mit Bestätigungslink, „Passwort vergessen?“
beim Login, Mail bei Passwort- und Adressänderung). Anmelden mit Benutzername oder E-Mail. Ältere Accounts ohne
Adresse werden beim nächsten Login gebeten, eine nachzutragen. Lehrkräfte legen Schüler mit E-Mail an; die bekommen
einen Link zum Passwort-Festlegen.

Der ganze Umbau-Plan: [docs/umbau-plan.md](docs/umbau-plan.md).

## Stufen, Kurse und Stoff

- **Allgemeiner Stoff** gehört niemandem und hat eine **Schulstufe** (*Admin → Fächer → Fach → Stoff*). Jede Klasse hat
  eine Stufe von 1 bis 8 wie am Gymnasium (aus dem Namen: 3b → 3. Klasse, änderbar unter *Admin → Klassen*). Schüler sehen den allgemeinen Stoff
  ihrer Stufe und – unter „Wiederholen“ – den der Stufen davor, **auch ohne Kurs**. Stoff ohne Stufe sieht jeder.
- **Kurs** = Fach × Klasse(n) × Lehrkraft, z. B. „Mathematik 8a“. Nur nötig, wenn eine Lehrkraft Abgaben, Prüfungen
  oder eigenen Stoff will. Auf der Kursseite hakt sie an, **was gerade dran ist** (steht bei den Schülern oben unter
  „Im Unterricht“), optional mit Prüfung („für 1. Schularbeit“), oder übernimmt es aus einem anderen Kurs
  („Wie Mathe 8b“) – so können zwei Klassen den gleichen Stoff haben, aber unterschiedlich weit sein.
- **Stoff einer Lehrkraft** sehen nur die Kurse, denen sie ihn zuweist (oder alle, wenn du „für alle“ anhakst).
- **Vorschläge:** Lehrkräfte ändern allgemeinen Stoff nicht direkt. Auf der Lernseite „Änderung vorschlagen“ öffnet den
  Editor; „Als Vorschlag schicken“ geht an *Admin → Postfach → Vorschläge* (Vergleich alt/neu, übernehmen oder ablehnen).
- **Stoff hochladen** (*Admin → Fächer → Stoff hochladen*): Fotos/PDFs hochladen, Fach, Stufe und optional „wofür“ (Prüfung)
  wählen, „Mach daraus Stoff“. Die KI ordnet das Material in Themen (bestehende oder neue) und baut, was passt:
  Zusammenfassung, Übungen, Lernkarten, Probetest. Du siehst alles zuerst als Entwurf; „Übernehmen“ macht es für die
  Stufe sichtbar und hängt es an die Prüfung, „Verwerfen“ löscht es wieder.
- Pro Kurs: **Abgaben** (Aufgabenblätter, optional mit Foto-/PDF-Abgabe), **Prüfungen**, Schülerliste, Einladen.
- **Freiwillige Bonus-Beispiele:** Beim Aufgabenblatt unter „Bonus-Beispiele“ bis zu drei Stufen anlegen, je mit einer
  Belohnung (z. B. „Plus“, „Doppel-Plus“) und eigenen Beispielen. Sie zählen nicht zur Schwelle. Wer alle Beispiele
  einer Stufe abhakt, hat die Belohnung verdient. In der Tabelle des Blatts sind Bonus-Spalten und die Spalte „Bonus“
  gold markiert, in der Kursübersicht stehen „+“ bzw. „++“ neben dem Stand, und die CSV hat eine eigene Spalte dafür.
  Schüler:innen sehen die Bonus-Beispiele als goldene Kästen unter den Pflicht-Beispielen. Jedes Beispiel darf nur einmal
  vorkommen, also entweder als Pflicht oder in genau einer Stufe.
- **Aufgabenblatt in Teams-Aufgaben:** Auf der Seite des Blatts „Als Teams-Aufgabe anlegen“ – öffnet den Teilen-Dialog von
  Microsoft Teams mit Link, Titel und Anleitung; dort „Aufgabe erstellen“ wählen. Oder den Link selbst in Teams anhängen
  (*Aufgaben → Erstellen → Aufgabe → Anfügen → Link*). Wer nicht angemeldet ist, landet nach dem Login direkt auf dem Blatt
  (das gilt jetzt für alle Seiten: `/login?weiter=…`, nur eigene Adressen).
  Hat ein Kurs mehrere Klassen (z. B. Latein 8a/8b), kann eine Prüfung auf einzelne davon beschränkt werden; der
  Schularbeitsplan-Import macht das automatisch mit der Klasse aus dem Plan.
- **Neues Schuljahr:** auf der Seite der Klasse (8a → 9a, alte Blätter archivieren) – die Stufe geht mit.

## Baukasten: Stoff im Browser bauen

*Unterricht → Mein Stoff* (`/unterricht/stoff`):

- **Themen anlegen** (auch neue Fächer), optional gleich einem Kurs zuweisen. Schüler sehen ein Thema erst, wenn es einem
  ihrer Kurse zugewiesen und die Seite freigegeben ist.
- **Material hochladen:** PDF, Fotos, Word, PowerPoint, GoodNotes, Text (Grenze pro Rolle: Schüler Standard 50 MB, Lehrkräfte 200 MB, einstellbar 5–500 MB; der Admin immer bis 500 MB),
  Videos (Standard bis 500 MB, einstellbar 50–2000 MB) – beides unter *Admin → Einstellungen → Material & Videos* und YouTube/Vimeo-Links. Uploads werden
  direkt auf die Platte gestreamt (nicht im Speicher gepuffert); Node.js lässt einer Anfrage dafür bis zu 3 Stunden Zeit
  (`instrumentation-node.ts`, statt der üblichen 5 Minuten). Zu große Dateien bekommen eine klare Meldung mit der Grenze. Mit Häkchen fürs Urheberrecht (§ 42g UrhG). Schüler bekommen eine Datei nur, wenn sie auf einer
  freigegebenen Seite vorkommt.
- **Seiten aus Bausteinen:** Überschrift, Text (Markdown + Formeln), Kasten (Merke/Beispiel/Tipp/Achtung), Lernkarten,
  Quiz, Übungsaufgaben mit Lösung, Bild, Video, Datei. Editor mit Vorschau, Unterordner, Reihenfolge, frühere Fassungen.
- **Mit KI:** „Seite bauen lassen“ aus dem Material (Stoff, Lernkarten, Übungen, Probetest oder eigener Auftrag) und
  „Mit KI ändern“ (Vorschlag ansehen, dann übernehmen). Modell und **Monatsbudget pro Lehrkraft** unter
  *Admin → Einstellungen → KI*. Die KI liest PDF und Fotos direkt, Word/PowerPoint als Text.
- **Einreichungen:** Schüler laden unter *Mitschrift hochladen* Dateien für einen Kurs hoch; die Lehrkraft nimmt sie unter
  *Unterricht → Einreichungen* an (→ Material) oder lehnt sie ab, beide Seiten bekommen eine Mail.
- Seiten aus dem Ordner `inhalte/` (siehe [NEUES-THEMA.md](NEUES-THEMA.md)) funktionieren weiter; zu solchen Themen kann
  man im Baukasten zusätzliche Seiten bauen.
- **Videos transkribieren** (ElevenLabs Speech-to-Text, Key aus *Admin → KI → Podcasts*): Beim Hochladen eines Videos
  löst ffmpeg die Tonspur heraus (Mono, 16 kHz, Opus 24 kbit/s – eine Stunde ≈ 11 MB) und schickt nur sie an ElevenLabs.
  Das Transkript wird in Abschnitten von 20–60 Sekunden mit Zeitmarke gespeichert („[12:34] …“). Die Materialliste zeigt
  den Stand („Transkript wird erstellt …“, „📝 Transkript fertig“, Fehler mit „Nochmal versuchen“); das Transkript lässt
  sich ansehen, korrigieren und neu erstellen. Bei YouTube/Vimeo-Links kann man es von Hand einfügen. Ein/aus, Sprache
  (Standard Deutsch), Modell und Preis pro Stunde stehen unter *Material & Videos*; die Kosten (Zweck `transkript`)
  zählen zum KI-Budget der Lehrkraft und stehen unter *Admin → KI*. Code: `lib/transkript.ts`.
- **Mediathek** (`/unterricht/material`, Code: `lib/mediathek.ts`, `lib/verkleinern.ts`): alles Material mit Suche,
  Filtern (Art, Fach, ohne Thema, auf keiner Seite verwendet) und Sortierung; Platz gesamt, pro Fach und (Admin) pro Person.
  - **Verkleinern:** Videos werden nach dem Hochladen als Job (`verkleinern`, 10 Minuten später, niedrige Priorität,
    `nice` + 2 Threads) mit ffmpeg zu MP4 (H.264/AAC, 720p oder 1080p, `+faststart`), Fotos (JPG/PNG/WebP) mit sharp auf
    höchstens 2400 Pixel, richtig gedreht und ohne EXIF/GPS, PDFs mit Ghostscript (`pdfwrite`, `-dSAFER`): Seiten, Text und
    Schriften bleiben, nur Bilder über 200 dpi (eingescannte Mitschriften) werden auf 200 dpi gebracht; hat das Ergebnis
    nicht gleich viele Seiten, bleibt das Original. Ersetzt wird nur, wenn es mindestens 10 % kleiner ist (oder
    das Format wechselt, z. B. .mov → .mp4). Einstellungen und „Ältere Dateien jetzt verkleinern“: *Admin → Material & Videos*.
  - **PDF online stellen:** „🌐 Als PDF online stellen“ in der Materialliste legt im Thema des PDFs eine sichtbare Seite an,
    die das PDF unverändert zeigt (Baustein „Datei / PDF“ mit „direkt auf der Seite zeigen“: PDF-Betrachter des Browsers
    im Rahmen, auf dem Handy stattdessen „PDF öffnen“, dazu „Herunterladen“). PDFs bekommen darum statt der
    `sandbox`-Regel nur `frame-ancestors 'self'` – sonst verweigern Chrome und Firefox ihren Betrachter.
  - **Gleiche Dateien:** Jede Datei hat einen Fingerabdruck (SHA-256 des Originals). Eine schon vorhandene Datei wird beim
    Hochladen wiederverwendet (samt Transkript, Aufbereitung, verkleinerter Fassung); „In weiteres Thema übernehmen“ legt
    nur einen Eintrag an. Mehrere Einträge teilen sich dann eine Datei – gelöscht wird sie erst mit dem letzten.
    Ältere Dateien bekommen ihren Fingerabdruck stündlich nachgerechnet; „Doppelte Dateien“ legt Kopien zusammen.
  - Die Auslieferung (`/api/material/[id]`) liest aus einer geöffneten Datei und schickt ein ETag; mit `If-Range` gibt es
    nach dem Ersetzen die ganze neue Datei statt eines Stücks der alten.
- **Große PDFs** (über 20 MB oder 100 Seiten – zu viel für eine KI-Anfrage): Sie werden beim Hochladen einmal mit
  qpdf in Teile zerlegt (höchstens 25 Seiten bzw. 15 MB; eigener Prozess, das PDF kommt nie ganz in den Speicher von
  Node), die KI schreibt jeden Teil ab (Text, Formeln in LaTeX, Abbildungen beschrieben). Beim Seitenbau bekommt sie
  diesen Auszug statt der Datei, so fällt nichts weg. Stand in der Materialliste („Seiten 1–25 fertig, weitere folgen“,
  dann „📚 Für die KI aufbereitet“), sonst „Für die KI aufbereiten“ bzw. „Nochmal versuchen“; nach einem Abbruch geht es
  bei der letzten fertigen Seite weiter. PDFs mit mehr als 600 Seiten (Admin → Material & Videos) werden gespeichert,
  aber nicht an die KI geschickt. Verkleinert (Ghostscript) wird ein PDF erst, wenn das Aufbereiten fertig ist. Kosten als
  `pdf_auszug` im KI-Budget. Code: `lib/pdf-auszug.ts`, `lib/qpdf.ts`. Lasttest: `scripts/lasttest-upload.sh`.
- **Viele Dateien auf einmal:** Beim Seitenbau sind bis zu 100 Materialien wählbar (Admin: *Stoff hochladen* ebenso).
  PDFs und Fotos teilen sich ein Budget von 24 MB pro KI-Anfrage (höchstens 90 Bilder). Was nicht mehr hineinpasst, schreibt
  die KI vorher ab (Fotos einzeln, PDFs in Teilen) und speichert die Abschrift – beim nächsten Seitenbau geht es schneller.
  Ein Seitenbau darf deshalb bis zu 2 Stunden laufen.
- **Lange Seiten:** Die KI hat pro Anfrage den vollen Ausgabe-Rahmen (128 000 Token, Nachdenken zählt mit). Wird die
  Antwort trotzdem abgeschnitten, bleiben die fertigen Bausteine erhalten und die KI schreibt den Rest in einer weiteren
  Anfrage (höchstens 2 Fortsetzungen). Reicht auch das nicht, entsteht die Seite mit dem, was fertig ist, und einem
  Hinweis an die Lehrkraft. Jede Anfrage wird als Kosten gebucht.
- **Video-Stellen:** Ist beim Seitenbau ein Video mit Transkript angehakt, bekommt die KI das Transkript und setzt Bausteine
  `video-stelle` (Material-ID, Startzeit, Titel) – ein Klick spielt das Video eingebettet genau ab dort. Der Server
  übernimmt nur Video-Stellen zu angehakten Videos und innerhalb ihrer Länge. Der Tutor kennt die Transkripte der Videos,
  die auf für die Person sichtbaren Seiten vorkommen, und verlinkt Stellen (`/video/<id>?t=<Sekunden>`).
- **Mitschrift aus dem Unterricht:** Dateien lassen sich als Mitschrift markieren (mit Datum). Beim Seitenbau haben
  Schreibweise, Rechenwege und Schwerpunkte daraus Vorrang vor dem Buch; übernommene Stellen werden markiert. PDFs und
  Fotos schreibt die KI einmal ab (Zweck `mitschrift`), damit auch der Tutor sie kennt.
- **nginx davor:** Die Upload-Grenze von nginx muss zur Video-Grenze passen. *Material & Videos* zeigt, ob das stimmt, und
  sonst den Befehl, z. B. `sudo bash scripts/nginx-upload-groesse.sh 510` (Video-Grenze + 10 MB). Das Skript setzt
  `client_max_body_size`, meldet die Grenze per Kopfzeile `X-Prepped-Upload-Max` an Prepped und schaltet das Zwischenspeichern
  von Uploads in nginx ab (`proxy_request_buffering off`). Bei Caddy ist nichts zu tun.
- **Große Dateien in Teilen** (`lib/teil-upload.ts`, `/api/material/teile`): Dateien über 16 MB lädt der Browser in Teilen
  zu 8 MB hoch. Reißt die Verbindung ab, fragt er nach, wie weit der Server ist, und macht dort weiter (bis zu 10 Versuche);
  wählt man dieselbe Datei nach dem Neuladen nochmal, geht es ebenfalls an derselben Stelle weiter. Erst die ganze Datei
  läuft durch dieselbe Prüfung wie ein normaler Upload (Dateiart, Grenze, Inhalt). Halbe Uploads liegen in
  `uploads/.teile` und werden nach 24 Stunden weggeräumt. Eigenes schlankes Protokoll statt tus: so gelten Anmeldung,
  Rechte und Prüfungen ohne zusätzliche Bibliothek.

## Navigation, Schnellsuche, Tutor

- **Hilfe** (`/hilfe`, auch ohne Login): kurze Anleitungen zu jeder Funktion, getrennt für Schüler:innen, Lehrkräfte und
  Admin, mit Suche; jede Anleitung ist auch über Strg+K findbar (Quelle: `lib/hilfe.ts`). Der Tutor bekommt dieselben
  Anleitungen und verlinkt auf Seiten von Prepped (nur eigene Adressen sind in KI-Antworten anklickbar).
- **Kurz-Touren einzelner Seiten** (Tutor, Thema, Aufgabenblatt, Fehlerheft, Matura-Training, Kurs, Thema im Stoff,
  Seiten-Editor): beim ersten Besuch 1–4 Hinweise, je Seite einmal – nur für neue Accounts. Schritte mit `optional`
  erscheinen nur, wenn es die Stelle auf der Seite gibt (z. B. Bonus-Beispiele, „Deine typischen Fehler“, Hörfassung). **ⓘ-Erklärungen** neben schwierigen Einstellungen (Aufgabenblatt,
  KI-Budgets, Schwierigkeit, Prüfungsmodus, Sichtbarkeit).
- **Was ist neu?** auf der Startseite: kurze Hinweise nach einem Update, je Rolle, bis man „Alles klar“ klickt
  (`lib/neuigkeiten.ts` – neue Einträge oben anfügen). Die Willkommens-Mail nennt die drei ersten Schritte je Rolle.
- **Formelsammlung** (`/formelsammlung`, Strg+K): die offizielle SRDP-Formelsammlung Mathematik (BMBWF, Stand
  1. Dezember 2022) als PDF mit Kapitel-Sprüngen; Knopf „📐 Formelsammlung“ bei Mathe-Themen, Mathe-Übungssets und im
  Matura-Training. Die KI (Matura-Training, Übungssets, Lernseiten in Mathe, Tutor) verwendet ihre Schreibweise.
  Neue Fassung: `public/formelsammlung/srdp-mathematik.pdf` ersetzen und Stand/Kapitel in `lib/formelsammlung.ts` anpassen.
- **Beispielkurs** für Lehrkräfte (*Meine Kurse → Beispielkurs anlegen*): erfundene Schüler:innen (ohne Login), zwei
  Aufgabenblätter mit Abgaben, Frage, Prüfung, Mitteilung – mit einem Klick wieder gelöscht. **„So sieht's die Klasse“**
  im Kurs zeigt das Fach aus Sicht der Schüler:innen (zugewiesener Stoff, Abgaben, Prüfungen, Mitteilung).
- **Einführungs-Tour:** Neue Accounts bekommen beim ersten Besuch der Startseite eine kurze Tour (Schüler:innen
  11 Schritte, Lehrkräfte 10, Admin 11): Stelle für Stelle markiert und erklärt, am Handy die Leiste unten. Überspringen
  jederzeit, die Seite bleibt bedienbar. Wer schon einen Account hatte, sieht sie nicht; nochmal ansehen unter
  *Mein Konto → Tour nochmal ansehen* (`/?tour=1`).
- **Startseite „Heute“:** Begrüßung und ein Feld „Frag den Tutor“ (mit Vorschlägen wie „Was kommt bei … dran?“).
  Schüler: *Als Nächstes* (offene Abgaben, Prüfungen), *Weiterlernen* (zuletzt geöffnete Themen, direkt zur letzten Seite),
  *Üben* (neues Übungsset für die nächste Prüfung, Fehlerheft) und neue Mitteilungen. Lehrkräfte: Neues im Postfach,
  Meine Kurse, nächste Prüfungen und Schnellzugriffe (Lernseite bauen, Aufgabenblatt, Termine einlesen, Einladen).
- **Websuche im Tutor (nur nach Zustimmung):** Steht zu einer Frage nichts im Lernstoff, hängt die KI ans Ende ihrer
  Antwort `[[WEBSUCHE: Suchbegriff]]`. Der Browser zeigt stattdessen „Soll ich im Internet nachsehen?“ mit dem Knopf
  „🔎 Im Internet suchen“. Erst dieser Klick schickt die Frage `🔎 Im Internet suchen: …`, und nur dann bekommt die KI das
  Werkzeug `web_search`. Es sind höchstens 3 Suchen erlaubt, der Standort ist Österreich, und optional gibt es eine
  Liste erlaubter Seiten. Der Server hängt die zitierten Quellen als `[[QUELLEN:[…]]]` an, der Browser zeigt sie als
  Links mit Seitenname. Steht „[[QUELLEN“ im Text der KI, wird es beim Streamen entschärft, damit die KI keine Links
  unterschieben kann. Jede Suche kostet 1 Cent (`ki_nutzung`, Zweck „websuche“) und zählt als Tutor-Frage.
  Ein- und ausschalten und die erlaubten Seiten stellst du unter *Admin → KI* ein (Standard: an, alle Seiten).
- **Tutor** (`/tutor`): der große Tutor mit den bisherigen Gesprächen links. Er kennt den ganzen eigenen Stoff und
  fragt nach, wenn nicht klar ist, welches Fach gemeint ist. Alte Links (`/?chat=…`) führen automatisch dorthin.
- **Leiste oben – Schüler:** Start · Tutor · Fächer · Abgaben · Prüfungen ▾ · 🔔 Postfach · Mehr ▾.
  **Lehrkräfte:** Start · Tutor · Meine Kurse · Stoff & Material · Postfach · (Admin) · Mehr ▾.
- **Postfach:** alles, was einen betrifft, an einem Ort – Mitteilungen, geklärte Fragen, erledigte Wünsche, bald fällige
  Abgaben (Schüler); offene Fragen, Wünsche, Einreichungen, Antworten auf Vorschläge (Lehrkräfte). Die Zahl an der Glocke
  zählt, was seit dem letzten Besuch neu ist.
- **Fach-Seite:** oben „Im Unterricht“ (vom Kurs), dann der Stoff der eigenen Stufe, unten „Wiederholen“; rechts Abgaben,
  Prüfungen und die letzte Mitteilung des Fachs. Die Checkliste mit Lernplan steht jetzt auf der Seite der Prüfung.
- **Am Handy** (schmaler als 980 px): Leiste unten mit vier Zielen und „Mehr“ (Schüler: Start · Tutor · Fächer ·
  Abgaben, Lehrkräfte: Start · Tutor · Kurse · Stoff; Prüfungen bzw. Postfach stehen im Blatt „Mehr“ und auf der
  Startseite, Lehrkräfte haben am Handy oben die Glocke). „Mehr“ öffnet ein Blatt von unten mit den übrigen Seiten,
  beim Admin zusätzlich allen Admin-Bereichen, dazu Konto, Hell/Dunkel und Abmelden. Schließen mit ×, Tippen daneben,
  Esc oder nach unten wischen. Markiert ist immer genau die Seite, auf der man ist (bei Seiten aus „Mehr“ der Knopf „Mehr“).
- **Schnellsuche:** `Strg+K` (Mac: `⌘K`) oder `/` – Seiten, Fächer, Themen, Prüfungen und Kurse finden und mit
  Enter öffnen; unten immer „Im ganzen Stoff suchen“.
- **Tutor:** Fenster klein, breit oder Vollbild (wird gemerkt); Antworten mit Formatierung und Formeln (KaTeX).
- **Wünsche und Fragen** gehen an die Lehrkraft des Kurses im jeweiligen Fach (Mail bei neuen Wünschen).
  Lehrkräfte: *Unterricht → Wünsche & Fragen* (mit Namen, beantworten, erledigen, geklärt). Schüler sehen nur
  Wünsche/Fragen ihrer Kurse und allgemeine, ohne Namen. Der Admin sieht alle.
- **KI-Einstellungen** (*Admin → Einstellungen → KI*): Modell und Denk-Aufwand für Tutor, Seitenbau und
  Termin-Import, Antwortlänge, wie viel Stoff der Tutor mitliest, wie viel Gesprächsverlauf, Monatsbudget.

## Mehr fürs Lernen (Block 6)

- **Lernplan:** Die Checkliste auf der Seite der Prüfung verteilt den offenen Stoff auf die Tage bis zur Prüfung (der letzte Tag
  bleibt zum Wiederholen) und markiert, was heute dran ist.
- **Mitteilungen pro Kurs:** Lehrkräfte schreiben auf der Kursseite eine kurze Nachricht an alle Schüler
  („Morgen Taschenrechner mitnehmen“), auf Wunsch auch per Mail. Steht 3 Wochen im Postfach, auf der Fach-Seite und bei „Meine Kurse“.
- **Kalender-Abo:** *Mein Konto → Kalender-Abo* erstellt einen geheimen Link (`webcal://…/api/kalender/<token>.ics`) für
  iPhone, Android/Google, Outlook: Prüfungen ganztägig mit Erinnerung am Vortag, Abgabefristen. Neu erstellen macht
  den alten Link ungültig.
- **Vorlesen:** Knopf „🔊 Vorlesen“ auf jeder Lernseite (Sprachausgabe des Geräts, Tempo einstellbar).
- **Mündlich üben:** Im Tutor „🎤 Mündlich prüfen“ – eine Frage nach der anderen mit Rückmeldung, am Ende eine Zusammenfassung.
- **Erklär's mir:** Rollen umgedreht – die Schülerin erklärt ein Thema, „Mia“ (die KI als Mitschülerin) versteht es noch nicht,
  fragt nach und missversteht manchmal absichtlich etwas Typisches. Mit „✅ Fertig – wie war ich?“ kommt die Rückmeldung: gut
  erklärt, hat gefehlt, stimmt so nicht, ein Tipp. Start auf der Themenseite, unter „Üben“, auf der Startseite oder im Tutor
  einer Lernseite; zählt wie Tutor-Fragen.
- **Als App installieren:** Am Handy „Zum Startbildschirm hinzufügen“ – Prepped startet dann wie eine App (Manifest + Symbole).

## Üben, Fehlerheft, Podcasts

- **Neue Übungsarten** (im Baukasten und für die KI): Lückentext, Zuordnen, Reihenfolge, Richtig/Falsch, Rechnen mit
  Zufallszahlen (Formel wird sicher ausgewertet, „Neue Zahlen“ gibt eine frische Aufgabe), Fehler finden, In eigenen Worten
  (die KI bewertet die Antwort mit 0–3 Punkten, zählt wie eine Tutor-Frage) und ein Vokabeltrainer.
- **Üben** (Schüler, Leiste „Mehr“ oder Strg+K): eigene **Übungssets** aus dem Stoff bauen lassen – Themen, Übungsarten,
  Schwierigkeit und Anzahl wählen, oder direkt von einem Thema bzw. einer Prüfung aus. „+ Mehr Aufgaben dazu“ ergänzt ein Set.
- **Prüfungsmodus:** mit Uhr, ohne Lösungen zwischendurch, am Ende Punkte und Note; die Versuche werden gespeichert.
- **Fehlerheft:** Was in einem Set oder auf einer Lernseite falsch war, landet automatisch dort und kann gezielt
  nochmal geübt werden. Richtig gelöst = erledigt.
- **Gestufte Tipps:** Übungsaufgaben und Rechenaufgaben können bis zu 3 Tipps haben (Editor oder KI-Seitenbau). Erst
  kommt ein Denkanstoß, dann ein konkreterer Hinweis, ganz zuletzt die Lösung. Wie viele Tipps nötig waren, steht im
  Fehlerheft. Wer nur mit 2 oder mehr Tipps richtig liegt, bekommt die Aufgabe trotzdem zum Wiederholen. Bei
  Übungsaufgaben sagt man nach der Lösung selbst, ob man es richtig hatte.
- **Foto der Rechnung:** „📷 Meine Rechnung prüfen“ bei Rechen- und Übungsaufgaben. Das Foto wird im Browser auf
  höchstens 1600 px verkleinert und geht mit Angabe und richtiger Lösung (nur für die KI) an das Tutor-Modell. Die KI
  nennt die Stelle des ersten Fehlers und einen Hinweis, aber nicht die Lösung. Die Zahlen, die die Person gesehen hat,
  prüft der Server gegen die erlaubten Bereiche und rechnet das Ergebnis selbst. Das Foto wird nicht gespeichert, ein
  gefundener Fehler kommt ins Fehlerheft. Das zählt als Tutor-Frage.
- **Anpassen-Modus beim Rechnen** (🎯): eine Aufgabe nach der anderen, Stufe 1 bis 3. Auf Stufe 1 gibt es kleine,
  ganze Zahlen, auf Stufe 3 den vollen Bereich der Variablen. Zweimal richtig bringt eine Stufe höher, ein Fehler
  eine Stufe tiefer.
- **Schreibaufgabe (KI-Korrektur):** neuer Baustein mit Auftrag, Sprache, Wortzahl und Kriterien (Standard wie bei der
  Matura). Die KI vergibt je Kriterium 0–3 Punkte, nennt bis zu 12 Fehler mit Regel und schreibt eine verbesserte
  Fassung. Text und Korrektur werden gespeichert (12 Monate, Tabelle `schreibversuch` mit RLS). Die Lehrkraft, der die
  Lernseite gehört, sieht sie unter *Unterricht → Texte*. Die ersten 5 Fehler kommen als „Verbessere …“ ins Fehlerheft.
- **Funktion mit Schiebereglern:** neuer Baustein mit bis zu 3 Termen in `x` und bis zu 4 Parametern als Schieberegler,
  gezeichnet als SVG mit Gitter und Achsen. Die Formeln wertet derselbe sichere Rechner wie bei den Rechenaufgaben aus
  (kein `eval`, zusätzlich `exp` und `e`).
- **Typische Fehler:** Für jeden Fehlerheft-Eintrag wird ohne KI geschätzt, was für ein Fehler es war (`lib/fehlerarten.ts`).
  Mathe: Vorzeichen, Komma, Runden, Kehrwert, halb/doppelt. Sprachen: Akzente, Artikel, Endungen, Tippfehler,
  Verwechslung. Bei Foto und Schreibaufgabe sagt die KI die Art. Das Fehlerheft zeigt die häufigsten Arten mit einem
  Tipp und „Gezielt üben“, das ein Set nur zu dieser Fehlerart baut.
- **Matura-Training** (`/uebungen/matura`, `lib/matura.ts`): Schüler:innen wählen Fach und Teil.
  - Mathematik AHS: Teil 1 nach Inhaltsbereich (AG, FA, AN, WS) oder Teil 2.
  - Angewandte Mathematik (BHS): Teil A oder B.
  - Deutsch: Schreibaufgaben oder Textsorten-Wissen.
  - Englisch, Spanisch, Französisch, Italienisch mit Niveau A2–B2: Lesen, Sprachverwendung, Schreiben.
  - Latein, sowie die mündliche Matura für jedes Fach mit freiem Themenbereich.

  Die KI baut ein Set im Matura-Format (`uebungsset.fokus = "matura:…"`). Sie bildet die Formate nach, z. B. 1 aus 6
  als Quiz, 2 aus 5 als Richtig/Falsch, Kontextaufgaben mit Teilaufgaben und Schreibaufgaben mit Matura-Kriterien.
  Sie schreibt keine echten Aufgaben ab. Für den Prüfungsmodus wird eine Zeit vorgeschlagen, und es gibt einen Link
  zu matura.gv.at.
- **Echte Matura-Aufgaben einbauen:** Lehrkräfte laden die offiziellen PDFs (Aufgaben und Lösungen) als Material hoch und
  wählen beim Seitenbau die Vorlage „Offizielle Matura-Aufgaben übernehmen“. Die KI übernimmt die Aufgaben
  originalgetreu als interaktive Bausteine mit der offiziellen Lösung und vermerkt Termin und Quelle. Die zweite
  Vorlage „Matura-Training (neue Aufgaben)“ baut neue Aufgaben im Matura-Format zum eigenen Stoff. Prepped liefert
  selbst keine offiziellen Aufgaben mit. Bei Sprachen und Deutsch stammen Lesetexte oft von Dritten (Zeitungen,
  Bücher) und haben eigene Rechte.
- **Probe-Schularbeit aus den eigenen Fehlern:** Im Fehlerheft das Fach wählen. Die KI baut aus den offenen Fehlern und
  dem Stoff neue, ähnliche Aufgaben (Spalte `uebungsset.fokus`), am besten im Prüfungsmodus.
- **Budget:** *Admin → KI → Monatsbudget pro Schüler:in* (Standard 1 $, 0 = aus) gilt für Übungssets und Podcasts.
- **Podcasts:** Auf jeder Themenseite „🎧 Podcast erstellen“: Die KI schreibt ein Gespräch (Lehrerin und Schüler) aus dem
  Stoff, ElevenLabs spricht es. Einmal pro Thema, dann für alle mit Zugang. Player mit Tempo, Kapiteln, ±15 s, Mitlesen und
  Steuerung am Sperrbildschirm. Lehrkräfte können ihn neu erzeugen oder löschen.
  - **Einrichten:** *Admin → KI → Podcasts*: ElevenLabs-API-Key (elevenlabs.io → API Keys) eintragen, „Stimmen laden“,
    Stimme A und B wählen, Modell und Preis pro 1000 Zeichen laut Tarif, einschalten. Ein Podcast hat etwa 5000–7000 Zeichen.
  - An ElevenLabs geht nur der Skript-Text, keine Namen oder Daten von Schüler:innen.
  - **Natürliche Stimme:** Standard ist **Eleven v4** (Eleven v3 geht auch). Damit wird das ganze Gespräch über die
    Text-to-Dialogue-Schnittstelle in Stücken bis 1900 Zeichen gesprochen. Die Stücke hängen über `previous_request_ids`
    zusammen, und die Zeitmarken für die Kapitel kommen direkt von ElevenLabs. Die KI setzt sparsam Audio-Tags wie `[laughs]`
    oder `[curious]`. Gesprochen werden sie, beim Mitlesen sind sie ausgeblendet. **Ausdruck** (lebendig, natürlich, ruhig)
    stellt die Stabilität ein. **▶ Probe anhören** spielt ein kurzes Gespräch mit den aktuellen Einstellungen, bevor du speicherst.
    Ältere Modelle (Multilingual v2, Flash v2.5) sprechen weiter Zeile für Zeile.
- **Hörfassung einer Lernseite:** Eine Stimme liest die Seite in eigenen Worten vor, gegliedert nach den Abschnitten und mit
  Fragen zum Nachdenken am Ende. Lehrkräfte erstellen sie im Editor der Seite und hören sie dort schon vor der Freigabe an.
  Schüler:innen hören sie oben auf der Lernseite, sobald die Seite sichtbar ist. Die Kosten werden als „Hörfassung“ gezählt.
- **Gleich dazu erstellen:** Beim KI-Seitenbau (Stoff-Zusammenfassung oder eigener Auftrag) kann man zusätzlich anhaken:
  Lernkarten, Übungen, Hörfassung, Podcast fürs Thema. Danach läuft alles automatisch nacheinander, aus demselben Material
  und mit Bezug zur neuen Seite. Vor jedem Schritt wird das KI-Budget geprüft, und alle neuen Seiten bleiben Entwürfe.

## System (Kommandozentrale)

*Admin → Einstellungen → Zustand & Backup* (`/admin/system`):

- **Zustand auf einen Blick:** Datenbank, E-Mail, KI, Takt, Speicherplatz, Server-Pflege (Version, letztes Update),
  Backup – grün/gelb/rot. Probleme erscheinen auch unter *Admin → Übersicht → Zu tun*.
- **Funktionstest:** Datenbank, Migrationen, Upload-Ordner, Lerninhalte, Mailserver (Anmeldung), KI-Schlüssel,
  Takt, Backups – ohne etwas zu verschicken oder zu bezahlen.
- **Backups:** letztes Backup, Größe, „Backup jetzt machen“ (der Server erledigt es innerhalb von 2 Minuten),
  Datenbank-Sicherung herunterladen und Backup per SSH auf einen zweiten Server (siehe [Backup](#backup-und-wiederherstellen)).
- **KI-Kosten** pro Monat (Seiten bauen/ändern, Übungssets, Podcasts und Hörfassungen, Termine, Tutor geschätzt) und pro Person.
- **Monatsbericht:** Am Monatsersten (ab 7 Uhr) kommt eine Mail an die Adresse unter *Admin → E-Mail → Benachrichtigungen*.
  Sie enthält aktive Personen, neue Accounts und Kurse, neue Lernseiten, Podcasts, KI-Kosten nach Zweck (mit Vormonat),
  Warnungen und Fehler aus dem Protokoll, nicht zustellbare Mails und den Backup-Stand. Nur Zahlen, keine Namen.
  Ein- und ausschalten sowie „Letzten Monat jetzt schicken“ unter *Admin → E-Mail → Monatsbericht*.
- **Leistung:** Dauer typischer Abfragen, größte Tabellen. Lerninhalte aus `inhalte/` werden im Betrieb im
  Speicher gehalten (ändern sich ja nur mit einem Deploy).
- **Hinweis-Banner** für alle (Info/Warnung, optional mit Enddatum).
- **Als Nutzer ansehen:** *Admin → Personen → 👁 Ansehen* – Prepped so sehen wie eine Lehrkraft oder ein Schüler.
  Nur lesen (alles Ändernde ist gesperrt), endet nach 30 Minuten oder mit „Zurück zum Admin“, steht im Protokoll.

Was nur der Server selbst weiß (Version, Festplatte, RAM, Backups), meldet `scripts/server-pflege.sh` alle 2 Minuten
– es läuft mit dem automatischen Update mit.

*Admin → Einstellungen → Hintergrund* (`/admin/jobs`): die Warteschlange für Transkripte, PDF-Aufbereitung,
KI-Seitenbau, Mitschriften und Podcasts (`lib/jobs.ts`, Tabelle `job`). Sie steht in der Datenbank und übersteht
Neustarts: Ein laufender Job verlängert jede Minute seine Sperre; nach einem Absturz läuft sie aus und der Job startet
wieder (höchstens 3 Versuche). Ist die KI oder ElevenLabs kurz überlastet (429/5xx, Netz weg), wird nach 1, 5 und 15
Minuten nochmal versucht. Je Art laufen höchstens ein bis zwei gleichzeitig, insgesamt vier. Gescheiterte lassen sich
dort „Nochmal“ starten, wartende abbrechen. Abgearbeitet wird im App-Prozess – sofort nach dem Einreihen und alle
15 Sekunden über den Takt.

*Admin → Einstellungen → Überwachung* (`/admin/ueberwachung`):

- **Verläufe** (6 Stunden bis 30 Tage): Anfragen je Minute, Fehlerquote, Antwortzeit (95 %), Antwortzeit von KI und
  anderen Diensten, freier Arbeitsspeicher, freie Festplatte, Server-Last. Gemessen im Server selbst
  (`messen-node.ts`, `lib/messung.ts`) – nur Zeiten und Seitengruppen wie `/admin/…`, keine Personen, IPs oder
  Inhalte. Minuten bleiben 2 Tage, danach Stunden für 60 Tage (Tabelle `messwert`).
- **Langsamste Seiten** und **andere Dienste** (KI, ElevenLabs …) mit Schnitt, 95 % und längster Zeit.
- **Langsame Datenbank-Abfragen** (`pg_stat_statements`; die Datenbank lädt es seit dieser Version mit).
- **Alarme** mit einstellbaren Schwellen: Festplatte fast voll, Arbeitsspeicher knapp, viele Fehler, Seite langsam,
  Backup zu alt, Wiederherstellungstest gescheitert, Server-Pflege meldet sich nicht, Hintergrund-Arbeit scheitert.
  Alle 5 Minuten geprüft (oder „Jetzt prüfen“); Mail an die Admin-Adresse (Ereignis „Server-Alarm“ unter
  *Admin → E-Mail*) – einmal, nach 24 Stunden wieder, und eine Entwarnung.
- **Von außen prüfen:** `https://DEINE-DOMAIN/api/gesund` antwortet „ok“, solange App und Datenbank laufen – für einen
  Uptime-Monitor, falls der ganze Server ausfällt.

## Termine und Erinnerungen

- *Unterricht → Termine* (`/unterricht/termine`): alle kommenden Prüfungen der eigenen Kurse mit dem Stand des Stoffs.
- **Schularbeitsplan einlesen:** Foto, PDF (z. B. Export aus WebUntis), Excel oder Text hochladen → die KI liest die
  Termine aus → Vorschau mit Kurs-Vorschlag (Klasse + Fach, auch Kürzel wie „M“, „E“, „GSK“) → übernehmen.
  Schon eingetragene Termine werden erkannt. Zählt zum KI-Budget der Lehrkraft.
- **Erinnerungen per Mail** (zwischen 7 und 20 Uhr, jede nur einmal):
  - Schüler: 7, 3 und 1 Tag vor einer Prüfung ihres Kurses, mit dem Stoff
  - Schüler: 1 Tag vor dem Ende einer Abgabefrist, wenn noch nicht genug abgehakt ist
  - Lehrkräfte: 14 und 7 Tage vor einer Prüfung, mit dem Stand des Stoffs („Stoff fehlt“ bzw. „bereit“)
  - Admin: 14 und 7 Tage vorher, wenn zu einer Prüfung noch Stoff oder Seiten fehlen
- Ein- und ausschalten: *Admin → Einstellungen → E-Mail → Erinnerungen* (dort auch „Fällige jetzt verschicken“).
  Jede Person kann sie unter *Mein Konto → Erinnerungen* abbestellen.
- Ein Takt im Server (`instrumentation.ts` → `/api/zeitplan`) prüft alle 5 Minuten – auch wenn niemand die Seite benutzt.

## Einladungslinks

*Admin → Einladungen*: Link erstellen (als Lehrkraft oder Schüler:in, optional gleich in eine Klasse, gültig 1–90 Tage,
für 1 Person oder mehrere). Wer den Link öffnet, registriert sich **ohne Klassen-Code** und bekommt die Rolle sofort.
Mit E-Mail-Adresse geht der Link gleich per Mail raus. Links lassen sich widerrufen; abgelaufene werden nach 30 Tagen gelöscht.

## Automatisch aktualisieren (bei jedem Push auf GitHub)

Einmalig am Server, im Ordner `~/SacreLernen`:

```bash
sudo bash scripts/auto-update-einrichten.sh
```

Danach schaut der Server **alle 2 Minuten** auf GitHub nach. Gibt es auf `main` etwas Neues (auch wenn du einen
Pull Request zusammenführst), läuft automatisch `deploy.sh`: Code holen, Datenbank sichern, neu bauen, Datenbank
migrieren, austauschen. Mit dem Bauen ist es meist nach 3 bis 6 Minuten online. Der Server holt sich den Code selbst
(mit dem Deploy-Key), GitHub braucht also **keinen** Zugang zu deinem Server.

**Ohne Ausfall:** Vor der App sitzt die „Weiche“ (kleiner Caddy-Container, `weiche/`), die Port `APP_PORT` annimmt.
Beim Update startet die neue Version zuerst nebenher; erst wenn sie antwortet (`/api/gesund`), zeigt die Weiche auf
sie, `app` wird erneuert und die Weiche zeigt wieder auf `app`. Startet die neue Version nicht, läuft die alte weiter.
Die vorige Version bleibt als Image `sacrelernen-app:vorher` für den Rückweg.

**Admin → Einstellungen → Updates:**
- *Automatisch* (Standard) oder *nur auf Knopfdruck* – dann stehen dort die neuen Änderungen von GitHub und
  „Jetzt aktualisieren“.
- *Zurück zur vorigen Version* – ein Klick, die Daten bleiben (Migrationen sind immer nur Ergänzungen).
- *Testsystem* – eine abgeschottete Kopie (`scripts/testsystem.sh`, Projekt `prepped-test`) mit der jetzigen oder
  der **neuen** Version, mit entschärften Daten (Schülerinnen und Schüler ohne Namen, E-Mail und Passwort; keine
  Chats, Abgaben, Mitschriften; KI und Mail aus). Erreichbar unter `test.DEINE-DOMAIN` (DNS-Eintrag nötig); mit
  nginx einmalig `sudo bash scripts/nginx-einrichten.sh --test`, mit dem mitgelieferten Caddy von selbst. Braucht
  ca. 400 MB zusätzlichen Arbeitsspeicher, solange es läuft; „Löschen“ räumt alles davon weg.

- Was passiert ist: `journalctl -u prepped-update -n 50` (live: `-f` statt `-n 50`)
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
Die Lerninhalte brauchen kein Backup, die liegen ja im Git.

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

---

## Lokal entwickeln

Damit kannst du die Seite auf deinem eigenen Computer ausprobieren und ändern.

**Du brauchst:** [Node.js 22](https://nodejs.org) (oder neuer), [Docker Desktop](https://www.docker.com/products/docker-desktop/) und Git.

1. Projekt holen und Pakete installieren:

   ```bash
   git clone https://github.com/PuffyBooy/SacreLernen.git
   ```

   ```bash
   cd SacreLernen && npm install
   ```

2. Datenbank für die Entwicklung starten (läuft in Docker, nur auf deinem Computer):

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

3. Eine Datei `.env.local` im Projektordner anlegen mit diesem Inhalt:

   ```
   DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen
   BETTER_AUTH_SECRET=irgendein-langer-text-nur-fuer-lokal-1234567890
   BETTER_AUTH_URL=http://localhost:3000
   # KI-Key und E-Mail trägst du danach im Admin-Panel ein (Admin → Einstellungen → KI bzw. E-Mail)
   ```

4. Tabellen anlegen und einen Admin erstellen. Die Skripte lesen `.env.local` nicht von selbst,
   deshalb steht `DATABASE_URL` hier direkt vor dem Befehl:

   ```bash
   DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen npm run db:migrate
   ```

   ```bash
   DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen ADMIN_BENUTZERNAME=admin ADMIN_PASSWORT=admin12345 npm run admin:erstellen
   ```

5. Entwicklungs-Server starten:

   ```bash
   npm run dev
   ```

   Dann <http://localhost:3000> öffnen. Änderungen am Code sind sofort sichtbar.

**Nützliche Befehle:**

| Befehl | Was er macht |
|---|---|
| `npm run typecheck` | TypeScript auf Fehler prüfen |
| `npm run lint` | Code-Stil prüfen |
| `npm run build` | Produktions-Build testen |
| `npm run db:generate` | Nach einer Änderung in `lib/db/schema.ts`: neue Migration erzeugen (dann committen) |

### Browser-Tests

Unter `tests/e2e/` liegen rund 50 Browser-Tests (Playwright), dazu drei Test-Server, die statt der echten Dienste
antworten: `mock.js` (KI), `eleven.js` (ElevenLabs) und `smtp.js` (Mail). Es geht nichts an echte Dienste und
es braucht keine Schlüssel.

**Auf GitHub** laufen sie bei jedem Pull Request und jedem Push auf `main` von selbst (*Actions → Tests*), zusammen mit
Typprüfung und Lint. Schlägt etwas fehl, hängen die Logs als *test-logs* am Lauf.

**Lokal** (braucht PostgreSQL, `ffmpeg`, Ghostscript und Playwright mit Chromium):

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
TEST_DATABASE_URL=postgres://sl:sl@localhost:5432/sl_test tests/e2e/lauf.sh --frisch
```

- `--frisch` setzt die Testdatenbank und den Ordner `uploads/` auf die Grunddaten zurück (`tests/e2e/basis/`).
  **Löscht dabei alles darin** – nur mit einer eigenen Testdatenbank verwenden, nie mit echten Daten.
- Einzelne Tests: Nummern anhängen, z. B. `tests/e2e/lauf.sh --ohne-build 11 50`.
- Brauchen neue Tests andere Grunddaten: Testdatenbank anpassen, dann `tests/e2e/basis-sichern.sh` (schreibt
  `tests/e2e/basis/daten.sql` und die zugehörigen Dateien).
- Die Geheimnisse in den Grunddaten sind Testwerte, verschlüsselt mit dem Test-Schlüssel aus `lauf.sh`.

---

## Klick-Demo auf GitHub Pages

Zusätzlich zur echten Seite gibt es eine **Klick-Demo**: einen Nachbau zum Anschauen und
Ausprobieren, der ohne Server auf GitHub Pages läuft.

- Gleicher Look (dieselbe `app/globals.css`), gleiche Seiten: Login, Registrieren, Fächer,
  Themen mit Übungen, Tutor-Chat, Konto, Admin-Bereich mit Statistik.
- **Alles nur zum Schein:** Login mit beliebigem Namen (mit `admin` sieht man den Admin-Bereich),
  Klassen-Code `demo`, alle Daten liegen nur im eigenen Browser. Der Tutor antwortet mit
  **festen Beispieltexten, nicht mit echter KI** (ein API-Key darf nie auf eine öffentliche Seite).
- **Die Demo ist öffentlich.** Deshalb sind dort standardmäßig **keine echten Themen** drin, nur
  das erfundene Beispiel `demo/inhalte/mathe/prozentrechnung/`. Ein echtes Thema kommt nur
  in die Demo, wenn in seiner `thema.json` `"demo": true` steht.
- Sie wird bei jedem Push auf `main` automatisch neu gebaut (`.github/workflows/demo.yml`).
  Adresse danach: **<https://puffybooy.github.io/SacreLernen/>**

### Einmalig einrichten

1. **Pull Request zusammenführen** (die Demo wird nur von `main` veröffentlicht).
2. GitHub → *Settings* → *General* → **Default branch** auf `main` stellen.
   (GitHub Pages veröffentlicht standardmäßig nur vom Standard-Branch.)
3. GitHub → *Settings* → *Pages* → *Build and deployment* → **Source: GitHub Actions**.
   - Bei einem **privaten** Repository geht das nur mit einem bezahlten Konto (GitHub Pro).
     Ohne das zeigt GitHub hier einen Hinweis zum Upgrade. Die Alternative wäre, das Repository
     öffentlich zu machen.
   - Auch mit GitHub Pro ist die Pages-Seite für alle im Internet sichtbar.
4. GitHub → *Actions* → **Demo-Seite** → *Run workflow* (oder einfach den nächsten Push abwarten).

### Lokal anschauen

```bash
node scripts/demo-bauen.mjs
```

```bash
cd demo-dist && python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen.

### Wichtig beim Weiterbauen

Die Demo ist ein **eigener Nachbau** (`demo/demo.js`). Wenn sich an der echten Seite etwas
Sichtbares ändert (neue Seite, neuer Knopf), wird die Demo nicht automatisch mitgeändert.
Am einfachsten sagst du Claude dann: „Zieh die Änderung auch in die Demo nach.“

---

## Warum es so gebaut ist

- **Next.js (TypeScript):** Seiten und Server-Routen in einem Projekt. Alles, was geheim
  bleiben muss (API-Key, Datenbank), läuft nur auf dem Server.
- **PostgreSQL + Drizzle ORM:** eine eigene, normale Datenbank. Drizzle beschreibt die Tabellen
  in TypeScript (`lib/db/schema.ts`), und die Migrationen in `drizzle/` sind lesbares SQL.
- **Better Auth (Login):** eine etablierte, gepflegte Bibliothek statt selbst geschriebenem Login.
  Passwörter werden mit **argon2id** gehasht. Sessions liegen in der Datenbank, der Browser
  bekommt nur ein `httpOnly`-`Secure`-Cookie, an das JavaScript nicht herankommt.
- **Login-Limit doppelt:** pro IP-Adresse (großzügig, weil im Schul-WLAN alle dieselbe IP haben)
  und pro Benutzername (nach 5 falschen Passwörtern 15 Minuten Pause).
- **Login mit Benutzername statt E-Mail:** Es werden weniger persönliche Daten gespeichert.
  Passwörter setzt der Admin zurück, also braucht es keine E-Mails.
- **Bereich-Seiten im iframe:** Jede Seite bringt eigene Styles und Skripte mit. Im iframe
  können die die restliche Seite nicht stören, und die Seite funktioniert genau wie als einzelne
  Datei. Die HTML-Dateien werden nur an eingeloggte Nutzer ausgeliefert
  (`app/api/inhalt/…`).
- **KI-Tutor über eine Server-Route:** Der Browser spricht nur mit `/api/tutor`. Erst der Server
  fragt Anthropic, der API-Key kommt also nie in den Browser. Der Text aller Bereiche des Themas
  wird automatisch aus den HTML-Dateien ausgelesen und mitgeschickt, so kennt der Tutor überall
  den ganzen Stoff. Mit „Prompt-Caching“ wird das bei Anthropic zwischengespeichert, das spart Kosten.
- **KI günstiger** (Admin → KI):
  - *Zwischenspeicher (Prompt-Caching)* nur dort, wo derselbe Anfang wirklich mehrmals kommt – das Merken selbst kostet
    extra (1,25× für 5 Minuten, 2× für eine Stunde), ein Treffer nur 2,5–10 % (Opus/Sonnet 5.5: 5 %):
    Tutor (Anweisung + Lernstoff), „Gleich dazu“ beim Seitenbau (das Material eine Stunde, Lernkarten und Übungen lesen es
    billig; die Liste der anderen Seiten und der Auftrag stehen dahinter), Übungssets (Lernstoff 5 Minuten – eine Klasse übt
    vor der Prüfung dasselbe Thema; das persönliche Fehlerheft steht dahinter). Kurze Anweisungen (Bewerten, Korrigieren)
    liegen unter der Mindestlänge von 512 Tokens und werden nicht markiert.
  - *Stapel (Batch-Schnittstelle)* für Arbeit, die nicht eilt: Mitschriften abschreiben kostet die Hälfte, dauert dafür
    meist Minuten (garantiert 24 Stunden). Der Job wartet ohne Fehlversuch (`SpaeterNachsehen` in `lib/jobs.ts`,
    `lib/ki-stapel.ts`); klappt der Stapel nicht, wird direkt gefragt. Schalter „Nicht eilige Arbeit zum halben Preis“.
    PDF-Aufbereitung bleibt direkt, weil Lehrkräfte darauf warten.
  - *Prüflauf*: feste, kleine Probe-Aufträge an Tutor- und Seitenbau-Modell (`lib/ki-pruefung.ts`) – nach einem
    Modellwechsel sieht man sofort, ob die Antworten noch passen. Ergebnis mit Dauer und Kosten.
  - Kosten (`kostenMikro` in `lib/ki-bau.ts`) rechnen Zwischenspeicher je Modell und den Stapel-Rabatt mit.
- **Suche nach Bedeutung** (Admin → KI, standardmäßig aus; `lib/bedeutung.ts`): Die Suche (`/suche`, „Passt vom Sinn her“)
  und der allgemeine Tutor finden Lernstoff auch nach dem Sinn („Warum sehen Kinder ihren Eltern ähnlich?“ → Genetik).
  - Ein kleines mehrsprachiges Modell (`Xenova/multilingual-e5-small`, ca. 130 MB, `@huggingface/transformers`) rechnet am
    eigenen Server zu jedem Abschnitt (~700 Zeichen) einen Vektor (384 Zahlen, Tabelle `einbettung`). Es geht kein Text an
    einen fremden Dienst; nur das Modell wird beim ersten Einschalten einmal von huggingface.co geladen und in
    `uploads/.modelle` gespeichert (übersteht Updates, ist von Backups ausgenommen).
  - Kein pgvector: für eine Schule (einige tausend Abschnitte) reicht der Vergleich im Speicher (wenige Millisekunden),
    und die Datenbank braucht keine Erweiterung.
  - Bewertet wird, wie weit ein Abschnitt über dem Durchschnitt für die Frage liegt (z-Wert): ab 2,5 beim besten Treffer,
    weitere bis 0,8 darunter. Gezeigt wird nur Stoff, den die Person sehen darf.
  - Der Index wird stündlich nachgeführt (Job „bedeutung“, nur geänderte Abschnitte). Gerechnet wird in einem eigenen
    Prozess (`scripts/bedeutung-rechner.mjs`): Die Webseite bleibt schlank (gemessen ~200 MB), der Rechner braucht beim
    Aufbauen bis ~700 MB (Zweierstapel, Abschnitte höchstens 700 Zeichen, nach 128 Abschnitten frisch gestartet, weil der
    Speicher der Rechenbibliothek sonst zersplittert und bis über 1 GB wächst) und beendet sich nach 10 Minuten ohne Arbeit.
    Empfohlen ab 2 GB Arbeitsspeicher am Server; 660 Abschnitte dauern ~30 Sekunden.
  - Bei `npm ci` keine Grafikkarten-Treiber laden: `npm_config_onnxruntime_node_install_cuda=skip` (Dockerfile und CI setzen das).
- **Seite und Worker getrennt** (`docker-compose.yml`, `lib/job-einstellungen.ts`): Dasselbe Image läuft zweimal.
  - `app` (`PREPPED_ROLLE=web`) zeigt nur die Seite. Hintergrund-Jobs (PDFs aufbereiten, Videos verkleinern, Transkripte,
    KI-Seitenbau, Podcasts) werden dort nur eingereiht; `pg_notify('prepped_jobs')` weckt den Worker sofort.
  - `worker` (`PREPPED_ROLLE=worker`, kein Port, nicht an der Weiche) lauscht darauf (`LISTEN`, zur Sicherheit zusätzlich alle
    15 s), arbeitet die Jobs ab und führt den Zeitplan aus (Mails, Erinnerungen, Aufräumen, Alarme) – der läuft so genau an
    einer Stelle. Alle 30 s schreibt er ein Lebenszeichen; Admin → Hintergrund zeigt es, ist er über 5 Minuten still,
    steht oben im Admin ein Hinweis und es kommt ein Alarm („Worker meldet sich nicht“).
  - Grenzen für einen Server mit 1 CPU: Worker höchstens eine halbe CPU (`WORKER_CPUS`, Standard 0.5) und bei Gedränge ein
    Viertel der Rechenzeit der Seite (`cpu_shares` 256 gegen 1024), je 1,5 GB Arbeitsspeicher (`WORKER_MEM`, `APP_MEM`).
    Kindprozesse (Ghostscript, ffmpeg) laufen zusätzlich mit `nice`. Wie viele Jobs gleichzeitig laufen (Standard 1, höchstens 4)
    und wie lange ein Job dauern darf (20 min, Transkript und Video verkleinern 4 h): Admin → Einstellungen → Hintergrund.
    Nach dem Zeitlimit wird der Job abgebrochen und als Fehler markiert, ohne Wiederholung.
  - Logs des Workers: `docker compose logs --tail 100 worker` (laufend mitlesen: `-f`). Neu starten: `docker compose up -d worker`.
  - `scripts/deploy.sh` erneuert den Worker nach der Seite; ein gerade laufender Job startet danach von vorne.
    Ohne `PREPPED_ROLLE` (lokal, Tests, Testsystem) läuft wie früher alles in einem Prozess.
- **Caddy:** holt automatisch HTTPS-Zertifikate von Let's Encrypt und erneuert sie.

---

## Datenschutz und Sicherheit

- **Gespeichert wird:** Benutzername, Passwort-Hash, Zeitpunkt der Registrierung und des letzten
  Logins, welche Themen wann geöffnet wurden, wie viele Tutor-Fragen pro Tag.
  Darauf weist die Registrierung hin.
- **Tutor-Gespräche** werden gespeichert, damit man sie später nachlesen kann (Konto-Menü →
  „Meine Tutor-Chats“). Sie sind nur für die Person selbst sichtbar, auch im Admin-Bereich
  nicht. Jede und jeder kann sie löschen, nach 6 Monaten ohne neue Nachricht werden sie
  automatisch gelöscht, und mit dem Account sowieso. Fotos gehen nur an Anthropic und werden
  nirgends gespeichert. (Technisch kann jemand mit Zugriff auf die Datenbank sie lesen; das
  ist nur der Server-Betreiber.)
- **Fragen für den Lehrer** und **Mitschriften:** Die Klasse sieht bei Fragen keine Namen, der
  Admin schon. Hochgeladene Mitschriften sieht nur der Admin. Ein gelöschter Account lässt
  seine Fragen und Dateien ohne Namen zurück.
- **Merkzettel und Lernkarten-Fortschritt** liegen nur im Browser (localStorage), nicht am Server. Dazu die Texte aus der **Wunsch-Box**: Der Admin sieht, von
  wem ein Wunsch ist, die anderen nur den Text. Wird ein Account gelöscht, bleibt sein Wunsch ohne
  Namen stehen. Ergebnisse von **Probetests** bleiben nur im Browser und kommen nie zum Server.
- **Tutor-Fragen** gehen an Anthropic (USA). Im Chat steht deshalb der Hinweis, keine persönlichen
  Daten einzugeben. Laut Anthropic werden API-Daten nicht zum Training verwendet.
- **Geheimnisse** stehen nur in `.env` auf dem Server (Rechte 600), nie im Git.
- **Verschlüsselt bzw. nur als Hash in der Datenbank** (Schlüssel aus `BETTER_AUTH_SECRET`, `lib/geheim.ts`):
  - Passwörter: argon2id-Hash.
  - SMTP-Passwort, KI-Key, Demo-Passwort, Inhalte der Mail-Warteschlange (enthalten Passwort- und Einladungslinks):
    AES-256-GCM.
  - Kalender-Abo- und Einladungslinks: nachgeschlagen über einen SHA-256-Hash, der Link selbst liegt nur verschlüsselt
    (fürs Anzeigen im Konto bzw. „Link kopieren“).
  - Tokens für „Passwort vergessen“ und „Passwort festlegen“: nur als SHA-256-Hash (Better Auth `storeIdentifier: "hashed"`).
  - Ältere Klartext-Zeilen stellt der stündliche Aufräum-Job um (`altlastenVerschluesseln` in `lib/aufraeumen.ts`).
  - **Neuer Schlüssel per Knopf** (Admin → Einstellungen → Sicherheit → „Neuer Hauptschlüssel“, oder am Server
    `bash scripts/schluessel-wechseln.sh`): sichert die Datenbank, hält die App kurz an (~10 Sekunden), schlüsselt
    in einer Transaktion alles um (alle Textspalten mit `v1:…`, dazu Zwei-Faktor-Schlüssel und Ersatzcodes), schreibt
    den neuen Schlüssel in die `.env` und startet die App. Alle sind danach abgemeldet. Klappt etwas nicht, bleibt alles
    beim Alten. Der alte Schlüssel liegt in `backups/.schluessel-alt-<Zeit>` (Rechte 600) – nur nötig, wenn man ein
    Backup von vor dem Wechsel einspielt (dann diesen Schlüssel in die `.env`, Backup einspielen, danach wieder wechseln).
  - Wird `BETTER_AUTH_SECRET` von Hand geändert, sind diese Werte nicht mehr lesbar: SMTP-Passwort und KI-Key neu
    eintragen, Kalender-Links und offene Einladungen neu erstellen.
- **Zwei-Faktor-Anmeldung (freiwillig):** Jede und jeder kann sie im Konto einschalten („Zwei-Faktor-Anmeldung“): QR-Code
  mit einer Authenticator-App scannen (Google/Microsoft Authenticator, Aegis …), mit dem ersten Code bestätigen, dazu
  10 Ersatzcodes für den Notfall (jeder geht einmal). Danach fragt der Login nach dem Passwort zusätzlich nach dem Code;
  „Diesem Gerät 30 Tage vertrauen“ ist möglich. Nach 5 falschen Codes 15 Minuten Pause. Schlüssel und Ersatzcodes liegen
  verschlüsselt in der Datenbank (Better Auth, Plugin `twoFactor`). Handy weg und keine Ersatzcodes? Admin → Personen →
  „🔐 Zwei-Faktor zurücksetzen“ (steht als Warnung im Protokoll). Niemand wird gezwungen; die Sicherheits-Ampel empfiehlt
  es für Admins.
- **Sicherheits-Ampel** (Admin → Einstellungen → Sicherheit, `lib/sicherheit.ts`): Zwei-Faktor der Admins und Lehrkräfte,
  HTTPS, Updates der App, fail2ban, SSH nur mit Schlüssel, automatische Updates des Servers, Firewall, Backup außer Haus
  (verschlüsselt?), Alter des Hauptschlüssels, falsche Anmeldungen der letzten 24 Stunden – jeweils mit dem Weg zur Lösung.
  Den Zustand des Servers meldet `scripts/server-pflege.sh` (nur, was ohne Passwort lesbar ist).
- **fail2ban** (`sudo bash scripts/haerten.sh`): sperrt Adressen an der Firewall nach 5 falschen SSH-Logins, nach 20
  falschen Anmeldungen bzw. Zwei-Faktor-Codes auf der Lernseite in 10 Minuten (1 Stunde, Wiederholungstäter länger) und
  nach 3 Zugriffen auf typische Lücken-Adressen wie `/wp-login.php` oder `/.env` (1 Tag). Die Lernseiten-Sperren lesen
  das nginx-Log – also `haerten.sh` nach `nginx-einrichten.sh` (nochmal) laufen lassen.
- **Pakete aktuell halten:** Dependabot (`.github/dependabot.yml`) öffnet jeden Montag Pull Requests für neue Versionen
  (npm, Docker-Images, GitHub Actions), Sicherheits-Updates sofort. Die Tests laufen darauf automatisch; die CI prüft
  zusätzlich mit `npm audit`, ob Pakete der App bekannte Lücken ab „hoch“ haben.
- **Bot-Schutz** für alle öffentlichen Formulare (Login, Registrieren, Passwort vergessen, Schul-Anfrage, Demo starten),
  ohne fremde Dienste und ohne Cookie (`lib/botschutz.ts`, im Browser `lib/browser/botschutz.ts`): Der Server stellt
  eine signierte Rechenaufgabe (Proof-of-Work, Prinzip wie ALTCHA), der Browser löst sie beim Ausfüllen (~0,1–1 s).
  Der Server prüft vor der Verarbeitung Signatur, Ablauf (20 Min.), Lösung und dass jede Aufgabe nur einmal gilt –
  beim Login schon bevor das Passwort geprüft wird. Dazu ein unsichtbares Feld („Honigtopf“). Schwierigkeit:
  `SCHWIERIGKEIT` in `lib/botschutz.ts`.
- **Eingaben werden am Server geprüft**, auch wenn das Formular im Browser schon prüft (`lib/eingaben.ts`):
  - Jede Server-Funktion („use server“) prüft am Anfang Typ und Länge jedes Arguments (`pruefeZahl`, `pruefeText`,
    `pruefeWahr`, `pruefeAuswahl`, `pruefeFormular` …). Passt etwas nicht – Text statt Zahl, Kommazahl, Objekt, zu lang,
    Wert nicht in der erlaubten Liste –, wird die Anfrage abgelehnt, bevor irgendetwas passiert.
  - Das genaue Format (E-Mail, Benutzername, Fach, Datum, Klasse 1–8 …) prüfen danach die zod-Schemas der Funktionen.
  - Bereinigt werden nur Steuerzeichen (z. B. das Null-Byte). HTML wird nicht entfernt, weil React jede Ausgabe maskiert.
  - API-Routen: IDs in der Adresse nur aus Ziffern (`idAusText`), Datei-Uploads mit Größe, Dateiart, Dateiname und Titel.
  - Neue Server-Funktion? Am Anfang die passenden `pruefe…`-Aufrufe einbauen.
- **Nur nötige Daten an den Browser:**
  - Seiten geben Client-Komponenten nur ausgewählte Felder (z. B. Lehrkräfte als `{id, name}`), nie ganze
    Datenbankzeilen; Passwort-Hashes, Tokens, verschlüsselte Werte und Sitzungsdaten kommen in keiner Seite vor.
    E-Mail-Adressen anderer Personen sieht nur der Admin.
  - `/api/auth/*` (`app/api/auth/[...all]/route.ts`): Nur die Pfade, die der Browser braucht (Anmelden mit
    E-Mail/Benutzername, Abmelden, Passwort ändern, Zwei-Faktor ein/aus, Code prüfen, neue Ersatzcodes); alle übrigen
    Better-Auth-Endpunkte (u. a. `get-session`, `list-sessions`, `admin/*`, `two-factor/get-totp-uri`,
    `two-factor/view-backup-codes`) antworten mit 404. Aus den Antworten werden `token`, `session` und `user` entfernt –
    die Sitzung gibt es nur als httpOnly-Cookie.
  - Nutzersuche für Lehrkräfte (`lib/nutzer-suche.ts`): Name, Benutzername, Nummer und Klassen, keine E-Mail-Adresse;
    nach einer Adresse lässt sich nur als Ganzes suchen.
  - „Meine Daten herunterladen“ enthält nur eigene Daten, ohne Passwort-Hash und ohne Sitzungs-Tokens.
- **Datei-Uploads** (Material, Abgaben, Mitschriften, Schularbeitsplan, Tutor-Foto), alles am Server:
  - Nur Endungen aus einer festen Liste je Upload (`MATERIAL_TYPEN` in `lib/material.ts`, `DATEI_TYPEN` in
    `lib/abgaben.ts`, `ERLAUBT` in `lib/mitschriften.ts`). Kein HTML, SVG, JavaScript oder Programm.
  - Zusätzlich wird der **Inhalt** geprüft (`lib/dateipruefung.ts`): Die ersten Bytes müssen zur Endung passen
    („Magic Bytes“). Eine umbenannte HTML-Seite oder `.exe` wird mit 415 abgelehnt und sofort gelöscht.
  - Größe: Content-Length vorab und die tatsächlich empfangenen Bytes (Grenze pro Rolle, `maxDateiMb(rolle)` in
    `lib/material-einstellungen.ts`, für Material, Mitschriften und Abgaben; Videos eigene Grenze), dazu Tageslimits.
    Alle Uploads kommen als roher Inhalt und werden gestreamt (`lib/hochladen.ts`), ab 16 MB in Teilen mit Fortsetzen
    (`lib/teil-upload.ts`) – keine Datei liegt je ganz im Arbeitsspeicher.
  - Speicherort: `uploads/` (Docker-Volume `/app/uploads`), außerhalb von `public/` und nie direkt von Caddy
    ausgeliefert. Dateiname ist eine zufällige UUID plus geprüfte Endung, Rechte 600; der Original-Name steht nur
    in der Datenbank. Kein Teil der App führt diese Dateien aus.
  - Ausgeliefert nur über Routen mit Login- und Rechteprüfung, mit festem Content-Type aus der Liste (nie dem vom
    Browser gemeldeten), `X-Content-Type-Options: nosniff`; Material mit `Content-Security-Policy: sandbox`; was der
    Browser nicht anzeigen soll, kommt als Download.
- **Schutz vor Cross-Site-Scripting (XSS):**
  - Nutzertexte (Wünsche, Fragen, Kommentare, Namen, Chats …) zeigt React immer als Text an, nie als HTML.
    `dangerouslySetInnerHTML` gibt es nur für den QR-Code (SVG aus der Bibliothek `qrcode`, ohne Nutzertext).
  - Markdown (Lernseiten, Tutor) über `components/bloecke/Md.tsx`: rohes HTML wird nicht ausgeführt, Bilder sind aus,
    Links nur mit sicheren Protokollen (kein `javascript:`/`data:`). KaTeX läuft ohne `trust`.
  - Links aus der Datenbank (Link-Bausteine, Link-Material) werden beim Speichern UND beim Anzeigen geprüft: nur http(s).
    Der Merkzettel aus dem Browser-Speicher zeigt nur Adressen auf dieser Seite.
  - E-Mails: jeder Wert wird mit `h()` in `lib/mail-vorlagen.ts` maskiert.
  - Hochgeladene Dateien: nur Dateiarten aus einer festen Liste (kein HTML, kein SVG), `nosniff`; Material zusätzlich
    mit eigener CSP (`sandbox`).
  - **Content-Security-Policy mit Nonce** (`lib/csp.ts`, gesetzt in `proxy.ts`): Skripte nur vom eigenen Server oder mit
    dem Nonce der Anfrage – ein eingeschleustes `<script>` oder `onerror=` liefe also selbst dann nicht, wenn HTML
    durchrutscht. Ausnahme: die Lernseiten aus dem Ordner `inhalte/` (vom Betreiber, nicht von Nutzern) dürfen
    eingebettete Skripte für ihre Übungen verwenden.
- **Rate-Limits** (am Server, `lib/versuchsbremse.ts` → `GRENZEN`; Antwort 429 mit `Retry-After` bzw. ein Hinweis):
  - Login: Better Auth 30 pro 5 Minuten und IP (in der Datenbank), dazu nach 5 Fehlversuchen 15 Minuten Pause pro
    Benutzername. Registrieren 10 pro 15 Minuten und IP. Passwort vergessen 5 pro 15 Minuten und IP und höchstens
    3 Mails pro Stunde an dieselbe Person. Neues Passwort setzen 10 pro 15 Minuten und IP.
  - KI: Tutor 10 Fragen pro Minute und Person (dazu das Tageslimit), KI-Seitenbau 20, Schularbeitsplan auslesen 10,
    Stoff hochladen (Admin) 20, „KI testen“ 10 pro Stunde – dazu die Monatsbudgets.
  - E-Mails: Anfrageformular 3 pro Stunde und IP, Mitteilung per Mail 10, Schüler anlegen 10 Mal, Einladungen per
    Mail 30, Passwort-Links 20 pro Stunde und Person.
  - Ohne Login: Kalender-Abo 60, Besuchsstatistik 120 pro Minute und IP. Alle API-Routen zusammen 300 pro Minute
    und IP (`proxy.ts`).
  - Die IP kommt von Caddy bzw. nginx (überschreiben X-Forwarded-For/X-Real-IP); die App ist nur über 127.0.0.1
    erreichbar, ein selbst mitgeschickter Header kommt also nicht durch. Die Zähler liegen im Speicher und beginnen
    nach einem Neustart neu (ein App-Container).
- **Row-Level-Security** (zweite Sicherung hinter den Prüfungen im Code) auf 18 persönlichen Tabellen
  (Tutor-Chats, Abgaben, Mitschriften, KI-Verbrauch, Kalender-Token …), Regeln in `drizzle/0023_rls_persoenlich.sql`:
  - Abfragen auf diese Tabellen laufen als Rolle `prepped_nutzer` mit der angemeldeten Person (`lib/db/index.ts`,
    `lib/db/rls.ts`). Dann gilt: eigene Zeilen; bei Abgaben und Mitschriften auch die Lehrkraft des Kurses; bei
    Statistik-Tabellen der Admin. Tutor-Chats sieht auch der Admin nicht.
  - Ohne Anmeldung sieht eine Abfrage dort nichts. Zeitplan, Aufräumen, Erinnerungen, Demo und das Nachschlagen
    des Kalender-Tokens laufen ausdrücklich als System (`alsSystem()`).
  - Neue persönliche Tabelle? In `RLS_TABELLEN` (lib/db/rls.ts) eintragen und in einer Migration Regeln anlegen.
- **KI und Prompt-Injection** (`lib/ki-sicher.ts`; Tutor, KI-Seitenbau, Stoff hochladen, Schularbeitsplan):
  - Unsere Anweisungen stehen nur im `system`-Feld. Fragen und hochgeladene Dokumente kommen als Nachricht bzw. in
    markierten Blöcken (`<lernmaterial>`, `<material>`, `<plan>` …) und gelten laut Systemprompt als Daten, nicht als
    Anweisungen (`DATEN_REGEL`). Text in diesen Blöcken wird entschärft (`datenText`), damit er den Block nicht mit
    einem eigenen `</lernmaterial>` beenden kann; Titel in Attributen gehen durch `datenAttribut`.
  - Tutor: Vom Browser zählt nur die neue Frage. Der frühere Verlauf kommt aus dem gespeicherten, eigenen Gespräch in
    der Datenbank – erfundene „frühere Antworten“ der KI gehen so nicht an die KI.
  - Die Antwort der KI gilt als nicht vertrauenswürdig: nie ausgeführt, nie als HTML eingefügt. Tutor-Antworten als
    Markdown ohne HTML, Links darin nur als Text mit Ziel-Adresse (nicht klickbar). Seiten, Stoff-Pläne und Termine
    müssen ein festes JSON-Schema (zod) erfüllen; die KI kann keine Links, Videos oder Bilder anlegen. Die Lehrkraft
    bzw. der Admin sieht alles in einer Vorschau, bevor es übernommen wird.
- **Nur HTTPS:**
  - Caddy holt das Zertifikat selbst und leitet http:// auf https:// um. Mit nginx macht das certbot
    (`scripts/nginx-einrichten.sh`, `--redirect`).
  - Zusätzlich die App selbst (`proxy.ts`): Meldet der Proxy `X-Forwarded-Proto: http`, antwortet sie mit 308 auf
    https:// statt die Seite auszuliefern – auch wenn nginx noch kein Zertifikat hat.
  - `Strict-Transport-Security` (1 Jahr) lässt Browser die Seite danach nur noch über HTTPS öffnen; Cookies sind
    `Secure`; die CSP enthält `upgrade-insecure-requests`. Die App selbst ist nur über 127.0.0.1 erreichbar.
  - Die Adresse für Links in E-Mails (Admin → E-Mail) muss mit https:// beginnen.
- **Sicherheits-Header** (`next.config.ts`, CSP in `lib/csp.ts`):
  | Header | Wert | Wozu |
  |---|---|---|
  | Content-Security-Policy | Seiten: nur eigene Dateien, Skripte nur mit Nonce; API: `default-src 'none'` | Eingeschleuste Skripte laufen nicht; nichts von fremden Servern |
  | Strict-Transport-Security | `max-age=31536000; includeSubDomains` | Browser verwendet ein Jahr lang nur HTTPS |
  | X-Frame-Options / `frame-ancestors` | `SAMEORIGIN` / `'self'` | Keine fremde Seite kann Prepped unsichtbar einbetten (Clickjacking) |
  | X-Content-Type-Options | `nosniff` | Browser errät keine Dateitypen – eine „Textdatei“ läuft nie als Skript |
  | Referrer-Policy | `same-origin` | Fremde Seiten erfahren nicht, von welcher Prepped-Seite jemand kommt |
  | Permissions-Policy | Kamera, Mikrofon, Standort … aus | Auch eingebettete Inhalte können diese nicht anfragen |
  | Cross-Origin-Opener-Policy | `same-origin` | Fremde Fenster bekommen keinen Zugriff auf dieses Fenster |
  | Cross-Origin-Resource-Policy | `same-origin` | Bilder, PDFs und Material lassen sich nicht auf fremden Seiten einbinden |
  | X-Permitted-Cross-Domain-Policies | `none` | Keine Freigaben für alte Plugins (Flash, PDF-Reader) |
- **Fehler im Betrieb** (`lib/fehler.ts`, `instrumentation.ts`, `app/error.tsx`, `app/global-error.tsx`):
  - Nutzer sehen nur „Das hat nicht geklappt“ mit einer Fehler-Nummer. Der Admin findet die Nummer unter
    *Admin → Protokoll* (Suchfeld) mit der kurzen Meldung und Ursache – ohne Stacktrace und ohne Werte aus SQL-Abfragen.
    Alles Weitere steht im Server-Log (`cd ~/SacreLernen && docker compose logs app | grep -A 30 "<Nummer>"`).
  - Meldungen, die für Nutzer gedacht sind („Dieser Kurs gehört nicht zu dir.“), werden als `NutzerFehler` geworfen –
    nur deren Text geht an den Browser. Neue Fehlermeldung für Nutzer? `throw new NutzerFehler("…")`.
  - Ausnahme mit Absicht: Funktionstest und Mail-Protokoll im Admin-Bereich zeigen technische Details (nur der Admin).
- **Produktion:** `NODE_ENV=production` im Image, keine Source-Maps im Browser (`.next/static` enthält keine `.map`),
  kein `X-Powered-By`. `.git`, `.env`, Quellcode und `uploads/` sind nicht abrufbar: Ausgeliefert wird nur, was
  Next.js aus `public/` und `.next/static` liefert; `.git` und `.env` kommen gar nicht erst ins Image (`.dockerignore`).
- **Firewall:** nur 22 (SSH), 80 und 443 sind offen. Die Datenbank ist von außen nicht erreichbar
  (kein Port in `docker-compose.yml` freigegeben). Achtung: Docker umgeht ufw für Ports, die in
  `docker-compose.yml` unter `ports:` stehen. Gib dort also nie weitere Ports frei.
- **Account löschen:** Admin-Bereich → Nutzer → Löschen. Die Statistik pro Thema bleibt erhalten,
  ist dann aber keinem Namen mehr zugeordnet.
