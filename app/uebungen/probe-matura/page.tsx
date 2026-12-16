import "../etappe14.css";
import "./probe-matura.css";
import type { Metadata } from "next";
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import PlusSperre from "@/components/PlusSperre";
import { funktionAn } from "@/lib/funktion-pflicht";
import { plusAnzeige } from "@/lib/plaene";
import { pmAufgaben, pmFaecher, pmKiSperre, pmListe, pmMax, pmMinuten, type PmErgebnisGanz } from "@/lib/probe-matura";
import { maturaFach, maturaReihenfolge } from "@/lib/matura";
import { schulformFuer } from "@/lib/schulform-server";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumKurzIn, noteText, zahl } from "../texte";
import StartFormular from "./StartFormular";
import { TEXTE } from "./texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ fach?: string }> };

/** Probe-Matura starten (Fach, Umfang, Bereich) und die bisherigen mit Note */
export default async function ProbeMaturaStart({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [plus, liste, sperre, trainingAn, schulform] = await Promise.all([plusAnzeige(ich), ich.ansichtVon ? Promise.resolve([]) : pmListe(ich.id), ich.demo || ich.ansichtVon ? Promise.resolve(null) : pmKiSperre(ich), funktionAn("matura"), schulformFuer(ich)]);
  const gesperrt = ich.demo ? t.demo : ich.ansichtVon ? t.ansicht : sperre ? meldung(sperre, sprache) : null;
  const q = await searchParams;
  const pz = (x: number) => (Number.isInteger(x) ? String(x) : zahl(x, sprache, 1));
  const faecher = maturaReihenfolge(pmFaecher().map((x) => ({ ...x, id: x.fach.id })), schulform).map(({ fach, b }) => ({
    id: fach.id,
    name: fach.name,
    kurz: fach.kurz,
    dauer: b.dauer,
    kurzMinuten: pmMinuten(b, "kurz"),
    aufgabenGanz: b.teile.reduce((s, x) => s + pmAufgaben(b, x, "ganz"), 0),
    aufgabenKurz: b.teile.reduce((s, x) => s + pmAufgaben(b, x, "kurz"), 0),
    teile: b.teile.map((x) => ({ id: x.id, name: x.name, punkte: x.punkte })),
    bereiche: fach.bereiche ?? [],
    niveaus: fach.niveaus ?? [],
    thema: fach.thema ? { label: fach.thema.label, platzhalter: fach.thema.platzhalter } : null,
    grenzen: [...b.grenzen],
    max: pmMax(b),
    offiziell: b.offiziell,
    quelle: b.quelle,
    stand: b.stand,
    regeln: b.regeln,
  }));

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          {t.h1}
          <span className="mark">{t.h1Mark}</span> <BetaAbzeichen />
        </h1>
        <p className="lead">{t.lead}</p>
        {trainingAn && (
          <Link href="/uebungen/matura" className="klein">
            {t.zumTraining}
          </Link>
        )}
      </header>

      {gesperrt ? (
        <p className="panel meldung fehler" data-test="pm-gesperrt">
          {gesperrt}
          <KiZustimmenLink text={gesperrt} />
        </p>
      ) : (
        <PlusSperre funktion="matura" erlaubt={plus.frei.matura} titel={plus.titel}>
          <StartFormular faecher={faecher} start={faecher.some((f) => f.id === q.fach) ? q.fach! : (faecher[0]?.id ?? "mathematik-ahs")} />
        </PlusSperre>
      )}

      {liste.length > 0 && (
        <section className="stapel" style={{ gap: 10 }}>
          <h2>{t.deine}</h2>
          <ul className="wunsch-liste" data-test="pm-liste">
            {liste.map((p) => {
              const m = (p.ergebnis as PmErgebnisGanz | null)?.matura;
              return (
                <li key={p.id} className="wunsch">
                  <div className="wunsch-kopf">
                    <span className="abzeichen grau">{maturaFach(p.maturaFach ?? "")?.name ?? p.maturaFach}</span>
                    <span className="leise klein mono">
                      {datumKurzIn(p.erstelltAm, sprache)} · {t.minuten(p.minuten)}
                    </span>
                    {p.status === "abgegeben" && p.note ? (
                      <span className="abzeichen" data-test="pm-liste-note">
                        {m ? t.notePunkte(p.note, pz(m.gesamt), pz(m.gesamtMax)) : `${p.note}`}
                      </span>
                    ) : p.setStatus === "fehler" ? (
                      <span className="abzeichen warn">{t.fehler}</span>
                    ) : p.setStatus !== "fertig" ? (
                      <span className="abzeichen grau">{t.baut}</span>
                    ) : (
                      <span className="abzeichen grau">{t.offen}</span>
                    )}
                  </div>
                  <Link href={`/uebungen/probe-matura/${p.id}`} className="wunsch-text" style={{ fontWeight: 700 }} title={p.note ? noteText(p.note, sprache) : undefined}>
                    {p.titel}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
