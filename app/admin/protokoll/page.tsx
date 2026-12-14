import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import AutoFilter from "@/components/AutoFilter";
import { GrosserDownload } from "@/components/GrosseAktion";
import BezugWahl from "./BezugWahl";
import ProtokollListe, { personPfad } from "./Liste";
import { idAusText } from "@/lib/eingaben";
import { BEREICHE, bezugNamen, PROTOKOLL_ARTEN, protokollLesen, STUFEN } from "@/lib/protokoll";
import { schuleZuId } from "@/lib/schulen";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].titel };
}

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
  const tx = TEXTE[await spracheAktuell()];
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
      <h2>{tx.titel}</h2>
      <p className="leise klein">{tx.hilfe}</p>
      <p className="leise klein">
        {tx.fehlerNr1} <b>{tx.fehlerNr}</b> {tx.fehlerNr2}
      </p>

      {(schuleId || personId) && (
        <div className="hinweis protokoll-filter-hinweis" role="status">
          <b>{tx.nurZu}</b>
          {schuleId && (
            <span data-hinweis="schule">
              {tx.schule} <Link href={`/admin/schulen/${schuleId}`}>{schuleObj?.name ?? `#${schuleId}`}</Link>{" "}
              <Link href={link({ schule: undefined, seite: undefined })} className="knopf geist klein">
                {tx.schuleEntfernen}
              </Link>
            </span>
          )}
          {schuleId && personId && <b>{tx.und}</b>}
          {personId && (
            <span data-hinweis="person">
              {tx.person}{" "}
              {person ? (
                <Link href={personPfad(person.nummer)}>
                  {person.name} (#{person.nummer})
                </Link>
              ) : (
                <span className="leise">{tx.geloeschtePerson}</span>
              )}{" "}
              <Link href={link({ person: undefined, seite: undefined })} className="knopf geist klein">
                {tx.personEntfernen}
              </Link>
            </span>
          )}
          {personId && <div className="leise klein">{tx.personHinweis}</div>}
        </div>
      )}

      <AutoFilter className="reihe" action="/admin/protokoll">
        {/* Schule/Person bleiben beim Filtern erhalten */}
        {filter.schule && <input type="hidden" name="schule" value={filter.schule} />}
        {filter.person && <input type="hidden" name="person" value={filter.person} />}
        <Auswahl className="eingabe" name="stufe" defaultValue={p.stufe ?? ""} style={{ width: "auto" }} aria-label={tx.stufeAria}>
          <option value="">{tx.alleStufen}</option>
          {STUFEN.map((s) => (
            <option key={s} value={s}>
              {tx.stufe[s]}
            </option>
          ))}
        </Auswahl>
        <Auswahl className="eingabe" name="bereich" defaultValue={p.bereich ?? ""} style={{ width: "auto" }} aria-label={tx.bereichAria}>
          <option value="">{tx.alleBereiche}</option>
          {Object.entries(BEREICHE).map(([k, v]) => (
            <option key={k} value={k}>
              {tx.bereiche?.[k as keyof typeof BEREICHE] ?? v}
            </option>
          ))}
        </Auswahl>
        <Auswahl className="eingabe" name="art" defaultValue={art ?? ""} style={{ width: "auto" }} aria-label={tx.werAria}>
          <option value="">{tx.alleArten}</option>
          {Object.entries(PROTOKOLL_ARTEN).map(([k, v]) => (
            <option key={k} value={k}>
              {tx.arten?.[k] ?? v}
            </option>
          ))}
        </Auswahl>
        <input className="eingabe" name="q" type="search" defaultValue={p.q ?? ""} placeholder={tx.suchePlatz} style={{ maxWidth: 240 }} aria-label={tx.sucheAria} />
        {(p.stufe || p.bereich || p.q || art || schuleId || personId) && (
          <Link href="/admin/protokoll" className="knopf geist klein">
            {tx.zuruecksetzen}
          </Link>
        )}
      </AutoFilter>
      <BezugWahl basis={basis} schuleGesetzt={Boolean(schuleId)} personGesetzt={Boolean(personId)} />

      {eintraege.length === 0 ? (
        <p className="leise">{tx.keine}</p>
      ) : (
        <ProtokollListe eintraege={eintraege} namen={namen} personFilter={(id) => link({ person: id, seite: undefined })} />
      )}
      <div className="reihe">
        {seite > 0 && (
          <Link href={link({ seite: seite > 1 ? String(seite - 1) : undefined })} className="knopf geist klein">
            {tx.neuere}
          </Link>
        )}
        {mehr && (
          <Link href={link({ seite: String(seite + 1) })} className="knopf geist klein">
            {tx.aeltere}
          </Link>
        )}
        {eintraege.length > 0 && (
          <GrosserDownload href={exportLink} className="knopf geist klein">
            {tx.csv}
          </GrosserDownload>
        )}
      </div>
    </section>
  );
}
