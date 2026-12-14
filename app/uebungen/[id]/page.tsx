import { istTrainingFokus } from "@/lib/fehler-training";
import type { Metadata } from "next";
import { KI_ATTR, kiMeta } from "@/lib/ki-kennzeichnung";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { idAusText } from "@/lib/eingaben";
import { nutzerPflicht } from "@/lib/session";
import { SET_ARTEN, setLesen, versucheLesen, ZUSAMMENFASSUNG, type SetZeile } from "@/lib/uebungen";
import { fachNamen, themaLesen } from "@/lib/inhalte";
import { schalterAn } from "@/lib/schalter";
import SetAnsicht from "./SetAnsicht";
import FormelsammlungKnopf from "@/components/FormelsammlungKnopf";
import { istMathe } from "@/lib/formelsammlung";
import { maturaAusFokus, maturaFach } from "@/lib/matura";
import { PROBE_FOKUS, probeZuSet } from "@/lib/probeschularbeit";
import TutorSeitenchat, { seitenchatKontext } from "@/components/TutorSeitenchat";
import { spracheAktuell } from "@/lib/sprache-server";
import type { Sprache } from "@/lib/sprache";
import { artName, datumMitZeitIn, TEXTE } from "../texte";
import { naechsterSchrittDaten } from "@/lib/naechster-schritt-server";
import { istBeta } from "@/lib/schalter";
import { FokusRaster, FokusSitzung } from "@/components/ueben/FokusSitzung";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].set.titel, ...kiMeta(true) };
}

type Props = { params: Promise<{ id: string }> };

/** „Quiz, Rechnen und Fehler finden“ */
function aufzaehlen(namen: string[], und: string) {
  return namen.length > 1 ? `${namen.slice(0, -1).join(", ")} ${und} ${namen.at(-1)}` : (namen[0] ?? "");
}

/**
 * Idee 9 „Warten wird zur Show“: was die KI beim Bauen dieses Sets tut – aus den echten Set-Daten (Fach, Themen,
 * Übungsarten, Anzahl). Nur Tätigkeiten, keine Zwischenergebnisse, die es noch nicht gibt.
 */
async function wartenSchritte(set: SetZeile, sprache: Sprache): Promise<{ titel: string; schritte: string[] }> {
  const tx = TEXTE[sprache].set;
  const fach = (await fachNamen()).get(set.fach) ?? null;
  const themen = (
    await Promise.all(
      set.themen.slice(0, 3).map(async (id) => {
        const [f, t] = id.split("/");
        return f && t ? ((await themaLesen(f, t).catch(() => null))?.titel ?? null) : null;
      }),
    )
  ).filter((t): t is string => Boolean(t));
  const mehr = set.themen.length > 3 ? tx.weitere(set.themen.length - 3) : "";
  const stoff = themen.length ? tx.stoffThemen(themen.join(", "), mehr) : fach ? tx.stoffFach(fach) : tx.stoff;
  if (set.fokus === ZUSAMMENFASSUNG) return { titel: tx.zfTitel, schritte: [stoff, ...tx.zfSchritte] };
  const ausFehlern = set.fokus === "fehler" || Boolean(set.fokus?.startsWith("fehlerart:")) || istTrainingFokus(set.fokus);
  const arten = set.arten.map((a) => SET_ARTEN.find((x) => x.typ === a)).map((x) => x && artName(x.typ, x.name, sprache).replace(/\s*\(.*\)$/, "")).filter((n): n is string => Boolean(n));
  return {
    titel: tx.bautTitel,
    schritte: [
      ausFehlern ? tx.fehlerheftSchauen : stoff,
      arten.length ? tx.aufgabenFuer(aufzaehlen(arten.slice(0, 4), tx.und), arten.length > 4) : tx.aufgabenAnzahl(set.anzahl),
      tx.loesungen,
      set.schwierigkeit === "gemischt" ? tx.mischen : tx.ordnen,
    ],
  };
}

