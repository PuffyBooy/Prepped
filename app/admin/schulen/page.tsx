import Link from "next/link";
import AutoFilter from "@/components/AutoFilter";
import Auswahl from "@/components/Auswahl";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { AKTIV_TAGE, SCHUL_STATUS } from "@/lib/schulen";
import { spracheAktuell } from "@/lib/sprache-server";
import { schulenNachAktiven, verzeichnisUeberblick } from "@/lib/schulen-admin";
import { adminPflicht } from "@/lib/session";
import { datumKurzIn, datumMitZeitIn } from "../texte";
import { TEXTE } from "./texte";
import { AdressenFormular, SchwelleFormular, VerzeichnisFormular } from "./Formulare";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Admin → Schulen → Alle Schulen: alle Schulen, an denen Prepped benutzt wird, nach aktiven Schülern (30 Tage).
 * Über der Schwelle nur ein Hinweis für den Admin; Export als CSV (ohne Personen).
 */
export default async function SchulenSeite({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; ueber?: string }> }) {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumKurz = (d: Date | string | null | undefined) => datumKurzIn(d, sprache);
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
          <b>{t.leerTitel}</b>
          <span>{t.leerText}</span>
          <VerzeichnisFormular haupt />
        </section>
      )}
      {!leer && (
      <div className="admin-kacheln schulen-zahlen">
        <div className="admin-kachel">
          <span className="admin-kachel-haupt">
            <b>{ueberblick.imVerzeichnis}</b>
            <span>{t.imVerzeichnis}</span>
          </span>
        </div>
        <div className="admin-kachel">
          <Link href="/admin/schulen" className="admin-kachel-haupt">
            <b>{gesamt.length}</b>
            <span>{t.mitPrepped}</span>
          </Link>
        </div>
        <div className="admin-kachel">
          <Link href="/admin/schulen?ueber=1" className="admin-kachel-haupt">
            <b>{ueberSchwelle}</b>
            <span>{t.ueberSchwelle}</span>
          </Link>
        </div>
      </div>
      )}
      <p className="leise klein" id="verzeichnis-import">
        {letzter ? (
          <>
            {t.letzterImport}
            <b title={datumMitZeitIn(letzter.am, sprache)}>{datumKurz(letzter.am)}</b>
            {letzter.stand && t.stand(datumKurz(letzter.stand))}
            {t.importZahlen(letzter.neu, letzter.geaendert, letzter.aufgelassen)}
            {letzter.hinweis && <> · {letzter.hinweis}</>}
          </>
        ) : (
          t.nieImportiert
        )}
      </p>

      {ueberSchwelle > 0 && (
        <p className="meldung ok klein">
          {t.schwelleHinweis(ueberSchwelle, schwelle, AKTIV_TAGE)}
        </p>
      )}

      <section className="panel stapel">
        <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
          <h2>{t.nachAktiven}</h2>
          <span className="reihe" style={{ gap: 8 }}>
            <Link href="/admin/schulen/neu" className="knopf geist klein">
              {t.neueSchule}
            </Link>
            <a href="/admin/schulen/export" className="knopf geist klein" download>
              {t.export}
            </a>
          </span>
        </div>
        <AutoFilter action="/admin/schulen" className="reihe filter-leiste">
          <input className="eingabe" type="search" name="q" defaultValue={q} placeholder={t.suchPlatzhalter} aria-label={t.suchLabel} style={{ flex: "1 1 200px" }} />
          <Auswahl className="eingabe" name="status" defaultValue={status} aria-label={t.statusLabel} style={{ flex: "0 0 auto", width: "auto" }}>
            <option value="">{t.alleStati}</option>
            {SCHUL_STATUS.map((s) => (
              <option key={s} value={s}>
                {t.status[s]}
              </option>
            ))}
          </Auswahl>
          <label className="reihe klein" style={{ gap: 6 }}>
            <input type="checkbox" name="ueber" value="1" defaultChecked={ueber} /> {t.nurUeber}
          </label>
        </AutoFilter>
        {zeilen.length === 0 ? (
          <p className="leise">{q || status || ueber ? t.keinTreffer : t.nochKeine}</p>
        ) : (
          <div className="tabelle-wrap">
            <table className="schulen-tabelle">
              <thead>
                <tr>
                  <th>{t.spalte.name}</th>
                  <th>{t.spalte.ort}</th>
                  <th>{t.spalte.schultyp}</th>
                  <th>{t.spalte.status}</th>
                  <th>{t.spalte.offiziell}</th>
                  <th className="zahl">{t.spalte.mitglieder}</th>
                  <th className="zahl">{t.spalte.aktive(AKTIV_TAGE)}</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z) => (
                  <tr key={z.id} data-schule={z.id}>
                    <td>
                      <Link href={`/admin/schulen/${z.id}`}>
                        <b>{z.name}</b>
                      </Link>{" "}
                      <span className="mono leise klein kurz-id">{kurzIdAnzeigen("S", z.kurzId)}</span>
                      {z.ueber && (
                        <>
                          {" "}
                          <span className="abzeichen schwelle-hinweis">{t.ueberSchwelle}</span>
                        </>
                      )}
                    </td>
                    <td className="klein">
                      {z.plz} {z.ort}
                    </td>
                    <td className="klein">{z.schultyp || <span className="leise">–</span>}</td>
                    <td className="klein">{t.status[z.status] ?? z.status}</td>
                    <td>{z.offiziell ? <span className="abzeichen gruen">{t.ja}</span> : <span className="leise">{t.nein}</span>}</td>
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
        <h2>{t.schwelle}</h2>
        <SchwelleFormular wert={schwelle} tage={AKTIV_TAGE} />
      </section>

      {!leer && (
        <section className="panel">
          <h2>{t.verzeichnis}</h2>
          <VerzeichnisFormular />
        </section>
      )}
      {!leer && (
        <section className="panel">
          <h2>{t.adressen}</h2>
          <AdressenFormular />
        </section>
      )}
    </div>
  );
}
