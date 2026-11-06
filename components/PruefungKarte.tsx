import Link from "next/link";
import { abstandText, type Pruefung } from "@/lib/pruefungen";
import { datumKurz } from "@/lib/zeit";

/** Eine Prüfung (Schularbeit, Test …) als Karte: Art, Datum, Titel und die Themen zum direkten Anklicken. */
export default function PruefungKarte({ p, mitFach = false, vorbei = false }: { p: Pruefung; mitFach?: boolean; vorbei?: boolean }) {
  return (
    <section className={`pruefung-karte${vorbei ? " vorbei" : ""}`}>
      <Link href={`/pruefungen/${p.id}`} className="pruefung-kopf">
        <div className="reihe" style={{ gap: 8 }}>
          <span className={`abzeichen art-${p.art === "Schularbeit" ? "sa" : "test"}`}>{p.art}</span>
          <span className="mono klein">
            {datumKurz(p.datum)} · {abstandText(p.datum)}
          </span>
        </div>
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
        <p className="leise klein" style={{ padding: "0 18px 14px" }}>
          Noch keine Themen ausgewählt.
        </p>
      )}
    </section>
  );
}
