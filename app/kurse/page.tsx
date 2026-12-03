import type { Metadata } from "next";
import Link from "next/link";
import { meineBlaetter } from "@/lib/abgaben";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft, kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { datumMitZeit } from "@/lib/zeit";
import { abstandText, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";
import LeerZustand from "@/components/LeerZustand";

export const metadata: Metadata = { title: "Meine Kurse" };

/** Meine Kurse: pro Kurs der zugewiesene Stoff, die nächste Prüfung und offene Abgaben. */
export default async function KurseSeite() {
  const ich = await nutzerPflicht();
  const optionen = await inhaltOptionen(ich);
  const faecher = await faecherLesen(optionen);
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const themen = new Map(faecher.flatMap((f) => f.themen.map((t) => [t.id, t] as const)));
  const [kurse, pruefungen, blaetter] = await Promise.all([
    ich.rolle === "mitglied" ? kurseDesSchuelers(ich.id, namen) : kurseDerLehrkraft(ich, namen),
    pruefungenLesen(optionen),
    ich.rolle === "mitglied" ? meineBlaetter(ich.id) : Promise.resolve([]),
  ]);
  const kommend = aufteilen(pruefungen).kommend;
  const mitteilungen = await mitteilungenLesen(kurse.map((k) => k.id));

  return (
    <main className="seite">
      <header className="stapel kurse-kopf" style={{ gap: 6 }}>
        <span className="kicker">Kurse</span>
        <h1>
          Meine <span className="mark">Kurse</span>
        </h1>
        <p className="lead">Stoff, Prüfungen und Abgaben.</p>
        {ich.rolle === "mitglied" && kurse.length > 0 && (
          <Link href="/gruppen/beitreten" className="knopf geist klein" style={{ justifySelf: "start" }}>
            Code einlösen
          </Link>
        )}
      </header>
      {kurse.length === 0 ? (
        ich.rolle === "mitglied" ? (
          <LeerZustand
            ikon="kurse"
            titel="Noch in keinem Kurs"
            text="Mit dem Code deiner Lehrkraft kommst du in ihren Kurs – mit Stoff, Prüfungen und Abgaben."
            knopf={{ href: "/gruppen/beitreten", text: "Code eingeben" }}
            neben={{ href: "/faecher", text: "Erst mal allein lernen" }}
          />
        ) : (
          <LeerZustand
            ikon="kurse"
            titel="Noch kein Kurs"
            text="Ein Kurs ist ein Fach in einer Klasse – hier findest du dann Stoff, Prüfungen und Abgaben."
            knopf={{ href: "/unterricht/kurs-neu", text: "Kurs anlegen" }}
            neben={{ href: "/unterricht#kurse", text: "Beispielkurs ausprobieren" }}
          />
        )
      ) : (
        kurse.map((k) => {
          const naechste = kommend.find((p) => p.kursId === k.id);
          const offen = blaetter.filter((b) => b.blatt.kursId === k.id && !b.stand.erfuellt);
          const stoff = k.themen.map((id) => themen.get(id)).filter((t) => t !== undefined);
          return (
            <section key={k.id} className="panel kurs-karte">
              <div className="reihe" style={{ justifyContent: "space-between" }}>
                <h2>{k.anzeige}</h2>
                <span className="leise klein">{k.lehrkraefte.map((l) => l.name).join(", ")}</span>
              </div>
              <div className="reihe" style={{ gap: 8 }}>
                {naechste && (
                  <Link href={`/pruefungen/${naechste.id}`} className="abzeichen" style={{ textDecoration: "none" }}>
                    {naechste.art}: {naechste.titel} · {abstandText(naechste.datum)}
                  </Link>
                )}
                {offen.length > 0 && (
                  <Link href="/abgaben" className="abzeichen grau" style={{ textDecoration: "none" }}>
                    {offen.length} {offen.length === 1 ? "Abgabe offen" : "Abgaben offen"}
                  </Link>
                )}
              </div>
              {mitteilungen
                .filter((m) => m.kursId === k.id)
                .slice(0, 3)
                .map((m) => (
                  <p key={m.id} className="mitteilung">
                    {m.text}
                    <small>
                      {m.von} · {datumMitZeit(m.erstelltAm)}
                    </small>
                  </p>
                ))}
              {stoff.length === 0 ? (
                <p className="leise klein">Noch kein Stoff zugewiesen.</p>
              ) : (
                <ul className="kurs-stoff">
                  {stoff.map((t) => (
                    <li key={t.id}>
                      <Link href={`/${t.id}`}>{t.titel}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}
    </main>
  );
}
