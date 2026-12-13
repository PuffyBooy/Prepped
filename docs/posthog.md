# Nutzungsmessung mit PostHog

Prepped misst mit [PostHog](https://posthog.com) (EU-Cloud, Frankfurt), wie die Seite genutzt wird: Seitenaufrufe, Klicks,
den Weg von der Startseite bis zur fertigen Registrierung und maskierte Sitzungsaufzeichnungen.

**Nur mit Einwilligung „Statistik“** im Cookie-Banner. Nie für Schüler:innen, die nicht „mindestens 14“ angegeben haben,
nie in Demo-Konten oder beim „Als Nutzer ansehen“. Nie auf `test.`/`test-sc.`/`staging.`-Adressen. Auf
Schul-Installationen (`SCHUL_INSTALLATION`, z. B. sacrecoeur.prepped.at) nur mit zusätzlich `POSTHOG_SCHULE=ja` (siehe unten).
Jedes Ereignis hat das Merkmal `installation` (`prepped` bzw. Slug der Schule, z. B. `sacre-coeur`). Code: `lib/nutzung.ts`, `components/NutzungMessen.tsx`, Proxy `app/api/nutzung/`.

## Herkunftsland

PostHog bekommt die IP-Adresse nie (Proxy) und würde sonst den Standort unseres Servers eintragen („Germany“). Darum bestimmt
der Server das **Land** selbst (`lib/herkunft.ts`) aus einer lokalen Datei – DB-IP „IP to Country Lite“
([db-ip.com](https://db-ip.com), CC BY 4.0, Namensnennung steht in der Datenschutzerklärung). Der Image-Build holt sie bei
jedem Bauen frisch (`scripts/geoip-laden.mjs` → `geoip/land.mmdb`); scheitert der Download, bleibt das Land leer, sonst läuft
alles weiter. Andere Datei: `GEOIP_DATEI=/pfad/land.mmdb`.

Ins Ereignis kommen nur `$geoip_country_code`, `$geoip_country_name`, `$geoip_continent_code`, `$geoip_continent_name` –
keine Stadt, keine Region, nie die IP – und immer `$geoip_disable: true`, damit PostHog nichts selbst nachschlägt. Damit
zeigen „Web analytics“ und Auswertungen nach „Country“ das richtige Land. Gilt genauso für Schul-Installationen (gleicher Code).
Ereignisse vor dieser Änderung bleiben bei „Germany“.

## Einrichten (einmal)

1. Konto anlegen auf **https://eu.posthog.com/signup** (wichtig: **eu**, nicht us). Organisation „Prepped“, Projekt „prepped.at“.
   Der Gratis-Plan reicht (1 Mio. Ereignisse und 5.000 Aufzeichnungen im Monat).
2. **Project settings → General**: „Project API key“ (beginnt mit `phc_`) kopieren.
   Unten die **Projekt-ID** (Zahl, steht auch in der Adresse `/project/12345`) notieren.
3. **Project settings → Product analytics / General** (je nach Oberfläche):
   - „**Discard client IP data**“ einschalten.
   - „**Data retention**“ auf **12 Monate** (so steht es in der Datenschutzerklärung).
   - Unter „Web analytics / Autocapture“: „Capture dead clicks“ und „Heatmaps“ dürfen an bleiben.
4. **Project settings → Session replay**: einschalten. „Mask all inputs“ an lassen. (Texte maskiert Prepped selbst.)
5. **Organization settings → Data processing agreement (DPA)**: DPA abschließen (in PostHog direkt unterschreibbar).
6. Optional, damit beim Konto-Löschen auch die PostHog-Daten gelöscht werden: **Account settings → Personal API keys →
   Create**, nur Bereich „Person“ mit **Write**, nur für dieses Projekt. Schlüssel beginnt mit `phx_`.
7. Auf dem Server in die `.env` von **prepped.at** (nicht von Sacré Coeur, nicht vom Test-Server):

   ```
   POSTHOG_KEY=phc_…
   POSTHOG_PERSONAL_KEY=phx_…
   POSTHOG_PROJEKT=12345
   ```

   Danach die App neu starten, damit sie die neuen Werte liest: `docker compose up -d app`.

Ausschalten: `POSTHOG_KEY=aus` (oder Zeile löschen) und neu starten.

## Trichter „Besucher → Nutzer“ anlegen

PostHog → **Product analytics → New insight → Funnel**, Schritte:

1. Pageview, `Path name` = `/`
2. Pageview, `Path name` = `/registrieren`
3. Ereignis `registrierung_schritt_2`
4. Ereignis `registrierung_abgeschickt`
5. Pageview, `Path name` = `/registrieren/bestaetigen` (Konto angelegt)

Hinweis: Gezählt wird nur, wer „Statistik“ erlaubt hat – die Zahlen sind also eine Stichprobe, nicht alle Besucher.

## Schul-Installation (z. B. Sacré Coeur)

Rechtlich ist bei einer Schul-Installation **die Schule Verantwortliche** (Prepped/der Betreiber ist Auftragsverarbeiter,
PostHog Unter-Auftragsverarbeiter). Darum vorher:

- Schulleitung zustimmen lassen (am besten schriftlich, z. B. Mail) und die Schule über PostHog als weiteren
  Unter-Auftragsverarbeiter informieren (Auftragsverarbeitungsvertrag mit der Schule ergänzen, falls es einen gibt).
- Datenschutzerklärung der Installation prüfen (Admin → Rechtliches: Betreiber/Schule, Datenschutzbeauftragte:r). Der
  PostHog-Teil steht automatisch drin.

Einrichten:

1. In PostHog am besten **ein eigenes Projekt** „sacrecoeur.prepped.at“ anlegen (gleiche Einstellungen wie oben:
   IP verwerfen, 12 Monate, Session replay). Alternativ dasselbe Projekt und nach `installation` filtern.
2. In die `.env` der Schul-Installation (~/SacreLernen bzw. deren Ordner):

   ```
   POSTHOG_KEY=phc_…          # Schlüssel des Schul-Projekts
   POSTHOG_SCHULE=ja
   POSTHOG_PERSONAL_KEY=phx_… # optional, Recht person:write für dieses Projekt
   POSTHOG_PROJEKT=12346      # optional, ID des Schul-Projekts
   ```

3. `docker compose up -d app` in diesem Ordner.
