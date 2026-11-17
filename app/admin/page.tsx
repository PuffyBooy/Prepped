import Link from "next/link";
import { isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, kurs, user } from "@/lib/db/schema";
import { ADMIN_MENUE } from "@/lib/admin-menue";
import { statusLesen } from "@/lib/system";
import ZuTun from "./ZuTun";

/** Admin-Start: was zu tun ist, dann die vier Bereiche mit einer Zeile Stand. */
export default async function AdminStart() {
  const n = sql<number>`count(*)::int`;
  const [[nutzer], [klassen], [kurse], system] = await Promise.all([
    db.select({ n }).from(user).where(isNull(user.demoWelt)),
    db.select({ n }).from(klasse).where(isNull(klasse.demoWelt)),
    db.select({ n }).from(kurs).where(isNull(kurs.demoWelt)),
    statusLesen(),
  ]);
  const probleme = system.kacheln.filter((k) => k.ampel === "fehler").map((k) => k.name);
  const stand: Record<string, string> = {
    Überblick: "Wer da war, was passiert ist, Anfragen von Schulen.",
    Stoff: "Hochladen, Fächer und Stufen, Vorschläge von Lehrkräften.",
    Schule: `${nutzer.n} Nutzer · ${klassen.n} Klassen · ${kurse.n} Kurse`,
    System: probleme.length ? `Problem: ${probleme.join(", ")}` : "Alles läuft.",
  };

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <ZuTun />
      <div className="admin-gruppen-raster">
        {ADMIN_MENUE.map((g) => (
          <section key={g.name} className={`panel admin-gruppe-karte${g.name === "System" && probleme.length ? " problem" : ""}`}>
            <p className="admin-gruppe-name">{g.name}</p>
            <p className="leise klein">{stand[g.name]}</p>
            <ul>
              {g.seiten
                .filter((s) => s.href !== "/admin")
                .map((s) => (
                  <li key={s.href}>
                    <Link href={s.href}>{s.name}</Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
