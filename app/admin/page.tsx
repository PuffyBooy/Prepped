import Link from "next/link";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, kurs, user } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import ZuTun from "./ZuTun";
import { adminPflicht } from "@/lib/session";

/** Admin-Übersicht: die Zahlen der Schule (zum Anklicken), was zu tun ist, und schnell etwas anlegen. */
export default async function AdminStart() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const n = sql<number>`count(*)::int`;
  const [faecher, [klassen], [kurse], [personen], [ohneStufe]] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    db.select({ n }).from(klasse).where(and(isNull(klasse.demoWelt), eq(klasse.art, "klasse"))),
    db.select({ n }).from(kurs).where(isNull(kurs.demoWelt)),
    db.select({ n }).from(user).where(isNull(user.demoWelt)),
    db.select({ n }).from(klasse).where(sql`${klasse.demoWelt} is null and ${klasse.stufe} is null and ${klasse.art} = 'klasse'`),
  ]);
  const kacheln = [
    { zahl: faecher.length, text: "Fächer", href: "/admin/faecher", neu: "/admin/faecher?neu=fach" },
    { zahl: klassen.n, text: "Klassen", href: "/admin/klassen", neu: "/admin/klassen?neu=klasse" },
    { zahl: kurse.n, text: "Kurse", href: "/admin/kurse", neu: "/admin/kurse?neu=kurs" },
    { zahl: personen.n, text: "Personen", href: "/admin/nutzer", neu: "/admin/einladungen" },
  ];

  return (
    <div className="stapel" style={{ gap: 22 }}>
      <div className="admin-kacheln">
        {kacheln.map((k) => (
          <div key={k.text} className="admin-kachel">
            <Link href={k.href} className="admin-kachel-haupt">
              <b>{k.zahl}</b>
              <span>{k.text}</span>
            </Link>
            <Link href={k.neu} className="admin-kachel-neu" aria-label={`${k.text}: neu anlegen`}>
              + neu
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
    </div>
  );
}
