import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import KursInhalt from "../KursInhalt";
import { lehrkraftPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].kurs.meta };
}

type Props = { params: Promise<{ kursId: string }> };

export default async function KursSeite({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const kursId = Number.parseInt((await params).kursId, 10);
  return (
    <main className="seite">
      <KursInhalt ich={ich} kursId={kursId} />
      {(await hinweisOffen(ich, "kurs")) && <SeitenTour id="kurs" />}
    </main>
  );
}
