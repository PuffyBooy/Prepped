# Mega-Plan: Prepped für alle Schulen (Stand 28.11.2026)

Ziel: **ein** Prepped auf `prepped.at` für viele Schulen in Österreich, mit zwei Wegen hinein:
**(A) Schulen** (Lehrkräfte, Klassen, Freigabe; Schule = Verantwortliche, Prepped = Auftragsverarbeiter) und
**(B) Schüler ohne Schulvertrag** (eigene Gruppen, Mitschriften hochladen, KI baut Lernseiten).
Geschäftsmodell: Startphase gratis → Userbase → Freemium → Schul-Plan → später Marktplatz Lernapps (OeAD).

Dieser Plan baut auf dem auf, was schon da ist ([umbau-plan.md](umbau-plan.md), [plattform-plan.md](plattform-plan.md)).
Noch kein Feature-Code. Die offenen Fragen stehen am Ende (Abschnitt 10) – erst danach geht es mit Etappe 0 los.

---

## 1. Was es schon gibt (wird weiterverwendet, nicht neu gebaut)

| Bereich | Was da ist | Wo |
|---|---|---|
| Konten & Login | Better Auth (Benutzername **oder** E-Mail, 2FA, Admin-Plugin, Rate-Limit, Login-Sperre), Mail-Bestätigung, Passwort vergessen, feste Nummer #1001 | `lib/auth.ts`, `lib/session.ts`, `lib/zwei-faktor.ts` |
| Rollen | `user.role` = `admin` / `lehrkraft` / `mitglied`; in Klassen `schueler` / `lehrkraft` | `lib/db/schema.ts`, `lib/zugang.ts` |
| Klassen, Kurse | Klasse (Name, Schuljahr, Code, Stufe), Kurs = Fach × Klasse(n) × Lehrkraft(en), Schuljahreswechsel, Einladungslinks/Codes/QR | `lib/klassen.ts`, `lib/kurse.ts`, `lib/einladungen.ts` |
| Abgaben & Prüfungen | Aufgabenblätter, Abgaben mit Foto/PDF, Fragen pro Beispiel; Prüfungen pro Kurs/Klasse, Lernplan, Erinnerungen 7/3/1 Tage, iCal | `lib/abgaben.ts`, `lib/pruefungen.ts`, `lib/erinnerungen.ts`, `lib/kalender.ts` |
| Stoff | Allgemeiner Stoff pro Fach & Stufe aus `inhalte/` (HTML-Seiten, im Speicher), im Browser gebaute Themen/Seiten aus Bausteinen (21 Typen) mit 30 Versionen, Vorschläge an den Admin | `lib/inhalte.ts`, `lib/stoff.ts`, `lib/bloecke.ts` |
| KI-Seitenbau | Material (PDF, Fotos, Word, PPT, GoodNotes, Video, Links) → KI baut Stoff/Lernkarten/Übungen/Probetest als Entwurf; „Mit KI ändern“; Stoff hochladen (Admin) mit Themen-Plan | `lib/ki-bau.ts`, `lib/stoff-bau.ts`, `lib/material.ts` |
| Hintergrund-Arbeit | Job-Warteschlange **in der Datenbank** (Sperren, Wiederholungen, Prioritäten, je Art n gleichzeitig, gesamt 4) – läuft heute **im App-Prozess** | `lib/jobs.ts`, `lib/job-arbeit.ts`, `instrumentation-node.ts` |
| Uploads | Teil-Upload mit Fortsetzen (16-MB-Teile), PDF-Auszug für große PDFs, Verkleinern (Ghostscript/ffmpeg) | `lib/teil-upload.ts`, `lib/pdf-auszug.ts`, `lib/verkleinern.ts` |
| Lernen | Tutor (Seite + Vollbild, Foto, Websuche, mündlich), Lernkarten mit Karteikasten, Übungssets, Fehlerheft, Probetest, Matura-Training, Podcasts/Hörfassung, Formelsammlung, Bedeutungssuche | `lib/tutor.ts`, `lib/matura.ts`, `lib/uebungen.ts`, `lib/podcast.ts` |
| KI-Verwaltung | Modell pro Zweck (Tutor, Seiten), Budget pro Lehrkraft, Tageslimit + Freischaltungen, Kosten pro Anfrage (`ki_nutzung`), Einwilligung vor der ersten KI-Frage | `lib/tutor.ts`, `lib/tutor-kontingent.ts`, `lib/system.ts` |
| Admin | Neues Admin-Menü (Übersicht · Fächer · Klassen · Kurse · Personen · Prüfungen · Postfach · Einstellungen), „Als Nutzer ansehen“, Protokoll, Zustand & Backup, Hintergrund, Updates, Überwachung | `lib/admin-menue.ts`, `app/admin/*` |
| Recht & Datenschutz | Impressum/Datenschutz aus Admin-Einstellungen (Privatperson/Verein/Unternehmen/Schule), Cookie-Wahl, „Meine Daten“, Konto löschen, RLS für persönliche Tabellen | `lib/rechtliches.ts`, `app/datenschutz`, `drizzle/0023_rls_persoenlich.sql`, `lib/db/rls.ts` |
| Schulanfragen | Formular auf der Startseite → Admin → Postfach → Anfragen | `lib/anfragen.ts` |
| Betrieb | `install.sh`, `deploy.sh` mit **Weiche** (Update ohne Lücke, „Zurück“), Auto-Update alle 2 min (systemd), Backups (pg_dump + WAL + restic auf Zweitserver), Testsystem unter `test.DOMAIN`, `haerten.sh`, nginx- oder Caddy-Betrieb | `scripts/*`, `weiche/`, `docker-compose.yml` |
| Demo | `/demo` mit eigener Beispielwelt (2 h), Rundgang | `lib/demo.ts` |
| SEO (kommt morgen) | **Eigener PR am 29.11.2026, 17:00 (Wien)** aus dem Thread „Prepped bei Google auffindbar machen“: `robots.ts`, `sitemap.ts`, `metadataBase`, Titel/Beschreibungen, OG, JSON-LD, professionelles README | (noch nicht in `main`) |

