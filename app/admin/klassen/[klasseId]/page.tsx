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
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeitIn } from "../../texte";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].klasseMetaTitel };
}

type Props = { params: Promise<{ klasseId: string }> };

/** Admin → eine Klasse: Stufe, Kurse, Schüler, Lehrkräfte, Einladen – und weiter unten Code, Schuljahr, Umbenennen. */
export default async function KlasseAdminSeite({ params }: Props) {
  const ich = await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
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
            <KopierWert wert={kurzIdAnzeigen("G", k.kurzId)} name="G-ID" /> <Link href={gruppenPfad(k)}>{t.seiteDer(k.art === "gruppe")}</Link>
          </p>
        </div>
        <div className="reihe">
          <StufeWahl klasseId={k.id} wert={k.stufe} label={t.stufeLabel(k.name)} leer={t.keineStufe} />
          <a href="#einladen" className="knopf">
            {t.einladen}
          </a>
        </div>
      </div>

      <ReiterGruppe
        label={t.reiterLabel(k.name)}
        reiter={[
          { id: "schueler", text: t.reiterSchueler(schueler.length) },
          { id: "kurse", text: t.reiterKurse(kurse.length) },
          { id: "einladen", text: t.reiterEinladen },
          { id: "mehr", text: t.reiterMehr },
        ]}
      >
        {[
          <section className="panel" key="schueler">
            <h2>{t.reiterSchueler(schueler.length)}</h2>
            {schueler.length === 0 ? (
              <p className="leise">{t.niemand}</p>
            ) : (
              <div className="tabelle-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{t.name}</th>
                      <th>{t.letzterLogin}</th>
                      <th>{t.aktionen}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schueler.map((m) => (
                      <tr key={m.userId}>
                        <td>
                          <b>{m.name}</b> <span className="mono leise klein">#{m.nummer}</span>
                          {m.name !== m.benutzername && <div className="mono leise klein">{m.benutzername}</div>}
                        </td>
                        <td className="klein">{datumMitZeitIn(m.letzterLogin, sprache)}</td>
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
                <h2>{t.kurse}</h2>
                <Link href={`/admin/klassen/${k.id}?neu=kurs&klasse=${k.id}`} className="knopf klein">
                  {t.neuerKurs}
                </Link>
              </div>
              {kurse.length === 0 ? (
                <p className="leise klein">{t.keineKurse(k.stufe)}</p>
              ) : (
                kurse.map((ku) => (
                  <Link key={ku.id} href={`/admin/kurse/${ku.id}`} className="fach-zeile" style={{ textDecoration: "none" }}>
                    <b>{ku.anzeige}</b>
                    <span className="leise klein">{ku.lehrkraefte.map((l) => l.name).join(", ") || t.ohneLehrkraft}</span>
                  </Link>
                ))
              )}
            </section>

            <section className="panel stapel" style={{ gap: 8 }}>
              <h2>{t.lehrkraefte(lehrkraefte.length)}</h2>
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
            <h2>{t.einladen}</h2>
            <p className="leise klein">{t.einladenText(k.name)}</p>
            <SchuelerEinladen klassen={[{ id: k.id, name: k.name }]} aktiv={await aktiveLinks([{ id: k.id, name: k.name }])} />
          </section>,
          <section className="panel stapel" key="mehr">
            <p className="leise klein">{t.mehr}</p>
            <CodeKarte klasseId={k.id} code={k.code} />
            <SchuljahrWechsel klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
            <KlassenEinstellungen klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
          </section>,
        ]}
      </ReiterGruppe>
    </div>
  );
}
