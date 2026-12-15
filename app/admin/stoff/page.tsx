import type { Metadata } from "next";
import { BesitzerWahl, FuerAlle } from "./StoffZeile";
import StufeWahl from "../StufeWahl";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft, lehrkraefteLesen, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { adminPflicht } from "@/lib/session";
import { dbStoffLaden } from "@/lib/stoff";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/** Für welche Stufe ist der allgemeine Stoff, wem gehört Stoff von Lehrkräften, wo ist er im Unterricht? */
export default async function StoffSeite() {
  const ich = await adminPflicht();
  const tx = TEXTE[await spracheAktuell()];
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const [infos, zuweisungen, lehrkraefte, kurse] = await Promise.all([themaInfosLesen(), themenZuweisungen(), lehrkraefteLesen(), kurseDerLehrkraft(ich, namen)]);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const lk = lehrkraefte.map((l) => ({ id: l.id, name: l.name }));
  // Etappe 8: T-ID der Themen aus der Datenbank
  const themaKurz = new Map((await dbStoffLaden()).themen.map((t) => [`${t.fach}/${t.slug}`, t.kurzId]));

  return (
    <div className="stapel">
      <div className="leise stapel" style={{ gap: 6 }}>
        <p>
          <b>{tx.allgemeinTitel}</b>
          {tx.allgemeinA}
          <b>{tx.stufeWort}</b>
          {tx.allgemeinB}
        </p>
        <p>
          <b>{tx.lehrkraftTitel}</b>
          {tx.lehrkraftText}
        </p>
      </div>
      {faecher.map((f) => (
        <section key={f.slug} className="panel">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2>
              {f.symbol ? `${f.symbol} ` : ""}
              {f.name}
            </h2>
            <div className="reihe stoff-fach-wahl" style={{ gap: 8 }}>
              <StufeWahl
                themaIds={f.themen.filter((t) => !infos.get(t.id)?.besitzerId).map((t) => t.id)}
                wert={null}
                label={tx.stufeFach(f.name)}
                leer={tx.stufeFachLeer}
              />
              <BesitzerWahl themaIds={f.themen.map((t) => t.id)} wert="" lehrkraefte={lk} label={tx.fachZuordnen(f.name)} />
            </div>
          </div>
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{tx.spalteThema}</th>
                  <th>{tx.spalteGehoert}</th>
                  <th>{tx.spalteStufe}</th>
                  <th>{tx.spalteUnterricht}</th>
                  <th>{tx.spalteFuerAlle}</th>
                </tr>
              </thead>
              <tbody>
                {f.themen.map((t) => {
                  const info = infos.get(t.id);
                  const ks = zuweisungen.get(t.id) ?? [];
                  const allgemein = !info?.besitzerId;
                  return (
                    <tr key={t.id}>
                      <td>
                        {t.titel}
                        {themaKurz.get(t.id) && <span className="mono leise klein kurz-id"> {kurzIdAnzeigen("T", themaKurz.get(t.id)!)}</span>}
                      </td>
                      <td>
                        <BesitzerWahl themaIds={[t.id]} wert={info?.besitzerId ?? ""} lehrkraefte={lk} label={tx.lehrkraftFuer(t.titel)} />
                      </td>
                      <td>{allgemein ? <StufeWahl themaIds={[t.id]} wert={info?.stufe ?? null} label={tx.stufeFuer(t.titel)} leer={tx.alle} /> : <span className="leise klein">–</span>}</td>
                      <td className="klein">
                        {ks.length === 0 ? (
                          <span className="leise">–</span>
                        ) : (
                          ks.map((k) => (
                            <span key={k} className="abzeichen grau" style={{ marginRight: 4 }}>
                              {kursName.get(k) ?? tx.kurs(k)}
                            </span>
                          ))
                        )}
                      </td>
                      <td>
                        {allgemein ? <span className="leise klein">{tx.allgemein}</span> : <FuerAlle themaId={t.id} wert={info?.fuerAlle ?? false} />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
