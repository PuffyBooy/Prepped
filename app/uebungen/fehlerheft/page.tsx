import "../etappe14.css";
import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import Md from "@/components/bloecke/Md";
import { nutzerPflicht } from "@/lib/session";
import { fehlerheftLesen, typischeFehler } from "@/lib/uebungen";
import { FEHLERARTEN, istFehlerart } from "@/lib/fehlerarten";
import { fachNamen } from "@/lib/inhalte";
import { datumMitZeit } from "@/lib/zeit";
import { FehlerLoeschen, FehlerSetKnopf, FehlerUeben } from "./FehlerTeile";
import WarumFalsch from "@/components/mitdenken/WarumFalsch";
import { PlusHinweis } from "@/components/PlusSperre";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";

export const metadata: Metadata = { title: "Fehlerheft" };

type Props = { searchParams: Promise<{ fach?: string }> };

/** Alles, was man bei Übungen falsch hatte – zum gezielten Wiederholen. Etappe 14: für alle Fächer, mit Fach-Filter. */
export default async function FehlerheftSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text="Das Fehlerheft ist privat – auch beim „Als Nutzer ansehen“ nicht sichtbar." />
      </main>
    );
  }
  const [alleOffen, erledigt, typisch, namen, plus] = await Promise.all([fehlerheftLesen(ich.id), fehlerheftLesen(ich.id, true), typischeFehler(ich.id), fachNamen(), plusAnzeige(ich)]);
  // Etappe 14: Fach je Eintrag (eigene Spalte, sonst aus dem Thema) – auch Matura und Probeschularbeit haben eins
  const fachVon = (f: { fach: string | null; themaId: string | null }) => f.fach || (f.themaId ?? "").split("/")[0] || "";
  const zaehler = new Map<string, number>();
  for (const f of alleOffen) zaehler.set(fachVon(f), (zaehler.get(fachVon(f)) ?? 0) + 1);
  const gewaehlt = (await searchParams).fach ?? "";
  const filter = zaehler.has(gewaehlt) ? gewaehlt : "";
  const offen = filter ? alleOffen.filter((f) => fachVon(f) === filter) : alleOffen;
  const fachName = (slug: string) => (slug ? (namen.get(slug) ?? slug) : "Ohne Fach");
  // Etappe 3: gezielt üben (eigene Übungen mit KI) und Probe-Schularbeit (Probetest) sind Plus
  const abzeichen = (f: "ki_uebungen" | "probetest") => (plus.plus[f] ? plus.titel : null);
  // Fächer mit offenen Fehlern (für die Probe-Schularbeit)
  const faecher = [...new Set(offen.map(fachVon).filter(Boolean))].map((slug) => ({ slug, name: fachName(slug) }));
  const gruppen = new Map<string, typeof offen>();
  for (const f of offen) gruppen.set(f.titel || "Sonstiges", [...(gruppen.get(f.titel || "Sonstiges") ?? []), f]);
  const ueben = offen.filter((f) => f.block).slice(0, 40);

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">Üben</Link> <span aria-hidden>/</span> Fehlerheft
        </p>
        <h1>
          <span className="mark">Fehlerheft</span>
        </h1>
        <p className="lead">Hier landet alles, was du bei Übungen falsch hattest. Übe es nochmal – was du dann richtig hast, ist erledigt.</p>
      </header>

      {offen.length === 0 ? (
        <LeerZustand ikon="haken" text="Nichts offen – falsche Antworten aus Übungen landen automatisch hier." knopf={{ href: "/uebungen/neu", text: "Übungsset bauen" }} />
      ) : (
        <>
          {zaehler.size > 1 && (
            <nav className="reihe fehler-faecher" aria-label="Nach Fach filtern" style={{ gap: 8 }}>
              <Link href="/uebungen/fehlerheft" className={`chip-link${filter ? "" : " an"}`} aria-current={filter ? undefined : "page"}>
                Alle Fächer · {alleOffen.length}
              </Link>
              {[...zaehler.entries()]
                .sort((a, b) => fachName(a[0]).localeCompare(fachName(b[0]), "de"))
                .map(([slug, n]) => (
                  <Link key={slug || "ohne"} href={`/uebungen/fehlerheft?fach=${encodeURIComponent(slug)}`} className={`chip-link${filter === slug ? " an" : ""}`} aria-current={filter === slug ? "page" : undefined} data-fach={slug}>
                    {fachName(slug)} · {n}
                  </Link>
                ))}
            </nav>
          )}
          <FehlerUeben eintraege={ueben.map((f) => ({ id: f.id, block: f.block!, titel: f.titel }))} fach={filter ? fachName(filter) : null} />
          {typisch.length > 0 && (
            <section className="panel fehler-typisch" id="typisch">
              <h2 style={{ fontSize: 20 }}>Deine typischen Fehler</h2>
              <p className="leise klein" style={{ margin: 0 }}>
                Aus den letzten 60 Tagen. Prepped erkennt sie an deinen Antworten (z. B. nur das Vorzeichen falsch, nur der Akzent fehlt).
              </p>
              <ul className="fehler-typisch-liste">
                {typisch.slice(0, 3).map((t) => (
                  <li key={t.art}>
                    <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
                      <b>{FEHLERARTEN[t.art].name}</b>
                      <span className="abzeichen warn">
                        {t.gesamt}×{t.offen ? ` · ${t.offen} offen` : ""}
                      </span>
                    </div>
                    <span className="klein">💡 {FEHLERARTEN[t.art].tipp}</span>
                    {t.offen > 0 &&
                      (plus.frei.ki_uebungen ? (
                        <FehlerSetKnopf art={t.art} text={`Gezielt üben: ${FEHLERARTEN[t.art].name}`} plus={abzeichen("ki_uebungen")} />
                      ) : (
                        <PlusHinweis funktion="ki_uebungen" titel={plus.titel} text={`Gezielt üben: ${FEHLERARTEN[t.art].name}`} />
                      ))}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {faecher.length > 0 && (
            <PlusSperre funktion="probetest" erlaubt={plus.frei.probetest} titel={plus.titel}>
              <section className="panel stapel" id="probe">
                <h2 style={{ fontSize: 20 }}>Probe-Schularbeit aus deinen Fehlern</h2>
                <p className="leise klein" style={{ margin: 0 }}>
                  Die KI baut eine Schularbeit mit neuen Aufgaben, die genau deine Fehler trainieren. Am besten im Prüfungsmodus mit Uhr machen.
                </p>
                <FehlerSetKnopf art={null} faecher={faecher} text="Probe-Schularbeit bauen" plus={abzeichen("probetest")} />
              </section>
            </PlusSperre>
          )}
          {[...gruppen.entries()].map(([titel, liste]) => (
            <section key={titel} className="stapel" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 20 }}>{titel}</h2>
              <ul className="wunsch-liste">
                {liste.map((f) => (
                  <li key={f.id} className="wunsch fehler-eintrag">
                    <div className="wunsch-kopf">
                      <span className="leise klein mono">{datumMitZeit(f.aktualisiertAm)}</span>
                      {f.wieOft > 1 && <span className="abzeichen warn">{f.wieOft}× falsch</span>}
                      {f.fehlerart && istFehlerart(f.fehlerart) && <span className="abzeichen grau">{FEHLERARTEN[f.fehlerart].name}</span>}
                      {f.tipps > 0 && <span className="abzeichen gold">💡 {f.tipps} Tipp{f.tipps === 1 ? "" : "s"}</span>}
                    </div>
                    <Md text={f.frage} />
                    <div className="fehler-vergleich klein">
                      <span>
                        Deine Antwort: <b className="fehler-falsch">{f.deine || "–"}</b>
                      </span>
                      <span>
                        Richtig: <b className="fehler-richtig">{f.loesung || "–"}</b>
                      </span>
                    </div>
                    {f.deine && f.loesung && !["aufgaben", "erklaeren"].includes(f.block?.typ ?? "") && <WarumFalsch frage={f.frage} deine={f.deine} richtig={f.loesung} />}
                    <FehlerLoeschen id={f.id} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {erledigt.length > 0 && (
        <details className="panel">
          <summary>Erledigt ({erledigt.length})</summary>
          <ul className="klein" style={{ paddingLeft: 18 }}>
            {erledigt.map((f) => (
              <li key={f.id}>
                {f.titel ? `${f.titel}: ` : ""}
                {f.frage.slice(0, 140)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {(await hinweisOffen(ich, "fehlerheft")) && <SeitenTour id="fehlerheft" />}
    </main>
  );
}