## 2. Was fehlt (kurz)

- **Mehrere Schulen**: keine Tabelle `schule`, keine `schule_id`, RLS nur auf persönlichen Tabellen.
- **Gruppen** von Schülern (ohne Lehrkraft), Rechte pro Gruppe, Stoff/Material/Prüfungen, die einer Gruppe gehören.
- **Zwei Installationen** auf einem Server: Namen sind heute fest verdrahtet (siehe 5.3), Eingang nur für eine Domain.
- **Worker-Container**: Jobs laufen im Web-Prozess; Mitschriften-Upload liest die ganze Datei in den Speicher
  (`app/api/mitschriften/route.ts` → `formData()`, `lib/mitschriften.ts:71` → `arrayBuffer()`) – das ist sehr
  wahrscheinlich der Grund, warum 80–90-MB-PDFs den Server lahmlegen.
- **Pläne, Feature-Flags, Startphase-Schalter, Kostenbremse gesamt/pro Schule**, Modelle pro Plan × Aufgabe.
- **Schulverzeichnis**, Schulstatus, Schul-Admin, Schul-Mail-Domain.
- **Neuer Baukasten** (Vollbild, Drag & Drop, Layout-Blöcke, Vorlagen), **Seitenstile**/Layouts pro Seitentyp.
- **Melden & Moderation** (DSA), Elterneinwilligung unter 14, Prüfung vor dem KI-Bau, EXIF entfernen.
- **Teilen in Stufen**, Vererben an den nächsten Jahrgang, Challenges, Einladungs-/Botschafter-System.
- **Marke** (brand.md, Logo), werbende Startseite, Presse-Bereich, Rechtstexte als versionierte Vorlagen.

---

## 3. Grundsätze

1. **Weiterbauen statt neu bauen.** Klasse, Kurs, Material, Jobs, Teil-Upload, KI-Bau, Bausteine bleiben das Fundament.
2. **Alles im Admin einstellbar** (aus umbau-plan.md). Keine Modellnamen, Limits oder Schwellen im Code – nur Vorgaben.
3. **Die Seiten laufen immer.** Jede Etappe ein PR auf `main`, Migrationen nur ergänzend (alte Version läuft damit noch),
   `backup.sh` vor jeder Migration (macht `deploy.sh` schon), Rückweg mit `deploy.sh --vorher`.
4. **Sacré Coeur bleibt eigenständig** (Branch `sacre-coeur`, `~/SacreLernen`, eigene DB). Dort nur Fixes und Inhalte.
5. **Nichts ist öffentlich**, außer Marketing-, Hilfe- und Rechtsseiten. Datenmodell aber vorbereitet für „öffentlich“.

---

## 4. Datenmodell

### 4.1 Neue Tabellen

```
schule            id, slug (unique), name, ort, plz, bundesland, skz (Schulkennzahl, unique, null bei „ohne Schule“),
                  schultyp (AHS|BHS|MS|…), status (verzeichnis|inoffiziell|aktiv|pilot|partner|zahlend),
                  offiziell bool, subdomain (nur offiziell), logo, mail_domains text[], verzeichnis_stand date,
                  einstellungen jsonb (Löschfristen, KI an/aus, Upload-Limits, AVV-Modus, Verantwortliche/Impressum),
                  erstellt_am
schul_mitglied    schule_id, user_id, rolle (schueler|lehrkraft|schul_admin|botschafter), bestaetigt_durch
                  (mail_domain|code|lehrkraft|admin|null), bestaetigt_am       → eine Person kann an mehreren Schulen sein
plan              id, schluessel (partner|pilot|schule|marktplatz|schueler_gratis|schularbeits_pass|gruppen_pass|matura),
                  name, art (schule|gruppe|person), flags jsonb, limits jsonb, modelle jsonb (Aufgabe → Modell), aktiv
plan_zuweisung    id, plan_id, ziel_art (schule|klasse|person), ziel_id, von, bis, grund (manuell|empfehlung|kauf), notiz
                  → später dockt der Zahlungsanbieter hier an (grund = kauf, extern_id)
ki_budget         ziel_art (gesamt|schule), ziel_id, monat, budget_cent, gewarnt_80 bool, gedrosselt bool
meldung           id, ziel_art (seite|material|gruppe|person|kommentar), ziel_id, grund (urheberrecht|unangemessen|
                  fehler|sonstiges), text, von_user, status (offen|ausgeblendet|abgelehnt|erledigt), begruendung,
                  widerspruch, bearbeitet_von, zeiten                         → DSA-Meldeweg
eltern_einwilligung user_id, eltern_mail, token, bestaetigt_am, widerrufen_am
rechtstext        schluessel (agb|datenschutz|…), version, gueltig_ab, inhalt_md
rechtstext_akzeptiert user_id, schluessel, version, am
seiten_stil       id, schluessel, name, tokens jsonb (für Etappe 1b; eingebaute Stile + eigene)
vorlage           id, art (seite|abschnitt), name, bloecke jsonb, besitzer_art (plattform|schule|klasse|person), besitzer_id
empfehlung        werber_id, geworbener_id, klasse_id, am
schulverzeichnis_import  lauf_id, quelle, am, neu, geaendert, entfernt   (Protokoll der Imports)
```

### 4.2 Bestehende Tabellen erweitern (nur ergänzende Spalten)

