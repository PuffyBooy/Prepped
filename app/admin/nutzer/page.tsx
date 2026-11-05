import { desc, sql } from "drizzle-orm";
import NutzerAktionen from "./NutzerAktionen";
import { db } from "@/lib/db";
import { seitenaufruf, tutorFrage, user } from "@/lib/db/schema";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit } from "@/lib/zeit";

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

  const nutzer = await db
    .select({
      id: user.id,
      name: user.displayUsername,
      username: user.username,
      rolle: user.role,
      gesperrt: user.banned,
      registriert: user.createdAt,
      letzterLogin: user.lastLoginAt,
      aufrufe: sql<number>`coalesce(${aufrufe.anzahl}, 0)`,
      fragen: sql<number>`coalesce(${fragen.anzahl}, 0)`,
    })
    .from(user)
    .leftJoin(aufrufe, sql`${aufrufe.userId} = ${user.id}`)
    .leftJoin(fragen, sql`${fragen.userId} = ${user.id}`)
    .orderBy(desc(user.lastLoginAt), user.username);

  return (
    <section className="panel">
      <h2>Nutzer ({nutzer.length})</h2>
      <p className="leise klein">
        Sperren meldet sofort ab und verhindert neue Logins. Löschen entfernt den Account; die Statistik pro Thema bleibt
        erhalten. „Passwort zurücksetzen“ erzeugt ein neues Passwort, das du der Person persönlich gibst.
      </p>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>Benutzername</th>
              <th>Rolle</th>
              <th>Registriert</th>
              <th>Letzter Login</th>
              <th className="zahl">Aufrufe</th>
              <th className="zahl">KI-Fragen</th>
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
                <td>{n.rolle}</td>
                <td className="klein">{datumKurz(n.registriert)}</td>
                <td className="klein">{datumMitZeit(n.letzterLogin)}</td>
                <td className="zahl">{n.aufrufe}</td>
                <td className="zahl">{n.fragen}</td>
                <td>
                  <NutzerAktionen userId={n.id} name={n.name || n.username || ""} gesperrt={Boolean(n.gesperrt)} istIch={n.id === ich.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
