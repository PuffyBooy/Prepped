import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import { einladungsSummen, topEinlader } from "@/lib/einladungslinks";
import { adminPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

export const metadata = { title: "Einladungslinks" };

/**
 * Admin → Personen → Einladungslinks (Etappe 5, Schalter „einladungslinks“, lib/einladungslinks.ts): wer wie viele
 * Personen über den persönlichen Link /e/<code> eingeladen hat (Top 50) und die Summe. Ohne Belohnung, nur zum Schauen.
 */
export default async function EinladungslinksSeite() {
  await adminPflicht();
  const [summen, liste] = await Promise.all([einladungsSummen(), topEinlader(50)]);
  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel stapel" id="einladungslinks">
        <h2>
          Persönliche Einladungslinks <SchalterBeta schalter="einladungslinks" titel="Hinter dem Schalter „Einladungslinks und Gruppen-Pass“" />
        </h2>
        <p className="leise klein">
          Jede Person hat im Konto (Schule &amp; Klassen) einen eigenen Link. Wer sich darüber registriert, wird ihr zugeordnet. Sichtbar je nach{" "}
          <Link href="/admin/tester">Schalter „Einladungslinks und Gruppen-Pass“</Link>.
        </p>
        <p id="einladungen-summe">
          <b>{summen.eingeladen}</b> {summen.eingeladen === 1 ? "Person hat" : "Personen haben"} sich über einen Einladungslink registriert, eingeladen von{" "}
          <b>{summen.einlader}</b> {summen.einlader === 1 ? "Person" : "Personen"}. <span className="leise klein">({summen.mitCode} haben ihren Link schon angesehen.)</span>
        </p>
        {liste.length === 0 ? (
          <p className="leise">Noch niemand wurde über einen Link eingeladen.</p>
        ) : (
          <div className="tabelle-wrap">
            <table id="einlader-liste">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Person</th>
                  <th>Eingeladen</th>
                  <th>Zuletzt</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((z, i) => (
                  <tr key={z.id} data-einlader={z.benutzername ?? ""}>
                    <td className="leise">{i + 1}</td>
                    <td>
                      <Link href={`/admin/nutzer?q=${encodeURIComponent(z.benutzername ?? `#${z.nummer}`)}`}>
                        {[z.vorname, z.nachname].filter(Boolean).join(" ") || z.benutzername || `#${z.nummer}`}
                      </Link>{" "}
                      <span className="mono leise klein">
                        {z.benutzername} · #{z.nummer}
                      </span>
                    </td>
                    <td data-anzahl={z.anzahl}>
                      <b>{z.anzahl}</b>
                    </td>
                    <td className="klein">{z.letzte ? datumKurz(z.letzte) : "–"}</td>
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