- **`klasse` wird die gemeinsame Tabelle für Klasse *und* Gruppe**: neue Spalten `art` (`klasse`|`gruppe`, Vorgabe
  `klasse`), `schule_id` (null = ohne Schule), `besitzer_id` (Gruppe: wer sie erstellt hat), `rechte jsonb`
  (wer darf hochladen, bauen, einladen, Prüfungen anlegen), `verknuepft_mit` (Gruppe → offizielle Klasse),
  `vorgaenger_id` (Vererben an den nächsten Jahrgang), `stil`.
  **Warum eine Tabelle?** Mitglieder, Codes, Einladungen, QR, Prüfungen pro Klasse, Erinnerungen, Kalender, Suche und die
  RLS-Funktionen funktionieren dann für Gruppen sofort mit. Kurse, Abgaben und Freigaben bleiben nur für `art = klasse`.
  Im Code heißt es weiter `klasse`, in der Oberfläche „Gruppe“ bzw. „Klasse“.
- `klassen_mitglied.rolle` zusätzlich `gruppen_admin`.
- `schule_id` in allen schulbezogenen Tabellen: `klasse`, `kurs`, `stoff_thema`, `stoff_seite`, `material`, `pruefung`,
  `mitschrift`, `einladung`, `ki_nutzung`, `ki_auftrag`, `stoff_bau`, `job`, `protokoll`, `mail_ausgang`, `wunsch`,
  `lehrer_frage`, `kurs_mitteilung`, `uebungsset`, `podcast` … (vollständige Liste in der Migration von Etappe 2).
- **Besitz & Sichtbarkeit** für `stoff_thema`, `stoff_seite`, `material`: `besitzer_art` (plattform|schule|klasse|person),
  `besitzer_id`, `sichtbarkeit` (privat|klasse|schule_parallel|oeffentlich) – `oeffentlich` wird angelegt, aber erst mit
  der späteren Bibliothek benutzbar. Dazu `ki_erstellt bool`, `ki_hinweis_bestaetigt`, `ausgeblendet` (Moderation).
- `ki_nutzung`: zusätzlich `schule_id`, `klasse_id`, `plan`, `aufgabe` (tutor|seitenbau|moderation|probetest|baukasten),
  `cache_lesen_tokens`, `cache_schreiben_tokens` → Kostenübersicht nach Tag/Schule/Gruppe/Plan/Aufgabe/Modell.
- `user`: `geburtsjahr` (für die 14-Jahre-Grenze), `haupt_schule_id`, `eltern_ok` bool.
- `inhalte/` (Dateien) bleiben **Plattform-Stoff** (`besitzer_art = plattform`), sichtbar nach Stufe – siehe Frage 2.

### 4.3 Rollen

| Neu | Bisher | Hinweis |
|---|---|---|
| Plattform-Admin | `user.role = admin` | nur Alex; sieht alles, Moderation |
| Schul-Admin | – | `schul_mitglied.rolle = schul_admin`, verwaltet Personen/Klassen/Gruppen **seiner** Schule |
| Lehrkraft | `user.role = lehrkraft` | wird zu `schul_mitglied.rolle = lehrkraft` (pro Schule); `user.role` bleibt für Altcode |
| Schüler | `user.role = mitglied` | `schul_mitglied.rolle = schueler` oder ohne Schule |
| Gruppen-Admin | – | pro Gruppe (`klassen_mitglied.rolle = gruppen_admin`) |
| Botschafter | – | pro Schule, bekommt Premium, sieht nur Zahlen |

### 4.4 Trennung der Schulen

- **Im Code**: jede Abfrage geht über `lib/zugang.ts`-Prüfungen (`darfSchule`, `darfKlasse`, `darfGruppe`).
- **In Postgres**: der bestehende Mechanismus (`lib/db/rls.ts`, Rolle `prepped_nutzer`, `app.user_id`) bekommt
  `app.schule_ids` (Schulen der Person) und Regeln auf allen Tabellen mit `schule_id`. Wird **schrittweise** eingeführt:
  zuerst Regeln „nur lesen, was zur eigenen Schule/Gruppe gehört“, Tests dazu, dann auf weitere Tabellen.
- **Tests**: Playwright-Tests (wie `tests/e2e/p*.js`) mit zwei Schulen, zwei Gruppen, drei Personen – niemand sieht
  fremde Klassen, Gruppen, Material, Prüfungen, Kosten; plus SQL-Tests direkt gegen die Regeln.

### 4.5 Späteres: öffentliche Bibliothek (nicht bauen)

Spalte `sichtbarkeit = oeffentlich` + Lehrplan-Zuordnung (Fach, Schulstufe, Lehrplan-Kapitel) sind vorbereitet.
Eigene spätere Etappe „Bibliothek“: Prüfung vor Veröffentlichung, Urheberrecht, SEO-Seiten pro Thema, Bewertungen.

---

## 5. Server: zwei Installationen, ein Eingang

### 5.1 Ziel-Aufbau

```
                     Internet :80/:443
                            │
              ┌─────────────┴─────────────┐
              │  EINGANG  (Caddy, ~/eingang) │  on-demand TLS, fragt vor jedem neuen Zertifikat:
              │  eigenes Compose-Projekt     │  GET 127.0.0.1:3020/api/intern/tls-erlaubt?domain=…
              └──────┬──────────────┬──────┘
   prepped.at, www,  │              │  sacrecoeur.prepped.at
   test, <schule>    │              │
          127.0.0.1:3020       127.0.0.1:3010
     ┌──────────────────┐   ┌──────────────────┐
     │ ~/Prepped (main)  │   │ ~/SacreLernen      │
     │ Projekt „prepped“ │   │ (Branch sacre-coeur)│
     │ weiche → app      │   │ weiche → app       │
     │ worker, db        │   │ worker, db          │
     └──────────────────┘   └──────────────────┘
```

- Jede Installation hat **eigenes** Compose-Projekt (`COMPOSE_PROJECT_NAME`), Netz, Volumes, DB, `.env`, Backups,
  Auto-Update-Timer und behält ihre **Weiche** (Update ohne Lücke).
- Der Eingang ist ein drittes, kleines Compose-Projekt (nur Caddy). `www.prepped.at` → Weiterleitung auf `prepped.at`.
- Test-Systeme: `test.prepped.at` (neues Prepped) und `test-sc.prepped.at` (Sacré Coeur), weil `*.prepped.at` keine
  zweite Ebene (`test.sacrecoeur.…`) abdeckt.
