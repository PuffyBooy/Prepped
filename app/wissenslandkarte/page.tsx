import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import SchalterBeta from "@/components/SchalterBeta";
import { faecherLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { fachStil } from "@/lib/stile/faecher";
import { alleKantenLesen, leererStand, standLesen } from "@/lib/wissenslandkarte";
import { kantenZwischen, type Stufe } from "@/lib/wissenslandkarte-netz";
import { inhaltOptionen } from "@/lib/zugang";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

const STUFEN: Stufe[] = ["sitzt", "geuebt", "angeschaut", "neu"];

/** Wissenslandkarte: alle Fächer mit Themen, die man sehen darf (wie /faecher), je mit kleinem Fortschritt */
export default async function WissenslandkarteSeite() {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const faecher = (await faecherLesen(await inhaltOptionen(ich)))
    .map((f) => ({ ...f, themen: f.themen.filter((x) => !x.nachschlagen) }))
    .filter((f) => f.themen.length > 0);
  const ids = faecher.flatMap((f) => f.themen.map((x) => x.id));
  // eigener Stand nur für Schüler:innen und nicht beim „Ansehen als“ (lib/wissenslandkarte.ts)
  const mitStand = ich.rolle === "mitglied" && !ich.ansichtVon;
  const [stand, kanten] = await Promise.all([mitStand ? standLesen(ich.id, ids) : Promise.resolve(leererStand(ids)), alleKantenLesen()]);

  return (
    <main className="seite seite-breit">
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">
          <Link href="/uebungen">{t.kicker}</Link>
        </p>
        <h1>
          <span className="mark">{t.titel}</span> <SchalterBeta schalter="wissenslandkarte" />
        </h1>
        <p className="lead">{t.lead}</p>
      </header>
      {faecher.length === 0 ? (
        <LeerZustand ikon="faecher" text={t.leerFaecher} />
      ) : (
        <div className="faecher-raster karte-uebersicht">
          {faecher.map((f) => {
            const n = f.themen.length;
            const zahl = (s: Stufe) => f.themen.filter((x) => stand.get(x.id)?.stufe === s).length;
            const k = kantenZwischen(kanten, f.themen.map((x) => x.id)).length;
            return (
              <Link key={f.slug} href={`/wissenslandkarte/${f.slug}`} className="fach-karte fach-farbe" style={fachStil(f.slug)} data-fach={f.slug}>
                <span className="fach-karte-name">
                  <span className="fach-punkt" aria-hidden />
                  {f.name}
                </span>
                {mitStand && (
                  <span className="karte-mini" role="img" aria-label={t.sitzen(zahl("sitzt"), n)}>
                    {STUFEN.map((s) => {
                      const z = zahl(s);
                      return z ? <i key={s} className={`stufe-${s}`} style={{ flexGrow: z }} /> : null;
                    })}
                  </span>
                )}
                <span className="leise klein">
                  {mitStand ? t.sitzen(zahl("sitzt"), n) : t.themenZahl(n)} · {k ? t.kanten(k) : t.ohneKanten}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
