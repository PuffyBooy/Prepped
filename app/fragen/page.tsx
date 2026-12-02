import type { Metadata } from "next";
import Link from "next/link";
import { sichtbareKursIds } from "@/lib/kurse";
import { lehrerFragenLesen, type LehrerFrage } from "@/lib/lehrerfragen";
import { notFound } from "next/navigation";
import { idAusText } from "@/lib/eingaben";
import { gruppeMitRechten } from "@/lib/gruppen";
import { nutzerPflicht } from "@/lib/session";
import { wunschZiele } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import FrageKnoepfe from "./FrageKnoepfe";
import FragenFormular from "./FragenFormular";
import { gruppenPfad } from "@/lib/kurz-id";

export const metadata: Metadata = { title: "Fragen für den Lehrer" };

type Props = { searchParams: Promise<{ fuer?: string; zeigen?: string; gruppe?: string }> };

/**
 * „Fragen für den Lehrer“: sammeln, was man nicht versteht, und in der nächsten Stunde herzeigen.
 * ?zeigen=alle oder ?zeigen=<fach> öffnet die große Ansicht zum Herzeigen (Beamer, Handy).
 * ?gruppe=<id>: die Fragen einer Gruppe/Klasse (nur für deren Mitglieder, lib/gruppen.ts).
 */