- **ask-Endpunkt** im neuen Prepped (nur von 127.0.0.1 erreichbar): erlaubt `prepped.at`, `www`, `test`,
  `test-sc`, `sacrecoeur` und Subdomains von Schulen mit `offiziell = true`. Alles andere → 404, kein Zertifikat.

### 5.2 Was falls schon nginx läuft (siehe Frage 1)

nginx kann kein on-demand TLS. Wenn auf dem Server andere Seiten über nginx laufen, gibt es zwei Wege:
(a) Caddy wird der Eingang auf 80/443 und reicht die anderen Seiten an nginx auf einem internen Port weiter
(empfohlen, ein Umbau), oder (b) nginx bleibt vorne mit Wildcard-Zertifikat per DNS-Challenge (braucht API-Zugang beim
Domain-Anbieter). `scripts/zweite-installation.sh` erkennt die Lage und fragt.

### 5.3 Was dafür im Code geändert werden muss (Namen sind heute fest)

| Stelle | Heute | Neu |
|---|---|---|
| Image | `sacrelernen-app` in `docker-compose.yml`, `deploy.sh`, `server-pflege.sh`, `testsystem.sh` | `${COMPOSE_PROJECT_NAME}-app` |
| Zwischen-Container | `prepped-app-neu` (`deploy.sh`) | `${COMPOSE_PROJECT_NAME}-app-neu` |
| systemd | `prepped-update.service/.timer` | `prepped-update@<name>` (pro Installation) |
| Testsystem | Projekt `prepped-test`, Netz `prepped-test-netz` | `<name>-test` |
| Backup | `sacrelernen-*.dump`, Volume `prepped-restic-cache` | Präfix pro Installation, eigener restic-Ordner |
| Cookies | Better-Auth-Standardname, nur für den Host | eigener `cookiePrefix` pro Installation (`prepped` / `sc`) |
| Port | 3010 | SC bleibt 3010, neues Prepped 3020 |

Diese Änderungen kommen auf **beide** Branches (sie ändern am Verhalten nichts, nur Namen; die alten Namen werden
beim ersten Lauf übernommen, damit „Zurück“ und Backups weiter funktionieren).

### 5.4 Sacré Coeur umziehen (prepped.at → sacrecoeur.prepped.at)

Reihenfolge, damit nichts verloren geht:
1. **Zuerst** am Server Auto-Update auf Branch `sacre-coeur` stellen (`AUTO_UPDATE_ZWEIG=sacre-coeur`). Sonst würde
   jeder PR auf `main` (auch der SEO-PR morgen!) sofort auf die Sacré-Coeur-Seite gespielt.
2. SC-Update (PR auf `sacre-coeur`): Login-Cookie wird ab jetzt mit `Domain=prepped.at` gesetzt (gilt dann auch für
   `sacrecoeur.prepped.at`) und mit Präfix `sc`; `trustedOrigins` um `sacrecoeur.prepped.at` ergänzt. Wer sich in der
   Übergangszeit einmal anmeldet oder die Seite öffnet (Sitzung wird erneuert), bleibt nach dem Umzug angemeldet.
3. DNS `*.prepped.at` (macht Alex), Eingang einrichten, `sacrecoeur.prepped.at` testen (zeigt schon auf SC).
4. Umschalten: SC `.env` `DOMAIN=sacrecoeur.prepped.at` (Better-Auth-baseURL, Mail-Links), `prepped.at` → neues Prepped.
5. Das neue Prepped kümmert sich um Altlasten auf `prepped.at`:
   - liefert ein `sw.js`, das den alten Service Worker von SC abmeldet und dessen Cache leert;
   - leitet bekannte SC-Pfade (`/<fach>/<thema>…`, `/einladung/<token>`, `/passwort-neu?token=…`, `/email-bestaetigen`),
     die es selbst nicht kennt, auf `sacrecoeur.prepped.at` mit gleichem Pfad weiter (alte Mail-Links bleiben gültig);
   - sieht es ein `sc`-Cookie, schickt es die Person direkt nach `sacrecoeur.prepped.at`.
6. Nach ca. 4 Wochen kann der Cookie wieder auf den Host `sacrecoeur.prepped.at` beschränkt werden.

### 5.5 Gemeinsamer Login auf prepped.at

- Konto im neuen Prepped vorhanden → normal anmelden.
- Sonst fragt der **Server** (nie der Browser) SC: `POST http://<sc-weiche>/api/intern/konto-da` mit gemeinsamem
  Geheimnis im Header, Body nur `{ name }`, Antwort nur `{ da: true|false }`; Rate-Limit pro IP und gesamt, gleiche
  Antwortzeit für ja/nein (gegen Abtasten), Protokoll. Beide Installationen sprechen über ein eigenes Docker-Netz
  `prepped-intern` miteinander, nicht übers Internet.
- Bei „ja“: Weiterleitung auf `sacrecoeur.prepped.at/login?name=…`. **Optional** (Frage 4): das Passwort wird **im neuen
  Prepped nicht geprüft und nicht gespeichert**; stattdessen bietet die SC-Login-Seite einfach den vorausgefüllten Namen
  an. Ein echtes „nur einmal anmelden“ würde heißen, dass das neue Prepped das Passwort an SC weiterreicht – das
  schließt die Vorgabe aus. Mein Vorschlag daher: nur vorausfüllen, kein Token.
- Dezent auf der Login-Seite: „Sacré Coeur? Hier anmelden“.

### 5.6 Stabilität: Worker-Container und Uploads

- **Worker** = derselbe Image wie die App, anderer Befehl (`node worker.js`): liest `job` aus der DB (gibt es schon),
  die App reiht nur noch ein. Schalter `JOBS_IM_WEB=0`, damit die App selbst keine schweren Jobs mehr ausführt.
