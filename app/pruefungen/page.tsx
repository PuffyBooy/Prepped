import type { Metadata } from "next";
import Link from "next/link";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import PruefungKarte from "@/components/PruefungKarte";
import { hatLehrkraft } from "@/lib/kurse";
import { aufteilen, pruefungenLesen, type Pruefung } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";
import { EigenePruefungLoeschen } from "./EigenePruefung";

export const metadata: Metadata = { title: "Prüfungen" };

/** Alle Prüfungen aller Fächer: kommende (nächste zuerst) und frühere. Schüler:innen können eigene eintragen. */
export default async function PruefungenSeite() {
  const nutzer = await nutzerPflicht();
  const schueler = nutzer.rolle === "mitglied" && !nutzer.demo;
  const [alle, mitKlasse] = await Promise.all([pruefungenLesen(await inhaltOptionen(nutzer)), schueler ? hatLehrkraft(nutzer.id) : true]);
  const { kommend, frueher } = aufteilen(alle);
  const eintragen = schueler && !nutzer.ansichtVon;
  // Eigene Prüfungen: unter der Karte „Ändern“ und „Löschen“
  const karte = (p: Pruefung, extra: { hervor?: boolean; vorbei?: boolean }) => (
    <PruefungKarte key={p.id} p={p} mitFach {...extra}>
      {p.eigen && eintragen && p.dbId && (
        <div className="reihe pruefung-eigen-knoepfe">
          <Link href={`/pruefungen/eintragen?id=${p.dbId}`} className="knopf geist klein" data-test="eigene-pruefung-aendern">
            Ändern
          </Link>
          <EigenePruefungLoeschen id={p.dbId} titel={p.titel} />
        </div>
      )}
    </PruefungKarte>
  );

  return (
    <main className="seite">
      <header className="seite-kopf-knopf">
        <div>
          <p className="kicker">Lernen</p>
          <h1>
            <span className="mark">Prüfungen</span>
          </h1>
          <p className="lead">Was wann drankommt.</p>
        </div>
        {eintragen && (
          <Link href="/pruefungen/eintragen" className="knopf lime" data-test="pruefung-eintragen">
            <Ikon name="plus" groesse={18} />
            Prüfung eintragen
          </Link>
        )}
      </header>

      <section className="stapel">
        <h2>Kommende</h2>
        {kommend.length === 0 ? (
          eintragen ? (
            <LeerZustand
              ikon="pruefungen"
              titel="Noch keine Prüfung eingetragen"
              text={mitKlasse ? "Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Prüfungen deiner Klasse kommen automatisch dazu." : "Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Bist du in einer Klasse, kommen ihre Prüfungen automatisch dazu."}
              knopf={{ href: "/pruefungen/eintragen", text: "Prüfung eintragen", ikon: "plus" }}
              neben={mitKlasse ? undefined : { href: "/gruppen/beitreten", text: "Klasse beitreten" }}
            />
          ) : (
            <LeerZustand ikon="pruefungen" titel="Gerade keine Prüfung" text="Sobald eine eingetragen ist, steht sie hier." knopf={{ href: "/faecher", text: "Zu den Fächern" }} />
          )
        ) : (
          kommend.map((p, i) => karte(p, { hervor: i === 0 }))
        )}
      </section>

      {frueher.length > 0 && (
        <section className="stapel">
          <h2>Frühere</h2>
          {frueher.map((p) => karte(p, { vorbei: true }))}
        </section>
      )}
    </main>
  );
}
