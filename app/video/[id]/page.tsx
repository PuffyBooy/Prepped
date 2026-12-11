import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VideoAbspielen from "./VideoAbspielen";
import { videoLinkLesen } from "@/lib/bloecke";
import { idAusText } from "@/lib/eingaben";
import { darfMaterialSehen, materialLesen } from "@/lib/material";
import { nutzerPflicht } from "@/lib/session";
import { abschnitteLesen } from "@/lib/zeitmarken";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> };

/**
 * Ein Video aus dem Material ab einer bestimmten Stelle (/video/12?t=495) – für Links des Tutors („ab 08:15“).
 * Nur wer das Video auch auf einer Lernseite sehen darf (darfMaterialSehen).
 */
export default async function VideoSeite({ params, searchParams }: Props) {
  const ich = await nutzerPflicht();
  const id = idAusText((await params).id);
  const m = id ? await materialLesen(id) : null;
  if (!m || (m.art !== "video" && !(m.art === "link" && videoLinkLesen(m.url))) || !(await darfMaterialSehen(ich, m))) notFound();
  const t = Math.max(0, Math.min(36_000, Number.parseInt((await searchParams).t ?? "0", 10) || 0));
  return (
    <main className="seite" style={{ maxWidth: 900 }}>
      <VideoAbspielen
        video={{ id: m.id, titel: m.titel, art: m.art, url: m.url }}
        start={t}
        abschnitte={m.transkriptStatus === "fertig" ? abschnitteLesen(m.transkript) : []}
      />
    </main>
  );
}
