import type { Metadata } from "next";
import Link from "next/link";
import Landing from "./Landing";
import PrepListe, { type PrepPunkt } from "@/components/PrepListe";
import PruefungKarte from "@/components/PruefungKarte";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { faecherLesen } from "@/lib/inhalte";
import { abstandText, ART_KURZ, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { nutzerLesen } from "@/lib/session";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import { tageBis } from "@/lib/erinnerungen";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

/**
 * Startseite nach dem Login („Prepped“-Design):
 * links die Checkliste für die nächste Prüfung, rechts die weiteren Prüfungen, die Fächer und der Tutor.
 */
/** Ohne Login ist „/“ die öffentliche Startseite – die darf in Suchmaschinen auftauchen. */
export async function generateMetadata(): Promise<Metadata> {
  if (await nutzerLesen()) return {};
  return {
    title: { absolute: "Prepped – Lernplattform für Schulen" },
    description: "Checkliste zur nächsten Prüfung, Lernseiten, Lernkarten, Übungen, Probetests und ein KI-Tutor, der nur euren Stoff kennt.",
    robots: { index: true, follow: true },
  };
}

export default async function Startseite() {
  const nutzer = await nutzerLesen();
  if (!nutzer) return <Landing />;
  aufraeumenWennFaellig();
  const optionen = await inhaltOptionen(nutzer);
  const [faecher, alle] = await Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)]);
  const { kommend } = aufteilen(alle);

  // Die nächste Prüfung mit Themen wird zur Checkliste: ein Punkt pro Bereich (ohne Nachschlage-Themen).
  const naechste = kommend.find((p) => p.themen.some((t) => !t.nachschlagen && t.bereiche.length > 0));
  const punkte: PrepPunkt[] = naechste
    ? naechste.themen
        .filter((t) => !t.nachschlagen)
        .flatMap((t) =>
          t.bereiche.map((b) => ({
            id: b.id,
            titel: b.titel,
            unter: t.titel,
            href: `/${b.fach}/${b.thema}/${b.slug}`,
          })),
        )
    : [];
  const weitere = kommend.filter((p) => p !== naechste).slice(0, 4);
  // Mitteilungen der Lehrkräfte an die eigenen Kurse (letzte 2 Wochen)
  const kurse = nutzer.rolle === "mitglied" ? await kurseDesSchuelers(nutzer.id) : [];
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const mitteilungen = await mitteilungenLesen(
    kurse.map((k) => k.id),
    14,
  );

  return (
    <main className="seite seite-breit start-raster">
      <div className="start-haupt">
        {mitteilungen.length > 0 && (
          <section className="stapel" style={{ gap: 8, marginBottom: 18 }} aria-label="Mitteilungen">
            {mitteilungen.slice(0, 3).map((m) => (
              <p key={m.id} className="mitteilung">
                📣 <b>{kursName.get(m.kursId) ?? "Kurs"}:</b> {m.text}
                <small>
                  {m.von} · {datumMitZeit(m.erstelltAm)}
                </small>
              </p>
            ))}
          </section>
        )}
        {naechste ? (
          <PrepListe
            pruefungId={naechste.id}
            titel={naechste.titel}
            datumText={`${naechste.art} · ${datumKurz(naechste.datum)} · ${abstandText(naechste.datum)}`}
            tage={tageBis(naechste.datum, heuteInWien())}
            punkte={punkte}
          />
        ) : (
          <section className="prep-stapel">
            <h1 className="prep-titel">Gerade steht keine Prüfung an.</h1>
            <p className="lead">Zeit, in Ruhe zu wiederholen. Alle Fächer findest du rechts.</p>
          </section>
        )}
      </div>

      <aside className="start-seite">
        <section className="start-dunkel">
          <h2 className="klein-titel">Als Nächstes</h2>
          {kommend.length === 0 ? (
            <p className="klein">Keine Prüfungen eingetragen.</p>
          ) : (
            <ul>
              {kommend.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link href={`/pruefungen/${p.id}`}>
                    {p.fachName} {ART_KURZ[p.art]}
                  </Link>
                  <b className={p === naechste ? "lime" : undefined}>{abstandText(p.datum)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <h2 className="klein-titel">Fächer</h2>
          {faecher.length === 0 ? (
            <p className="leise">Hier gibt es noch keine Themen.</p>
          ) : (
            <ul className="start-faecher">
              {faecher.map((fach) => {
                const anzahl = fach.themen.filter((t) => !t.nachschlagen).length;
                return (
                  <li key={fach.slug}>
                    <Link href={`/${fach.slug}`}>
                      <span>{fach.name}</span>
                      <span className="leise">
                        {anzahl} {anzahl === 1 ? "Thema" : "Themen"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="start-lime">
          <h2 className="klein-titel">Hängst du fest?</h2>
          <p>Der Tutor erklärt dir jeden Punkt der Liste, auch mit Foto vom Heft. Du findest ihn unten rechts auf jeder Lernseite.</p>
          <Link href="/chats" className="knopf">
            Meine Tutor-Chats
          </Link>
        </section>
      </aside>

      {weitere.length > 0 && (
        <section className="stapel start-weitere">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2>Weitere Prüfungen</h2>
            <Link href="/pruefungen" className="knopf geist klein">
              Alle Prüfungen
            </Link>
          </div>
          {weitere.map((p) => (
            <PruefungKarte key={p.id} p={p} mitFach />
          ))}
        </section>
      )}
    </main>
  );
}
