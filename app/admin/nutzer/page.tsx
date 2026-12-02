import Link from "next/link";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import NutzerAktionen from "./NutzerAktionen";
import RolleWaehlen from "./RolleWaehlen";
import TutorFreischalten from "./TutorFreischalten";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, passkey, seitenaufruf, tutorFrage, tutorFreischaltung, user } from "@/lib/db/schema";
import { standardGrenze } from "@/lib/plaene";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit, heuteInWien } from "@/lib/zeit";

export default async function NutzerSeite({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ich = await adminPflicht();
  const q = String((await searchParams).q ?? "").trim().slice(0, 60);
  // Suche: jedes Wort muss in Vorname, Nachname, Benutzername oder E-Mail vorkommen; „#1042“ sucht die Nummer
  const nr = /^#?(\d{1,9})$/.exec(q);
  const woerter = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4);
  const muster = (w: string) => `%${w.replace(/[\\%_]/g, (z) => `\\${z}`)}%`;
  const suchFilter = !q
    ? undefined
    : nr
      ? sql`${user.nummer} = ${Number(nr[1])}`
      : sql.join(
          woerter.map((w) => sql`(${user.vorname} ilike ${muster(w)} or ${user.nachname} ilike ${muster(w)} or ${user.username} ilike ${muster(w)} or ${user.email} ilike ${muster(w)})`),
          sql` and `,
        );

  // Alle Nutzer mit Zahlen zu Aufrufen und Tutor-Fragen
  const aufrufe = db
    .select({ userId: seitenaufruf.userId, anzahl: sql<number>`count(*)::int`.as("anzahl_aufrufe") })
    .from(seitenaufruf)
    .groupBy(seitenaufruf.userId)
    .as("a");
  const fragen = db
    .select({ userId: tutorFrage.userId, anzahl: sql<number>`count(*)::int`.as("anzahl_fragen") })
    .from(tutorFrage)
    .groupBy(tutorFrage.userId)
    .as("f");
  const heute = heuteInWien();
  const fragenHeute = db
    .select({ userId: tutorFrage.userId, anzahl: sql<number>`count(*)::int`.as("anzahl_heute") })
    .from(tutorFrage)
    .where(eq(tutorFrage.tag, heute))
    .groupBy(tutorFrage.userId)
    .as("h");
  const standardLimit = await standardGrenze("tutor_fragen_tag");

  const nutzer = await db
    .select({
      id: user.id,
      name: user.displayUsername,
      username: user.username,
      vorname: user.vorname,
      nachname: user.nachname,
      nummer: user.nummer,
      email: user.email,
      emailBestaetigt: user.emailVerified,
      rolle: user.role,
      gesperrt: user.banned,
      zweiFaktor: user.twoFactorEnabled,
      passkeys: sql<number>`(select count(*)::int from ${passkey} where ${passkey.userId} = ${user.id})`,
      tester: user.tester,
      mind14: user.mind14,
      elternOkAm: user.elternOkAm,
      elternAngefragtAm: user.elternAngefragtAm,
      registriert: user.createdAt,
      letzterLogin: user.lastLoginAt,
      aufrufe: sql<number>`coalesce(${aufrufe.anzahl}, 0)`,
      fragen: sql<number>`coalesce(${fragen.anzahl}, 0)`,
      heute: sql<number>`coalesce(${fragenHeute.anzahl}, 0)`,
      eigenesLimit: tutorFreischaltung.eigenesLimit,
      bonus: tutorFreischaltung.bonus,
      bonusTag: tutorFreischaltung.bonusTag,
    })
    .from(user)
    .leftJoin(aufrufe, sql`${aufrufe.userId} = ${user.id}`)
    .leftJoin(fragen, sql`${fragen.userId} = ${user.id}`)
    .leftJoin(fragenHeute, sql`${fragenHeute.userId} = ${user.id}`)
    .leftJoin(tutorFreischaltung, eq(tutorFreischaltung.userId, user.id))
    .where(and(suchFilter, isNull(user.demoWelt)))
    .orderBy(desc(user.lastLoginAt), user.username);

  // Wer unterrichtet was (Lehrkräfte: Kurse = Fach + Klasse, beliebig viele) und wer ist in welcher Klasse
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  const [alleKurse, mitglied] = await Promise.all([
    kurseDerLehrkraft(ich, new Map(faecher.map((f) => [f.slug, f.name]))),
    db.select({ userId: klassenMitglied.userId, name: klasse.name }).from(klassenMitglied).innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId)),
  ]);
  const kurseVon = new Map<string, string[]>();
  for (const k of alleKurse) for (const l of k.lehrkraefte) kurseVon.set(l.id, [...(kurseVon.get(l.id) ?? []), k.anzeige]);
  const klassenVon = new Map<string, string[]>();
  for (const m of mitglied) klassenVon.set(m.userId, [...(klassenVon.get(m.userId) ?? []), m.name]);

  return (
    <section className="panel">
      <h2>Nutzer ({nutzer.length})</h2>
      <p className="leise klein">
        Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt
        erhalten. Als „Lehrkraft“ kann jemand Klassen anlegen und Aufgabenblätter verwalten (unter „Meine Kurse“). „Passwort zurücksetzen“ erzeugt ein neues Passwort, das du der Person persönlich gibst. Unter „Tutor heute“
        schaltest du einzelnen Personen mehr KI-Fragen frei: „+10 heute“ gilt nur bis Mitternacht, „eigenes Limit“ dauerhaft
        statt des Standards aus dem Plan (jetzt pro Plan unter Admin → Pläne; bei aufgebrauchtem KI-Budget drosselt die Kostenbremse).
      </p>
      <form className="reihe" role="search" style={{ marginBlock: 8 }}>
        <input className="eingabe" style={{ maxWidth: 360 }} type="search" name="q" defaultValue={q} placeholder="Suchen: Name, Benutzername, E-Mail oder #Nummer" aria-label="Nutzer suchen" />
        <button className="knopf geist klein" type="submit">
          Suchen
        </button>
        {q && (
          <Link href="/admin/nutzer" className="klein">
            alle zeigen
          </Link>
        )}
      </form>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>E-Mail</th>
              <th>Rolle</th>
              <th>Registriert</th>
              <th>Letzter Login</th>
              <th className="zahl">Aufrufe</th>
              <th className="zahl">KI-Fragen</th>
              <th>Tutor heute</th>
              <th>Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {nutzer.map((n) => (
              <tr key={n.id} style={n.gesperrt ? { opacity: 0.6 } : undefined}>
                <td>
                  <b>{[n.vorname, n.nachname].filter(Boolean).join(" ") || <span className="leise">(kein Name)</span>}</b>{" "}
                  <span className="mono leise klein">#{n.nummer}</span>
                  <div className="mono klein">{n.name || n.username}</div>
                  <Link href={`/admin/protokoll?person=${encodeURIComponent(n.id)}`} className="klein leise" data-protokoll-person={n.id}>
                    Protokoll zu dieser Person →
                  </Link>
                  {n.gesperrt && <span className="abzeichen grau">gesperrt</span>}
                  {n.tester && <BetaAbzeichen titel="Tester: sieht neue Funktionen zuerst" />}
                  {/* Etappe 4 (lib/eltern.ts): unter 14 – Stand der Eltern-Zustimmung */}
                  {n.rolle === "mitglied" && n.mind14 === false && (
                    <div className="klein leise" data-eltern-admin={n.id}>
                      unter 14 · Eltern:{" "}
                      {n.elternOkAm
                        ? `zugestimmt am ${datumKurz(n.elternOkAm)}`
                        : n.elternAngefragtAm
                          ? `ausstehend (Mail am ${datumKurz(n.elternAngefragtAm)})`
                          : "ausstehend (noch keine Mail)"}
                    </div>
                  )}
                </td>
                <td className="klein">
                  {istPlatzhalterEmail(n.email) ? (
                    <span className="leise">– noch keine –</span>
                  ) : (
                    <>
                      <span className="mono">{n.email}</span>
                      {n.emailBestaetigt ? " ✓" : <span className="leise"> (unbestätigt)</span>}
                    </>
                  )}
                </td>
                <td>
                  <RolleWaehlen userId={n.id} rolle={n.rolle} istIch={n.id === ich.id} />
                  {kurseVon.get(n.id)?.length ? (
                    <div className="leise klein" title="Kurse dieser Lehrkraft">
                      {kurseVon.get(n.id)!.join(", ")}
                    </div>
                  ) : klassenVon.get(n.id)?.length ? (
                    <div className="leise klein" title="Klassen">
                      Klasse {klassenVon.get(n.id)!.sort().join(", ")}
                    </div>
                  ) : null}
                </td>
                <td className="klein">{datumKurz(n.registriert)}</td>
                <td className="klein">{datumMitZeit(n.letzterLogin)}</td>
                <td className="zahl">{n.aufrufe}</td>
                <td className="zahl">{n.fragen}</td>
                <td>
                  <TutorFreischalten
                    userId={n.id}
                    heute={n.heute}
                    standardLimit={standardLimit}
                    eigenesLimit={n.eigenesLimit ?? null}
                    bonusHeute={n.bonusTag === heute ? (n.bonus ?? 0) : 0}
                  />
                </td>
                <td>
                  <NutzerAktionen userId={n.id} name={n.name || n.username || ""} gesperrt={Boolean(n.gesperrt)} istIch={n.id === ich.id} hatEmail={!istPlatzhalterEmail(n.email)} istAdmin={n.rolle === "admin"} bestaetigt={Boolean(n.emailBestaetigt)} zweiFaktor={Boolean(n.zweiFaktor)} passkeys={Number(n.passkeys)} tester={n.tester} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
