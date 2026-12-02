import Link from "next/link";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import NutzerAktionen from "./NutzerAktionen";
import RolleWaehlen from "./RolleWaehlen";
import TutorFreischalten, { TutorLimit } from "./TutorFreischalten";
import Ikon from "@/components/Ikon";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, passkey, seitenaufruf, tutorFrage, tutorFreischaltung, user } from "@/lib/db/schema";
import { standardGrenze } from "@/lib/plaene";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit, heuteInWien } from "@/lib/zeit";

const ROLLEN_FILTER = [
  { wert: "", text: "Alle" },
  { wert: "mitglied", text: "Schüler" },
  { wert: "lehrkraft", text: "Lehrkräfte" },
  { wert: "admin", text: "Admin" },
];

/**
 * Admin › Personen (Etappe 6.3, Vorlage nutzer.html): Suche und Rollen-Filter, Erklärung aufklappbar, 8 Spalten.
 * Passwort, Sperren, Löschen, Tester und eigenes Tutor-Limit stehen im Zeilenmenü „⋯“. Unter 900 px werden die Zeilen Karten.
 */
export default async function NutzerSeite({ searchParams }: { searchParams: Promise<{ q?: string; rolle?: string }> }) {
  const ich = await adminPflicht();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 60);
  const rolle = ROLLEN_FILTER.some((r) => r.wert === sp.rolle) ? String(sp.rolle) : "";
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
    .where(and(suchFilter, isNull(user.demoWelt), rolle ? eq(user.role, rolle) : undefined))
    .orderBy(desc(user.lastLoginAt), user.username);
  // Zahlen für die Rollen-Pillen (mit derselben Suche)
  const proRolle = await db
    .select({ rolle: user.role, n: sql<number>`count(*)::int` })
    .from(user)
    .where(and(suchFilter, isNull(user.demoWelt)))
    .groupBy(user.role);
  const zahlRolle = (r: string) => proRolle.filter((x) => !r || x.rolle === r).reduce((a, x) => a + x.n, 0);
  const link = (r: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (r) p.set("rolle", r);
    return `/admin/nutzer${p.size ? `?${p}` : ""}`;
  };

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
    <section className="stapel" style={{ gap: 16 }}>
      <div className="la-p-filter">
        <form className="la-suchfeld" role="search">
          <Ikon name="suche" />
          <input type="search" name="q" defaultValue={q} placeholder="Name, Benutzername, E-Mail oder #Nummer" aria-label="Nutzer suchen" />
          {rolle && <input type="hidden" name="rolle" value={rolle} />}
        </form>
        <nav className="la-pillen" aria-label="Nach Rolle filtern">
          {ROLLEN_FILTER.map((r) => (
            <Link key={r.wert || "alle"} href={link(r.wert)} aria-current={rolle === r.wert ? "true" : undefined}>
              {r.text} <small>{zahlRolle(r.wert)}</small>
            </Link>
          ))}
        </nav>
        {q && (
          <Link href={rolle ? `/admin/nutzer?rolle=${rolle}` : "/admin/nutzer"} className="klein la-tlink">
            alle zeigen
          </Link>
        )}
      </div>
      <details className="la-aufklapp">
        <summary>
          <Ikon name="frage" />
          Was bedeuten Sperren, Löschen und „Tutor heute“?
        </summary>
        <p>
          Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt erhalten. Als „Lehrkraft“ kann
          jemand Klassen anlegen und Aufgabenblätter verwalten. „Passwort erzeugen“ macht ein neues Passwort, das du der Person persönlich gibst. Unter
          „Tutor heute“ schaltest du mehr KI-Fragen frei: „+10“ gilt nur bis Mitternacht, ein eigenes Limit (im Menü „⋯“) dauerhaft statt des Standards aus
          dem Plan (Admin → Pläne). Bei aufgebrauchtem KI-Budget drosselt die Kostenbremse.
        </p>
      </details>
      <div className="la-kachel la-p-tabelle">
        <table className="la-tab la-p-tab">
          <thead>
            <tr>
              <th>Person</th>
              <th>E-Mail</th>
              <th>Rolle</th>
              <th>Letzter Login</th>
              <th className="r">Aufrufe</th>
              <th className="r" title="KI-Fragen insgesamt">
                KI
              </th>
              <th>Tutor heute</th>
              <th>
                <span className="sr-only">Aktionen</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {nutzer.map((n) => {
              const name = n.name || n.username || "";
              const bonusHeute = n.bonusTag === heute ? (n.bonus ?? 0) : 0;
              return (
                <tr key={n.id} style={n.gesperrt ? { opacity: 0.6 } : undefined}>
                  <td className="la-name">
                    <b>{[n.vorname, n.nachname].filter(Boolean).join(" ") || <span className="leise">(kein Name)</span>}</b>
                    <span className="mono">
                      #{n.nummer} · {name}
                    </span>
                    {(n.gesperrt || n.tester) && (
                      <span className="reihe" style={{ gap: 6, marginTop: 6 }}>
                        {n.gesperrt && <span className="abz warn">gesperrt</span>}
                        {n.tester && <BetaAbzeichen titel="Tester: sieht neue Funktionen zuerst" />}
                      </span>
                    )}
                    {/* Etappe 4 (lib/eltern.ts): unter 14 – Stand der Eltern-Zustimmung */}
                    {n.rolle === "mitglied" && n.mind14 === false && (
                      <span className="la-unter-text" data-eltern-admin={n.id}>
                        unter 14 · Eltern:{" "}
                        {n.elternOkAm
                          ? `zugestimmt am ${datumKurz(n.elternOkAm)}`
                          : n.elternAngefragtAm
                            ? `ausstehend (Mail am ${datumKurz(n.elternAngefragtAm)})`
                            : "ausstehend (noch keine Mail)"}
                      </span>
                    )}
                  </td>
                  <td className="la-mail" data-titel="E-Mail">
                    {istPlatzhalterEmail(n.email) ? (
                      <span className="leise">– noch keine –</span>
                    ) : (
                      <span>
                        {n.email}
                        <br />
                        {n.emailBestaetigt ? <span className="abz live">bestätigt</span> : <span className="abz la-gold">unbestätigt</span>}
                      </span>
                    )}
                  </td>
                  <td className="la-rolle" data-titel="Rolle">
                    <span>
                      <RolleWaehlen userId={n.id} rolle={n.rolle} istIch={n.id === ich.id} />
                      {kurseVon.get(n.id)?.length ? (
                        <span className="la-unter-text" title="Kurse dieser Lehrkraft">
                          {kurseVon.get(n.id)!.join(", ")}
                        </span>
                      ) : klassenVon.get(n.id)?.length ? (
                        <span className="la-unter-text" title="Klassen">
                          Klasse {klassenVon.get(n.id)!.sort().join(", ")}
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="la-login" data-titel="Letzter Login">
                    <span>
                      {datumMitZeit(n.letzterLogin)}
                      <small>seit {datumKurz(n.registriert)}</small>
                    </span>
                  </td>
                  <td className="r m" data-titel="Aufrufe">
                    {n.aufrufe}
                  </td>
                  <td className="r m" data-titel="KI-Fragen">
                    {n.fragen}
                  </td>
                  <td data-titel="Tutor heute">
                    <TutorFreischalten userId={n.id} heute={n.heute} standardLimit={standardLimit} eigenesLimit={n.eigenesLimit ?? null} bonusHeute={bonusHeute} />
                  </td>
                  <td className="la-menue-zelle">
                    <NutzerAktionen
                      userId={n.id}
                      name={name}
                      gesperrt={Boolean(n.gesperrt)}
                      istIch={n.id === ich.id}
                      hatEmail={!istPlatzhalterEmail(n.email)}
                      istAdmin={n.rolle === "admin"}
                      bestaetigt={Boolean(n.emailBestaetigt)}
                      zweiFaktor={Boolean(n.zweiFaktor)}
                      passkeys={Number(n.passkeys)}
                      tester={n.tester}
                      protokoll={`/admin/protokoll?person=${encodeURIComponent(n.id)}`}
                    >
                      <TutorLimit userId={n.id} standardLimit={standardLimit} eigenesLimit={n.eigenesLimit ?? null} bonusHeute={bonusHeute} />
                    </NutzerAktionen>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {nutzer.length === 0 ? (
          <p className="la-p-fuss">Niemand gefunden.</p>
        ) : (
          <p className="la-p-fuss">
            {nutzer.length} von {zahlRolle("")} {zahlRolle("") === 1 ? "Person" : "Personen"}
          </p>
        )}
      </div>
    </section>
  );
}
