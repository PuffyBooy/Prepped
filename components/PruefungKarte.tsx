import Link from "next/link";
import { abstandText, type Pruefung } from "@/lib/pruefungen";
import { datumKurz } from "@/lib/zeit";

/**
 * Eine Prüfung (Schularbeit, Test …) als Karte: Art, Datum, Titel und die Themen zum direkten Anklicken.
 * Eigene Prüfungen (p.eigen) tragen „Nur für dich“.
 * hervor: die nächste Prüfung einer Seite als Sticker (nur eine pro Seite).
 */
export default function PruefungKarte({
  p,
  mitFach = false,
  vorbei = false,
  hervor = false,
  children,
}: {
  p: Pruefung;
  mitFach?: boolean;
  vorbei?: boolean;
  hervor?: boolean;
  /** unter der Karte, z. B. „Ändern“/„Löschen“ bei eigenen Prüfungen */
  children?: React.ReactNode;
}) {
  return (
    <section className={`pruefung-karte${vorbei ? " vorbei" : ""}${hervor ? " hervor" : ""}`}>
      <Link href={`/pruefungen/${p.id}`} className="pruefung-kopf">
        <div className="reihe" style={{ gap: 8 }}>
          <span className={`abz ${p.art === "Schularbeit" ? "sa" : "test"}`}>{p.art}</span>
          <span className={`abz ${hervor ? "neu" : "leise"}`}>{abstandText(p.datum)}</span>
          {p.eigen && (
            <span className="abz leise" data-test="nur-fuer-dich">
              Nur für dich
            </span>
          )}
        </div>
        <span className="mono klein pruefung-datum">{datumKurz(p.datum)}</span>
        <h3>
          {mitFach && <span className="leise">{p.fachName}: </span>}
          {p.titel}
        </h3>
        {p.notiz && <p className="leise klein">{p.notiz}</p>}
      </Link>
      {p.themen.length > 0 ? (
        <nav className="bereich-chips" aria-label={`Themen für ${p.titel}`}>
          {p.themen.map((t) => (
            <Link key={t.id} href={`/${t.fach}/${t.slug}`} className="bereich-chip">
              {t.titel}
            </Link>
          ))}
        </nav>
      ) : (
        <p className="leise klein pruefung-leer">Noch keine Themen ausgewählt.</p>
      )}
      {children}
    </section>
  );
}
