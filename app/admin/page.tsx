import Link from "next/link";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, kurs, user } from "@/lib/db/schema";
import { adminUebersichtLesen } from "@/lib/admin-uebersicht";
import { faecherLesen } from "@/lib/inhalte";
import { dollar } from "@/lib/ki-bau";
import ZuTun from "./ZuTun";
import { adminPflicht } from "@/lib/session";

const zahl = (n: number) => n.toLocaleString("de-AT");

type Kachel = { id: string; zahl: string; text: string; unter?: React.ReactNode; href: string; wichtig?: boolean };

/**
 * Admin-Übersicht (Etappe 3c: Admin-Zentrale für große Mengen): oben das Wichtigste auf einen Blick – aktive Schüler,
 * KI-Kosten mit Kostenbremse, neue Schulen und Anfragen, offene Freigaben, Feedback, Meldungen (Etappe 4), Probleme im Protokoll –, jede
 * Kachel ein Link zur passenden Liste. Darunter „Zu tun“ und klein der Bestand (Fächer, Klassen, Kurse, Personen) mit „+ neu“.
 * Alle Zahlen kommen als count/sum aus der Datenbank (lib/admin-uebersicht.ts).
 */
export default async function AdminStart() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const n = sql<number>`count(*)::int`;
  const [u, faecher, [klassen], [kurse], [personen], [ohneStufe]] = await Promise.all([
    adminUebersichtLesen(),
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    db.select({ n }).from(klasse).where(and(isNull(klasse.demoWelt), eq(klasse.art, "klasse"))),
    db.select({ n }).from(kurs).where(isNull(kurs.demoWelt)),
    db.select({ n }).from(user).where(isNull(user.demoWelt)),
    db.select({ n }).from(klasse).where(sql`${klasse.demoWelt} is null and ${klasse.stufe} is null and ${klasse.art} = 'klasse'`),
  ]);

  const bremse = !u.bremseAn
    ? "Bremse aus"
    : u.kiBudget > 0
      ? `${u.kiProzent} % von ${dollar(u.kiBudget)}${u.gedrosselt ? " – gedrosselt!" : ""}`
      : "kein Gesamtbudget";
  const oben: Kachel[] = [
    { id: "aktiv", zahl: zahl(u.aktivHeute), text: "Schüler heute aktiv", unter: `${zahl(u.aktiv7Tage)} in 7 Tagen`, href: "/admin/nutzer" },
    {
      id: "ki",
      zahl: dollar(u.kiHeute),
      text: "KI-Kosten heute",
      unter: (
        <>
          Monat {dollar(u.kiMonat)} · {bremse}
          {u.schulenGedrosselt > 0 && ` · ${u.schulenGedrosselt} ${u.schulenGedrosselt === 1 ? "Schule" : "Schulen"} gedrosselt`}
        </>
      ),
      href: "/admin/nutzung#kostenbremse",
      wichtig: u.gedrosselt || u.schulenGedrosselt > 0,
    },
    { id: "schulen", zahl: zahl(u.neueSchulen), text: u.neueSchulen === 1 ? "neue Schule (7 Tage)" : "neue Schulen (7 Tage)", href: "/admin/schulen" },
    { id: "anfragen", zahl: zahl(u.anfragen), text: u.anfragen === 1 ? "offene Schul-Anfrage" : "offene Schul-Anfragen", href: "/admin/anfragen", wichtig: u.anfragen > 0 },
    { id: "vorschlaege", zahl: zahl(u.vorschlaege), text: u.vorschlaege === 1 ? "offener Vorschlag" : "offene Vorschläge", href: "/admin/vorschlaege", wichtig: u.vorschlaege > 0 },
    { id: "mitschriften", zahl: zahl(u.mitschriften), text: u.mitschriften === 1 ? "neue Mitschrift" : "neue Mitschriften", href: "/admin/mitschriften", wichtig: u.mitschriften > 0 },
    { id: "wuensche", zahl: zahl(u.wuensche), text: u.wuensche === 1 ? "offener Wunsch" : "offene Wünsche", href: "/admin/wuensche" },
    { id: "feedback", zahl: zahl(u.feedback), text: "neues Feedback", href: "/admin/feedback", wichtig: u.feedback > 0 },
    { id: "meldungen", zahl: zahl(u.meldungen), text: u.meldungen === 1 ? "offene Meldung" : "offene Meldungen", href: "/admin/meldungen", wichtig: u.meldungen > 0 },
    { id: "probleme", zahl: zahl(u.probleme), text: u.probleme === 1 ? "Problem im Protokoll (7 Tage)" : "Probleme im Protokoll (7 Tage)", href: "/admin/protokoll?stufe=fehler", wichtig: u.probleme > 0 },
  ];
  const bestand = [
    { zahl: faecher.length, text: "Fächer", href: "/admin/faecher", neu: "/admin/faecher?neu=fach" },
    { zahl: klassen.n, text: "Klassen", href: "/admin/klassen", neu: "/admin/klassen?neu=klasse" },
    { zahl: kurse.n, text: "Kurse", href: "/admin/kurse", neu: "/admin/kurse?neu=kurs" },
    { zahl: personen.n, text: "Personen", href: "/admin/nutzer", neu: "/admin/einladungen" },
  ];

  return (
    <div className="stapel" style={{ gap: 22 }}>
      <div className="admin-kacheln uebersicht-kacheln" id="uebersicht-heute" aria-label="Auf einen Blick">
        {oben.map((k) => (
          <div key={k.id} className={`admin-kachel${k.wichtig ? " wichtig" : ""}`} data-kachel={k.id}>
            <Link href={k.href} className="admin-kachel-haupt">
              <b>{k.zahl}</b>
              <span>{k.text}</span>
              {k.unter && <small className="admin-kachel-unter">{k.unter}</small>}
            </Link>
          </div>
        ))}
      </div>
      {ohneStufe.n > 0 && (
        <Link href="/admin/klassen" className="meldung fehler klein zu-tun-hinweis">
          ! {ohneStufe.n === 1 ? "Eine Klasse hat" : `${ohneStufe.n} Klassen haben`} keine Stufe – die Schüler sehen dann keinen Stoff ihrer Klasse →
        </Link>
      )}
      <ZuTun />
      <section className="stapel" style={{ gap: 8 }} aria-labelledby="bestand-titel">
        <h2 id="bestand-titel" className="klein leise">
          Bestand
        </h2>
        <div className="admin-kacheln admin-kacheln-klein" id="uebersicht-bestand">
          {bestand.map((k) => (
            <div key={k.text} className="admin-kachel">
              <Link href={k.href} className="admin-kachel-haupt">
                <b>{zahl(k.zahl)}</b>
                <span>{k.text}</span>
              </Link>
              <Link href={k.neu} className="admin-kachel-neu" aria-label={`${k.text}: neu anlegen`}>
                + neu
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
