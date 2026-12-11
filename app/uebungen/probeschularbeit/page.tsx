import "../etappe14.css";
import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import PlusSperre from "@/components/PlusSperre";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { notenrechner } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { schluesselOderStandard, schluesselPruefen, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";
import { plusAnzeige } from "@/lib/plaene";
import { DAUERN, probenLesen, pruefungsSchluessel } from "@/lib/probeschularbeit";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import StartFormular from "./StartFormular";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumKurzIn, noteText } from "../texte";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ fach?: string; pruefung?: string }> };

/** Etappe 14: Probeschularbeit starten (Fach + Themen oder eine Prüfung, Dauer, Notenschlüssel) und die bisherigen. */
export default async function ProbeStartSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumKurz = (d: Date | string) => datumKurzIn(d, sprache);
  const optionen = await inhaltOptionen(ich);
  const [faecher, pruefungen, budget, plus, proben, eigene] = await Promise.all([
    faecherLesen(optionen),
    pruefungenLesen(optionen),
    budgetStand(ich),
    plusAnzeige(ich),
    ich.ansichtVon ? Promise.resolve([]) : probenLesen(ich.id),
    db.select({ fach: notenrechner.fach, s: notenrechner.schluessel }).from(notenrechner).where(and(eq(notenrechner.userId, ich.id))),
  ]);
  const q = await searchParams;
  const heute = heuteInWien();
  const kommend = aufteilen(pruefungen).kommend.filter((p) => p.datum >= heute && p.themen.length > 0 && faecher.some((f) => f.slug === p.fach));
  const lehrkraft = await pruefungsSchluessel(kommend.map((p) => p.dbId).filter((x): x is number => x !== null));
  const eigeneSchluessel = Object.fromEntries(eigene.map((z) => [z.fach, schluesselPruefen(z.s)]).filter(([, s]) => s)) as Record<string, number[]>;
  const fachName = (slug: string) => faecher.find((f) => f.slug === slug)?.name ?? slug;
  const gesperrt = ich.demo ? t.demo : ich.ansichtVon ? t.ansicht : !budget.aktiv ? meldung(budget.grund, sprache) : null;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          {t.h1}<span className="mark">{t.h1Mark}</span> <BetaAbzeichen />
        </h1>
        <p className="lead">{t.lead}</p>
      </header>

      {gesperrt ? (
        <p className="panel meldung fehler">{gesperrt}</p>
      ) : faecher.length === 0 ? (
        <LeerZustand
          ikon="stoff"
          lime
          titel={t.leerTitel}
          text={t.leerText}
          knopf={{ href: "/mitschriften", text: t.hochladen, ikon: "hochladen" }}
          neben={{ href: "/faecher", text: t.faecherAnsehen }}
        />
      ) : (
        <PlusSperre funktion="probetest" erlaubt={plus.frei.probetest} titel={plus.titel}>
          <StartFormular
            faecher={faecher.map((f) => ({ slug: f.slug, name: f.name, themen: f.themen.map((t) => ({ id: t.id, titel: t.titel })) }))}
            pruefungen={kommend.map((p) => ({
              id: p.id,
              text: `${p.fachName}: ${p.titel} (${datumKurz(p.datum)})`,
              fach: p.fach,
              themen: p.themen.map((t) => t.id),
              schluessel: p.dbId ? (lehrkraft.get(p.dbId) ?? null) : null,
            }))}
            eigeneSchluessel={eigeneSchluessel}
            standard={[...STANDARD_SCHLUESSEL]}
            dauern={DAUERN.map((d) => ({ minuten: d.minuten, name: t.dauern?.[d.minuten] ?? d.name, aufgaben: d.aufgaben }))}
            start={{ fach: q.fach ?? null, pruefung: q.pruefung ?? null }}
          />
        </PlusSperre>
      )}

      {proben.length > 0 && (
        <section className="stapel" style={{ gap: 10 }}>
          <h2>{t.deine}</h2>
          <ul className="wunsch-liste" data-test="proben">
            {proben.map((p) => (
              <li key={p.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{fachName(p.fach)}</span>
                  <span className="leise klein mono">
                    {datumKurz(p.erstelltAm)} · {t.minuten(p.minuten)}
                  </span>
                  {p.status === "abgegeben" && p.note ? (
                    <span className="abzeichen">{t.notePunkte(p.note, p.punkte, p.maxPunkte)}</span>
                  ) : p.setStatus === "fehler" ? (
                    <span className="abzeichen warn">{t.fehler}</span>
                  ) : p.setStatus !== "fertig" ? (
                    <span className="abzeichen grau">{t.baut}</span>
                  ) : (
                    <span className="abzeichen grau">{t.offen}</span>
                  )}
                </div>
                <Link href={`/uebungen/probeschularbeit/${p.id}`} className="wunsch-text" style={{ fontWeight: 700 }} title={p.note ? noteText(p.note, sprache) : undefined}>
                  {p.titel}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="ps-hinweis">
        {t.standard(schluesselOderStandard(null).join(" / "))}
      </p>
    </main>
  );
}
