import Link from "next/link";
import { isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { kurs } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { stufeName } from "@/lib/stufen";
import { adminPflicht } from "@/lib/session";
import { fachStil } from "@/lib/stile/faecher";

export const metadata = { title: "Fächer" };

/** Admin → Fächer: alle Fächer als Karten. Ein Klick öffnet Stoff, Kurse und Prüfungen des Fachs. */
export default async function FaecherSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [faecher, infos, kurse] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    themaInfosLesen(),
    db.select({ fach: kurs.fach }).from(kurs).where(isNull(kurs.demoWelt)),
  ]);
  return (
    <div className="stapel" style={{ gap: 16 }}>
      <div className="reihe">
        <Link href="/admin/faecher?neu=fach" className="knopf">
          + Fach
        </Link>
        <Link href="/admin/hochladen" className="knopf geist">
          Stoff hochladen
        </Link>
      </div>
      {faecher.length === 0 ? (
        <p className="panel leise">Noch kein Fach. Leg eines an oder lade gleich Stoff hoch.</p>
      ) : (
        <div className="faecher-raster">
          {faecher.map((f) => {
            const themen = f.themen.filter((t) => !t.nachschlagen);
            const stufen = [...new Set(themen.map((t) => infos.get(t.id)?.stufe).filter((s): s is number => typeof s === "number"))].sort((a, b) => a - b);
            const vonLehrkraeften = themen.filter((t) => infos.get(t.id)?.besitzerId).length;
            const anzahlKurse = kurse.filter((k) => k.fach === f.slug).length;
            return (
              <Link key={f.slug} href={`/admin/faecher/${f.slug}`} className="fach-karte">
                <span className="fach-karte-name" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span className="la-fachpunkt fach-farbe" style={fachStil(f.slug)} aria-hidden />
                  {f.name}
                </span>
                <span className="leise klein">
                  {themen.length} {themen.length === 1 ? "Thema" : "Themen"}
                  {vonLehrkraeften > 0 && ` (${vonLehrkraeften} von Lehrkräften)`} · {anzahlKurse} {anzahlKurse === 1 ? "Kurs" : "Kurse"}
                </span>
                {stufen.length > 0 && <span className="leise klein">{stufen.length === 1 ? stufeName(stufen[0]) : `${stufen[0]}. bis ${stufeName(stufen[stufen.length - 1])}`}</span>}
                {themen.length === 0 && <span className="abz leise">noch leer</span>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
