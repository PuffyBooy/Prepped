# Sacré Coeur auf main umstellen

Sacré Coeur (`sacrecoeur.prepped.at`, Ordner `~/SacreLernen` am Server) läuft noch mit dem alten Zweig `sacre-coeur`.
Ab jetzt soll dieselbe Installation den Code von **main** nutzen, als **Schul-Installation**. Die Datenbank bleibt dieselbe,
niemand verliert Konten, Abgaben, Mitschriften oder Chats.

Was der Code dafür schon selbst macht (du musst nichts davon von Hand tun):

- **Migrationen**: Die Datenbank von Sacré Coeur hat zwei eigene Migrationen, die auf main anders nummeriert sind.
  `scripts/migrate-bruecke.ts` erkennt das beim Update und führt die zwei fehlenden Migrationen von main nach. Danach
  laufen die normalen Migrationen. Auf prepped.at passiert dabei nichts.
- **Schule einrichten** (`scripts/schul-einrichtung.ts`, nur mit `SCHUL_INSTALLATION` in der `.env`): Bei jedem Update
  wird die Schule „Sacré Coeur“ angelegt, falls es sie noch nicht gibt (offiziell, mit Schul-Plan). Alle echten Konten,
  die noch keine Schule haben, kommen dazu, bestätigt. Rollen: Lehrkraft bleibt Lehrkraft, Admin wird Schul-Admin, alle
  anderen sind Schüler. Klassen und Kurse ohne Schule kommen auch dazu. Was schon zugeordnet ist, bleibt, wie es ist.
- **Lerninhalte**: Auf main ist der Ordner `inhalte/` leer. Die Inhalte von Sacré Coeur (Biologie, Chemie, Latein,
  Mathematik) holt `scripts/schul-inhalte.sh` vom Zweig `sacre-coeur` in den Ordner `schul-inhalte/`. Die App liest
  sie von dort. Der Ordner `vorlagen/` wird nicht gebraucht, er war nur ein Design-Beispiel.

Im Update-Protokoll stehen dazu Zeilen wie
`Umzug Sacré Coeur: … 0043_gruppen: ausgeführt und eingetragen.` und
`Schul-Installation „sacre-coeur“ (Schule 1, neu angelegt): 412 Personen neu zugeordnet, …`.

Alle Befehle unten laufen am Server im Ordner von Sacré Coeur:

```bash
cd ~/SacreLernen
```

---

## Teil 1: Zuerst im Testsystem ausprobieren (test-sc.prepped.at)

Das Testsystem ist eine Kopie mit entschärften Daten (siehe `scripts/testsystem.sh`). Die echte Seite merkt nichts davon.

Solange `~/SacreLernen` noch auf `sacre-coeur` steht, nimmt das Testsystem die alte `docker-compose.yml`. Dort fehlen
die neuen Einstellungen. Darum legst du für den Test eine kleine Zusatz-Datei an.

1. **Lerninhalte holen.** Das Skript gibt es nur auf main, darum kurz ausleihen:

   ```bash
   git fetch origin main
   git show origin/main:scripts/schul-inhalte.sh > scripts/schul-inhalte.sh
   bash scripts/schul-inhalte.sh
   rm scripts/schul-inhalte.sh
   ```

   Es sollte stehen: `Fertig: 74 Dateien … in schul-inhalte/.` Das `rm` am Ende ist wichtig, sonst klappt später
   `git checkout main` nicht.

2. **Zusatz-Datei für den Test anlegen** (alles auf einmal kopieren und einfügen):

```bash
cat > docker-compose.schultest.yml <<'EOF'
# Nur für den Test von main, solange ~/SacreLernen noch auf sacre-coeur steht. Nach dem Umstieg löschen.
services:
  app:
    environment:
      SCHUL_INSTALLATION: ${SCHUL_INSTALLATION:-}
      INHALTE_ORDNER: ${SCHUL_INHALTE:+/app/schul-inhalte}
    volumes:
      - ${SCHUL_INHALTE:-./inhalte}:/app/schul-inhalte:ro,z
EOF
```