export default async function SetSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].set;
  const id = idAusText((await params).id);
  if (!id || ich.ansichtVon) notFound();
  const set = await setLesen(ich.id, id);
  if (!set) notFound();
  // Etappe 14: eine Probeschularbeit hat ihre eigene Seite (Uhr, Punkte, Note)
  if (set.fokus === PROBE_FOKUS) {
    const probe = await probeZuSet(ich.id, id);
    if (probe) redirect(`/uebungen/probeschularbeit/${probe}`);
  }
  const versuche = await versucheLesen(ich.id, id);
  const baut = set.status === "wartet" || set.status === "laeuft";
  const warten = baut && (await schalterAn("wow_momente", ich)) ? await wartenSchritte(set, sprache) : null;
  const matura = maturaAusFokus(set.fokus);
  const mathe = istMathe(set.fach) || istMathe(matura ? maturaFach(matura.fach)?.fach : null);
  // Seitenchat zum Fach des Sets (ohne Fach: ganzer Stoff); im Prüfungsmodus blendet SetAnsicht ihn aus (data-tutor-pause)
  const fachName = set.fach ? (await fachNamen()).get(set.fach) : undefined;
  // Schalter naechster_schritt / selbst_einschaetzen: ein Vorschlag in der Ergebniskarte, Einschätzung vor dem Start
  const [schritt, einschaetzen] = baut ? [null, false] : await Promise.all([naechsterSchrittDaten(ich, { fach: set.fach ?? null, themen: set.themen }), schalterAn("selbst_einschaetzen", ich)]);
  // Schalter „fokus_sitzung“: Leiste neben den Aufgaben (nicht beim Bauen, nicht bei Zusammenfassungen ohne Aufgaben)
  const fokus = !baut && set.bloecke.length > 0 && set.fokus !== ZUSAMMENFASSUNG && (await schalterAn("fokus_sitzung", ich)) ? await fokusDaten(set) : null;
  const inhalt = (
    <>
      <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
        <Link href="/uebungen" className="knopf geist klein">
          {t.zurueck}
        </Link>
        {mathe && <FormelsammlungKnopf />}
      </div>
      <header className="stapel" style={{ gap: 6 }}>
        <h1>{set.titel}</h1>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.kiHinweis}
        </p>
      </header>
      <SetAnsicht
        set={{ id: set.id, status: set.status, fehler: set.fehler, bloecke: set.bloecke, anzahl: set.anzahl, fokus: set.fokus, fach: set.fach ?? null }}
        warten={warten}
        schritt={schritt}
        einschaetzen={einschaetzen}
        versuche={versuche.map((v) => ({ id: v.id, richtig: v.richtig, gesamt: v.gesamt, note: v.note, wann: datumMitZeitIn(v.erstelltAm, sprache) }))}
      />
    </>
  );
  const chat = <TutorSeitenchat nutzer={ich} {...seitenchatKontext(set.fach && fachName ? { slug: set.fach, name: fachName } : null)} />;
  if (fokus)
    return (
      <main className="seite fokus-seite" {...KI_ATTR}>
        <FokusSitzung thema={fokus.thema} hilfe={fokus.hilfe} beta={await istBeta("fokus_sitzung")}>
          <FokusRaster>{inhalt}</FokusRaster>
        </FokusSitzung>
        {chat}
      </main>
    );
  return (
    <main className="seite" style={{ maxWidth: 820 }} {...KI_ATTR}>
      {inhalt}
      {chat}
    </main>
  );
}

/** Fokus-Sitzung: um welches Thema es geht („Fast geschafft“) und wohin „Kurz erklärt“ / „Leichtere Aufgabe“ führen */
async function fokusDaten(set: SetZeile) {
  const [f, slug] = (set.themen[0] ?? "").split("/");
  const thema = set.themen.length === 1 && f && slug ? await themaLesen(f, slug).catch(() => null) : null;
  const q = new URLSearchParams({ ...(set.fach ? { fach: set.fach } : {}), ...(thema ? { thema: thema.slug } : {}), schwierigkeit: "leicht" });
  return {
    thema: thema ? { id: thema.id, titel: thema.titel } : { id: `set:${set.id}`, titel: set.titel },
    hilfe: { erklaert: thema ? `/${thema.fach}/${thema.slug}` : null, leichter: `/uebungen/neu?${q}` },
  };
}
