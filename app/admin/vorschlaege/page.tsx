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

export const metadata = { title: "Vorschläge freigeben" };

/**
 * Admin → Stoff → Vorschläge: Lehrkräfte ändern den allgemeinen Stoff nicht direkt. Ihre Änderungen kommen hierher;
 * freigegeben gelten sie für alle (die alte Fassung bleibt unter „Frühere Fassungen“).
 */
export default async function VorschlaegeSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  const admin = await adminPflicht();
  // Etappe 13: Fach-Bausteine wie auf der Lernseite (Admin: an, außer bei Stufe „aus“)
  const faecherAn = await schalterAn("faecher_bausteine", admin);
  const [offen, erledigt] = await Promise.all([vorschlaegeLesen("offen"), vorschlaegeLesen("erledigt")]);
  const mitSeite = await Promise.all(offen.map(async (v) => ({ v, seite: v.seiteId ? await seiteLesen(v.seiteId) : null })));
  const ids = mitSeite.flatMap(({ v, seite }) => [...verwendeteMaterialien(v.bloecke ?? []), ...verwendeteMaterialien(seite?.bloecke ?? [])]);
  const materialien = await materialInfos([...new Set(ids)]);

  return (
    <FaecherBausteineAn an={faecherAn}>
    <div className="stapel" style={{ gap: 20 }}>
      <p className="leise">Lehrkräfte schlagen Änderungen am allgemeinen Stoff vor. Erst wenn du freigibst, gilt es für alle.</p>
      {mitSeite.length === 0 && <p className="panel leise">Keine offenen Vorschläge.</p>}
      {mitSeite.map(({ v, seite }) => (
        <article key={v.id} className="panel stapel">
          <p className="leise klein">
            <b>{v.von}</b> · {datumMitZeit(v.erstelltAm)} · <span className="mono">{v.themaId}</span>
            {seite && (
              <>
                {" "}
                · Seite <Link href={`/unterricht/stoff/seite/${seite.id}`}>{seite.titel}</Link>
              </>
            )}
          </p>
          {v.text && <p style={{ whiteSpace: "pre-wrap" }}>{v.text}</p>}
          {seite && v.bloecke && (
            <div className="vorschlag-vergleich">
              <div>
                <p className="admin-gruppe-name">Jetzt</p>
                <BloeckeAnzeige bloecke={seite.bloecke} materialien={materialien} />
              </div>
              <div>
                <p className="admin-gruppe-name">Vorschlag</p>
                <BloeckeAnzeige bloecke={v.bloecke} materialien={materialien} />
              </div>
            </div>
          )}
          <VorschlagEntscheiden id={v.id} mitSeite={Boolean(seite && v.bloecke)} />
        </article>
      ))}
      {erledigt.length > 0 && (
        <section className="panel">
          <h2>Zuletzt erledigt</h2>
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