3. **`.env` ergänzen** (mit `nano .env`):

   - Neue Zeilen:
     ```
     SCHUL_INSTALLATION=sacre-coeur
     SCHUL_INHALTE=./schul-inhalte
     ```
   - Die Zeile `COMPOSE_FILE=` um die Zusatz-Datei verlängern, also z. B.
     `COMPOSE_FILE=docker-compose.yml:docker-compose.intern.yml:docker-compose.schultest.yml`
     (gibt es keine `COMPOSE_FILE`-Zeile: `COMPOSE_FILE=docker-compose.yml:docker-compose.schultest.yml`).

   Die alte Version der echten Seite liest diese Werte nicht, für sie ändert sich nichts.

4. **Testsystem mit main starten**

   ```bash
   bash scripts/testsystem.sh start-zweig main
   ```

   Dauert 10–20 Minuten. Fortschritt: Admin → Einstellungen → Updates. Danach folgt das Testsystem main von selbst.

5. **Prüfen** auf https://test-sc.prepped.at:
   - Admin und Lehrkräfte melden sich wie gewohnt an (Schülerkonten heißen im Test „Person 1042“, siehe Testsystem).
   - Logo/Name „Sacré Coeur“ ist zu sehen, die Fächer Biologie, Chemie, Latein, Mathematik mit ihren Themen sind da.
   - Klassen, Kurse, Prüfungen sind da. Admin → Schulen: „Sacré Coeur“ mit allen Personen.
   - Geht etwas schief, steht der Grund in Admin → Updates (oder `cat backups/.testsystem-fehler.txt`).

6. **Testsystem wieder löschen**, wenn alles passt: `bash scripts/testsystem.sh stopp`

---

## Teil 2: Die echte Seite umstellen

Am besten abends, wenn wenig los ist. Die Seite ist dabei nicht weg: das Update tauscht sie ohne Lücke aus.

1. **Automatisches Update kurz anhalten** (damit es nicht dazwischenfunkt):

   ```bash
   sudo systemctl stop prepped-update@sacrelernen.timer
   ```

2. **Sicherung machen** und den Dateinamen merken:

   ```bash
   bash scripts/backup.sh
   ls -t backups/*.dump | head -1
   ```

3. **Lerninhalte**: `ls schul-inhalte` zeigt biologie, chemie, latein, mathematik (sonst Teil 1, Schritt 1)

4. **`.env` prüfen** (`nano .env`):
   - Muss drin sein: `SCHUL_INSTALLATION=sacre-coeur` und `SCHUL_INHALTE=./schul-inhalte`
   - `COOKIE_DOMAIN=prepped.at` **bleibt** (so bleiben alle angemeldet). `INTERN_GEHEIMNIS` bleibt auch.
   - `COMPOSE_FILE=`: `:docker-compose.schultest.yml` wieder **wegnehmen** (main hat das schon eingebaut).
   - Steht dort `AUTO_UPDATE_ZWEIG=sacre-coeur` oder `TEST_ZWEIG=test-sc`: auf `main` ändern bzw. die Zeile löschen.
   - Alles andere bleibt. Neu und freiwillig (siehe `.env.example` auf main): Sentry, Google/Apple-Login, `DB_…`.

   Danach: `rm -f docker-compose.schultest.yml`

5. **Auf main wechseln**

   ```bash
   git status            # außer „schul-inhalte/“ sollte nichts geändert sein; sonst erst fragen
   git fetch origin main
   git checkout main
   ```

   Der Ordner `inhalte/` ist danach fast leer. Das ist richtig, die Inhalte liegen in `schul-inhalte/`.

6. **Update einspielen**

   ```bash
   bash scripts/deploy.sh
   ```

   Am Ende sollte `Migrationen fertig.` und `Schul-Installation „sacre-coeur“ …` im Text stehen. Schlägt etwas fehl,
   läuft die alte Version einfach weiter.

