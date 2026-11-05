import Link from "next/link";
import Abmelden from "@/components/Abmelden";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Menue from "@/components/Menue";
import type { AktuellerNutzer } from "@/lib/session";

type Props = {
  nutzer: AktuellerNutzer;
  faecher: { slug: string; name: string; symbol: string | null }[];
  farbmodus: "light" | "dark" | "auto";
};

/** Die Leiste ganz oben: Logo, Fächer-Auswahl, Hell/Dunkel und das Konto-Menü. */
export default function Kopfzeile({ nutzer, faecher, farbmodus }: Props) {
  return (
    <header className="kopf">
      <div className="kopf-innen">
        <Link href="/" className="logo" aria-label="Zur Startseite">
          Sacre<span>Lernen</span>
        </Link>

        <Menue titel="Fächer">
          <div className="menue-liste">
            <Link href="/">Alle Fächer</Link>
            <div className="menue-trenner" />
            {faecher.length === 0 && <span className="menue-titel">Noch keine Fächer</span>}
            {faecher.map((f) => (
              <Link key={f.slug} href={`/${f.slug}`}>
                {f.symbol ? `${f.symbol}  ` : ""}
                {f.name}
              </Link>
            ))}
          </div>
        </Menue>

        <div className="kopf-abstand" />

        <FarbmodusKnopf start={farbmodus} />

        <Menue titel={<span className="mono">{nutzer.benutzername}</span>}>
          <div className="menue-liste rechts">
            <span className="menue-titel">{nutzer.rolle === "admin" ? "Admin" : "Mitglied"}</span>
            <Link href="/konto">Passwort ändern</Link>
            {nutzer.rolle === "admin" && <Link href="/admin">Admin-Bereich</Link>}
            <div className="menue-trenner" />
            <Abmelden />
          </div>
        </Menue>
      </div>
    </header>
  );
}
