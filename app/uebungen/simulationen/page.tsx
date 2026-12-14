import "../etappe14.css";
import "@/components/bloecke/simulation.css";
import type { Metadata } from "next";
import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import { SimulationNachId } from "@/components/bloecke/Simulation";
import { SIM_TEXTE } from "@/components/bloecke/simulation-texte";
import { SIM_FACH_NAME, SIM_FAECHER, SIM_MODELLE, simModell, type SimFach } from "@/lib/simulationen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: SIM_TEXTE[await spracheAktuell()].galerie.titel };
}

type Props = { searchParams: Promise<{ fach?: string; modell?: string }> };

/**
 * Schalter simulationen: Galerie aller Modelle aus lib/simulationen.ts zum freien Ausprobieren, nach Fach filterbar;
 * ?modell=wurf zeigt ein Modell groß (mit seiner Beispiel-Frage). Ohne KI – darum auch unter 14 nutzbar.
 */
export default async function SimulationenSeite({ searchParams }: Props) {
  await nutzerPflicht();
  const t = SIM_TEXTE[await spracheAktuell()].galerie;
  const q = await searchParams;
  const fach = (SIM_FAECHER as readonly string[]).includes(q.fach ?? "") ? (q.fach as SimFach) : null;
  const modell = q.modell ? simModell(q.modell) : null;
  const liste = SIM_MODELLE.filter((m) => !fach || m.fach === fach);

  return (
    <main className="seite" style={{ maxWidth: modell ? 1040 : 920 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.kicker}</Link> <span aria-hidden>/</span>{" "}
          {modell ? <Link href={`/uebungen/simulationen${fach ? `?fach=${fach}` : ""}`}>{t.titel}</Link> : t.titel}
        </p>
        <h1>
          {t.h1}
          <span className="mark">{t.h1Mark}</span> <SchalterBeta schalter="simulationen" />
        </h1>
        {!modell && <p className="lead">{t.lead}</p>}
      </header>

      {modell ? (
        <>
          <SimulationNachId id={modell.id} />
          <p>
            <Link href={`/uebungen/simulationen${fach ? `?fach=${fach}` : ""}`} className="knopf geist klein">
              ← {t.zurueck}
            </Link>
          </p>
        </>
      ) : (
        <>
          <nav className="reihe" style={{ gap: 8 }} aria-label={t.filter}>
            <Link href="/uebungen/simulationen" className={`chip-link${!fach ? " an" : ""}`} aria-current={!fach ? "page" : undefined}>
              {t.alle}
            </Link>
            {SIM_FAECHER.map((f) => (
              <Link key={f} href={`/uebungen/simulationen?fach=${f}`} className={`chip-link${fach === f ? " an" : ""}`} aria-current={fach === f ? "page" : undefined}>
                {SIM_FACH_NAME[f]}
              </Link>
            ))}
          </nav>
          <ul className="sim-galerie" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {liste.map((m) => (
              <li key={m.id} style={{ display: "grid" }}>
                <Link href={`/uebungen/simulationen?${fach ? `fach=${fach}&` : ""}modell=${m.id}`} className="sim-karte" data-modell={m.id}>
                  <span className="sim-art">{SIM_FACH_NAME[m.fach]}</span>
                  <b>{m.name}</b>
                  <span>{m.kurz}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
