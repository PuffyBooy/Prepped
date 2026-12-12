import Link from "next/link";
import Avatar from "@/components/Avatar";
import SchalterBeta from "@/components/SchalterBeta";
import type { PersonBild } from "@/lib/avatar";
import { abstandText } from "@/lib/pruefungen";
import { TAGE, type LernEintrag } from "@/lib/wer-lernt-was";
import { heuteInWien } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import type { Sprachdatei } from "@/lib/sprache";
import { meldung } from "@/lib/texte/meldungen";

const de = {
  titel: "Wer lernt was",
  beta: "Neu: Wer lernt was",
  aus: "Für mich ausschalten →",
  zeigen: "Du kannst zeigen, woran du lernst →",
  leer: (tage: number) => `In den letzten ${tage} Tagen hat noch niemand hier ein Thema geöffnet.`,
  du: "(du)",
  fuss: (tage: number) => `Nur Themen der letzten ${tage} Tage, die alle hier sehen dürfen – keine Punkte oder Ergebnisse.`,
};
const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Who's learning what",
    beta: "New: Who's learning what",
    aus: "Turn off for me →",
    zeigen: "You can show what you're learning →",
    leer: (tage) => `Nobody here has opened a topic in the last ${tage} days.`,
    du: "(you)",
    fuss: (tage) => `Only topics from the last ${tage} days that everyone here can see. No points or results.`,
  },
};

/**
 * Etappe 5 · „Wer lernt was“ in der Gruppe (Schalter „wer_lernt_was“, Daten: lib/wer-lernt-was.ts). Nur Name, Thema und
 * wann – keine Punkte, keine Ergebnisse. Zu sehen ist nur, wer es im Konto unter „Daten & Privatsphäre“ eingeschaltet hat
 * (Vorgabe aus); wer es aus hat, bekommt hier einen Link zum Einschalten.
 */
export default async function WerLerntWas({
  eintraege,
  ichId,
  ichZeige,
  bilder,
  profile,
}: {
  eintraege: LernEintrag[];
  ichId: string;
  /** zeige ich selbst, was ich lerne? (user.lernen_zeigen) – sonst Link zum Einschalten */
  ichZeige: boolean;
  /** Etappe 8 (Schalter „avatar“): Profilbild je Person */
  bilder?: Record<string, PersonBild>;
  /** Etappe 8 (Schalter „mini_profil“): Benutzername je Person → Link auf /@name */
  profile?: Record<string, string>;
}) {
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  return (
    <section className="stapel" id="wer-lernt-was" data-test="wer-lernt-was">
      <div className="reihe" style={{ justifyContent: "space-between" }}>
        <div className="reihe" style={{ gap: 8 }}>
          <h2>{tx.titel}</h2>
          <SchalterBeta schalter="wer_lernt_was" titel={tx.beta} />
        </div>
        <Link href="/konto/daten#lernen-zeigen" className="klein" data-test="lernen-zeigen-link">
          {ichZeige ? tx.aus : tx.zeigen}
        </Link>
      </div>
      {eintraege.length === 0 ? (
        <p className="panel leise">{tx.leer(TAGE)}</p>
      ) : (
        <ul className="wunsch-liste">
          {eintraege.map((e) => (
            <li key={e.userId} className="wunsch" data-person={e.userId}>
              <div className="wunsch-kopf">
                {bilder?.[e.userId] && <Avatar bild={bilder[e.userId]} groesse={24} />}
                {profile?.[e.userId] ? (
                  <Link href={`/@${profile[e.userId]}`}>
                    <b>{e.name}</b>
                  </Link>
                ) : (
                  <b>{e.name}</b>
                )}
                {e.userId === ichId && <span className="leise klein">{tx.du}</span>}
              </div>
              <span className="wunsch-text">
                {e.themen.map((t, i) => (
                  <span key={t.id} data-thema={t.id}>
                    {i > 0 && " · "}
                    <Link href={t.href}>{t.titel}</Link> <span className="leise klein">{meldung(abstandText(heuteInWien(t.zuletzt)), sprache)}</span>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="leise klein">{tx.fuss(TAGE)}</p>
    </section>
  );
}
