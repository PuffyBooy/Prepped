import type { Metadata } from "next";
import { KI_ATTR, kiMeta } from "@/lib/ki-kennzeichnung";
import Link from "next/link";
import { notFound } from "next/navigation";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";
import { bloeckeFlach, verwendeteMaterialien } from "@/lib/bloecke";
import { idAusText } from "@/lib/eingaben";
import { materialInfos } from "@/lib/material";
import { schalterAn } from "@/lib/schalter";
import { selbstBauenAn } from "@/lib/selbst-bauen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { seiteRohLesen } from "@/lib/stoff";
import { seiteInSelbstStapel } from "@/lib/stoff-bau";
import { db } from "@/lib/db";
import { seitenaufruf } from "@/lib/db/schema";
import { TEXTE } from "../../texte";
import FragenMelder from "./FragenMelder";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaVorschau, robots: { index: false }, ...kiMeta(true) };
}

type Props = { params: Promise<{ seite: string }> };

/**
 * Selbst bauen: Vorschau einer Seite, die die KI für diese Person gebaut hat (auch als Entwurf, z. B. wenn die
 * Auto-Freigabe nicht ging). Nur für die Person selbst (lib/stoff-bau.ts seiteInSelbstStapel), nur lesen.
 */
export default async function SelbstVorschau({ params }: Props) {
  const ich = await nutzerPflicht();
  const seiteId = idAusText((await params).seite) ?? 0;
  if (!seiteId || !(await selbstBauenAn(ich)) || !(await seiteInSelbstStapel(seiteId, ich.id))) notFound();
  const seite = await seiteRohLesen(seiteId);
  if (!seite) notFound();
  const t = TEXTE[await spracheAktuell()];
  const materialien = await materialInfos(verwendeteMaterialien(bloeckeFlach(seite.bloecke)));
  // PA-004: zählt für „Weiterlernen“ auf Heute wie ein Besuch der Lernseite (lib/start.ts zuletztGelernt; Bereich = Thema/Seite)
  if (!ich.ansichtVon) await db.insert(seitenaufruf).values({ userId: ich.id, themaId: `${seite.themaId}/${seite.slug}` });

  return (
    <main className="seite" {...KI_ATTR}>
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/hochladen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueck}
        </Link>
        <span className="tag">{seite.sichtbar ? t.vorschau : t.entwurf}</span>
        <h1>{seite.titel}</h1>
        <p className="leise klein">{t.kiHinweis}</p>
      </header>
      <div className="lern-seite">
        <FaecherBausteineAn an={await schalterAn("faecher_bausteine", ich)}>
          <FragenMelder>
            <BloeckeAnzeige bloecke={seite.bloecke} materialien={materialien} />
          </FragenMelder>
        </FaecherBausteineAn>
      </div>
    </main>
  );
}