- **Grenzen** in `docker-compose.yml`: `app` mit festem Anteil (`cpus`, `mem_limit`, `cpu_shares` hoch), `worker` mit
  kleinerem Anteil (`cpu_shares` niedrig, `nice 10`, `mem_limit`), max. N Jobs gleichzeitig (Admin), Zeitlimit pro Job
  (Admin, Vorgabe 20 min), Ghostscript (immer `-dSAFER`) und ffmpeg mit `timeout`. Werte hängen am Server (Frage 1).
- **Uploads gestreamt**: Mitschriften und Abgabe-Dateien laufen wie Material über den Teil-Upload bzw. einen Stream
  direkt auf die Platte (kein `formData()`/`arrayBuffer()` mehr für große Dateien). nginx/Caddy: kein Puffern.
- **PDF**: zuerst `qpdf --check` und Seitenzahl, große PDFs im Worker mit Ghostscript verkleinern, seitenweise
  Text-Auszug, Vorschau der ersten Seiten zuerst; Grenzen (MB pro Rolle, max. Seiten) im Admin, freundliche Meldung.
- **Lasttest** `scripts/lasttest-upload.sh`: 3 × 90-MB-PDF parallel, misst währenddessen die Antwortzeit von `/` und
  `/api/gesund` (Ziel: unter 1 s im Median).
- Derselbe Fix als **eigener PR auf `sacre-coeur`** (dort ist das Problem heute) – das ist der erste PR.

### 5.7 Ressourcen

Zwei Installationen = 2 × Postgres + 2 × App + 2 × Worker. Grobe Schätzung bei wenig Last: 2,5–3,5 GB RAM; beim Bauen
(Docker build) kurz +1,5 GB. Admin → System bekommt eine Warnung bei > 80 % RAM/Platte/CPU-Last über 10 min und einen
Hinweis, wenn beide Installationen gleichzeitig bauen wollen (Auto-Update baut nacheinander, gemeinsame Sperre).

---

## 6. Etappen

Jede Etappe = ein PR auf `main`; Fixes für Sacré Coeur = eigene PRs auf `sacre-coeur`. Am Ende jeder Etappe: was
neu ist, Befehle für den Server zum Kopieren, was offen ist.

### Etappe 0 – Server, Stabilität, gemeinsamer Einstieg (drei PRs + zwei SC-PRs)

- **0a Stabilität** (zuerst, weil es heute weh tut): Worker-Container, Grenzen, gestreamte Uploads, PDF seitenweise,
  Grenzen im Admin, Lasttest. → PR auf `main` **und** PR auf `sacre-coeur`.
- **0b Zwei Installationen**: Namen pro Installation (5.3), `scripts/zweite-installation.sh` (idempotent: klonen,
  `.env`, Container, Eingang, Auto-Update mit Branch, Backups für beide), Eingang mit on-demand TLS + ask-Endpunkt,
  `docs/server-zwei-installationen.md` (DNS, Oracle Security List, Reihenfolge, Prüfen, Zurückrollen).
- **0c Gemeinsamer Login**: Konto-Abfrage, Weiterleitung, Altlasten auf `prepped.at` (5.4/5.5).
  → SC-PR: interner Endpunkt, Cookie-Domain/Präfix, `trustedOrigins`, Modelle (Sonnet statt Opus für Seitenbau).
- Tests: Upload-Last, Login-Weiterleitung, ask-Endpunkt (nur erlaubte Domains), Cookie nach Umzug.

### Etappe 1 – Struktur & Navigation

- **Vorgezogen aus Etappe 2** (Frage 3): Tabelle `schule` + `schule_id`-Spalten (noch ohne Verzeichnis und RLS),
  damit Gruppen von Anfang an einer Schule gehören und später nichts nachgetragen werden muss.
- Gruppen (`klasse.art = gruppe`): anlegen, Code/Link, Rechte, Upload, Lernseiten, Lernkarten, Probetests, Kalender,
  Dateien; Gruppe ↔ offizielle Klasse verknüpfen (Inhalte bleiben).
- Wünsche, Fragen für den Lehrer, Mitschriften, Merkzettel wandern in Gruppe/Klasse (alte Seiten leiten weiter).
- Hierarchie Schule → Klasse/Gruppe (Schuljahr) → Fach → Prüfung/Thema → Inhalte; nächste Prüfung oben, Archiv,
  Suche + Filter.
- Navigation pro Rolle (Skizze unten, **wartet auf dein OK**), `components/nav/UntenLeiste.tsx`, `components/Tour.tsx`,
  Admin-Menü neu gruppiert.

**Skizze der Navigation (Entwurf, zum Besprechen):**

```
Schüler      Heute | Lernen ▾ | [+ Hochladen] | Gruppen ▾ | Tutor | Konto ▾
             Lernen ▾:  Alle Fächer · Prüfungen & Kalender · Lernkarten · Übungen & Fehlerheft · Matura · Formelsammlung
             Gruppen ▾: <meine Gruppen/Klassen> · Neue Gruppe · Code einlösen · Wünsche & Fragen
             Konto ▾:   Profil · Schule · Meine Chats · Meine Daten · Einstellungen · Abmelden
             Handy unten: Heute · Lernen · (+) · Gruppen · Tutor

Lehrkraft    Unterricht ▾ | Stoff ▾ | Abgaben | Postfach | (Tutor) | Konto ▾
             Unterricht ▾: Meine Klassen · Meine Kurse · Prüfungen & Termine · Schüler einladen
             Stoff ▾:      Hochladen · Baukasten · Material · Zur Freigabe (n) · Vorlagen

Schul-Admin  + Schule ▾:  Übersicht · Personen · Klassen · Gruppen der Schule · Einstellungen (Löschfristen, KI,
                          Limits, Mail-Domain, Impressum/AVV)

Plattform    Admin (Seitenleiste):
-Admin         Übersicht
               Schulen      → Alle Schulen · Nach aktiven Schülern · Verzeichnis-Import · Anfragen
               Inhalte      → Fächer · Themen · Stoff hochladen · Vorlagen & Stile
               Personen     → Alle Personen · Einladungen & Codes · Botschafter
               Pläne        → Pläne & Flags · Zuweisungen · Startphase
               KI           → Kosten · Modelle pro Plan & Aufgabe · Budget & Bremse
               Meldungen    → Warteschlange · Erledigt
               Postfach     → Vorschläge · Mitschriften · Wünsche
               Server       → Zustand & Backup · Hintergrund · Updates · Überwachung · Ressourcen
               System       → E-Mail · Material & Uploads · Sicherheit · Rechtliches · Nutzung · Protokoll
```

