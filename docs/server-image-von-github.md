# Fertiges Image von GitHub holen (statt am Server bauen)

[← zurück zu Betrieb](betrieb.md)

**Warum:** Bisher baut der Server die App nach jedem Merge selbst. Das belegt die eine CPU minutenlang, und beide Seiten
(prepped.at und Sacré Coeur) ruckeln. Jetzt baut GitHub die App (`.github/workflows/image.yml`) und legt das fertige
Image in die GitHub-Paketablage `ghcr.io/puffybooy/prepped`. Der Server lädt es nur noch herunter – das dauert Sekunden
und kostet fast keine Rechenzeit.

**Was sich ändert:** nichts an der Bedienung. Auto-Update, „Jetzt aktualisieren“, „Zurück zur vorigen Version“ und das
Testsystem funktionieren wie bisher. Neu ist nur: Nach grünen Tests wartet das Auto-Update, bis das Image auf GitHub
fertig ist (Hinweis unter Admin → Updates), und spielt es dann ein.

Die Einrichtung machst du **einmal**. Dauert ca. 10 Minuten.

---

## Schritt 1: Passt der Prozessor?

Am Server (per SSH):

```bash
uname -m
```

- Zeigt es **`aarch64`**: passt, weiter mit Schritt 2.
- Zeigt es **`x86_64`**: auf GitHub im Repository → *Settings* → *Secrets and variables* → *Actions* → Reiter
  *Variables* → *New repository variable*: Name `BILD_PLATTFORM`, Wert `linux/amd64`. Danach einmal etwas auf `main`
  pushen (oder unter *Actions* → *Image* → *Run workflow*), damit ein passendes Image gebaut wird.

## Schritt 2: Gibt es schon ein Image?

Auf GitHub unter *Actions* → *Image*: Der letzte Lauf auf `main` muss grün sein. (Er läuft bei jedem Push auf `main`,
`sacre-coeur`, `test` und `test-sc` – aber erst, sobald diese Änderung auf dem jeweiligen Zweig ist.)

## Schritt 3: Schlüssel zum Lesen anlegen (auf GitHub)

Das Paket ist privat (das stellt man beim Paket selbst ein, unabhängig vom öffentlichen Repository). Der Server braucht darum einen Schlüssel, der **nur lesen** darf:

1. github.com → rechts oben dein Bild → *Settings* → ganz unten links *Developer settings* →
   *Personal access tokens* → *Tokens (classic)* → *Generate new token* → *Generate new token (classic)*.
