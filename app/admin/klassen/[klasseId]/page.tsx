import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StufeWahl from "../../StufeWahl";
import SchuelerEinladen from "@/app/unterricht/SchuelerEinladen";
import SchuljahrWechsel from "@/app/unterricht/SchuljahrWechsel";
import { aktiveLinks } from "@/app/unterricht/einladenDaten";
import { CodeKarte, KlassenEinstellungen, LehrkraftDazu, MitgliedAktionen, SchuelerAnlegen } from "@/app/unterricht/KlassenVerwaltung";
import { fachNamen } from "@/lib/inhalte";
import { klasseLesen } from "@/lib/klassen";
import { gruppenPfad, kurzIdAnzeigen } from "@/lib/kurz-id";
import KopierWert from "@/components/KopierWert";
import { kurseDerKlasse } from "@/lib/kurse";
import { adminPflicht } from "@/lib/session";
import ReiterGruppe from "@/components/ReiterGruppe";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Klasse" };

type Props = { params: Promise<{ klasseId: string }> };

/** Admin → eine Klasse: Stufe, Kurse, Schüler, Lehrkräfte, Einladen – und weiter unten Code, Schuljahr, Umbenennen. */
export default async function KlasseAdminSeite({ params }: Props) {
  const ich = await adminPflicht();
  const klasseId = Number.parseInt((await params).klasseId, 10);
  const k = Number.isInteger(klasseId) && klasseId > 0 ? await klasseLesen(klasseId) : null;
  if (!k || k.demoWelt) notFound();
  const kurse = await kurseDerKlasse(klasseId, await fachNamen());
  const lehrkraefte = k.mitglieder.filter((m) => m.rolle === "lehrkraft");
  const schueler = k.mitglieder.filter((m) => m.rolle === "schueler");

  return (
    <div className="stapel" style={{ gap: 18 }}>
      <div className="reihe" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div className="stapel" style={{ gap: 2 }}>
          <h1>{k.name}</h1>
          {k.schuljahr && <p className="leise">{k.schuljahr}</p>}
          <p className="klein">
            <KopierWert wert={kurzIdAnzeigen("G", k.kurzId)} name="G-ID" /> <Link href={gruppenPfad(k)}>Seite der {k.art === "gruppe" ? "Gruppe" : "Klasse"} →</Link>
          </p>
        </div>
        <div className="reihe">
          <StufeWahl klasseId={k.id} wert={k.stufe} label={`Stufe der Klasse ${k.name}`} leer="keine Stufe" />
          <a href="#einladen" className="knopf">
            Schüler einladen
          </a>
        </div>
      </div>

      <ReiterGruppe
        label={`Klasse ${k.name}`}
        reiter={[
          { id: "schueler", text: `Schüler (${schueler.length})` },
          { id: "kurse", text: `Kurse (${kurse.length})` },
          { id: "einladen", text: "Einladen" },
          { id: "mehr", text: "Mehr" },
        ]}
      >
        {[
          <section className="panel" key="schueler">
            <h2>Schüler ({schueler.length})</h2>
            {schueler.length === 0 ? (
              <p className="leise">Noch niemand. Unter „Einladen“ einen Link erzeugen oder hier Accounts anlegen.</p>
            ) : (
              <div className="tabelle-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Letzter Login</th>
                      <th>Aktionen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schueler.map((m) => (
                      <tr key={m.userId}>
                        <td>
                          <b>{m.name}</b> <span className="mono leise klein">#{m.nummer}</span>
                          {m.name !== m.benutzername && <div className="mono leise klein">{m.benutzername}</div>}
                        </td>
                        <td className="klein">{datumMitZeit(m.letzterLogin)}</td>
                        <td>
                          <MitgliedAktionen klasseId={k.id} userId={m.userId} name={m.name} passwortErlaubt={m.vonLehrkraftAngelegt} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <SchuelerAnlegen klasseId={k.id} ohne={k.mitglieder.map((m) => m.userId)} />
          </section>,
          <div className="admin-spalten" key="kurse">
            <section className="panel stapel" style={{ gap: 8 }}>
              <div className="reihe" style={{ justifyContent: "space-between" }}>
                <h2>Kurse</h2>
                <Link href={`/admin/klassen/${k.id}?neu=kurs&klasse=${k.id}`} className="knopf klein">
                  + Kurs
                </Link>
              </div>
              {kurse.length === 0 ? (
                <p className="leise klein">Noch keine Kurse. Den Stoff der {k.stufe ? `${k.stufe}. Klasse` : "Stufe"} sehen die Schüler trotzdem.</p>
              ) : (
                kurse.map((ku) => (
                  <Link key={ku.id} href={`/admin/kurse/${ku.id}`} className="fach-zeile" style={{ textDecoration: "none" }}>
                    <b>{ku.anzeige}</b>
                    <span className="leise klein">{ku.lehrkraefte.map((l) => l.name).join(", ") || "ohne Lehrkraft"}</span>
                  </Link>
                ))
              )}
            </section>

            <section className="panel stapel" style={{ gap: 8 }}>
              <h2>Lehrkräfte ({lehrkraefte.length})</h2>
              {lehrkraefte.map((m) => (
                <div key={m.userId} className="fach-zeile">
                  <span>
                    <b>{m.name}</b> <span className="mono leise klein">#{m.nummer}</span>
                  </span>
                  {m.userId !== ich.id && <MitgliedAktionen klasseId={k.id} userId={m.userId} name={m.name} passwortErlaubt={false} />}
                </div>
              ))}
              <LehrkraftDazu klasseId={k.id} ohne={lehrkraefte.map((m) => m.userId)} />
            </section>
          </div>,
          <section className="panel einstellung-bereich" id="einladen" key="einladen">
            <h2>Schüler einladen</h2>
            <p className="leise klein">Link, Code oder QR-Code – wer sich damit registriert, ist sofort in der Klasse {k.name}.</p>
            <SchuelerEinladen klassen={[{ id: k.id, name: k.name }]} aktiv={await aktiveLinks([{ id: k.id, name: k.name }])} />
          </section>,
          <section className="panel stapel" key="mehr">
            <p className="leise klein">Klassen-Code, neues Schuljahr, umbenennen.</p>
            <CodeKarte klasseId={k.id} code={k.code} />
            <SchuljahrWechsel klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
            <KlassenEinstellungen klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
          </section>,
        ]}
      </ReiterGruppe>
    </div>
  );
}