### Etappe 1b – Design-Vielfalt & neuer Baukasten

- Design-Tokens zentral (`app/globals.css` → `lib/stile/`), Hell/Dunkel für alle Stile, Schriften selbst ausgeliefert.
- Seitentypen mit eigenem Layout: Stoff (Magazin), Lernkarten (Deck mit Umdrehen), Übungen (Arbeitsblatt),
  Probetest (Prüfungsbogen mit Kopf, Punkten, Timer), Matura (ernster). Stile: Checkliste, Notizbuch, Poster, Minimal,
  Fokus/Dunkel; Fachfarben + Icons. Stil pro Seite/Thema/Gruppe. **Erst Entwürfe, wartet auf dein OK.**
- Baukasten `/baukasten/<seite>` mit Puck (MIT-Lizenz) + Tiptap + KaTeX: Palette | Leinwand | Eigenschaften,
  Layout-Blöcke (Abschnitt, 2/3 Spalten, Karten-Raster, Tabs, Aufklappen), alle 21 Blocktypen (Umwandler
  `bloecke.ts` ↔ Puck-Daten, verlustfrei, mit Test über alle bestehenden Seiten), Vorlagen, Geräte-Vorschau,
  Rückgängig, Autospeichern, Versionen (gibt es: `stoff_seite_version`), Tastenkürzel, „/“-Menü.
- KI im Baukasten: verbessern, einfacher erklären, Übung erzeugen, aus Upload ergänzen – Antwort als Blöcke nach
  Schema (Structured Outputs), kein HTML.
- Der alte Editor bleibt erreichbar, bis der neue alle Seiten verlustfrei öffnet.

### Etappe 2 – Schulen & Schulverzeichnis

- Import-Skript `scripts/schulverzeichnis.ts` (AHS, BHS, MS) mit Update (neu/geändert/aufgelassen, nichts löschen,
  was benutzt wird). **Quelle und Nutzungsbedingungen prüfe ich vorher** (Schulen online / data.gv.at) und schreibe
  das Ergebnis in den PR.
- Schulstatus mit Schwelle (Admin, Vorgabe 30 aktive Schüler in 30 Tagen). Inoffiziell: `prepped.at/schule/<slug>`,
  kein Logo, Hinweis „Von Schülern genutzt – keine offizielle Seite der Schule“, `noindex`. Offiziell: Subdomain + Logo.
- Registrierung: Schule suchen (Name/Ort) oder „ohne Schule“; Bestätigung per Schul-Mail-Domain oder Code.
- RLS auf allen Tabellen mit `schule_id` + Tests (4.4). Pro Schule: Löschfristen, KI an/aus, Upload-Limits, AVV-Modus.
- Admin: „Schulen nach aktiven Schülern“ (Export CSV), Hinweis bei Schwelle, „Schule kontaktieren“ (Mailvorlage nur
  mit Zahlen), Schulanfrage → „Schule anlegen/übernehmen“ + Einladung Schul-Admin.

### Etappe 3 – Pläne, Freischaltungen, KI-Kosten

- Schalter „Startphase: alles gratis“ (Bezahlgrenzen aus, KI-Limits an).
- Pläne + Flags + Limits (4.1), manuelle Zuweisung an Schule/Klasse/Gruppe/Person mit Ablaufdatum.
- Modelle pro Plan × Aufgabe (erweitert `lib/tutor.ts`-Einstellungen; keine Namen im Code außer Vorgaben):
  Partnerschule Sacré Coeur: Haiku für Tutor/Fragen, Sonnet für Seitenbau/Werkzeuge; alle anderen Haiku.
- Kostenbremse: 80 € gesamt (änderbar) + optional pro Schule; 80 % → Mail an dich, 100 % → Tutor auf niedriges Limit,
  Uploads pausiert, freundliche Meldung. Kostenübersicht pro Tag/Schule/Gruppe/Plan/Aufgabe/Modell.
- Prompt-Caching (System-Prompt + Stoff-Kontext des Tutors, Bau-Anweisungen) – Kosten getrennt messen.
- Schnittstelle `lib/zahlung.ts` (nur Interface + „manuell“), damit später ein Anbieter andockt.

### Etappe 4 – Schüler-Weg & Upload

- Gruppen-Upload (Fotos, PDF, Word, GoodNotes) → Worker → vorhandener KI-Bau → Lernseite, Lernkarten, Übungen,
  Probetest für die Gruppe; in Lehrer-Klassen bleibt die Freigabe.
- Vorprüfung (günstiges Modell): nur Schulstoff, keine Personenfotos, nichts Beleidigendes; EXIF/GPS entfernen.
- „Von KI erstellt – kann Fehler enthalten“, „Fehler melden“, Bearbeiten im Baukasten, „Neu generieren mit Anweisung“.
- Melden → Warteschlange im Admin, ausblenden mit einem Klick, Begründung an die Person (DSA).
- Einwilligung beim Registrieren; unter 14 Elternmail mit Bestätigungslink; Upload-Hinweis; freundliche Limit-Meldung.

### Etappe 5 – Teilen, Lernen, zusammen