2. *Note*: `Server prepped – Image lesen`
3. *Expiration*: z. B. 1 Jahr (trag dir das Ablaufdatum in den Kalender – siehe [Wenn etwas nicht klappt](#wenn-etwas-nicht-klappt)).
4. Bei den Häkchen **nur** `read:packages` anhaken. Sonst nichts.
5. *Generate token* → den Schlüssel (fängt mit `ghp_` an) kopieren. Er wird nur einmal angezeigt.

Der Schlüssel kommt **nicht** in das Repository und nicht in die `.env` – nur in Schritt 4 in die Anmeldung von Docker.

## Schritt 4: Am Server bei GitHub anmelden

Das Auto-Update läuft als der Benutzer, dem der Projektordner gehört (meist `ubuntu` oder `opc` – der, mit dem du dich
per SSH einloggst). Nachsehen:

```bash
stat -c %U ~/Prepped
```

Als **genau dieser Benutzer** (also **ohne** `sudo`):

```bash
docker login ghcr.io -u PuffyBooy
```

Bei `Password:` den Schlüssel aus Schritt 3 einfügen (er wird beim Tippen nicht angezeigt) und Enter. Es soll
`Login Succeeded` kommen. (Der Hinweis „stored unencrypted“ ist in Ordnung: der Schlüssel kann nur Images lesen.)
Eine Anmeldung reicht für beide Installationen.

Zeigt `stat` einen anderen Benutzer als deinen, stattdessen: `sudo -u <benutzer> -H docker login ghcr.io -u PuffyBooy`

## Schritt 5: Probe – lässt sich das Image holen?

```bash
docker pull ghcr.io/puffybooy/prepped:main
```

Es lädt herunter und endet ohne Fehler? Dann passt alles. (`denied` oder `unauthorized` → Schritt 4 wiederholen;
`no matching manifest` → Schritt 1.)

## Schritt 6: Einschalten für das neue Prepped (`~/Prepped`)

```bash
cd ~/Prepped
echo 'APP_BILD_QUELLE=ghcr.io/puffybooy/prepped' >> .env
bash scripts/deploy.sh
```

Im Protokoll steht jetzt `Fertiges Image für … von GitHub holen` und `3/5 Fertiges Image übernehmen (… am Server wird
nicht gebaut)`. Ab jetzt macht das Auto-Update das von selbst.

## Schritt 7: Sacré Coeur (`~/SacreLernen`) – erst später

Der Zweig `sacre-coeur` bekommt diese Änderung erst, wenn sie dorthin übernommen wird (Merge von `main` nach
`sacre-coeur`). Vorher baut GitHub für Sacré Coeur kein Image, und das alte `deploy.sh` dort kennt die Einstellung nicht.
Darum erst **nachdem** der Merge auf `sacre-coeur` eingespielt ist und unter *Actions* → *Image* ein grüner Lauf auf
`sacre-coeur` steht:

```bash
docker pull ghcr.io/puffybooy/prepped:sacre-coeur
cd ~/SacreLernen
echo 'APP_BILD_QUELLE=ghcr.io/puffybooy/prepped' >> .env
bash scripts/deploy.sh
```

Bis dahin baut Sacré Coeur wie bisher am Server.

---

## Zurückschalten (wieder am Server bauen)

In der `.env` der Installation die Zeile `APP_BILD_QUELLE=…` löschen (oder ein `#` davor setzen):

```bash
cd ~/Prepped
sed -i 's/^APP_BILD_QUELLE=/# APP_BILD_QUELLE=/' .env
```

Ab dem nächsten Update baut der Server wieder selbst – wie früher. Sofort: `bash scripts/deploy.sh`.
„Zurück zur vorigen Version“ (Admin → Updates oder `bash scripts/deploy.sh --vorher`) geht in beiden Fällen gleich.

## Wenn etwas nicht klappt

Die bisherige Version läuft immer weiter. Den Grund zeigt Admin → Einstellungen → Updates, ausführlich:
`journalctl -u prepped-update@prepped -n 50` (Sacré Coeur: `prepped-update@sacrelernen`).

| Meldung | Was tun |
|---|---|
| „wartet auf das fertige Image von GitHub“ | normal, ein paar Minuten nach dem Push. Dauert es über 30 Minuten: auf GitHub unter *Actions* → *Image* nachsehen, ob der Lauf rot ist. |
| „Kein Zugriff … nicht bei ghcr.io angemeldet oder Schlüssel abgelaufen“ | Schlüssel abgelaufen? Neuen anlegen (Schritt 3) und Schritt 4 wiederholen. Danach „Jetzt aktualisieren“. |
| „passt nicht zum Prozessor dieses Servers“ | Schritt 1 |
| „ist nicht auf GitHub abrufbar“ | Lauf *Image* für diesen Commit rot oder nicht gelaufen? Auf GitHub neu starten (*Re-run jobs*), dann „Jetzt aktualisieren“. |

Notfall, GitHub geht gar nicht: [zurückschalten](#zurückschalten-wieder-am-server-bauen) – dann baut der Server wieder selbst.

Wie lange `deploy.sh` von Hand auf das Image wartet, stellt `APP_BILD_WARTEN` (Sekunden) in der `.env` ein – Standard
1200 (20 Minuten).
