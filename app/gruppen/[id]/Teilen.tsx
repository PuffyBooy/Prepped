import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import type { GruppenRechte } from "@/lib/gruppen";
import type { faecherLesen } from "@/lib/inhalte";
import type { AktuellerNutzer } from "@/lib/session";
import { stufeName } from "@/lib/stufen";
import { offeneWeitergaben, parallelGrund, parallelGruppen, teilenAn, themenDerGruppe, vonParallelGeteilt } from "@/lib/teilen";
import { datumKurz } from "@/lib/zeit";
import { StufeWahl, ThemaTeilenKnopf, WeitergabeLink } from "../TeilenKnoepfe";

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

  return (
    <section className="stapel" id="teilen">
      {vonParallel.length > 0 && (
        <div className="stapel" id="von-parallelgruppen">
          <h2>
            Von Parallelgruppen geteilt <SchalterBeta schalter="teilen" titel="Neue Funktion – noch im Test" />
          </h2>
          <p className="leise klein">Diese Themen haben andere Gruppen eurer Schulstufe freigegeben. Du kannst damit lernen, aber nichts ändern.</p>
          <ul className="wunsch-liste">
            {vonParallel.map((t) => (
              <li key={t.id} className="wunsch" data-thema={t.id}>
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{t.fachName}</span>
                  <span className="leise klein">aus {t.herkunft}</span>
                </div>
                <Link href={t.href} className="wunsch-text" style={{ fontWeight: 700 }}>
                  {t.titel}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {admin && (
        <div className="panel stapel" id="teilen-verwalten" style={{ gap: 12 }}>
          <h2>
            Teilen <SchalterBeta schalter="teilen" titel="Neue Funktion – noch im Test" />
          </h2>
          <div className="stapel" style={{ gap: 6 }}>
            <b>Mit Parallelgruppen teilen</b>
            <p className="leise klein">
              Parallelgruppen sind Gruppen und Klassen derselben Schule und Schulstufe
              {g.stufe !== null ? ` (${stufeName(g.stufe)})` : ""}. Sie können freigegebene Themen lesen und damit lernen, aber nichts ändern.
            </p>
            {grund ? (
              <p className="meldung klein" data-test="teilen-grund">
                {grund}
              </p>
            ) : (
              <p className="leise klein" data-test="teilen-parallel">
                {parallel.length === 0 ? "Gerade gibt es noch keine Parallelgruppe." : parallel.length === 1 ? "1 Parallelgruppe" : `${parallel.length} Parallelgruppen`}
              </p>
            )}
            {g.schuleId !== null && g.demoWelt === null && <StufeWahl klasseId={g.id} stufe={g.stufe} />}
            {meine.length === 0 ? (
              <p className="leise klein">Noch kein Lernstoff in der Gruppe.</p>
            ) : (
              <ul className="wunsch-liste">
                {meine.map((t) => (
                  <li key={t.id} className="wunsch" data-teilen-thema={t.id}>
                    <div className="wunsch-kopf">
                      <span className="abzeichen grau">{t.fachName}</span>
                      {t.geteilt && <span className="abzeichen">für Parallelgruppen freigegeben</span>}
                    </div>
                    <div className="reihe" style={{ justifyContent: "space-between" }}>
                      <Link href={t.href} className="wunsch-text" style={{ fontWeight: 700 }}>
                        {t.titel}
                      </Link>
                      <ThemaTeilenKnopf klasseId={g.id} themaId={t.id} geteilt={t.geteilt} grund={grund} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="stapel" style={{ gap: 6 }}>
            <b>An den nächsten Jahrgang weitergeben</b>
            <p className="leise klein">
              Wer den Link öffnet, legt eine neue Gruppe an und bekommt eine Kopie eurer Themen – ohne Mitglieder, Fortschritt, Prüfungen und Dateien. Der Link
              gilt 60 Tage und nur einmal.
            </p>
            {offen.length > 0 && (
              <p className="leise klein">
                {offen.length === 1 ? "1 offener Link" : `${offen.length} offene Links`}, gültig bis {datumKurz(offen[offen.length - 1].gueltigBis)}
              </p>
            )}
            <WeitergabeLink klasseId={g.id} offen={offen.length} />
          </div>
        </div>
      )}
    </section>
  );
}
