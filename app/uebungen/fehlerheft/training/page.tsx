import "../fehler-training.css";
import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import SchalterBeta from "@/components/SchalterBeta";
import { faelligeLesen, MAX_STUFE, trainingStand } from "@/lib/fehler-training";
import { fachNamen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { heuteInWien } from "@/lib/zeit";
import { datumKurzIn } from "../../texte";
import { TrainingAblauf } from "./TrainingTeile";
import { TEXTE } from "./texte";
import { naechsterSchrittDaten } from "@/lib/naechster-schritt-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ fach?: string }> };

/** Fehler-Training (Schalter „fehler_training“): die heute fälligen Fehler nacheinander üben (Leitner, ohne KI) */
export default async function TrainingSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }
  const fach = ((await searchParams).fach ?? "").slice(0, 60) || null;
  const [karten, stand, namen, schritt] = await Promise.all([faelligeLesen(ich.id, fach), trainingStand(ich.id), fachNamen(), naechsterSchrittDaten(ich, { fach, themen: [] })]);
  // Startwert für die Zufallszahlen: jeden Tag und nach jedem Versuch andere Zahlen als im Fehlerheft
  const seed = `${heuteInWien()}-${karten.reduce((s, k) => s + k.wieOft + k.stufe, 0)}`;
  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> <Link href="/uebungen/fehlerheft">{t.fehlerheft}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          <span className="mark">{t.titel}</span> <SchalterBeta schalter="fehler_training" />
        </h1>
        <p className="lead">
          {t.lead}
          {fach ? ` · ${namen.get(fach) ?? fach}` : ""}
        </p>
      </header>
      {karten.length === 0 ? (
        <LeerZustand ikon="haken" titel={t.nichtsDran} text={stand.naechste ? t.naechsterAm(datumKurzIn(stand.naechste, sprache)) : t.leer} knopf={{ href: "/uebungen/fehlerheft", text: t.zurueck }} />
      ) : (
        <TrainingAblauf karten={karten.map((k) => ({ id: k.id, block: k.block, titel: k.titel, stufe: k.stufe }))} seed={seed} maxStufe={MAX_STUFE} fach={fach} schritt={schritt} />
      )}
    </main>
  );
}
