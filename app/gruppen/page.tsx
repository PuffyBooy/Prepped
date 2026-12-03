import type { Metadata } from "next";
import Link from "next/link";
import { meineGruppen, ROLLEN_TEXT } from "@/lib/gruppen";
import { gruppenPfad } from "@/lib/kurz-id";
import { meineAnfragen } from "@/lib/gruppen-anfrage";
import { schalterAn } from "@/lib/schalter";
import { datumKurz } from "@/lib/zeit";
import { AnfrageKnoepfe } from "./NameEinladen";
import { istLehrkraft, nutzerPflicht } from "@/lib/session";
import { CodeEinloesen, NeueGruppe } from "./Teile";

export const metadata: Metadata = { title: "Gruppen" };

/** Meine Gruppen und Klassen, dazu „Neue Gruppe“ und „Code einlösen“. */
export default async function GruppenSeite() {
  const ich = await nutzerPflicht();
  const alle = await meineGruppen(ich.id);
  const gruppen = alle.filter((g) => g.art === "gruppe");
  const klassen = alle.filter((g) => g.art === "klasse");
  // Etappe 8: Einladungen per Benutzername an mich (Schalter „gruppe_einladen_name“, lib/gruppen-anfrage.ts)
  const anfragen = (await schalterAn("gruppe_einladen_name", ich)) ? await meineAnfragen(ich) : [];

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Gruppen</h1>
        <p className="lead">Deine Gruppen und Klassen: Prüfungen, Fächer, Wünsche, Fragen und Dateien an einem Ort.</p>
      </header>

      {anfragen.length > 0 && (
        <section className="stapel" id="anfragen" data-test="anfragen">
          <h2>Einladungen</h2>
          <ul className="stapel" style={{ gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
            {anfragen.map((a) => (
              <li key={a.id} className="panel reihe" style={{ justifyContent: "space-between" }} data-anfrage={a.id}>
                <span>
                  <b>{a.gruppe}</b>
                  <span className="leise klein">
                    {" "}
                    · {a.von ? `@${a.von} hat dich eingeladen` : "Einladung"} · {datumKurz(a.erstelltAm)}
                  </span>
                </span>
                <AnfrageKnoepfe id={a.id} gruppe={a.gruppe} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Meine Gruppen</h2>
          <div className="reihe" style={{ gap: 6 }}>
            <Link href="/gruppen/neu" className="knopf klein">
              + Neue Gruppe
            </Link>
            <Link href="/gruppen/beitreten" className="knopf geist klein">
              Code einlösen
            </Link>
          </div>
        </div>
        {gruppen.length === 0 ? (
          <p className="panel leise">Noch keine Gruppe. Leg eine an oder tritt mit einem Code bei.</p>
        ) : (
          <ul className="klassen-liste" data-test="gruppen-liste">
            {gruppen.map((g) => (
              <li key={g.id}>
                <Link href={gruppenPfad(g)} className="panel klassen-karte">
                  <b>{g.name}</b>
                  <span className="leise klein">
                    {g.mitglieder} {g.mitglieder === 1 ? "Mitglied" : "Mitglieder"} · {ROLLEN_TEXT[g.rolle] ?? g.rolle}
                    {g.schuljahr ? ` · ${g.schuljahr}` : ""}
                  </span>
                  {g.verknuepftMit && <span className="leise klein">verknüpft mit {g.verknuepftMit}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {klassen.length > 0 && (
        <section className="stapel">
          <h2>Meine Klassen</h2>
          <ul className="klassen-liste" data-test="klassen-liste">
            {klassen.map((k) => (
              <li key={k.id}>
                <Link href={gruppenPfad(k)} className="panel klassen-karte">
                  <b>{k.name}</b>
                  <span className="leise klein">
                    Klasse{k.schuljahr ? ` · ${k.schuljahr}` : ""}
                    {k.rolle === "lehrkraft" ? " · du unterrichtest" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {istLehrkraft(ich) && (
            <p className="leise klein">
              Klassen verwaltest du wie gewohnt unter <Link href="/unterricht">Unterricht</Link>.
            </p>
          )}
        </section>
      )}

      <div className="formular-raster">
        <NeueGruppe />
        <CodeEinloesen />
      </div>
    </main>
  );
}
