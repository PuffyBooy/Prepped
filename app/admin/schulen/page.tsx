import Link from "next/link";
import AutoFilter from "@/components/AutoFilter";
import Auswahl from "@/components/Auswahl";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { AKTIV_TAGE, SCHUL_STATUS, STATUS_TEXT, type SchulStatus } from "@/lib/schulen";
import { schulenNachAktiven, verzeichnisUeberblick } from "@/lib/schulen-admin";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import { AdressenFormular, SchwelleFormular, VerzeichnisFormular } from "./Formulare";

export const metadata = { title: "Schulen" };

/**
 * Admin → Schulen → Alle Schulen: alle Schulen, an denen Prepped benutzt wird, nach aktiven Schülern (30 Tage).
 * Über der Schwelle nur ein Hinweis für den Admin; Export als CSV (ohne Personen).
 */
export default async function SchulenSeite({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; ueber?: string }> }) {
  await adminPflicht();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 100);
  const status = (SCHUL_STATUS as readonly string[]).includes(String(sp.status)) ? String(sp.status) : "";
  const ueber = sp.ueber === "1";
  const [{ zeilen, schwelle }, alle, ueberblick] = await Promise.all([
    schulenNachAktiven({ q, status, ueber }),
    q || status || ueber ? schulenNachAktiven() : null,
    verzeichnisUeberblick(),
  ]);
  const gesamt = alle?.zeilen ?? zeilen;
  const ueberSchwelle = gesamt.filter((z) => z.ueber).length;
  const letzter = ueberblick.importe[0];
  // Leeres Verzeichnis und noch keine Schule: statt „0 / 0 / 0“ ein Leerzustand mit dem Import als Hauptknopf
  const leer = ueberblick.imVerzeichnis === 0 && gesamt.length === 0;

  return (
    <div className="stapel" style={{ gap: 20 }}>
      {leer && (
        <section className="la-leer la-schulen-leer">
          <b>Schulverzeichnis noch nicht importiert.</b>
          <span>Danach kann man bei der Registrierung seine Schule auswählen.</span>
          <VerzeichnisFormular haupt />
        </section>
      )}
      {!leer && (
      <div className="admin-kacheln schulen-zahlen">
        <div className="admin-kachel">
          <span className="admin-kachel-haupt">
            <b>{ueberblick.imVerzeichnis}</b>
            <span>Schulen im Verzeichnis</span>
          </span>
        </div>
        <div className="admin-kachel">
          <Link href="/admin/schulen" className="admin-kachel-haupt">
            <b>{gesamt.length}</b>
            <span>mit Prepped</span>
          </Link>
        </div>
        <div className="admin-kachel">
          <Link href="/admin/schulen?ueber=1" className="admin-kachel-haupt">
            <b>{ueberSchwelle}</b>
            <span>über der Schwelle</span>
          </Link>
        </div>
      </div>
      )}
      <p className="leise klein" id="verzeichnis-import">
        {letzter ? (
          <>
            Letzter Import des Schulverzeichnisses: <b title={datumMitZeit(letzter.am)}>{datumKurz(letzter.am)}</b>
            {letzter.stand && <> (Stand {datumKurz(letzter.stand)})</>} · {letzter.neu} neu · {letzter.geaendert} geändert · {letzter.aufgelassen} aufgelassen
            {letzter.hinweis && <> · {letzter.hinweis}</>}
          </>
        ) : (
          "Das Schulverzeichnis wurde noch nicht importiert."
        )}
      </p>

      {ueberSchwelle > 0 && (
        <p className="meldung ok klein">
          {ueberSchwelle === 1 ? "Eine Schule ist" : `${ueberSchwelle} Schulen sind`} über der Schwelle ({schwelle} aktive Schüler in {AKTIV_TAGE} Tagen). Vielleicht ist es
          Zeit, Kontakt aufzunehmen („Schule kontaktieren“ auf der Seite der Schule).
        </p>
      )}

      <section className="panel stapel">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
          <h2>Schulen nach aktiven Schülern</h2>
          <span className="reihe" style={{ gap: 8 }}>
            <Link href="/admin/schulen/neu" className="knopf geist klein">
              + Neue Schule
            </Link>
            <a href="/admin/schulen/export" className="knopf geist klein" download>
              Export CSV
            </a>
          </span>
        </div>
        <AutoFilter action="/admin/schulen" className="reihe filter-leiste">
          <input className="eingabe" type="search" name="q" defaultValue={q} placeholder="Name, Ort oder S-ID" aria-label="Schule suchen" style={{ flex: "1 1 200px" }} />
          <Auswahl className="eingabe" name="status" defaultValue={status} aria-label="Status" style={{ flex: "0 0 auto", width: "auto" }}>
            <option value="">alle Stati</option>
            {SCHUL_STATUS.map((s) => (
              <option key={s} value={s}>
                {STATUS_TEXT[s]}
              </option>
            ))}
          </Auswahl>
          <label className="reihe klein" style={{ gap: 6 }}>
            <input type="checkbox" name="ueber" value="1" defaultChecked={ueber} /> nur über der Schwelle
          </label>
        </AutoFilter>
        {zeilen.length === 0 ? (
          <p className="leise">{q || status || ueber ? "Keine Schule passt zum Filter." : "Noch an keiner Schule benutzt."}</p>
        ) : (
          <div className="tabelle-wrap">
            <table className="schulen-tabelle">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Ort</th>
                  <th>Schultyp</th>
                  <th>Status</th>
                  <th>offiziell</th>
                  <th className="zahl">Mitglieder</th>
                  <th className="zahl">aktive Schüler ({AKTIV_TAGE} Tage)</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z) => (
                  <tr key={z.id} data-schule={z.id}>
                    <td>
                      <Link href={`/admin/schulen/${z.id}`}>
                        <b>{z.name}</b>
                      </Link>{" "}
                      <span className="mono leise klein">{kurzIdAnzeigen("S", z.kurzId)}</span>
                      {z.ueber && (
                        <>
                          {" "}
                          <span className="abzeichen schwelle-hinweis">über der Schwelle</span>
                        </>
                      )}
                    </td>
                    <td className="klein">
                      {z.plz} {z.ort}
                    </td>
                    <td className="klein">{z.schultyp || <span className="leise">–</span>}</td>
                    <td className="klein">{STATUS_TEXT[z.status as SchulStatus] ?? z.status}</td>
                    <td>{z.offiziell ? <span className="abzeichen gruen">ja</span> : <span className="leise">nein</span>}</td>
                    <td className="zahl">{z.mitglieder}</td>
                    <td className="zahl">
                      <b>{z.aktive}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Schwelle</h2>
        <SchwelleFormular wert={schwelle} tage={AKTIV_TAGE} />
      </section>

      {!leer && (
        <section className="panel">
          <h2>Schulverzeichnis</h2>
          <VerzeichnisFormular />
        </section>
      )}
      {!leer && (
        <section className="panel">
          <h2>Adressen der Schulen</h2>
          <AdressenFormular />
        </section>
      )}
    </div>
  );
}
