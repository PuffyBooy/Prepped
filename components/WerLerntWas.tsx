import Link from "next/link";
import Avatar from "@/components/Avatar";
import SchalterBeta from "@/components/SchalterBeta";
import type { PersonBild } from "@/lib/avatar";
import { abstandText } from "@/lib/pruefungen";
import { TAGE, type LernEintrag } from "@/lib/wer-lernt-was";
import { heuteInWien } from "@/lib/zeit";

/**
 * Etappe 5 · „Wer lernt was“ in der Gruppe (Schalter „wer_lernt_was“, Daten: lib/wer-lernt-was.ts). Nur Name, Thema und
 * wann – keine Punkte, keine Ergebnisse. Zu sehen ist nur, wer es im Konto unter „Daten & Privatsphäre“ eingeschaltet hat
 * (Vorgabe aus); wer es aus hat, bekommt hier einen Link zum Einschalten.
 */
export default function WerLerntWas({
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
  return (
    <section className="stapel" id="wer-lernt-was" data-test="wer-lernt-was">
      <div className="reihe" style={{ justifyContent: "space-between" }}>
        <div className="reihe" style={{ gap: 8 }}>
          <h2>Wer lernt was</h2>
          <SchalterBeta schalter="wer_lernt_was" titel="Neu: Wer lernt was" />
        </div>
        <Link href="/konto/daten#lernen-zeigen" className="klein" data-test="lernen-zeigen-link">
          {ichZeige ? "Für mich ausschalten →" : "Du kannst zeigen, woran du lernst →"}
        </Link>
      </div>
      {eintraege.length === 0 ? (
        <p className="panel leise">In den letzten {TAGE} Tagen hat noch niemand hier ein Thema geöffnet.</p>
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
                {e.userId === ichId && <span className="leise klein">(du)</span>}
              </div>
              <span className="wunsch-text">
                {e.themen.map((t, i) => (
                  <span key={t.id} data-thema={t.id}>
                    {i > 0 && " · "}
                    <Link href={t.href}>{t.titel}</Link> <span className="leise klein">{abstandText(heuteInWien(t.zuletzt))}</span>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="leise klein">Nur Themen der letzten {TAGE} Tage, die alle hier sehen dürfen – keine Punkte oder Ergebnisse.</p>
    </section>
  );
}
