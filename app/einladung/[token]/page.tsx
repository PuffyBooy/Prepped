import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Logo from "@/components/Logo";
import RegistrierenFormular from "@/app/registrieren/RegistrierenFormular";
import { EINLADUNG_ROLLEN, type EinladungRolle, einladungZuToken } from "@/lib/einladungen";
import { zuSacreCoeurWennAn } from "@/lib/sacre-coeur-abfrage";
import { nutzerLesen } from "@/lib/session";
import { istSchulInstallation } from "@/lib/schul-installation";
import { installationsSchule } from "@/lib/schulen";
import { datumKurz } from "@/lib/zeit";
import EinladungAnnehmen from "../EinladungAnnehmen";
import { SPRACHEN } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { ZEITZONE } from "@/lib/zeit";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

type Props = { params: Promise<{ token: string }> };

/** Seite hinter dem Einladungslink: registrieren ohne Klassen-Code (oder mit bestehendem Account annehmen). */
export default async function EinladungSeite({ params }: Props) {
  const { token } = await params;
  const [z, ich] = await Promise.all([einladungZuToken(token), nutzerLesen()]);
  // unbekannter Link: vielleicht eine Einladung von Sacré Coeur aus der Zeit vor dem Umzug (lib/sacre-coeur.ts)
  if (!z) await zuSacreCoeurWennAn();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const rolle = z ? ((sprache === "de" ? EINLADUNG_ROLLEN[z.e.rolle as EinladungRolle] : t.rollen[z.e.rolle]) ?? z.e.rolle) : "";
  // datumKurz ist fest Deutsch – auf Englisch gleiches Format mit en-GB
  const datum = (d: Date) =>
    sprache === "de" ? datumKurz(d) : d.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });

  return (
    <main className="zentriert">
      <div className="karte-schmal stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <Link href="/" className="logo" aria-label={t.startseite}>
            <Logo hoehe={32} />
          </Link>
          <FarbmodusWahl />
        </div>

        {!z || z.status !== "gueltig" ? (
          <section className="panel stapel">
            <span className="tag">{t.tag}</span>
            <h1>{t.link(z ? t.status[z.status] : t.unbekannt)}</h1>
            <p className="leise">
              {z
                ? t.nichtMehr
                : t.gibtsNicht}
            </p>
            <Link href="/login" className="knopf geist" style={{ justifySelf: "start" }}>
              {t.zumLogin}
            </Link>
          </section>
        ) : (
          <>
            <div className="stapel" style={{ gap: 6 }}>
              <span className="tag">{t.tag}</span>
              <h1>{t.willkommen}</h1>
              <p className="lead" style={{ marginTop: 0 }}>
                {t.eingeladenAls} <b>{rolle}</b>
                {t.nachRolle}
                {z.klasseName ? <> {t.inKlasse} <b>{z.klasseName}</b></> : null}.
              </p>
              <p className="leise klein">{t.gueltigBis(datum(z.e.gueltigBis))}</p>
            </div>
            {ich ? (
              <section className="panel stapel">
                <p>
                  {t.schonAngemeldet} <b className="mono">{ich.benutzername}</b>
                  {t.annehmenFrage}
                </p>
                <EinladungAnnehmen token={token} />
              </section>
            ) : (
              <>
                <RegistrierenFormular einladung={token} lehrkraft={z.e.rolle === "lehrkraft"} festeSchule={istSchulInstallation() ? ((await installationsSchule())?.name ?? "") : undefined} />
                <p className="leise klein">
                  {t.schonAccount} <Link href="/login">{t.erstAnmelden}</Link> {t.danachNochmal}
                </p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
