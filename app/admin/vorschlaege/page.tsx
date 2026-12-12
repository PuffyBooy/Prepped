import type { Metadata } from "next";
import Link from "next/link";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import { FaecherBausteineAn } from "@/components/bloecke/faecher-kontext";
import { schalterAn } from "@/lib/schalter";
import { verwendeteMaterialien } from "@/lib/bloecke";
import { materialInfos } from "@/lib/material";
import { seiteLesen } from "@/lib/stoff";
import { vorschlaegeLesen } from "@/lib/vorschlaege";
import { datumMitZeit } from "@/lib/zeit";
import VorschlagEntscheiden from "./VorschlagEntscheiden";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Admin → Stoff → Vorschläge: Lehrkräfte ändern den allgemeinen Stoff nicht direkt. Ihre Änderungen kommen hierher;
 * freigegeben gelten sie für alle (die alte Fassung bleibt unter „Frühere Fassungen“).
 */
export default async function VorschlaegeSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  const admin = await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  // Etappe 13: Fach-Bausteine wie auf der Lernseite (Admin: an, außer bei Stufe „aus“)
  const faecherAn = await schalterAn("faecher_bausteine", admin);
  const [offen, erledigt] = await Promise.all([vorschlaegeLesen("offen"), vorschlaegeLesen("erledigt")]);
  const mitSeite = await Promise.all(offen.map(async (v) => ({ v, seite: v.seiteId ? await seiteLesen(v.seiteId) : null })));
  const ids = mitSeite.flatMap(({ v, seite }) => [...verwendeteMaterialien(v.bloecke ?? []), ...verwendeteMaterialien(seite?.bloecke ?? [])]);
  const materialien = await materialInfos([...new Set(ids)]);

  return (
    <FaecherBausteineAn an={faecherAn}>
    <div className="stapel" style={{ gap: 20 }}>
      <p className="leise">{t.hinweis}</p>
      {mitSeite.length === 0 && <p className="panel leise">{t.keine}</p>}
      {mitSeite.map(({ v, seite }) => (
        <article key={v.id} className="panel stapel">
          <p className="leise klein">
            <b>{v.von}</b> · {datumMitZeit(v.erstelltAm)} · <span className="mono">{v.themaId}</span>
            {seite && (
              <>
                {" "}
                · {t.seite} <Link href={`/unterricht/stoff/seite/${seite.id}`}>{seite.titel}</Link>
              </>
            )}
          </p>
          {v.text && <p style={{ whiteSpace: "pre-wrap" }}>{v.text}</p>}
          {seite && v.bloecke && (
            <div className="vorschlag-vergleich">
              <div>
                <p className="admin-gruppe-name">{t.jetzt}</p>
                <BloeckeAnzeige bloecke={seite.bloecke} materialien={materialien} />
              </div>
              <div>
                <p className="admin-gruppe-name">{t.vorschlag}</p>
                <BloeckeAnzeige bloecke={v.bloecke} materialien={materialien} />
              </div>
            </div>
          )}
          <VorschlagEntscheiden id={v.id} mitSeite={Boolean(seite && v.bloecke)} />
        </article>
      ))}
      {erledigt.length > 0 && (
        <section className="panel">
          <h2>{t.zuletzt}</h2>
          <ul className="einfach-liste klein">
            {erledigt.map((v) => (
              <li key={v.id}>
                {v.status === "angenommen" ? "✓" : "✕"} {v.von} · <span className="mono">{v.themaId}</span> · {v.erledigtAm ? datumMitZeit(v.erledigtAm) : ""}
                {v.antwort && <span className="leise"> – {v.antwort}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
    </FaecherBausteineAn>
  );
}
