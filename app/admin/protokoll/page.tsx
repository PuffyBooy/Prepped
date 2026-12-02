import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import AutoFilter from "@/components/AutoFilter";
import BezugWahl from "./BezugWahl";
import ProtokollListe, { personPfad, STUFE_TEXT } from "./Liste";
import { idAusText } from "@/lib/eingaben";
import { BEREICHE, bezugNamen, PROTOKOLL_ARTEN, protokollLesen, STUFEN } from "@/lib/protokoll";
import { schuleZuId } from "@/lib/schulen";
import { adminPflicht } from "@/lib/session";

type Filter = { stufe?: string; bereich?: string; q?: string; seite?: string; schule?: string; person?: string; art?: string };
type Props = { searchParams: Promise<Filter> };

/** Aus den Filtern einen Query-Text bauen (leere weglassen) */
function filterQuery(f: Filter) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
  return q.toString();
}

/**
 * Protokoll: wer hat wann was geändert oder freigegeben (Anmeldungen, Einladungen, Rollen, Schulen, Pläne, Stoff …).
 * Filter: Stufe, Bereich, Suche, Schule (?schule=<id>), Person (?person=<userId>: was sie getan hat ODER was sie betrifft),
 * wer gehandelt hat (Personen/Admins/System). 1 Jahr aufgehoben.
 */
export default async function ProtokollSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const p = await searchParams;
  const seite = Math.max(0, Number.parseInt(p.seite ?? "0", 10) || 0);
  const schuleId = idAusText(p.schule ?? "");
  const personId = typeof p.person === "string" && /^[\w-]{1,100}$/.test(p.person) ? p.person : null;
  const art = p.art && Object.hasOwn(PROTOKOLL_ARTEN, p.art) ? p.art : undefined;
  const filter: Filter = {
    stufe: p.stufe,
    bereich: p.bereich,
    q: p.q,
    art,
    schule: schuleId ? String(schuleId) : undefined,
    person: personId ?? undefined,
  };
  const [{ eintraege, mehr }, schuleObj] = await Promise.all([
    protokollLesen({ stufe: p.stufe, bereich: p.bereich, suche: p.q, seite, schuleId, personId, art }),
    schuleId ? schuleZuId(schuleId) : null,
  ]);
  const namen = await bezugNamen([...eintraege, ...(personId ? [{ schuleId: null, zielId: personId, werId: null }] : [])]);
  const person = personId ? namen.personen.get(personId) : undefined;

  const link = (aend: Partial<Filter>) => {
    const t = filterQuery({ ...filter, ...aend });
    return `/admin/protokoll${t ? `?${t}` : ""}`;
  };
  const exportLink = `/admin/protokoll/export${filterQuery(filter) ? `?${filterQuery(filter)}` : ""}`;
  // für die Schul-/Personensuche: alle Filter außer schule/person (die setzt die Suche)
  const basis = filterQuery({ ...filter, schule: undefined, person: undefined });

  return (
    <section className="panel">
      <h2>Protokoll</h2>
      <p className="leise klein">
        Wer hat wann was geändert oder freigegeben: Anmeldungen, neue Accounts, Einladungen, Rollen, Passwörter, Schulen, Pläne, Stoff,
        Einstellungen, E-Mails und Fehler. Einträge werden nach einem Jahr gelöscht, IP-Adressen nur gekürzt gespeichert.
      </p>
      <p className="leise klein">
        Jemand hat eine <b>Fehler-Nr.</b> bekommen? Gib sie ins Suchfeld ein – der Eintrag zeigt, was schiefgegangen ist.
      </p>

      {(schuleId || personId) && (
        <div className="hinweis protokoll-filter-hinweis" role="status">
          <b>Nur Einträge zu </b>
          {schuleId && (
            <span data-hinweis="schule">
              Schule <Link href={`/admin/schulen/${schuleId}`}>{schuleObj?.name ?? `#${schuleId}`}</Link>{" "}
              <Link href={link({ schule: undefined, seite: undefined })} className="knopf geist klein">
                × Schule entfernen
              </Link>
            </span>
          )}
          {schuleId && personId && <b> und </b>}
          {personId && (
            <span data-hinweis="person">
              Person{" "}
              {person ? (
                <Link href={personPfad(person.nummer)}>
                  {person.name} (#{person.nummer})
                </Link>
              ) : (
                <span className="leise">gelöschte Person</span>
              )}{" "}
              <Link href={link({ person: undefined, seite: undefined })} className="knopf geist klein">
                × Person entfernen
              </Link>
            </span>
          )}
          {personId && <div className="leise klein">Gezeigt wird, was die Person getan hat und was sie betrifft.</div>}
        </div>
      )}

      <AutoFilter className="reihe" action="/admin/protokoll">
        {/* Schule/Person bleiben beim Filtern erhalten */}
        {filter.schule && <input type="hidden" name="schule" value={filter.schule} />}
        {filter.person && <input type="hidden" name="person" value={filter.person} />}
        <Auswahl className="eingabe" name="stufe" defaultValue={p.stufe ?? ""} style={{ width: "auto" }} aria-label="Stufe">
          <option value="">alle Stufen</option>
          {STUFEN.map((s) => (
            <option key={s} value={s}>
              {STUFE_TEXT[s]}
            </option>
          ))}
        </Auswahl>
        <Auswahl className="eingabe" name="bereich" defaultValue={p.bereich ?? ""} style={{ width: "auto" }} aria-label="Bereich">
          <option value="">alle Bereiche</option>
          {Object.entries(BEREICHE).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Auswahl>
        <Auswahl className="eingabe" name="art" defaultValue={art ?? ""} style={{ width: "auto" }} aria-label="Wer hat gehandelt">
          <option value="">alle (Personen und System)</option>
          {Object.entries(PROTOKOLL_ARTEN).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Auswahl>
        <input className="eingabe" name="q" type="search" defaultValue={p.q ?? ""} placeholder="Suchen (Name, Text, Fehler-Nr.) …" style={{ maxWidth: 240 }} aria-label="Suchen" />
        {(p.stufe || p.bereich || p.q || art || schuleId || personId) && (
          <Link href="/admin/protokoll" className="knopf geist klein">
            Zurücksetzen
          </Link>
        )}
      </AutoFilter>
      <BezugWahl basis={basis} schuleGesetzt={Boolean(schuleId)} personGesetzt={Boolean(personId)} />

      {eintraege.length === 0 ? (
        <p className="leise">Keine Einträge.</p>
      ) : (
        <ProtokollListe eintraege={eintraege} namen={namen} personFilter={(id) => link({ person: id, seite: undefined })} />
      )}
      <div className="reihe">
        {seite > 0 && (
          <Link href={link({ seite: seite > 1 ? String(seite - 1) : undefined })} className="knopf geist klein">
            ← Neuere
          </Link>
        )}
        {mehr && (
          <Link href={link({ seite: String(seite + 1) })} className="knopf geist klein">
            Ältere →
          </Link>
        )}
        {eintraege.length > 0 && (
          <a href={exportLink} className="knopf geist klein" download>
            Als CSV herunterladen (bis 10 000 Einträge)
          </a>
        )}
      </div>
    </section>
  );
}