7. **Automatisches Update wieder an, jetzt für main**

   ```bash
   sudo bash scripts/auto-update-einrichten.sh --zweig main
   ```

8. **Prüfen** auf https://sacrecoeur.prepped.at (wie in Teil 1, Schritt 5), dazu:
   - Bist du noch angemeldet? Kann sich eine Schülerin normal anmelden?
   - Sind alte Abgaben, Mitschriften und Tutor-Chats da?
   - `docker compose logs --tail 50 app worker` zeigt keine roten Fehler.

---

## Zurück, falls etwas nicht passt

Die Datenbank hat jetzt die Ergänzungen von main. Die alte Version kommt damit meist zurecht, sicher ist aber nur der
Weg mit der Sicherung aus Teil 2, Schritt 2:

```bash
sudo systemctl stop prepped-update@sacrelernen.timer
git checkout sacre-coeur
bash scripts/restore.sh backups/<datei-aus-schritt-2>.dump
SKIP_PULL=1 bash scripts/deploy.sh
sudo bash scripts/auto-update-einrichten.sh --zweig sacre-coeur
```

`restore.sh` macht vorher selbst noch eine Sicherung vom jetzigen Stand. Was seit dem Umstieg neu eingegeben wurde,
ist danach weg. `SCHUL_INSTALLATION` und `SCHUL_INHALTE` dürfen in der `.env` bleiben (die alte Version ignoriert sie).

---

## Gut zu wissen

- **Doppelte Benutzernamen**: Main schützt Namen gegen Verwechsler (`lena.maier` = `lena_maier`). Gibt es so etwas
  schon, steht beim Update eine Warnung mit den Namen. Anmelden geht weiter, nur das neuere Konto ist nicht geschützt.
- **Kurz-IDs**: Migration 0054 vergibt jedem Konto eine zufällige Kurz-ID. Ganz selten (etwa 1 zu 10 000) gibt es dabei
  eine doppelte. Dann bricht das Update ab, nichts ist verändert, die alte Version läuft weiter. Einfach
  `bash scripts/deploy.sh` noch einmal: die IDs werden neu ausgelost.
- **Neue Inhalte von Sacré Coeur**: Werden Inhalte auf dem Zweig `sacre-coeur` geändert, holt sie
  `bash scripts/schul-inhalte.sh --neu` (danach `docker compose restart app worker`).
- **Probelauf**: Die Umstellung wurde vorher an einer Kopie der Test-Datenbank von Sacré Coeur geprüft: alle 65
  Migrationen eingetragen, gleiche Tabellen wie eine frische main-Datenbank, keine Zeile verloren, zweiter Lauf ändert nichts.

---

## Später: Login-Cookie nur noch für sacrecoeur.prepped.at (Plan 5.4 Schritt 6)

Seit dem Umschalten gilt das Login-Cookie von Sacré Coeur für ganz `prepped.at` (`COOKIE_DOMAIN=prepped.at`), damit
beim Umzug niemand abgemeldet wurde. Danach reicht der eigene Host. So geht es nicht mehr an andere Adressen unter
prepped.at (HQ, Mailserver, Testseiten).

In `~/SacreLernen/.env` die Zeile `COOKIE_DOMAIN=prepped.at` ersetzen durch:

```
COOKIE_PRAEFIX=sc
COOKIE_DOMAIN_ALT=prepped.at
```

Danach `docker compose up -d` (liest die `.env` neu). Beim nächsten Aufruf übernimmt jeder Browser sein Login-Cookie
einmal auf `sacrecoeur.prepped.at` und löscht das alte für `prepped.at` (`proxy.ts`, `lib/login-cookie.ts`). Niemand
wird abgemeldet. Folge: Wer bei Sacré Coeur angemeldet ist und `prepped.at` öffnet, wird nicht mehr automatisch
weitergeleitet. Der Link „Sacré Coeur? Hier anmelden“ auf dem Login von prepped.at bleibt.

`COOKIE_DOMAIN_ALT` kann nach etwa einem Monat wieder raus. Zurück geht es jederzeit mit der alten Zeile.
