import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import type { GruppenRechte } from "@/lib/gruppen";
import type { faecherLesen } from "@/lib/inhalte";
import type { AktuellerNutzer } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { offeneWeitergaben, parallelGrund, parallelGruppen, teilenAn, themenDerGruppe, vonParallelGeteilt } from "@/lib/teilen";
import { StufeWahl, ThemaTeilenKnopf, WeitergabeLink } from "../TeilenKnoepfe";
import { TEXTE } from "../texte";

type Props = {
  ich: AktuellerNutzer;
  g: { id: number; art: string; schuleId: number | null; stufe: number | null; demoWelt: number | null };
  rechte: GruppenRechte;
  /** die Fächer mit den Themen, die die Person sehen darf (lib/zugang.ts) */
  faecher: Awaited<ReturnType<typeof faecherLesen>>;
  /** Gruppe hat noch nichts (Seite zeigt „Erste Schritte“): dann kein „Teilen“-Kasten */
  leer?: boolean;
};

/**
 * Etappe 5 (Schalter „teilen“, lib/teilen.ts) auf der Gruppenseite:
 *   - „Von Parallelgruppen geteilt“: Themen, die Gruppen derselben Schule und Stufe freigegeben haben (nur lesen) – für alle Mitglieder
 *   - Gruppen-Admin: Themen der Gruppe für die Parallelgruppen freigeben, Schulstufe, Weitergabe-Link an den nächsten Jahrgang
 * Schalter aus → nichts.
 */
export default async function GruppeTeilen({ ich, g, rechte, faecher, leer = false }: Props) {
  if (!(await teilenAn(ich))) return null;
  // leere Gruppe: nichts zum Teilen anbieten – von Parallelgruppen Geteiltes aber trotzdem zeigen
  const admin = !leer && g.art === "gruppe" && rechte.teilen;
  const themen = faecher.flatMap((f) => f.themen.filter((t) => t.sichtbar).map((t) => ({ id: t.id, titel: t.titel, href: `/${f.slug}/${t.slug}`, fachName: f.name })));
  const nachId = new Map(themen.map((t) => [t.id, t]));
  const sortiert = <T extends { fachName: string; titel: string }>(l: T[]) => l.sort((a, b) => a.fachName.localeCompare(b.fachName, "de") || a.titel.localeCompare(b.titel, "de"));

  const [geteiltMap, eigene, parallel, offen] = await Promise.all([
    vonParallelGeteilt(g),
    admin ? themenDerGruppe(g.id) : Promise.resolve([]),
    admin ? parallelGruppen(g) : Promise.resolve([]),
    admin ? offeneWeitergaben(g.id) : Promise.resolve([]),
  ]);
  const vonParallel = sortiert([...geteiltMap.entries()].flatMap(([id, herkunft]) => (nachId.has(id) ? [{ ...nachId.get(id)!, herkunft }] : [])));
  const meine = sortiert(eigene.flatMap((e) => (nachId.has(e.themaId) ? [{ ...nachId.get(e.themaId)!, geteilt: e.teilen === "parallel" }] : [])));
  const grund = parallelGrund(g);
  if (!admin && vonParallel.length === 0) return null;
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const t = tx.teilen;

  return (
    <section className="stapel" id="teilen">
      {vonParallel.length > 0 && (
        <div className="stapel" id="von-parallelgruppen">
          <h2>
            {t.vonParallel} <SchalterBeta schalter="teilen" titel={tx.neueFunktionTest} />
          </h2>
          <p className="leise klein">{t.vonParallelText}</p>
          <ul className="wunsch-liste">
            {vonParallel.map((th) => (
              <li key={th.id} className="wunsch" data-thema={th.id}>
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{th.fachName}</span>
                  <span className="leise klein">{tx.teilen.aus(th.herkunft)}</span>
                </div>
                <Link href={th.href} className="wunsch-text" style={{ fontWeight: 700 }}>
                  {th.titel}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {admin && (
        <div className="panel stapel" id="teilen-verwalten" style={{ gap: 12 }}>
          <h2>
            {t.titel} <SchalterBeta schalter="teilen" titel={tx.neueFunktionTest} />
          </h2>
          <div className="stapel" style={{ gap: 6 }}>
            <b>{t.mitParallel}</b>
            <p className="leise klein">{t.parallelText(g.stufe !== null ? tx.stufe(g.stufe) : null)}</p>
            {grund ? (
              <p className="meldung klein" data-test="teilen-grund">
                {meldung(grund, sprache)}
              </p>
            ) : (
              <p className="leise klein" data-test="teilen-parallel">
                {t.parallelAnzahl(parallel.length)}
              </p>
            )}
            {g.schuleId !== null && g.demoWelt === null && <StufeWahl klasseId={g.id} stufe={g.stufe} />}
            {meine.length === 0 ? (
              <p className="leise klein">{t.keinStoff}</p>
            ) : (
              <ul className="wunsch-liste">
                {meine.map((th) => (
                  <li key={th.id} className="wunsch" data-teilen-thema={th.id}>
                    <div className="wunsch-kopf">
                      <span className="abzeichen grau">{th.fachName}</span>
                      {th.geteilt && <span className="abzeichen">{t.freigegeben}</span>}
                    </div>
                    <div className="reihe" style={{ justifyContent: "space-between" }}>
                      <Link href={th.href} className="wunsch-text" style={{ fontWeight: 700 }}>
                        {th.titel}
                      </Link>
                      <ThemaTeilenKnopf klasseId={g.id} themaId={th.id} geteilt={th.geteilt} grund={grund} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="stapel" style={{ gap: 6 }}>
            <b>{t.weitergeben}</b>
            <p className="leise klein">{t.weitergebenText}</p>
            {offen.length > 0 && (
              <p className="leise klein">
                {t.offeneLinks(offen.length, tx.datum(offen[offen.length - 1].gueltigBis))}
              </p>
            )}
            <WeitergabeLink klasseId={g.id} offen={offen.length} />
          </div>
        </div>
      )}
    </section>
  );
}
