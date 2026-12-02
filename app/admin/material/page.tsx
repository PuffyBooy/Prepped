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

export const metadata = { title: "Material & Videos" };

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
          sprachen={STT_SPRACHEN.map((s) => ({ ...s }))}
          modelle={STT_MODELLE.map((m) => ({ ...m }))}
          elevenKey={stimme.keyVorhanden}
        />
      </section>

      <section className="panel stapel" id="mediathek" aria-label="Mediathek">
        <h2>Mediathek</h2>
        <p style={{ margin: 0 }}>
          Verkleinern hat bisher <b>{groesse(ersparnis.gespart)}</b> gespart ({ersparnis.dateien} {ersparnis.dateien === 1 ? "Datei" : "Dateien"}).{" "}
          <Link href="/admin/medien">Zur Medienablage →</Link>
        </p>
        <p className="leise klein" style={{ margin: 0 }}>
          Neue Uploads werden von selbst verkleinert. Ältere Dateien (von vor dem Update, oder nach einem Fehler) kannst du hier nachträglich verkleinern
          lassen – eine nach der anderen, mit wenig Rechenzeit.
        </p>
        <AllesVerkleinern />
      </section>

      <section className="panel stapel" id="nginx" aria-label="Webserver">
        <h2>Webserver davor</h2>
        {nginx.art === "kein-nginx" && (
          <p className="status-punkt ok">
            <span aria-hidden>✓</span> Kein nginx davor (Caddy oder direkt) – dort gibt es keine zusätzliche Grenze für Uploads.
          </p>
        )}
        {nginx.art === "ok" && (
          <p className="status-punkt ok">
            <span aria-hidden>✓</span> nginx erlaubt Uploads bis {nginx.grenze} MB – passt zu Videos bis {e.videoMaxMb} MB und Dateien bis {e.mbLehrkraft} MB.
          </p>
        )}
        {(nginx.art === "zu-klein" || nginx.art === "unbekannt") && (
          <div className="stapel nginx-hinweis" style={{ gap: 6 }}>
            <p className="status-punkt fehlt">
              <span aria-hidden>!</span>{" "}
              {nginx.art === "zu-klein"
                ? `nginx davor erlaubt nur ${nginx.grenze} MB – für Uploads bis ${Math.max(e.videoMaxMb, e.mbLehrkraft)} MB muss nginx neu eingestellt werden.`
                : "nginx ist davor, aber seine Upload-Grenze ist unbekannt (ältere Einrichtung). Bitte einmal neu einstellen."}
            </p>
            <p className="leise klein" style={{ margin: 0 }}>
              Am Server im Terminal im Ordner der Installation ausführen (danach diese Seite neu laden):
            </p>
            <pre className="befehl mono">{befehl}</pre>
          </div>
        )}
        <p className="leise klein" style={{ margin: 0 }}>
          Uploads werden direkt auf die Platte geschrieben (nicht im Speicher gehalten), auch bei sehr großen Videos. Lange Uploads bei langsamer
          Verbindung dürfen bis zu 3 Stunden dauern.
        </p>
      </section>

      <section className="panel stapel" aria-label="Kosten der Transkription">
        <h2>Kosten diesen Monat</h2>
        <p style={{ margin: 0 }}>
          Transkription: <b>{dollar(kosten.kosten)}</b> für {kosten.videos} {kosten.videos === 1 ? "Video" : "Videos"} ({kosten.minuten} Minuten Ton).
        </p>
        <p className="leise klein" style={{ margin: 0 }}>
          Zählt zum KI-Budget der Lehrkraft, die das Video hochgeladen hat. <Link href="/admin/system#ki-kosten">Alle KI-Kosten →</Link>
        </p>
      </section>
    </div>
  );
}
