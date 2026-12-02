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
import { datumMitZeit } from "@/lib/zeit";

/**
 * Ein Kurs (Fach × Klasse): Stoff zuweisen, Aufgabenblätter, Prüfungen, Schüler, Einstellungen.
 * Für Lehrkräfte unter /unterricht/kurs/…, für den Admin im Admin-Rahmen unter /admin/kurse/… (andere Links zurück).
 */
export default async function KursInhalt({ ich, kursId, admin = false }: { ich: AktuellerNutzer; kursId: number; admin?: boolean }) {
  if (!Number.isInteger(kursId) || kursId <= 0 || !(await darfKurs(ich, kursId))) notFound();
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
    alleKlassen(ich),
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
            ← Meine Kurse
          </Link>
        )}
        <span className="la-kicker">Kurs</span>
        <h1>{k.anzeige}</h1>
        <p className="reihe" style={{ gap: 8 }}>
          {k.klassen.map((x) => (
            <Link key={x.id} href={admin ? `/admin/klassen/${x.id}` : `/unterricht/${x.id}`} className="abzeichen" style={{ textDecoration: "none" }}>
              Klasse {x.name}
            </Link>
          ))}
          <span className="leise klein">
            {schueler.length} Schüler · Lehrkraft: {k.lehrkraefte.map((l) => l.name).join(", ") || "noch keine"}
          </span>
        </p>
        <Link href={`/unterricht/kurs/${k.id}/vorschau`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          <Ikon name="ueben" groesse={15} />
          So sieht&apos;s die Klasse
        </Link>
      </header>
      {beispiel && (
        <div className="meldung ok beispiel-hinweis" role="note">
          <span>
            <b>Beispielkurs</b> – die Schüler:innen sind erfunden und können sich nicht anmelden. Probier alles aus: Stoff zuweisen, Aufgabenblätter,
            Mitteilungen. Echte Schüler:innen sehen nichts davon.
          </span>
          {!admin && (
            <form action={beispielkursLoeschenAktion}>
              <button type="submit" className="knopf geist klein">
                Beispielkurs löschen
              </button>
            </form>
          )}
        </div>
      )}

      <SprungReiter
        label="Bereiche des Kurses"
        reiter={[
          { id: "mitteilungen", text: "Mitteilungen" },
          { id: "stoff", text: "Stoff" },
          { id: "abgaben", text: "Abgaben" },
          { id: "pruefungen", text: "Prüfungen", zahl: pruefungen.length },
          { id: "schueler", text: "Schüler & einladen", zahl: schueler.length },
          { id: "einstellungen", text: "Einstellungen" },
        ]}
      />

      <section id="mitteilungen" className="panel einstellung-bereich">
        <header>
          <h2>Mitteilungen</h2>
        </header>
        <p className="leise klein">Eine kurze Nachricht an alle Schüler des Kurses. Sie steht 3 Wochen im Postfach der Schüler, auf der Fach-Seite und bei „Meine Kurse“ (die neueste eine Woche lang auch auf der Startseite).</p>
        <KursMitteilungen
          kursId={k.id}
          liste={mitteilungen.map((m) => ({ id: m.id, text: m.text, von: m.von, perMail: m.perMail, zeit: datumMitZeit(m.erstelltAm) }))}
        />
      </section>

      <section id="stoff" className="panel einstellung-bereich">
        <header>
          <h2>Stoff</h2>
        </header>
        <p className="leise klein">
          <b>Was ist gerade dran?</b> Angehakt steht es bei den Schülern oben unter „Im Unterricht“, auf Wunsch mit Prüfung. Den allgemeinen Stoff ihrer
          Stufe sehen sie sowieso; dein eigener Stoff ist nur angehakt sichtbar. Eigenen Stoff anlegen:{" "}
          <Link href="/unterricht/stoff#neu">Stoff &amp; Material → Neues Thema</Link>. Fehler im allgemeinen Stoff? Auf der Seite „Änderung vorschlagen“.
        </p>
        {dran.length === 0 ? (
          <p className="leise">Im Fach gibt es noch keinen Stoff.</p>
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
            <summary className="klein">Stoff aus anderen Fächern zuweisen</summary>
            <StoffZuweisen kursId={k.id} eintraege={stoff} />
          </details>
        )}
      </section>

      <div id="abgaben" className="stapel einstellung-bereich">
        <BlaetterBereich blaetter={uebersicht.blaetter} schueler={uebersicht.schueler} stand={uebersicht.stand} bonus={uebersicht.bonus} neu={{ kursId: k.id }} titel="Abgaben (Aufgabenblätter)" />
      </div>

      <section id="pruefungen" className="panel einstellung-bereich">
        <header>
          <h2>Prüfungen</h2>
        </header>
        <p className="leise klein">
          Schularbeiten, Tests, Wiederholungen dieses Kurses. Die Schüler sehen sie auf ihrer Startseite mit dem Stoff als Checkliste und werden 7, 3 und 1
          Tag vorher per Mail erinnert. Ganzen Schularbeitsplan einlesen: <Link href="/unterricht/termine">Termine</Link>.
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
          <h2>Schüler ({schueler.length})</h2>
        </header>
        <div className="stapel" style={{ gap: 6 }}>
          <b>Schüler einladen</b>
          <p className="leise klein">Link, Code oder QR-Code – wer sich damit registriert, ist sofort in der Klasse und damit im Kurs.</p>
          <SchuelerEinladen klassen={k.klassen} aktiv={await aktiveLinks(k.klassen)} />
        </div>
        {schueler.length > 0 && (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Klasse</th>
                  <th>Letzter Login</th>
                </tr>
              </thead>
              <tbody>
                {schueler.map((s) => (
                  <tr key={s.userId}>
                    <td>{s.name}</td>
                    <td>{s.klasse}</td>
                    <td className="klein">{datumMitZeit(s.letzterLogin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="einstellungen" className="panel einstellung-bereich">
        <header>
          <h2>Einstellungen</h2>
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
