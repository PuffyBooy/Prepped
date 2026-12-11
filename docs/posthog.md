# Nutzungsmessung mit PostHog

Prepped misst mit [PostHog](https://posthog.com) (EU-Cloud, Frankfurt), wie die Seite genutzt wird: Seitenaufrufe, Klicks,
den Weg von der Startseite bis zur fertigen Registrierung und maskierte Sitzungsaufzeichnungen.

**Nur mit Einwilligung „Statistik“** im Cookie-Banner. Nie für Schüler:innen, die nicht „mindestens 14“ angegeben haben,
nie in Demo-Konten oder beim „Als Nutzer ansehen“. Nie auf Schul-Installationen (`SCHUL_INSTALLATION`) und auf
`test.`/`staging.`/`sacrecoeur.`-Adressen. Code: `lib/nutzung.ts`, `components/NutzungMessen.tsx`, Proxy `app/api/nutzung/`.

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
