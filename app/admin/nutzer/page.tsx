import { desc, eq, sql } from "drizzle-orm";
import NutzerAktionen from "./NutzerAktionen";
import RolleWaehlen from "./RolleWaehlen";
import TutorFreischalten from "./TutorFreischalten";
import { db } from "@/lib/db";
import { seitenaufruf, tutorFrage, tutorFreischaltung, user } from "@/lib/db/schema";
import { tageslimitLesen } from "@/lib/einstellungen";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit, heuteInWien } from "@/lib/zeit";

export default async function NutzerSeite() {
  const ich = await adminPflicht();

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
  const standardLimit = await tageslimitLesen();

  const nutzer = await db
    .select({
      id: user.id,
      name: user.displayUsername,
      username: user.username,
      email: user.email,
      emailBestaetigt: user.emailVerified,
      rolle: user.role,
      gesperrt: user.banned,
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
    .orderBy(desc(user.lastLoginAt), user.username);

  return (
    <section className="panel">
      <h2>Nutzer ({nutzer.length})</h2>
      <p className="leise klein">
        Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt
        erhalten. Als „Lehrkraft“ kann jemand Klassen anlegen und Aufgabenblätter verwalten (unter „Unterricht“). „Passwort zurücksetzen“ erzeugt ein neues Passwort, das du der Person persönlich gibst. Unter „Tutor heute“
        schaltest du einzelnen Personen mehr KI-Fragen frei: „+10 heute“ gilt nur bis Mitternacht, „eigenes Limit“ dauerhaft
        statt des Klassen-Standards ({standardLimit} pro Tag, änderbar unter Einstellungen).
      </p>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>Benutzername</th>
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
                <td className="mono">
                  {n.name || n.username}
                  {n.gesperrt && <span className="abzeichen grau" style={{ marginLeft: 6 }}>gesperrt</span>}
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
                  <NutzerAktionen userId={n.id} name={n.name || n.username || ""} gesperrt={Boolean(n.gesperrt)} istIch={n.id === ich.id} hatEmail={!istPlatzhalterEmail(n.email)} istAdmin={n.rolle === "admin"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
