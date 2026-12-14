import SchuelerEinladen from "../SchuelerEinladen";
import { beispielkursLoeschenAktion } from "../beispiel-aktionen";
import { istBeispielkurs } from "@/lib/beispielkurs";
import { aktiveLinks } from "../einladenDaten";
import { inhaltOptionen } from "@/lib/zugang";
import Link from "next/link";
import Ikon from "@/components/Ikon";
import SprungReiter from "@/components/SprungReiter";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import BlaetterBereich from "../BlaetterBereich";
import { KursEinstellungen, KursMitteilungen, KursPruefungen, StoffDran, StoffZuweisen, type DranEintrag, type StoffEintrag } from "../KursTeile";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { kursUebersicht } from "@/lib/abgaben";
import { db } from "@/lib/db";
import { pruefung } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { alleKlassen, darfKurs, darfThemaZuweisen, kurseDerLehrkraft, kursLesen, kursSchueler, lehrkraefteLesen, themaInfosLesen } from "@/lib/kurse";
import { heuteInWien } from "@/lib/zeit";
import { ARTEN, klassenDerPruefungen } from "@/lib/pruefungen";
import type { AktuellerNutzer } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { zeitText } from "../sprachtexte";
import LehrerLive, { LiveZaehler } from "@/components/lehrer/LehrerLive";
import Stolperstellen from "@/components/lehrer/Stolperstellen";
import SchalterBeta from "@/components/SchalterBeta";
import { aktiveJeKurs, einreichungStand } from "@/lib/lehrer-live";
import { schalterAn } from "@/lib/schalter";
import { stolperstellenDerKurse } from "@/lib/stolperstellen";

/**
 * Ein Kurs (Fach × Klasse): Stoff zuweisen, Aufgabenblätter, Prüfungen, Schüler, Einstellungen.
 * Für Lehrkräfte unter /unterricht/kurs/…, für den Admin im Admin-Rahmen unter /admin/kurse/… (andere Links zurück).
 */
