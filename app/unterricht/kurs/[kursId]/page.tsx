import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import KursInhalt from "../KursInhalt";
import { lehrkraftPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Kurs" };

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
