import type { Metadata } from "next";
import Link from "next/link";
import { isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { kurs } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { adminPflicht } from "@/lib/session";
import { fachStil } from "@/lib/stile/faecher";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/** Admin → Fächer: alle Fächer als Karten. Ein Klick öffnet Stoff, Kurse und Prüfungen des Fachs. */
export default async function FaecherSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const tx = TEXTE[await spracheAktuell()];
  const [faecher, infos, kurse] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true, auchLeere: true }),
    themaInfosLesen(),
    db.select({ fach: kurs.fach }).from(kurs).where(isNull(kurs.demoWelt)),
  ]);
  return (
    <div className="stapel" style={{ gap: 16 }}>
      <div className="reihe">
        <Link href="/admin/faecher?neu=fach" className="knopf">
          {tx.plusFach}
        </Link>
        <Link href="/admin/hochladen" className="knopf geist">
          {tx.stoffHochladen}
        </Link>
      </div>
      {faecher.length === 0 ? (
        <p className="panel leise">{tx.keinFach}</p>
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
                  {tx.themen(themen.length)}
                  {vonLehrkraeften > 0 && tx.vonLehrkraeftenZahl(vonLehrkraeften)} · {tx.kurse(anzahlKurse)}
                </span>
                {stufen.length > 0 && <span className="leise klein">{stufen.length === 1 ? tx.stufe(stufen[0]) : tx.stufenBereich(stufen[0], stufen[stufen.length - 1])}</span>}
                {themen.length === 0 && <span className="abz leise">{tx.nochLeer}</span>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
