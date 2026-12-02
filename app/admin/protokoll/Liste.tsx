import Link from "next/link";
import { BEREICHE, bezugNamen, type Eintrag } from "@/lib/protokoll";
import { datumMitZeit } from "@/lib/zeit";

export const STUFE_TEXT = { info: "Info", warnung: "Warnung", fehler: "Fehler" } as const;

/** Eine Person im Admin öffnen: eine eigene Seite pro Person gibt es nicht – die Personenliste sucht nach der #Nummer */
export const personPfad = (nummer: number) => `/admin/nutzer?q=${encodeURIComponent(`#${nummer}`)}`;

type Namen = Awaited<ReturnType<typeof bezugNamen>>;

/**
 * Tabelle mit Protokoll-Einträgen (Admin → Protokoll und die kurzen Listen auf den Detailseiten).
 * „Betrifft“ verlinkt Schule und Person, „Wer“ filtert das Protokoll auf diese Person.
 * `personFilter(id)`: Link zum Protokoll nur dieser Person (behält auf der Protokoll-Seite die anderen Filter).
 */
export default function ProtokollListe({
  eintraege,
  namen,
  personFilter = (id) => `/admin/protokoll?person=${encodeURIComponent(id)}`,
  kurz = false,
}: {
  eintraege: Eintrag[];
  namen: Namen;
  personFilter?: (id: string) => string;
  kurz?: boolean;
}) {
  return (
    <div className="tabelle-wrap">
      <table className="protokoll">
        <thead>
          <tr>
            <th>Wann</th>
            <th>Stufe</th>
            <th>Bereich</th>
            <th>Was</th>
            <th>Betrifft</th>
            <th>Wer</th>
          </tr>
        </thead>
        <tbody>
          {eintraege.map((e) => {
            const schulName = e.schuleId ? namen.schulen.get(e.schuleId) : undefined;
            const ziel = e.zielId ? namen.personen.get(e.zielId) : undefined;
            return (
              <tr key={e.id} className={`stufe-${e.stufe}`} data-eintrag={e.id}>
                <td className="klein mono" style={{ whiteSpace: "nowrap" }}>
                  {datumMitZeit(e.zeit)}
                </td>
                <td>
                  <span className={`abzeichen ${e.stufe === "info" ? "grau" : ""}`}>{STUFE_TEXT[e.stufe as keyof typeof STUFE_TEXT] ?? e.stufe}</span>
                </td>
                <td className="klein">{BEREICHE[e.bereich as keyof typeof BEREICHE] ?? e.bereich}</td>
                <td>{e.text}</td>
                <td className="klein betrifft">
                  {e.schuleId ? (
                    <div>
                      <Link href={`/admin/schulen/${e.schuleId}`} data-betrifft="schule">
                        {schulName ?? `Schule #${e.schuleId}`}
                      </Link>
                    </div>
                  ) : null}
                  {e.zielId && (
                    <div>
                      {ziel ? (
                        <Link href={personPfad(ziel.nummer)} data-betrifft="person">
                          {ziel.name}
                        </Link>
                      ) : (
                        <span className="leise">gelöschte Person</span>
                      )}
                      {!kurz && (
                        <>
                          {" "}
                          <Link href={personFilter(e.zielId)} className="leise" title="Protokoll nur zu dieser Person">
                            (Protokoll)
                          </Link>
                        </>
                      )}
                    </div>
                  )}
                  {!e.schuleId && !e.zielId && <span className="leise">–</span>}
                </td>
                <td className="klein mono">
                  {e.werId ? (
                    <Link href={personFilter(e.werId)} title="Protokoll nur zu dieser Person" data-wer={e.werId}>
                      {e.wer || namen.personen.get(e.werId)?.name || "?"}
                    </Link>
                  ) : (
                    e.wer || <span className="leise">System</span>
                  )}
                  {e.ip && !kurz && <div className="leise">{e.ip}</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
