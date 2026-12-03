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
import { NOTE_TEXT, schluesselOderStandard, schluesselPruefen, STANDARD_SCHLUESSEL } from "@/lib/notenschluessel";
import { plusAnzeige } from "@/lib/plaene";
import { DAUERN, probenLesen, pruefungsSchluessel } from "@/lib/probeschularbeit";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz, heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import StartFormular from "./StartFormular";

export const metadata: Metadata = { title: "Probeschularbeit" };

type Props = { searchParams: Promise<{ fach?: string; pruefung?: string }> };

/** Etappe 14: Probeschularbeit starten (Fach + Themen oder eine Prüfung, Dauer, Notenschlüssel) und die bisherigen. */
export default async function ProbeStartSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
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
  const gesperrt = ich.demo ? "In der Demo geht das nicht – an eurer Schule schon." : ich.ansichtVon ? "Beim „Als Nutzer ansehen“ geht das nicht." : !budget.aktiv ? budget.grund : null;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">Üben</Link> <span aria-hidden>/</span> Probeschularbeit
        </p>
        <h1>
          Probieren, bevor es <span className="mark">zählt.</span> <BetaAbzeichen />
        </h1>
        <p className="lead">Eine Probeschularbeit aus deinem Stoff: mit Uhr, Punkten und Note nach dem Notenschlüssel. Danach weißt du, wo die Punkte geblieben sind.</p>
      </header>

      {gesperrt ? (
        <p className="panel meldung fehler">{gesperrt}</p>
      ) : faecher.length === 0 ? (
        <LeerZustand
          ikon="stoff"
          lime
          titel="Noch kein Stoff da"
          text="Für eine Probeschularbeit braucht die KI Stoff – aus deinen Mitschriften oder von deiner Klasse."
          knopf={{ href: "/mitschriften", text: "Mitschrift hochladen", ikon: "hochladen" }}
          neben={{ href: "/faecher", text: "Fächer ansehen" }}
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
            dauern={DAUERN.map((d) => ({ minuten: d.minuten, name: d.name, aufgaben: d.aufgaben }))}
            start={{ fach: q.fach ?? null, pruefung: q.pruefung ?? null }}
          />
        </PlusSperre>
      )}

      {proben.length > 0 && (
        <section className="stapel" style={{ gap: 10 }}>
          <h2>Deine Probeschularbeiten</h2>
          <ul className="wunsch-liste" data-test="proben">
            {proben.map((p) => (
              <li key={p.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{fachName(p.fach)}</span>
                  <span className="leise klein mono">
                    {datumKurz(p.erstelltAm)} · {p.minuten} min
                  </span>
                  {p.status === "abgegeben" && p.note ? (
                    <span className="abzeichen">
                      Note {p.note} · {p.punkte}/{p.maxPunkte} P.
                    </span>
                  ) : p.setStatus === "fehler" ? (
                    <span className="abzeichen warn">Fehler</span>
                  ) : p.setStatus !== "fertig" ? (
                    <span className="abzeichen grau">wird gebaut …</span>
                  ) : (
                    <span className="abzeichen grau">offen</span>
                  )}
                </div>
                <Link href={`/uebungen/probeschularbeit/${p.id}`} className="wunsch-text" style={{ fontWeight: 700 }} title={p.note ? NOTE_TEXT[p.note] : undefined}>
                  {p.titel}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="ps-hinweis">
        Standard-Notenschlüssel: ab {schluesselOderStandard(null).join(" / ")} % für 1 / 2 / 3 / 4. Hat deine Lehrkraft einen eigenen, trag ihn beim Start ein – Prepped merkt ihn sich fürs Fach.
      </p>
    </main>
  );
}