- Teilen: Gruppe/Klasse → Parallelgruppen derselben Schule (opt-in) → Vererben an den nächsten Jahrgang.
- Prüfungskalender pro Gruppe mit Countdown + automatischem Lernplan (Lernplan gibt es → auf Gruppen erweitern).
- Lernkarten automatisch aus jedem Upload (`gleich_dazu`-Job gibt es → für Gruppen einschalten).
- Wer lernt was (nur in der Gruppe, abschaltbar), gemeinsamer Probetest als Challenge.
- Bereich „Matura“ (vorhandenes Training) als Teil des Matura-Pakets.
- Einladungslink pro Person; ab X Mitgliedern (Admin, Vorgabe 10) Gruppen-Pass gratis; Botschafter pro Schule.

### Etappe 6 – Marke, Startseite, SEO, Presse

- **SEO-Grundlage kommt schon morgen** (eigener PR, 29.11.2026 17:00): robots, Sitemap, Titel, OG, JSON-LD, README.
  Etappe 6 baut **nur darauf auf**: neue Seiten (Preise, Presse, FAQ, Für Schulen) in Sitemap/JSON-LD aufnehmen,
  `noindex` für inoffizielle Schulseiten und für alles auf `sacrecoeur.prepped.at` (per Host), FAQPage-Daten, Ladezeit.
  `docs/seo.md` nur ergänzen, falls der SEO-PR es schon anlegt.
- Marke: `docs/brand.md`, Logo (Wortmarke + Icon, SVG/PNG hell/dunkel/transparent), App-Icons, Favicon, OG-Bilder.
  **3 Logo-Richtungen zuerst, wartet auf dein OK.**
- Startseite neu (gute Teile aus `app/Landing.tsx`): „Kostenlos starten“, „Finde deine Schule“, Animation Foto →
  Lernseite, „Für Schulen & Lehrkräfte“, 3 Schritte, Preise („Gratis in der Startphase“), FAQ, Presse, Rechtliches.
- `/presse` + ZIP (Fact Sheet, Texte DE/EN, Bio-Platzhalter, Pressemitteilung, Screenshots aus einer **Demo-Schule**
  per Playwright, Logos, Farben, FAQ für Journalisten, Kontakt) und Skript, das das ZIP neu baut.

### Etappe 7 – Rechtliches neu (Vorlagen für den Anwalt)

Alles in `docs/recht/` (Markdown) und als Seiten in der App, gespeist aus den Admin-Einstellungen (gibt es:
`lib/rechtliches.ts`), mit Version + Datum, Hinweis beim nächsten Login nach Änderungen (`rechtstext_akzeptiert`).
Impressum (§ 5 ECG, § 25 MedienG, 3 Varianten), Datenschutzerklärung, AGB Schüler, **eigene** Teilnahmebedingungen
für Challenges/Gewinnspiele, Upload- und Inhaltsrichtlinien (§ 42g UrhG), Melde-/Löschverfahren (DSA), Einwilligungen
(Registrierung, KI, Eltern unter 14), für Schulen: AVV nach BMB-Muster, DSFA-Vorlage, Info-Blatt; KI-Transparenz
(AI Act), Speicherhinweis, `docs/recht/README.md`. Jede Datei: „Vorlage – vor Veröffentlichung anwaltlich prüfen“.

### Vorbereitet, nicht bauen

1. **Marktplatz Lernapps (OeAD, Einreichung bis 30.03.2027)**: Plan „Prepped für Schulen (kuratiert)“ als Flags
   (nur kuratierte Inhalte, Tutor nur darauf, keine Käufe, keine Nutzer-Inhalte, kein Tracking, BaFG).
   `docs/marktplatz.md` mit der Lücke bis zur Einreichung (u. a. KI in der EU, Barrierefreiheit, Gütesiegel).
   Zeitlich: spätestens nach Etappe 3 anfangen, damit der 30.03.2027 hält.
2. **Öffentliche Bibliothek**: siehe 4.5.

### Sacré Coeur ins neue System umziehen (vorbereiten, erst auf dein Kommando)

`scripts/import-sacrecoeur.ts`: liest ein SC-Backup (`pg_dump`) in eine Prüf-Datenbank, legt Schule „Sacré Coeur“
(Plan Partnerschule) an und übernimmt Personen (Passwort-Hashes bleiben, keine Passwörter im Klartext), Klassen, Kurse,
Abgaben, Prüfungen, Stoff, Material + Upload-Dateien, Chats nur der Person selbst. Doppelte Benutzernamen/E-Mails werden
gemeldet, nicht überschrieben. Probelauf mit Bericht (`--probe`), echter Lauf erst nach deinem OK.

---

## 7. Migrationsweg

1. Branch-Trennung am Server (5.4 Schritt 1) – **vor** dem ersten Etappen-PR.
2. Etappe 0a auf `sacre-coeur` (Fix für heute), dann auf `main`.
3. Etappe 0b: neue Installation `~/Prepped` (frische DB, `inhalte/` als Startinhalte), noch ohne Domain testen
   (`test.prepped.at` bzw. interner Port).
4. Etappe 0c: SC-Cookie-Übergang → DNS → Eingang → Umschalten `prepped.at`.
5. Etappen 1–7 auf `main` → laufen nur auf dem neuen Prepped.
6. Später: SC-Import (Probelauf, dann auf Kommando), danach `sacrecoeur.prepped.at` → Weiterleitung ins neue System.

Alle Migrationen: nur ergänzend (neue Spalten mit Vorgabe, neue Tabellen), Umkehr-SQL im Kommentar der Migration,
`backup.sh` vorher (passiert in `deploy.sh`).

## 8. Risiken

