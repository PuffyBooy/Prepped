import SchalterBeta from "@/components/SchalterBeta";
import { anzahlEingeladen, einladeCodeVon } from "@/lib/einladungslinks";
import { qrSvg } from "@/lib/einladungen";
import { seitenUrl } from "@/lib/mail";
import { codeAnzeigen } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import type { AktuellerNutzer } from "@/lib/session";
import Link from "next/link";
import Kopieren from "./Kopieren";
import { TEXTE } from "./texte";

/**
 * Etappe 5 (Schalter „einladungslinks“): „Freund:innen einladen“ – persönlicher Link /e/<code> mit Kopieren-Knopf, QR
 * und der Zahl der Anmeldungen darüber (lib/einladungslinks.ts). Der Code entsteht beim ersten Anzeigen; beim
 * „Als Nutzer ansehen“ und in der Demo wird keiner angelegt.
 */
export default async function EinladeLink({ nutzer }: { nutzer: AktuellerNutzer }) {
  if (nutzer.demo || !(await schalterAn("einladungslinks", nutzer))) return null;
  const t = TEXTE[await spracheAktuell()];
  const e = t.einladen;
  const code = await einladeCodeVon(nutzer.id, !nutzer.ansichtVon);
  const anzahl = await anzahlEingeladen(nutzer.id);
  // Etappe 9: mit dem Einladungs-Programm gibt es Belohnungen – dann hierher verlinken (app/freunde)
  const programm = await schalterAn("einladen_programm", nutzer);
  const link = code ? await seitenUrl(`/e/${code}`) : "";
  const qr = link ? await qrSvg(link) : "";
  return (
    <section className="konto-karte" id="einladen" data-einladecode={code ?? ""}>
      <h2>
        {e.titel} <SchalterBeta schalter="einladungslinks" titel={e.beta} />
      </h2>
      {programm ? (
        <p className="leise klein" id="einladen-programm-link">
          {e.programm1}
          <Link href="/freunde">{e.programmLink}</Link>.
        </p>
      ) : (
        <p className="leise klein">{e.text}</p>
      )}
      {code ? (
        <>
          <div className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
            <code className="mono" id="einlade-link" style={{ overflowWrap: "anywhere" }}>
              {link}
            </code>
            <Kopieren text={link} label={t.kopieren.linkKopieren} einladung="konto" />
          </div>
          <p className="leise klein">
            {e.code}
            <span className="mono">{codeAnzeigen(code)}</span>
          </p>
          <div className="einladen-qr" style={{ maxWidth: 180 }} dangerouslySetInnerHTML={{ __html: qr }} />
        </>
      ) : (
        <p className="leise klein">{e.keinLink}</p>
      )}
      <p id="einlade-anzahl">
        <b>{anzahl}</b> {e.anzahl(anzahl)}
        {e.ueber}
      </p>
    </section>
  );
}
