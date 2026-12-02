"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Abmelden from "@/components/Abmelden";
import { AvatarSvg } from "@/components/Avatar";
import type { Avatar } from "@/lib/avatar";
import { KONTO_BEREICHE } from "@/lib/konto-bereiche";
import KontoSymbol from "./KontoSymbol";

type Props = {
  name: string;
  unter: string;
  bild: { text: string; farbe: string; schrift: string };
  /** Etappe 8 (Schalter „avatar“): Avatar statt Initialen */
  avatar?: Avatar | null;
  offen: string[];
  /** Etappe 8: Haken „Auf diesem Gerät vergessen“ beim Abmelden */
  gemerkt?: boolean;
};

/** Menü der Konto-Bereiche: am Computer links (klebt beim Scrollen), am Handy als Liste auf der Übersicht */
export default function KontoMenue({ name, unter, bild, avatar = null, offen, gemerkt = false }: Props) {
  const pfad = usePathname();
  const start = pfad === "/konto";
  return (
    <nav className={`konto-menue${start ? " auf-start" : ""}`} aria-label="Konto-Bereiche">
      <div className="konto-menue-wer">
        {avatar ? (
          <span className="avatar konto-avatar" aria-hidden>
            <AvatarSvg a={avatar} groesse={40} />
          </span>
        ) : (
          <span className="konto-bild klein" style={{ background: bild.farbe, color: bild.schrift }} aria-hidden>
            {bild.text}
          </span>
        )}
        <span>
          <b>{name}</b>
          <span>{unter}</span>
        </span>
      </div>
      <Link href="/konto" className={`konto-menue-punkt nur-breit${start ? " an" : ""}`} aria-current={start ? "page" : undefined}>
        <KontoSymbol name="start" />
        Übersicht
      </Link>
      {KONTO_BEREICHE.map((b) => {
        const an = pfad === `/konto/${b.slug}`;
        return (
          <Link key={b.slug} href={`/konto/${b.slug}`} className={`konto-menue-punkt${an ? " an" : ""}`} aria-current={an ? "page" : undefined} data-bereich={b.slug}>
            <KontoSymbol name={b.symbol} />
            {b.titel}
            {offen.includes(b.slug) && <span className="konto-punkt" title="Hier ist noch ein Tipp offen" />}
          </Link>
        );
      })}
      <div className="konto-menue-trenner" />
      <div className="konto-menue-punkt konto-abmelden">
        <KontoSymbol name="ab" />
        <Abmelden gemerkt={gemerkt} />
      </div>
    </nav>
  );
}