| Risiko | Gegenmaßnahme |
|---|---|
| **Auto-Update spielt `main` auf Sacré Coeur** | Zuerst Zweig am Server umstellen (5.4/1), steht in jeder PR-Beschreibung |
| Logins gehen beim Umzug verloren | Cookie-Übergang mit `Domain=prepped.at` + Präfix, Weiterleitung alter Links |
| Alter Service Worker auf `prepped.at` zeigt SC-Seiten | neues `sw.js` meldet ihn ab und leert Caches |
| Server zu klein für 2 Installationen + Builds | Grenzen pro Container, nacheinander bauen, Warnung im Admin, ggf. Swap |
| Daten zwischen Schulen sichtbar | Prüfung im Code **und** RLS, Tests mit mehreren Schulen in jeder Etappe |
| KI-Kosten laufen davon (Schüler-Uploads) | Bremse 80 €, Limits pro Plan, Vorprüfung mit Haiku, Batch/Cache |
| Urheberrecht / unangemessene Uploads | Vorprüfung, Upload-Hinweis, Melden, ausblenden mit 1 Klick |
| Kinder unter 14 | Geburtsjahr bei Registrierung, Elternmail, sonst nur über Lehrer-Klasse |
| KI-Daten in die USA (Anthropic direkt) | Einwilligung wie heute; EU-Anbieter als Option (Frage 5), Pflicht für Marktplatz |
| Puck-Umstieg verliert Inhalte | Umwandler mit Test über **alle** bestehenden Seiten, alter Editor bleibt bis dahin |
| Schulverzeichnis-Lizenz | vor dem Import prüfen, Quelle im Admin nennen |
| Zwei Branches laufen auseinander | SC nur Fixes; jeder SC-Fix wird auch für `main` geprüft |
| Etappen sehr groß | Etappe 0, 1b, 2 in Teil-PRs (z. B. 0a/0b/0c) |

## 9. Tests

Bestehend: Playwright-Läufe `tests/e2e/p*.js` mit Mock-KI. Neu je Etappe: Rechte & Sichtbarkeit (Schulen, Gruppen,
Klassen), Pläne/Flags, Limits, Kostenbremse (simulierte Kosten), Login-Weiterleitung (zwei Installationen im Test),
ask-Endpunkt, Migration (alte DB → neue Version → zurück), Upload-Last (Skript), Baukasten-Umwandlung aller Seiten.

---

## 10. Offene Fragen

**Antworten von Alex (28.11.2026):** 1 – Prüfbefehl: Caddy aus dem SC-Compose-Projekt steht vorne (`COMPOSE_PROFILES=caddy`, kein nginx),
Oracle ARM (aarch64), **1 CPU**, 5,8 GB RAM, **kein Swap**, 90 GB frei; daneben läuft ein Container `homelab-agent`.
Folge: Eingang = Caddy wird aus dem SC-Projekt in ein eigenes Projekt `~/eingang` umgezogen (Weg 5.2 entfällt);
Swap 4 GB anlegen; Worker höchstens 0,5 CPU und 1 Job gleichzeitig; nie zwei Builds gleichzeitig.
2 – Themen einzeln im Admin freigeben; allgemeine neue SC-Inhalte auch nach `main`. 3 – ja, `schule` schon in Etappe 1.
4 – nur Benutzername vorausfüllen. 5 – Anthropic direkt. 6 – gleicher Mail-Zugang für beide. 7 – öffentlich mit
`noindex` (nur Name + Beitreten). 8 – Privatperson. Umsetzung ab Sonntag 29.11.2026, 17:00 (Wien), beginnend mit Etappe 0a.

1. **Server**: Läuft vorne heute **nginx** (mit anderen Seiten) oder der Caddy aus Prepped? Welche anderen Seiten/Dienste
   laufen dort? Und wie groß ist der Server (ARM/Ampere oder x86, CPUs, RAM, freie Platte)?
2. **Startinhalte aus `inhalte/`**: Dürfen **alle** Themen im neuen Prepped für alle Schüler sichtbar sein, oder stammen
   Teile aus Material von Sacré-Coeur-Lehrkräften (Skripten, Arbeitsblätter, Schulbuch-Auszüge), die dort bleiben müssen?
   Mein Vorschlag: erst nur ausgewählte Fächer/Themen freigeben (Liste im Admin). Und neue Inhalte, die künftig für SC
   entstehen: auch nach `main` übernehmen, wenn sie allgemein sind?
3. **Reihenfolge**: Darf ich die Tabelle `schule` (ohne Verzeichnis/RLS) schon in Etappe 1 anlegen, damit Gruppen
   gleich einer Schule gehören? (Empfehlung: ja.)
4. **Login-Weiterleitung**: Reicht „vorausgefüllter Benutzername auf sacrecoeur.prepped.at“? Ein echtes „nur einmal
   anmelden“ geht ohne Weiterreichen des Passworts nicht sauber. (Empfehlung: nur vorausfüllen.)
5. **KI-Anbieter**: Im neuen Prepped vorerst weiter Anthropic direkt (USA, mit Einwilligung wie heute), oder gleich
   Claude über AWS Bedrock in der EU? (Empfehlung: Startphase direkt, Bedrock-EU als Option in Etappe 3 vorbereiten –
   Pflicht für Schulverträge und Marktplatz.)
6. **E-Mail**: Gleicher Mail-Zugang (SMTP) für beide Installationen und Absender `…@prepped.at`? Welcher Anbieter,
   und hat er ein Tageslimit?
7. **Inoffizielle Schulseite** `prepped.at/schule/<slug>`: nur für angemeldete Mitglieder sichtbar, oder öffentlich
   (mit `noindex`) als „Tritt deiner Schule bei“-Seite **ohne** Nutzerzahlen? (Empfehlung: öffentlich nur Name + Beitreten.)
8. **Betreiber**: Bleibst du Privatperson als Betreiber, oder ist ein Verein/eine Firma geplant? (Wirkt auf Impressum,
   AGB, AVV mit Schulen und später Zahlungen.)

Vorgaben, die ich ohne Rückfrage annehme (alles im Admin änderbar): Schwelle „aktive Schule“ 30 Schüler/30 Tage ·
Gruppen-Pass ab 10 Mitgliedern · Upload Schüler 50 MB/200 Seiten, Lehrkraft 200 MB/600 Seiten · Worker 2 Jobs
gleichzeitig, 20 min pro Job · Testsysteme `test.prepped.at` und `test-sc.prepped.at` · neues Prepped auf Port 3020.
