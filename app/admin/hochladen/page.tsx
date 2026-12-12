import type { Metadata } from "next";
import Link from "next/link";
import StoffBauKarten from "@/components/StoffBauKarten";
import { HochladenFormular } from "@/components/StoffHochladen";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { MATERIAL_ACCEPT, maxDateiMb } from "@/lib/material";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { adminPflicht } from "@/lib/session";
import { stapelAnzeige, stoffBauListe } from "@/lib/stoff-bau";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { datumKurz } from "@/lib/zeit";
import { kostenSchaetzungAktion } from "@/app/unterricht/stoff/hochladen/schaetzung";
import { stoffBauChatAktion, stoffBauEntscheiden, stoffBauStartenAktion, stoffBauThemaAktion } from "../aktionen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Admin → Stoff → Hochladen: einfach alles hochladen (Mitschriften, PDFs, Fotos, Word …). Die KI erkennt Fach und Themen,
 * baut passende Seiten als Entwurf; jedes Thema wird einzeln freigegeben (allgemeiner Stoff der Stufe) oder verworfen.
 */
export default async function HochladenSeite({ searchParams }: { searchParams: Promise<{ fach?: string }> }) {
  const { fach: startFach } = await searchParams;
  const ich = await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [faecher, pruefungen, liste, ki, kurse] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    pruefungenLesen({ auchUnsichtbare: true }),
    stoffBauListe(ich.id),
    tutorEinstellungenLesen(),
    kurseDerLehrkraft(ich),
  ]);
  // Etappe 3: Grenzen laut Plan (der Admin hat alles – zeigt nur die Plus-Abzeichen)
  const grenzen = await stapelAnzeige(ich);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const kommend = aufteilen(pruefungen).kommend;

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <p className="leise">{t.hinweis}</p>
      {!ki.apiKeyVorhanden && (
        <p className="meldung fehler">
          {t.keineKi} <Link href="/admin/ki">{t.kiLink}</Link>
        </p>
      )}
      <HochladenFormular
        faecher={faecher.map((f) => ({ slug: f.slug, name: f.name }))}
        startFach={startFach}
        pruefungen={kommend
          .filter((p) => p.dbId)
          .map((p) => ({ id: p.dbId!, fach: p.fach, text: `${p.titel} · ${(p.kursId && kursName.get(p.kursId)) || p.fachName} · ${datumKurz(p.datum)}` }))}
        accept={MATERIAL_ACCEPT}
        maxMb={await maxDateiMb(ich.rolle)}
        aus={!ki.apiKeyVorhanden}
        starten={stoffBauStartenAktion}
        schaetzen={kostenSchaetzungAktion}
        grenzen={grenzen}
      />
      <StoffBauKarten nochmalPlus={{ frei: grenzen.nochmal, titel: grenzen.plus.nochmal ? grenzen.plusTitel : null }} liste={liste} themaAktion={stoffBauThemaAktion} entscheiden={stoffBauEntscheiden} chatAktion={stoffBauChatAktion} />
    </div>
  );
}
