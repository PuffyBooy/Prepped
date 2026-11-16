import type { Metadata } from "next";
import Link from "next/link";
import { betreiberLesen, PLATZHALTER } from "@/lib/rechtliches";

export const metadata: Metadata = { title: "Impressum" };

/** Impressum und Offenlegung (§ 5 ECG, § 25 MedienG). Öffentlich, auch ohne Login. */
export default async function ImpressumSeite() {
  const b = await betreiberLesen();
  return (
    <main className="seite rechtstext">
      <header className="stapel" style={{ gap: 8 }}>
        <span className="tag">Impressum</span>
        <h1>Impressum</h1>
        <p className="lead">Angaben nach § 5 E-Commerce-Gesetz und Offenlegung nach § 25 Mediengesetz.</p>
      </header>

      <section className="panel">
        <h2>Betreiber und Medieninhaber</h2>
        <p>
          <b>{b.name ?? PLATZHALTER}</b>
          {b.beschreibung ? (
            <>
              <br />
              {b.beschreibung}
            </>
          ) : null}
          <br />
          {b.adresse ?? PLATZHALTER}
          <br />
          E-Mail: <span className="mono">{b.email ?? PLATZHALTER}</span>
        </p>
      </section>

      <section className="stapel">
        <h2>Grundlegende Richtung</h2>
        <p>
          Prepped ist eine nicht kommerzielle Lernseite für Schülerinnen und Schüler: Lernmaterial zum Wiederholen und Üben, Prüfungstermine und ein
          KI-Tutor. Keine Werbung.
        </p>
      </section>

      <section className="stapel">
        <h2>Haftung für Inhalte</h2>
        <p>
          Die Lernmaterialien werden sorgfältig erstellt, können aber Fehler enthalten. Maßgeblich ist immer der Unterricht. Antworten des KI-Tutors
          werden automatisch erzeugt und können falsch sein.
        </p>
      </section>

      <p className="leise klein">
        Siehe auch: <Link href="/datenschutz">Datenschutzerklärung</Link>
      </p>
    </main>
  );
}
