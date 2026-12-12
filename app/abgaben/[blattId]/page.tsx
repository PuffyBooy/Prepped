import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Abhaken from "../Abhaken";
import { abhakenErlaubt, meinBlatt, meineAbgabeDateien } from "@/lib/abgaben";
import DateiAbgabe from "../DateiAbgabe";
import { maxDateiMb } from "@/lib/material-einstellungen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumZeit, TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].blatt.meta };
}

type Props = { params: Promise<{ blattId: string }> };

export default async function MeinBlattSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const id = Number.parseInt((await params).blattId, 10);
  const d = Number.isInteger(id) && id > 0 ? await meinBlatt(ich.id, id) : null;
  if (!d) notFound();
  const { blatt } = d;
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].blatt;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/abgaben" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueck}
        </Link>
        <h1>{blatt.titel}</h1>
        <p className="leise">
          {d.klasseName} · {blatt.frist ? t.frist(datumZeit(blatt.frist, sprache)) : t.ohneFrist}
        </p>
      </header>
      <Abhaken
        blattId={blatt.id}
        beispiele={blatt.beispiele}
        bonus={blatt.bonus}
        schwelle={blatt.schwelle}
        frist={blatt.frist?.toISOString() ?? null}
        nachFrist={blatt.nachFrist}
        gesperrt={!abhakenErlaubt(blatt)}
        startErledigt={d.erledigt}
        startFragen={d.fragen}
        startKommentar={d.kommentar}
      />
      {blatt.dateiAbgabe && (
        <DateiAbgabe
          blattId={blatt.id}
          maxMb={await maxDateiMb(ich.rolle)}
          gesperrt={!abhakenErlaubt(blatt)}
          start={(await meineAbgabeDateien(blatt.id, ich.id)).map((x) => ({ id: x.id, dateiname: x.dateiname, groesse: x.groesse }))}
        />
      )}
      {(await hinweisOffen(ich, "abgabe")) && <SeitenTour id="abgabe" />}
    </main>
  );
}
