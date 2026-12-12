import type { Metadata } from "next";
import Link from "next/link";
import StoffBauKarten from "@/components/StoffBauKarten";
import { HochladenFormular } from "@/components/StoffHochladen";
import { fachNamen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { MATERIAL_ACCEPT, maxDateiMb } from "@/lib/material";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { lehrkraftPflicht } from "@/lib/session";
import { stapelAnzeige, stoffBauListe } from "@/lib/stoff-bau";
import { lehrerStoffBauChatAktion, lehrerStoffBauEntscheiden, lehrerStoffBauStartenAktion, lehrerStoffBauThemaAktion } from "../aktionen";
import { kostenSchaetzungAktion } from "./schaetzung";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumKurzIn, geldIn, TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].hochladen.meta };
}

/**
 * Lehrkraft → Mein Stoff → Stoff hochladen: Material hochladen, die KI erkennt Fach und Themen und baut Seiten als Entwurf.
 * Jedes Thema wird einzeln freigegeben (bleibt das eigene Thema, optional gleich einem Kurs zugewiesen) oder verworfen.
 */
export default async function LehrerHochladenSeite({ searchParams }: { searchParams: Promise<{ fach?: string }> }) {
  const { fach: startFach } = await searchParams;
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const t = tx.hochladen;
  const dollar = (mikro: number) => geldIn(mikro, sprache);
  const namen = await fachNamen();
  const [kurse, liste, budget, maxMb] = await Promise.all([kurseDerLehrkraft(ich, namen), stoffBauListe(ich.id), budgetStand(ich), maxDateiMb(ich.rolle)]);
  // Etappe 3: Grenzen laut Plan (Stapel pro Monat, Dateien, Übungen/Probetest, Nochmal)
  const grenzen = await stapelAnzeige(ich);
  const kursIds = new Set(kurse.map((k) => k.id));
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const pruefungen = aufteilen(await pruefungenLesen({ auchUnsichtbare: true, nurKurse: true, kursIds })).kommend.filter((p) => p.dbId && p.kursId && kursIds.has(p.kursId));
  const faecher = [...namen].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const kursWahl = kurse.map((k) => ({ id: k.id, name: k.anzeige, fach: k.fach }));

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht/stoff" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {tx.zurueckBaukasten}
        </Link>
        <span className="tag">{tx.baukasten}</span>
        <h1>{t.titel}</h1>
        <p className="lead">{t.lead}</p>
      </header>

      {!budget.aktiv ? (
        <p className="meldung fehler">{meldung(budget.grund, sprache)}</p>
      ) : (
        budget.budget !== null && (
          <p className="leise klein">{t.budget(dollar(budget.verbraucht), dollar(budget.budget))}</p>
        )
      )}

      <HochladenFormular
        faecher={faecher}
        startFach={startFach}
        kurse={kursWahl}
        pruefungen={pruefungen.map((p) => ({ id: p.dbId!, fach: p.fach, text: `${p.titel} · ${(p.kursId && kursName.get(p.kursId)) || p.fachName} · ${datumKurzIn(p.datum, sprache)}` }))}
        accept={MATERIAL_ACCEPT}
        maxMb={maxMb}
        aus={!budget.aktiv}
        starten={lehrerStoffBauStartenAktion}
        schaetzen={kostenSchaetzungAktion}
        grenzen={grenzen}
      />
      <StoffBauKarten nochmalPlus={{ frei: grenzen.nochmal, titel: grenzen.plus.nochmal ? grenzen.plusTitel : null }} liste={liste} themaAktion={lehrerStoffBauThemaAktion} entscheiden={lehrerStoffBauEntscheiden} chatAktion={lehrerStoffBauChatAktion} kurse={kursWahl} />
    </main>
  );
}
