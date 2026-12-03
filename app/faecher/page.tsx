import { stufeName } from "@/lib/stufen";
import type { Metadata } from "next";
import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import LeerZustand from "@/components/LeerZustand";
import { fachStil } from "@/lib/stile/faecher";
import { kurseDesSchuelers } from "@/lib/kurse";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen, zugangLesen } from "@/lib/zugang";

export const metadata: Metadata = { title: "Fächer" };

/** Alle Fächer mit dem Stoff, den man sehen darf – allgemeiner Stoff der eigenen Stufe, dazu der Stoff der eigenen Kurse. */
export default async function FaecherSeite() {
  const ich = await nutzerPflicht();
  const [optionen, zugang] = await Promise.all([inhaltOptionen(ich), zugangLesen(ich)]);
  const [faecher, kurse] = await Promise.all([faecherLesen(optionen), ich.rolle === "mitglied" ? kurseDesSchuelers(ich.id) : Promise.resolve([])]);
  const mitThemen = faecher.filter((f) => f.themen.some((t) => !t.nachschlagen));

  return (
    <main className="seite seite-breit">
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">Lernen</p>
        <h1>
          <span className="mark">Fächer</span>
        </h1>
        <p className="lead">
          {zugang.stufe ? `Dein Stoff der ${stufeName(zugang.stufe)} – und alles davor zum Wiederholen.` : "Aller Stoff, den es gibt."}
        </p>
      </header>
      {mitThemen.length === 0 ? (
        <LeerZustand ikon="faecher" text="Hier gibt es noch keinen Stoff." knopf={{ href: "/kurse", text: "Code einlösen" }} />
      ) : (
        <div className="faecher-raster">
          {mitThemen.map((f) => {
            const themen = f.themen.filter((t) => !t.nachschlagen);
            const imUnterricht = themen.filter((t) => zugang.imUnterricht.has(t.id)).length;
            const kurs = kurse.find((k) => k.fach === f.slug);
            return (
              <Link key={f.slug} href={`/${f.slug}`} className="fach-karte fach-farbe" style={fachStil(f.slug)}>
                <span className="fach-karte-name">
                  <span className="fach-punkt" aria-hidden />
                  {f.name}
                </span>
                <span className="leise klein">
                  {themen.length} {themen.length === 1 ? "Thema" : "Themen"}
                  {kurs && <> · {kurs.lehrkraefte.map((l) => l.name).join(", ") || kurs.anzeige}</>}
                </span>
                {imUnterricht > 0 && <span className="abz neu">{imUnterricht} im Unterricht</span>}
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