export default async function KursInhalt({ ich, kursId, admin = false }: { ich: AktuellerNutzer; kursId: number; admin?: boolean }) {
  if (!Number.isInteger(kursId) || kursId <= 0 || !(await darfKurs(ich, kursId))) notFound();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].kurs;
  // Demo: nur der allgemeine Stoff (nichts, was Lehrkräfte selbst angelegt haben)
  const alleFaecher = await faecherLesen(ich.demo ? await inhaltOptionen(ich) : { auchUnsichtbare: true });
  // Etappe 4: Stoff einer Gruppe (Schüler-Upload) gehört nicht in Kurse – hier gar nicht zeigen
  const gruppenStoff = new Set([...(await themaInfosLesen()).values()].filter((i) => i.klasseId).map((i) => i.themaId));
  const faecher = alleFaecher.map((f) => ({ ...f, themen: f.themen.filter((t) => !gruppenStoff.has(t.id)) }));
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const k = await kursLesen(kursId, namen);
  if (!k) notFound();
  const beispiel = await istBeispielkurs(kursId);
  const [infos, lehrkraefte, uebersicht, schueler, pruefungen, klassen, meineKurse] = await Promise.all([
    themaInfosLesen(),
    lehrkraefteLesen(),
    kursUebersicht(kursId),
    kursSchueler(kursId),
    db.select().from(pruefung).where(eq(pruefung.kursId, kursId)).orderBy(asc(pruefung.datum)),
    alleKlassen(ich, kursId),
    kurseDerLehrkraft(ich, namen),
  ]);
  // andere eigene Kurse im gleichen Fach (z. B. Mathe 8b neben Mathe 8a) – Admin: nur Kurse, in denen er selbst unterrichtet
  const andereKurse = meineKurse.filter((x) => x.id !== kursId && x.fach === k.fach && (ich.rolle !== "admin" || x.lehrkraefte.some((l) => l.id === ich.id)));
  const pruefungsKlassen = await klassenDerPruefungen(pruefungen.map((p) => p.id));
  const heute = heuteInWien();
  const kommendePruefungen = pruefungen.filter((p) => p.datum >= heute);
  const mitteilungen = await mitteilungenLesen([kursId], 60);
  const lkName = new Map(lehrkraefte.map((l) => [l.id, l.name]));
  const zugewiesen = new Set(k.themen);
  // Ausbau interaktiv: „arbeiten gerade“ (lehrer_live) und Stolperstellen (stolperstellen) – Schalter aus = wie vorher
  const [liveAn, stolperAn] = await Promise.all([schalterAn("lehrer_live", ich), schalterAn("stolperstellen", ich)]);
  const [live, einreichungen, stolper] = await Promise.all([
    liveAn ? aktiveJeKurs([k]) : null,
    liveAn ? einreichungStand(ich) : null,
    stolperAn ? stolperstellenDerKurse([k], sprache) : [],
  ]);
  const themenTitel = Object.fromEntries(faecher.flatMap((f) => f.themen.map((x) => [x.id, x.titel] as const)));

  const eintrag = (t: { id: string; titel: string; datum?: string }, fachName: string): StoffEintrag => {
    const info = infos.get(t.id);
    return {
      id: t.id,
      titel: t.titel,
      fachName,
      besitzer: info?.besitzerId ? (lkName.get(info.besitzerId) ?? "?") : null,
      erlaubt: darfThemaZuweisen(ich, info),
      zugewiesen: zugewiesen.has(t.id),
      datum: t.datum ?? "",
    };
  };
  const meinFach = faecher.find((f) => f.slug === k.fach);
  const dran: DranEintrag[] = (meinFach?.themen ?? [])
    .filter((t) => !t.nachschlagen)
    .map((t) => {
      const info = infos.get(t.id);
      return {
        ...eintrag(t, meinFach!.name),
        stufe: info?.besitzerId ? null : (info?.stufe ?? null),
        pruefungId: kommendePruefungen.find((p) => p.themen.includes(t.slug))?.id ?? null,
        anderswo: andereKurse.filter((x) => x.themen.includes(t.id)).map((x) => x.anzeige),
      };
    })
    // Stufe des Kurses zuerst (eigener Stoff, dann allgemeiner der Stufe), dann der Rest
    .sort((a, b) => Number(Boolean(b.besitzer)) - Number(Boolean(a.besitzer)) || (b.stufe ?? 0) - (a.stufe ?? 0));
  // andere Fächer (selten gebraucht) eingeklappt
  const sortiert = faecher.filter((f) => f.slug !== k.fach);
  const stoff: StoffEintrag[] = sortiert.flatMap((f) => f.themen.map((t) => eintrag(t, f.name)));
  const eigeneThemen = (faecher.find((f) => f.slug === k.fach)?.themen ?? []).filter((t) => zugewiesen.has(t.id)).map((t) => ({ slug: t.slug, titel: t.titel }));

  return (
    <>
      <header className="stapel" style={{ gap: 8 }}>
        {!admin && (
          <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
            {t.meineKurse}
          </Link>
        )}
        <span className="la-kicker">{t.kicker}</span>
        <h1>{k.anzeige}</h1>
        <p className="reihe" style={{ gap: 8 }}>
          {k.klassen.map((x) => (
            <Link key={x.id} href={admin ? `/admin/klassen/${x.id}` : `/unterricht/${x.id}`} className="abzeichen" style={{ textDecoration: "none" }}>
              {t.klasse(x.name)}
            </Link>
          ))}
          <span className="leise klein">
            {t.zeile(schueler.length, k.lehrkraefte.map((l) => l.name).join(", ") || t.nochKeine)}
          </span>
        </p>
        {live && (
          <LehrerLive start={{ ...einreichungen!, kurse: live }} themen={themenTitel}>
            <LiveZaehler kursId={k.id} leer />
          </LehrerLive>
        )}
        <Link href={`/unterricht/kurs/${k.id}/vorschau`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          <Ikon name="ueben" groesse={15} />
          {t.soSiehts}
        </Link>
      </header>
      {beispiel && (
        <div className="meldung ok beispiel-hinweis" role="note">
          <span>
            <b>{t.beispielTitel}</b>
            {t.beispielText}
          </span>
          {!admin && (
            <form action={beispielkursLoeschenAktion}>
              <button type="submit" className="knopf geist klein">
                {t.beispielLoeschen}
              </button>
            </form>
          )}
        </div>
      )}

      {stolper.length > 0 && <Stolperstellen stellen={stolper} kiAn={!ich.demo && !ich.ansichtVon} beta={<SchalterBeta schalter="stolperstellen" />} />}

      <SprungReiter
        label={t.bereiche}
        reiter={[
          { id: "mitteilungen", text: t.mitteilungen },
          { id: "stoff", text: t.stoff },
          { id: "abgaben", text: t.abgaben },
          { id: "pruefungen", text: t.pruefungen, zahl: pruefungen.length },
          { id: "schueler", text: t.schuelerEinladen, zahl: schueler.length },
          { id: "einstellungen", text: t.einstellungen },
        ]}
      />

      <section id="mitteilungen" className="panel einstellung-bereich">
        <header>
          <h2>{t.mitteilungen}</h2>
        </header>
        <p className="leise klein">{t.mitteilungenText}</p>
        <KursMitteilungen
          kursId={k.id}
          liste={mitteilungen.map((m) => ({ id: m.id, text: m.text, von: m.von, perMail: m.perMail, zeit: zeitText(m.erstelltAm, sprache) }))}
        />
      </section>

      <section id="stoff" className="panel einstellung-bereich">
        <header>
          <h2>{t.stoff}</h2>
        </header>
        <p className="leise klein">
          <b>{t.stoffFrage}</b> {t.stoffText} <Link href="/unterricht/stoff#neu">{t.stoffLink}</Link>
          {t.stoffFehler}
        </p>
        {dran.length === 0 ? (
          <p className="leise">{t.keinStoff}</p>
        ) : (
          <StoffDran
            kursId={k.id}
            eintraege={dran}
            pruefungen={kommendePruefungen.map((p) => ({ id: p.id, titel: p.titel, datum: p.datum.split("-").reverse().slice(0, 2).join(".") + "." }))}
            andereKurse={andereKurse.map((x) => ({ id: x.id, anzeige: x.anzeige }))}
          />
        )}
        {stoff.length > 0 && (
          <details>
            <summary className="klein">{t.andereFaecher}</summary>
            <StoffZuweisen kursId={k.id} eintraege={stoff} />
          </details>
        )}
      </section>

      <div id="abgaben" className="stapel einstellung-bereich">
        <BlaetterBereich blaetter={uebersicht.blaetter} schueler={uebersicht.schueler} stand={uebersicht.stand} bonus={uebersicht.bonus} neu={{ kursId: k.id }} titel={t.abgabenTitel} />
      </div>

      <section id="pruefungen" className="panel einstellung-bereich">
        <header>
          <h2>{t.pruefungen}</h2>
        </header>
        <p className="leise klein">
          {t.pruefungenText} <Link href="/unterricht/termine">{t.termine}</Link>.
        </p>
        <KursPruefungen
          kursId={k.id}
          arten={ARTEN}
          themen={eigeneThemen}
          klassen={k.klassen}
          pruefungen={pruefungen.map((p) => ({ id: p.id, art: p.art, titel: p.titel, datum: p.datum, notiz: p.notiz, themen: p.themen, klassen: (pruefungsKlassen.get(p.id) ?? []).map((x) => x.name) }))}
        />
      </section>

      <section id="schueler" className="panel einstellung-bereich">
        <header>
          <h2>{t.schueler(schueler.length)}</h2>
        </header>
        <div className="stapel" style={{ gap: 6 }}>
          <b>{t.einladen}</b>
          <p className="leise klein">{t.einladenText}</p>
          <SchuelerEinladen klassen={k.klassen} aktiv={await aktiveLinks(k.klassen)} />
        </div>
        {schueler.length > 0 && (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.name}</th>
                  <th>{t.klasseSpalte}</th>
                  <th>{t.letzterLogin}</th>
                </tr>
              </thead>
              <tbody>
                {schueler.map((s) => (
                  <tr key={s.userId}>
                    <td>{s.name}</td>
                    <td>{s.klasse}</td>
                    <td className="klein">{zeitText(s.letzterLogin, sprache)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="einstellungen" className="panel einstellung-bereich">
        <header>
          <h2>{t.einstellungen}</h2>
        </header>
        <KursEinstellungen
          kursId={k.id}
          name={k.name}
          klassen={k.klassen.map((x) => x.id)}
          alleKlassen={klassen.map((x) => ({ id: x.id, name: x.name }))}
          lehrkraefte={k.lehrkraefte}
          ichId={ich.id}
        />
      </section>
    </>
  );
}
