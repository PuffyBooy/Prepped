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
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Alle Prüfungen aller Fächer: kommende (nächste zuerst) und frühere. Schüler:innen können eigene eintragen. */
export default async function PruefungenSeite() {
  const nutzer = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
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
            {t.aendern}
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
          <p className="kicker">{t.kicker}</p>
          <h1>
            <span className="mark">{t.titel}</span>
          </h1>
          <p className="lead">{t.lead}</p>
        </div>
        {eintragen && (
          <Link href="/pruefungen/eintragen" className="knopf lime" data-test="pruefung-eintragen">
            <Ikon name="plus" groesse={18} />
            {t.eintragen}
          </Link>
        )}
      </header>

      <section className="stapel">
        <h2>{t.kommende}</h2>
        {kommend.length === 0 ? (
          eintragen ? (
            <LeerZustand
              ikon="pruefungen"
              titel={t.leerTitel}
              text={mitKlasse ? t.leerMitKlasse : t.leerOhneKlasse}
              knopf={{ href: "/pruefungen/eintragen", text: t.eintragen, ikon: "plus" }}
              neben={mitKlasse ? undefined : { href: "/gruppen/beitreten", text: t.klasseBeitreten }}
            />
          ) : (
            <LeerZustand ikon="pruefungen" titel={t.keineTitel} text={t.keineText} knopf={{ href: "/faecher", text: t.zuFaechern }} />
          )
        ) : (
          kommend.map((p, i) => karte(p, { hervor: i === 0 }))
        )}
      </section>

      {frueher.length > 0 && (
        <section className="stapel">
          <h2>{t.fruehere}</h2>
          {frueher.map((p) => karte(p, { vorbei: true }))}
        </section>
      )}
    </main>
  );
}
