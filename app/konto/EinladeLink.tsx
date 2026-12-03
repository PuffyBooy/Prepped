import SchalterBeta from "@/components/SchalterBeta";
import { anzahlEingeladen, einladeCodeVon } from "@/lib/einladungslinks";
import { qrSvg } from "@/lib/einladungen";
import { seitenUrl } from "@/lib/mail";
import { codeAnzeigen } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import Link from "next/link";
import Kopieren from "./Kopieren";

/**
 * Etappe 5 (Schalter „einladungslinks“): „Freund:innen einladen“ – persönlicher Link /e/<code> mit Kopieren-Knopf, QR
 * und der Zahl der Anmeldungen darüber (lib/einladungslinks.ts). Der Code entsteht beim ersten Anzeigen; beim
 * „Als Nutzer ansehen“ und in der Demo wird keiner angelegt.
 */
export default async function EinladeLink({ nutzer }: { nutzer: AktuellerNutzer }) {
  if (nutzer.demo || !(await schalterAn("einladungslinks", nutzer))) return null;
  const code = await einladeCodeVon(nutzer.id, !nutzer.ansichtVon);
  const anzahl = await anzahlEingeladen(nutzer.id);
  // Etappe 9: mit dem Einladungs-Programm gibt es Belohnungen – dann hierher verlinken (app/freunde)
  const programm = await schalterAn("einladen_programm", nutzer);
  const link = code ? await seitenUrl(`/e/${code}`) : "";
  const qr = link ? await qrSvg(link) : "";
  return (
    <section className="konto-karte" id="einladen" data-einladecode={code ?? ""}>
      <h2>
        Freund:innen einladen <SchalterBeta schalter="einladungslinks" titel="Neue Funktion, noch nicht für alle" />
      </h2>
      {programm ? (
        <p className="leise klein" id="einladen-programm-link">
          Dein persönlicher Link. Wunsch-Link, Fortschritt und Belohnungen findest du unter <Link href="/freunde">Freunde einladen</Link>.
        </p>
      ) : (
        <p className="leise klein">Dein persönlicher Link. Wer sich darüber anmeldet, wird bei dir gezählt. Es gibt dafür keine Belohnung – nur die Freude am gemeinsamen Lernen.</p>
      )}
      {code ? (
        <>
          <div className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
            <code className="mono" id="einlade-link" style={{ overflowWrap: "anywhere" }}>
              {link}
            </code>
            <Kopieren text={link} label="Link kopieren" />
          </div>
          <p className="leise klein">
            Code: <span className="mono">{codeAnzeigen(code)}</span>
          </p>
          <div className="einladen-qr" style={{ maxWidth: 180 }} dangerouslySetInnerHTML={{ __html: qr }} />
        </>
      ) : (
        <p className="leise klein">Noch kein Link angelegt.</p>
      )}
      <p id="einlade-anzahl">
        <b>{anzahl}</b> {anzahl === 1 ? "Person hat sich" : "Personen haben sich"} über deinen Link angemeldet.
      </p>
    </section>
  );
}