export default async function FragenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const admin = ich.rolle === "admin";
  const { fuer = "", zeigen, gruppe: gruppeRoh } = await searchParams;
  const gruppe = gruppeRoh ? await gruppeMitRechten(ich, idAusText(gruppeRoh) ?? 0) : null;
  if (gruppeRoh && !gruppe) notFound();
  // Adressen dieser Seite behalten die Gruppe
  const hier = (zusatz = "") => {
    const p = new URLSearchParams(zusatz);
    if (gruppe) p.set("gruppe", String(gruppe.g.id));
    const q = p.toString();
    return q ? `/fragen?${q}` : "/fragen";
  };
  const kursIds = await sichtbareKursIds(ich);
  // Lehrkräfte dürfen Fragen ihrer Kurse als geklärt markieren, Gruppen-Admins die ihrer Gruppe
  const darfVerwalten = (f: LehrerFrage) =>
    f.vonMir || admin || Boolean(gruppe?.rechte.mitgliederVerwalten) || (ich.rolle === "lehrkraft" && f.kursId !== null && (kursIds ?? []).includes(f.kursId));
  const [alle, ziele] = await Promise.all([lehrerFragenLesen(ich.id, { mitAutor: admin, kursIds, klasseId: gruppe?.g.id ?? null }), wunschZiele(admin)]);
  const offen = alle.filter((f) => f.status === "offen");
  const geklaert = alle.filter((f) => f.status === "geklaert").slice(0, 30);

  // nach Fach gruppieren (Reihenfolge: wie sie zuerst vorkommen)
  const gruppieren = (liste: LehrerFrage[]) => {
    const m = new Map<string, { name: string; fragen: LehrerFrage[] }>();
    for (const f of liste) {
      const k = f.fach ?? "";
      if (!m.has(k)) m.set(k, { name: f.fachName, fragen: [] });
      m.get(k)!.fragen.push(f);
    }
    return [...m.entries()];
  };

  // ----- Große Ansicht zum Herzeigen -----
  if (zeigen) {
    const auswahl = zeigen === "alle" ? offen : offen.filter((f) => (f.fach ?? "") === zeigen);
    const faecherMitFragen = gruppieren(offen);
    return (
      <main className="seite herzeigen">
        <div className="reihe nicht-drucken" style={{ justifyContent: "space-between" }}>
          <Link href={hier()} className="knopf geist klein">
            ← Zurück
          </Link>
          <nav className="reihe" style={{ gap: 6 }} aria-label="Fach wählen">
            <Link href={hier("zeigen=alle")} className={`knopf klein ${zeigen === "alle" ? "" : "geist"}`}>
              Alle
            </Link>
            {faecherMitFragen.map(([k, g]) => (
              <Link key={k || "allgemein"} href={hier(`zeigen=${k || "allgemein"}`)} className={`knopf klein ${zeigen === (k || "allgemein") ? "" : "geist"}`}>
                {g.name}
              </Link>
            ))}
          </nav>
        </div>
        <h1>{gruppe ? `Fragen · ${gruppe.g.name}` : "Unsere Fragen"}{zeigen !== "alle" && auswahl[0] ? ` · ${auswahl[0].fachName}` : ""}</h1>
        {auswahl.length === 0 ? (
          <p className="lead">Keine offenen Fragen. 🎉</p>
        ) : (
          <ol className="herzeigen-liste">
            {auswahl.map((f) => (
              <li key={f.id}>
                <p>{f.text}</p>
                <small>
                  {zeigen === "alle" ? `${f.fachName}${f.themaTitel ? " · " : ""}` : ""}
                  {f.themaTitel ?? ""}
                </small>
              </li>
            ))}
          </ol>
        )}
      </main>
    );
  }

  // ----- Normale Ansicht -----
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        {gruppe && (
          <Link href={gruppenPfad(gruppe.g)} className="knopf geist klein" style={{ justifySelf: "start" }}>
            ← {gruppe.g.name}
          </Link>
        )}
        <h1>Fragen für den Lehrer{gruppe ? ` · ${gruppe.g.name}` : ""}</h1>
        <p className="lead">
          Etwas nicht verstanden? Schreib es auf – deine Lehrkraft sieht die Frage.
        </p>
      </header>

      {(!gruppe || gruppe.rechte.beitragen) && (
        <section className="panel">
          <FragenFormular ziele={ziele} start={fuer} gruppe={gruppe?.g.id} />
        </section>
      )}

      <section className="stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Offene Fragen ({offen.length})</h2>
          {offen.length > 0 && (
            <Link href={hier("zeigen=alle")} className="knopf">
              🖥 Herzeigen
            </Link>
          )}
        </div>
        {offen.length === 0 ? (
          <p className="leise">Gerade keine. Gut so!</p>
        ) : (
          gruppieren(offen).map(([k, g]) => (
            <div key={k || "allgemein"} className="stapel" style={{ gap: 8 }}>
              <div className="reihe" style={{ justifyContent: "space-between" }}>
                <h3>{g.name}</h3>
                <Link href={hier(`zeigen=${k || "allgemein"}`)} className="knopf geist klein">
                  Nur {g.name} herzeigen
                </Link>
              </div>
              <ul className="wunsch-liste">
                {g.fragen.map((f) => (
                  <li key={f.id} className="wunsch">
                    <div className="wunsch-kopf">
                      {f.themaTitel && <span className="abzeichen">{f.themaTitel}</span>}
                      <span className="leise klein mono">{datumKurz(f.erstelltAm)}</span>
                      {f.vonMir && <span className="abzeichen art-test">von dir</span>}
                      {f.autor && (
                        <span className="leise klein">
                          von <b className="mono">{f.autor}</b>
                        </span>
                      )}
                    </div>
                    <p className="wunsch-text">{f.text}</p>
                    {darfVerwalten(f) && <FrageKnoepfe id={f.id} geklaert={false} />}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      {geklaert.length > 0 && (
        <details className="panel">
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Schon geklärt ({geklaert.length})</summary>
          <ul className="wunsch-liste" style={{ marginTop: 12 }}>
            {geklaert.map((f) => (
              <li key={f.id} className="wunsch erledigt">
                <div className="wunsch-kopf">
                  <span className="abzeichen gruen">✓ geklärt</span>
                  <span className="abzeichen grau">
                    {f.fachName}
                    {f.themaTitel ? ` · ${f.themaTitel}` : ""}
                  </span>
                  <span className="leise klein mono">{datumKurz(f.geklaertAm)}</span>
                </div>
                <p className="wunsch-text">{f.text}</p>
                {darfVerwalten(f) && <FrageKnoepfe id={f.id} geklaert />}
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}
