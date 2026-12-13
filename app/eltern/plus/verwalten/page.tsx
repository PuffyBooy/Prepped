import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { spracheAktuell } from "@/lib/sprache-server";
import { elternPortalOeffnen } from "../aktionen";
import { TEXTE } from "../texte";
import "../eltern-plus.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaVerwalten, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ t?: string; fehler?: string }> };

/**
 * Bezahlen für Plus: Link „Abo verwalten“ aus der Bestätigungsmail an die Eltern (/eltern/plus/verwalten?t=…), ohne
 * Login. Das Kundenportal (Stripe) öffnet erst der Knopf (POST), nie schon das Öffnen des Links (Mail-Scanner).
 * Ob der Link gilt, prüft kundenportalFuerEltern beim Klick.
 */
export default async function ElternPlusVerwaltenSeite({ searchParams }: Props) {
  const { t: token = "", fehler } = await searchParams;
  const t = TEXTE[await spracheAktuell()];
  const ok = token.length > 0 && token.length <= 200;
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel ep-karte" data-eltern-plus={ok ? "verwalten" : "ungueltig"}>
        <span className="tag">{t.tag}</span>
        {!ok ? (
          <>
            <h1>{t.stand.ungueltig.titel}</h1>
            <p className="leise">{t.stand.ungueltig.text}</p>
          </>
        ) : (
          <>
            <h1>{t.verwalten.titel}</h1>
            <p>{t.verwalten.text}</p>
            {fehler && (
              <p className="meldung fehler klein" role="alert">
                {fehler === "bremse" ? t.fehler.bremse : t.verwalten.fehler}
              </p>
            )}
            <form action={elternPortalOeffnen}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="knopf" id="eltern-plus-portal">
                {t.verwalten.knopf}
              </button>
            </form>
          </>
        )}
        <Link href="/" className="leise klein" style={{ justifySelf: "start" }}>
          {t.wasIst}
        </Link>
      </div>
    </main>
  );
}
