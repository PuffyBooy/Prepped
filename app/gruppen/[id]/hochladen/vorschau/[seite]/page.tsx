import type { Metadata } from "next";
import { KI_ATTR, kiMeta } from "@/lib/ki-kennzeichnung";
import Link from "next/link";
import { notFound } from "next/navigation";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";
import { schalterAn } from "@/lib/schalter";
import { bloeckeFlach, verwendeteMaterialien } from "@/lib/bloecke";
import { idAusText } from "@/lib/eingaben";
import { gruppeAusLink } from "@/lib/gruppen-link";
import { gruppenPfad } from "@/lib/kurz-id";
import { materialInfos } from "@/lib/material";
import { schuelerUploadAn } from "@/lib/schueler-upload";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { seiteRohLesen } from "@/lib/stoff";
import { seiteInEigenemStapel } from "@/lib/stoff-bau";
import { TEXTE } from "../../../../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].hochladen.metaVorschau, ...kiMeta(true) };
}

type Props = { params: Promise<{ id: string; seite: string }> };

/**
 * Etappe 4: Vorschau einer Seite, die die KI aus einem Schüler-Upload gebaut hat – auch als Entwurf, damit die Person
 * vor „Für die Gruppe freigeben“ sieht, was drinsteht. Nur für die Person, die hochgeladen hat (lib/stoff-bau.ts
 * seiteInEigenemStapel), nur lesen.
 */
export default async function GruppeVorschau({ params }: Props) {
  const ich = await nutzerPflicht();
  const p = await params;
  const seiteId = idAusText(p.seite) ?? 0;
  const z = await gruppeAusLink(ich, p.id, `/hochladen/vorschau/${seiteId}`);
  if (z.g.art !== "gruppe" || !z.rechte.beitragen || !(await schuelerUploadAn(ich)) || !seiteId) notFound();
  if (!(await seiteInEigenemStapel(seiteId, ich.id, z.g.id))) notFound();
  const seite = await seiteRohLesen(seiteId);
  if (!seite) notFound();
  const t = TEXTE[await spracheAktuell()].hochladen;
  const materialien = await materialInfos(verwendeteMaterialien(bloeckeFlach(seite.bloecke)));

  return (
    <main className="seite" {...KI_ATTR}>
      <header className="stapel" style={{ gap: 6 }}>
        <Link href={`${gruppenPfad(z.g)}/hochladen`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueck}
        </Link>
        <span className="tag">{seite.sichtbar ? t.vorschau : t.entwurf}</span>
        <h1>{seite.titel}</h1>
        <p className="leise klein">{t.kiHinweis}</p>
      </header>
      <div className="lern-seite">
        <FaecherBausteineAn an={await schalterAn("faecher_bausteine", ich)}>
          <BloeckeAnzeige bloecke={seite.bloecke} materialien={materialien} />
        </FaecherBausteineAn>
      </div>
    </main>
  );
}
