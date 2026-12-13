import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { elternWiderrufLesen } from "@/lib/eltern";
import { spracheAktuell } from "@/lib/sprache-server";
import { elternWiderrufenAktion } from "./aktionen";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ token?: string; fertig?: string }> };

/**
 * Widerrufs-Link aus der Mail an die Eltern (lib/eltern.ts) – ohne Login (proxy.ts: öffentlich). Das Öffnen allein
 * widerruft NICHT (Mail-Scanner öffnen Links); erst der Knopf „Zustimmung widerrufen“ (POST).
 */
export default async function ElternWiderrufenSeite({ searchParams }: Props) {
  const { token = "", fertig } = await searchParams;
  const t = TEXTE[await spracheAktuell()];
  const ergebnis = fertig ? t.ergebnis[fertig] : null;
  const link = !ergebnis && token ? await elternWiderrufLesen(token) : null;

  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel" style={{ maxWidth: 560 }} data-eltern-widerruf={ergebnis ? fertig : link ? "frage" : "ungueltig"}>
        <span className="tag">{t.tag}</span>
        {ergebnis ? (
          <>
            <h1>{ergebnis.titel}</h1>
            <p className="leise">{ergebnis.text}</p>
          </>
        ) : !link ? (
          <>
            <h1>{t.ergebnis.fehler.titel}</h1>
            <p className="leise">{t.ergebnis.fehler.text}</p>
          </>
        ) : (
          <>
            <h1>{t.frage(link.kind)}</h1>
            <p>
              <b>{link.kind}</b> ({t.benutzername} <span className="mono">{link.benutzername}</span>). {t.stand(Boolean(link.okAm))}
            </p>
            <p className="klein leise">
              {t.folgen}{" "}
              <a href="/datenschutz" target="_blank" rel="noopener">
                {t.datenschutzerklaerung}
              </a>
              .
            </p>
            <form action={elternWiderrufenAktion}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="knopf" id="eltern-widerrufen">
                {t.widerrufen}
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
