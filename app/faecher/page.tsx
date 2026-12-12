import type { Metadata } from "next";
import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import LeerZustand from "@/components/LeerZustand";
import { fachStil } from "@/lib/stile/faecher";
import { kurseDesSchuelers } from "@/lib/kurse";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen, zugangLesen } from "@/lib/zugang";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Alle Fächer mit dem Stoff, den man sehen darf – allgemeiner Stoff der eigenen Stufe, dazu der Stoff der eigenen Kurse. */
export default async function FaecherSeite() {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [optionen, zugang] = await Promise.all([inhaltOptionen(ich), zugangLesen(ich)]);
  const [faecher, kurse] = await Promise.all([faecherLesen(optionen), ich.rolle === "mitglied" ? kurseDesSchuelers(ich.id) : Promise.resolve([])]);
  const mitThemen = faecher.filter((f) => f.themen.some((t) => !t.nachschlagen));

  return (
    <main className="seite seite-breit">
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">{t.kicker}</p>
        <h1>
          <span className="mark">{t.titel}</span>
        </h1>
        <p className="lead">
          {zugang.stufe ? t.stoffDer(zugang.stufe) : t.allerStoff}
        </p>
      </header>
      {mitThemen.length === 0 ? (
        <LeerZustand ikon="faecher" text={t.leer} knopf={{ href: "/kurse", text: t.codeEinloesen }} />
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
                  {t.themen(themen.length)}
                  {kurs && <> · {kurs.lehrkraefte.map((l) => l.name).join(", ") || kurs.anzeige}</>}
                </span>
                {imUnterricht > 0 && <span className="abz neu">{t.imUnterricht(imUnterricht)}</span>}
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
