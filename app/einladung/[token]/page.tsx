import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Logo from "@/components/Logo";
import RegistrierenFormular from "@/app/registrieren/RegistrierenFormular";
import { EINLADUNG_ROLLEN, type EinladungRolle, einladungZuToken, STATUS_TEXT } from "@/lib/einladungen";
import { zuSacreCoeurWennAn } from "@/lib/sacre-coeur-abfrage";
import { nutzerLesen } from "@/lib/session";
import { istSchulInstallation } from "@/lib/schul-installation";
import { installationsSchule } from "@/lib/schulen";
import { datumKurz } from "@/lib/zeit";
import EinladungAnnehmen from "../EinladungAnnehmen";

export const metadata: Metadata = { title: "Einladung", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

/** Seite hinter dem Einladungslink: registrieren ohne Klassen-Code (oder mit bestehendem Account annehmen). */
export default async function EinladungSeite({ params }: Props) {
  const { token } = await params;
  const [z, ich] = await Promise.all([einladungZuToken(token), nutzerLesen()]);
  // unbekannter Link: vielleicht eine Einladung von Sacré Coeur aus der Zeit vor dem Umzug (lib/sacre-coeur.ts)
  if (!z) await zuSacreCoeurWennAn();
  const rolle = z ? (EINLADUNG_ROLLEN[z.e.rolle as EinladungRolle] ?? z.e.rolle) : "";

  return (
    <main className="zentriert">
      <div className="karte-schmal stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <Link href="/" className="logo" aria-label="Prepped Startseite">
            <Logo hoehe={32} />
          </Link>
          <FarbmodusWahl />
        </div>

        {!z || z.status !== "gueltig" ? (
          <section className="panel stapel">
            <span className="tag">Einladung</span>
            <h1>Link {z ? STATUS_TEXT[z.status] : "unbekannt"}</h1>
            <p className="leise">
              {z
                ? "Diese Einladung kann nicht mehr verwendet werden. Bitte frag die Person, die dich eingeladen hat, nach einem neuen Link."
                : "Diesen Einladungslink gibt es nicht. Prüf, ob er vollständig kopiert wurde."}
            </p>
            <Link href="/login" className="knopf geist" style={{ justifySelf: "start" }}>
              Zum Login
            </Link>
          </section>
        ) : (
          <>
            <div className="stapel" style={{ gap: 6 }}>
              <span className="tag">Einladung</span>
              <h1>Willkommen bei Prepped</h1>
              <p className="lead" style={{ marginTop: 0 }}>
                Du wurdest als <b>{rolle}</b> eingeladen{z.klasseName ? <> in die Klasse <b>{z.klasseName}</b></> : null}.
              </p>
              <p className="leise klein">Der Link gilt bis {datumKurz(z.e.gueltigBis)}.</p>
            </div>
            {ich ? (
              <section className="panel stapel">
                <p>
                  Du bist schon als <b className="mono">{ich.benutzername}</b> angemeldet. Mit diesem Account annehmen?
                </p>
                <EinladungAnnehmen token={token} />
              </section>
            ) : (
              <>
                <RegistrierenFormular einladung={token} festeSchule={istSchulInstallation() ? ((await installationsSchule())?.name ?? "") : undefined} />
                <p className="leise klein">
                  Schon einen Account? <Link href="/login">Erst anmelden</Link> und dann diesen Link nochmal öffnen.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
