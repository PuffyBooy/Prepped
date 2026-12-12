import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import MaterialKonfigFormular from "./MaterialKonfigFormular";
import AllesVerkleinern from "./AllesVerkleinern";
import { groesse } from "@/lib/system";
import { verkleinernErsparnis } from "@/lib/verkleinern";
import { DATEI_MB, MAX_SEITEN, materialEinstellungenLesen, nginxGrenzeMb, STT_MODELLE, STT_SPRACHEN, VIDEO_MB } from "@/lib/material-einstellungen";
import { stimmEinstellungenLesen } from "@/lib/stimme";
import { transkriptKostenMonat } from "@/lib/transkript";
import { adminPflicht } from "@/lib/session";
import { dollar } from "@/lib/ki-bau";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Wie die Anfrage hier angekommen ist: Unsere nginx-Skripte setzen „X-Prepped-Upload-Max“ (die Grenze von nginx in MB).
 * X-Real-IP ohne diese Angabe = nginx aus einer älteren Einrichtung (Grenze unbekannt). Caddy setzt beides nicht
 * und hat keine eigene Grenze für Uploads.
 */
async function nginxStand(noetig: number) {
  const h = await headers();
  const grenze = Number.parseInt(h.get("x-prepped-upload-max") ?? "", 10);
  if (Number.isFinite(grenze)) return { art: grenze >= noetig ? "ok" : "zu-klein", grenze } as const;
  if (h.get("x-real-ip")) return { art: "unbekannt", grenze: null } as const;
  return { art: "kein-nginx", grenze: null } as const;
}

/** Admin → Medien → Einstellungen (früher System → Material & Videos); die Dateien selbst: /admin/medien */
export default async function MaterialSeite() {
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [e, stimme, kosten, ersparnis] = await Promise.all([materialEinstellungenLesen(), stimmEinstellungenLesen(), transkriptKostenMonat(), verkleinernErsparnis()]);
  const noetig = nginxGrenzeMb(e.videoMaxMb, e.mbLehrkraft);
  const nginx = await nginxStand(noetig);
  const befehl = `sudo bash scripts/nginx-upload-groesse.sh ${noetig}`;
  return (
    <div className="stapel">
      <section className="panel stapel">
        <MaterialKonfigFormular
          werte={e}
          grenzen={{ min: VIDEO_MB.min, max: VIDEO_MB.max, dateiMin: DATEI_MB.min, dateiMax: DATEI_MB.max, schueler: DATEI_MB.schueler, lehrkraft: DATEI_MB.lehrkraft, seitenMin: MAX_SEITEN.min, seitenMax: MAX_SEITEN.max }}
          sprachen={STT_SPRACHEN.map((s) => ({ ...s, name: t.sprachNamen[s.id] ?? s.name }))}
          modelle={STT_MODELLE.map((m) => ({ ...m, name: t.modellNamen[m.id] ?? m.name }))}
          elevenKey={stimme.keyVorhanden}
        />
      </section>

      <section className="panel stapel" id="mediathek" aria-label={t.mediathekLabel}>
        <h2>{t.mediathek}</h2>
        <p style={{ margin: 0 }}>
          {t.gespartVor} <b>{groesse(ersparnis.gespart)}</b>
          {t.gespartNach(ersparnis.dateien)} <Link href="/admin/medien">{t.zurMedienablage}</Link>
        </p>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.mediathekHinweis}
        </p>
        <AllesVerkleinern />
      </section>

      <section className="panel stapel" id="nginx" aria-label={t.webserverLabel}>
        <h2>{t.webserverTitel}</h2>
        {nginx.art === "kein-nginx" && (
          <p className="status-punkt ok">
            <span aria-hidden>✓</span> {t.keinNginx}
          </p>
        )}
        {nginx.art === "ok" && (
          <p className="status-punkt ok">
            <span aria-hidden>✓</span> {t.nginxOk(nginx.grenze, e.videoMaxMb, e.mbLehrkraft)}
          </p>
        )}
        {(nginx.art === "zu-klein" || nginx.art === "unbekannt") && (
          <div className="stapel nginx-hinweis" style={{ gap: 6 }}>
            <p className="status-punkt fehlt">
              <span aria-hidden>!</span>{" "}
              {nginx.art === "zu-klein"
                ? t.nginxZuKlein(nginx.grenze, Math.max(e.videoMaxMb, e.mbLehrkraft))
                : t.nginxUnbekannt}
            </p>
            <p className="leise klein" style={{ margin: 0 }}>
              {t.befehlHinweis}
            </p>
            <pre className="befehl mono">{befehl}</pre>
          </div>
        )}
        <p className="leise klein" style={{ margin: 0 }}>
          {t.uploadsHinweis}
        </p>
      </section>

      <section className="panel stapel" aria-label={t.kostenLabel}>
        <h2>{t.kostenTitel}</h2>
        <p style={{ margin: 0 }}>
          {t.transkription} <b>{dollar(kosten.kosten)}</b>
          {t.kostenStand(kosten.videos, kosten.minuten)}
        </p>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.kostenHinweis} <Link href="/admin/system#ki-kosten">{t.alleKosten}</Link>
        </p>
      </section>
    </div>
  );
}
