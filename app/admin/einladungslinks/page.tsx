import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import SchulFilter from "@/components/SchulFilter";
import SortierKopf from "@/components/SortierKopf";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { schulenMitPersonen, schulFilterLesen } from "@/lib/schul-filter";
import { sortierungLesen } from "@/lib/sortierung";
import { EINLADER_SORTIERUNG, einladungsSummen, topEinlader } from "@/lib/einladungslinks";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumKurzIn } from "../texte";
import { TEXTE } from "./texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Admin → Personen → Einladungslinks (Etappe 5, Schalter „einladungslinks“, lib/einladungslinks.ts): wer wie viele
 * Personen über den persönlichen Link /e/<code> eingeladen hat (Top 50) und die Summe. Ohne Belohnung, nur zum Schauen.
 */
export default async function EinladungslinksSeite({ searchParams }: { searchParams: Promise<{ schule?: string; sort?: string; richtung?: string }> }) {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const sp = await searchParams;
  // Etappe 8: nach Schule der einladenden Person filtern, Spalten sortierbar
  const schule = schulFilterLesen(sp.schule);
  const sortierung = sortierungLesen(sp, EINLADER_SORTIERUNG, { nach: "anzahl", richtung: "ab" });
  const params = { schule: sp.schule, sort: sp.sort, richtung: sp.richtung };
  const [summen, liste, schulen] = await Promise.all([
    einladungsSummen(),
    topEinlader(50, { schule, nach: sortierung.nach, auf: sortierung.richtung === "auf" }),
    schulenMitPersonen(),
  ]);
  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel stapel" id="einladungslinks">
        <h2>
          {t.titel} <SchalterBeta schalter="einladungslinks" titel={t.schalterTitel} />
        </h2>
        <p className="leise klein">
          {t.text1}{" "}
          <Link href="/admin/tester">{t.schalterLink}</Link>
          {t.text2}{" "}
          <Link href="/admin/einladungslinks/programm" id="zum-programm">
            {t.programm}
          </Link>
          .
        </p>
        <p id="einladungen-summe">
          <b>{summen.eingeladen}</b>
          {t.summe1(summen.eingeladen)}{" "}
          <b>{summen.einlader}</b>
          {t.summe2(summen.einlader)}
          <span className="leise klein">{t.angesehen(summen.mitCode)}</span>
        </p>
        <SchulFilter schulen={schulen} wert={schule === null ? "" : String(schule)} />
        {liste.length === 0 ? (
          <p className="leise">{schule === null ? t.niemand : t.niemandAuswahl}</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="einlader-liste">
              <thead>
                <tr>
                  <th>#</th>
                  <SortierKopf nach="person" aktuell={sortierung} pfad="/admin/einladungslinks" params={params}>
                    {t.person}
                  </SortierKopf>
                  <SortierKopf nach="schule" aktuell={sortierung} pfad="/admin/einladungslinks" params={params}>
                    {t.schule}
                  </SortierKopf>
                  <SortierKopf nach="anzahl" aktuell={sortierung} pfad="/admin/einladungslinks" params={params} erst="ab">
                    {t.eingeladen}
                  </SortierKopf>
                  <SortierKopf nach="letzte" aktuell={sortierung} pfad="/admin/einladungslinks" params={params} erst="ab">
                    {t.zuletzt}
                  </SortierKopf>
                </tr>
              </thead>
              <tbody>
                {liste.map((z, i) => (
                  <tr key={z.id} data-einlader={z.benutzername ?? ""}>
                    <td className="leise">{i + 1}</td>
                    <td>
                      <Link href={`/admin/nutzer/${z.kurzId.toLowerCase()}`}>
                        {[z.vorname, z.nachname].filter(Boolean).join(" ") || z.benutzername || `#${z.nummer}`}
                      </Link>{" "}
                      <span className="mono leise klein">
                        {z.benutzername} · #{z.nummer} · {kurzIdAnzeigen("P", z.kurzId)}
                      </span>
                    </td>
                    <td className="klein">{z.schule ?? <span className="leise">–</span>}</td>
                    <td data-anzahl={z.anzahl}>
                      <b>{z.anzahl}</b>
                    </td>
                    <td className="klein">{z.letzte ? datumKurzIn(z.letzte, sprache) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
