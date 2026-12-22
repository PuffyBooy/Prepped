# ---------------------------------------------------------------
# Bauanleitung für den App-Container (Next.js-Webseite)
# Wird von "docker compose build" bzw. scripts/deploy.sh benutzt.
# ---------------------------------------------------------------

# 1) Abhängigkeiten installieren
FROM node:22-bookworm-slim AS abhaengigkeiten
WORKDIR /app
COPY package.json package-lock.json ./
# Bedeutungssuche (lib/bedeutung.ts) rechnet auf der CPU – keine Grafikkarten-Treiber (CUDA) herunterladen
ENV npm_config_onnxruntime_node_install_cuda=skip
# „nice“: Das Bauen läuft auf demselben Server wie die laufenden Seiten (prepped.at und sacrecoeur). Mit niedriger
# Priorität bekommt es nur die Rechenzeit, die die Seiten gerade nicht brauchen – die Seiten ruckeln beim Update nicht.
RUN nice -n 19 npm ci

# 2) Webseite bauen
FROM abhaengigkeiten AS bauen
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
# Länder-Datenbank fürs Herkunftsland in der Nutzungsmessung (lib/herkunft.ts, DB-IP Lite, CC BY 4.0) –
# bei jedem Bauen frisch; scheitert der Download, läuft alles ohne Land weiter
RUN node scripts/geoip-laden.mjs geoip
# Fehler-Sammler (Sentry): Release = Git-Commit (.git fehlt im Build, darum gibt scripts/deploy.sh ihn mit).
# Source Maps lädt next.config.ts nur hoch, wenn SENTRY_ORG, SENTRY_PROJECT und das Build-Secret sentry_auth_token
# (docker-compose.yml) gesetzt sind – danach werden sie gelöscht und nie ausgeliefert. Ohne: normaler Build.
ARG GIT_COMMIT= SENTRY_ORG= SENTRY_PROJECT= SENTRY_URL= SENTRY_REPO=
# Beim Bauen gibt es noch keine .env. Der Platzhalter gilt nur für diesen Befehl
# und landet nicht im fertigen Container (der echte Wert kommt aus der .env).
RUN --mount=type=secret,id=sentry_auth_token \
    SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" \
    SENTRY_RELEASE="$GIT_COMMIT" \
    BETTER_AUTH_SECRET=nur-zum-bauen-kein-echtes-geheimnis-0000000000 nice -n 19 npm run build \
 && npm prune --omit=dev \
 && chmod -R a+rX inhalte   # Inhalte müssen für den Benutzer "node" lesbar sein

# 3) Fertiger Container zum Ausführen
FROM node:22-bookworm-slim AS laufen
# ffmpeg: Tonspur aus Videos lösen und komprimieren, bevor sie transkribiert wird (lib/transkript.ts), Videos verkleinern
# ghostscript: PDFs verkleinern (lib/verkleinern.ts)
# qpdf: Seiten großer PDFs zählen und sie in Teile zerlegen, ohne sie in den Speicher von Node zu laden (lib/qpdf.ts)
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg ghostscript qpdf \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=bauen /app/package.json /app/package-lock.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=bauen /app/node_modules ./node_modules
COPY --from=bauen /app/.next ./.next
# Statische Dateien (z. B. das Farbschema prepped-inhalt.css für die Inhaltsseiten)
COPY --from=bauen /app/public ./public
# Inhalte, Migrationen und Skripte (für Migrationen und create-admin)
COPY --from=bauen /app/inhalte ./inhalte
COPY --from=bauen /app/drizzle ./drizzle
COPY --from=bauen /app/scripts ./scripts
COPY --from=bauen /app/lib ./lib
COPY --from=bauen /app/geoip ./geoip

# Release für den Fehler-Sammler (Sentry) zur Laufzeit
ARG GIT_COMMIT=
ENV SENTRY_RELEASE=$GIT_COMMIT

# Ordner für hochgeladene Mitschriften (wird als Volume eingehängt und gehört "node")
RUN mkdir -p /app/uploads && chown node:node /app/uploads

# Bild-Zwischenspeicher von Next.js (/_next/image): .next wird als root kopiert, "node" muss dort schreiben dürfen
# (Sentry PREPPED-5: EACCES mkdir /app/.next/cache)
RUN mkdir -p /app/.next/cache && chown -R node:node /app/.next/cache

# Nicht als root laufen (den Benutzer "node" gibt es im Node-Image schon)
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
