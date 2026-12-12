import type { Metadata } from "next";
import KursInhalt from "@/app/unterricht/kurs/KursInhalt";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].kursMetaTitel };
}

type Props = { params: Promise<{ kursId: string }> };

/** Admin → ein Kurs: dieselbe Seite wie für Lehrkräfte, aber im Admin-Rahmen */
export default async function KursAdminSeite({ params }: Props) {
  const ich = await adminPflicht();
  const kursId = Number.parseInt((await params).kursId, 10);
  return <KursInhalt ich={ich} kursId={kursId} admin />;
}
