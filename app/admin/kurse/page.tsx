import Link from "next/link";
import { fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { adminPflicht } from "@/lib/session";

export const metadata = { title: "Kurse" };

/** Admin → Kurse: alle Kurse, nach Fach. Ein Kurs = Fach + Klasse(n) + Lehrkraft. */
export default async function KurseSeite() {
  const ich = await adminPflicht();
  const namen = await fachNamen();
  const kurse = await kurseDerLehrkraft(ich, namen);
  const faecher = [...new Set(kurse.map((k) => k.fach))].sort((a, b) => (namen.get(a) ?? a).localeCompare(namen.get(b) ?? b, "de"));
  return (
    <div className="stapel" style={{ gap: 16 }}>
      <div className="reihe">
        <Link href="/admin/kurse?neu=kurs" className="knopf">
          + Kurs
        </Link>
      </div>
      <p className="leise">Ein Kurs ist ein Fach in einer Klasse mit Lehrkraft – mit Stoff „im Unterricht“, Hausübungen und Prüfungen. Ohne Kurs sehen Klassen trotzdem den Stoff ihrer Stufe.</p>
      {kurse.length === 0 && <p className="panel leise">Noch keine Kurse.</p>}
      {faecher.map((f) => (
        <section key={f} className="panel stapel" style={{ gap: 0 }}>
          <div className="reihe" style={{ justifyContent: "space-between", marginBottom: 6 }}>
            <h2>
              <Link href={`/admin/faecher/${f}`}>{namen.get(f) ?? f}</Link>
            </h2>
            <Link href={`/admin/kurse?neu=kurs&fach=${f}`} className="knopf geist klein">
              + Kurs in {namen.get(f) ?? f}
            </Link>
          </div>
          {kurse
            .filter((k) => k.fach === f)
            .map((k) => (
              <Link key={k.id} href={`/admin/kurse/${k.id}`} className="fach-zeile" style={{ textDecoration: "none" }}>
                <span className="fach-zeile-titel">
                  <b>{k.anzeige}</b>
                  <span className="leise klein">
                    {k.lehrkraefte.map((l) => l.name).join(", ") || "ohne Lehrkraft"} · {k.themen.length} Themen dran
                  </span>
                </span>
                <span className="knopf geist klein">Öffnen</span>
              </Link>
            ))}
        </section>
      ))}
    </div>
  );
}
