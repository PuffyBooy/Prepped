import "./erklaeren.css";
import type { Metadata } from "next";
import Link from "next/link";
import Auswahl from "@/components/Auswahl";
import LeerZustand from "@/components/LeerZustand";
import SchalterBeta from "@/components/SchalterBeta";
import { kiHindernis, versucheLesen } from "@/lib/erklaer-zurueck";
import { MIN_WOERTER } from "@/lib/erklaer-zurueck-teile";
import { faecherLesen, themaLesen } from "@/lib/inhalte";
import { darf } from "@/lib/plaene";
import { schalterAn } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import { inhaltOptionen } from "@/lib/zugang";
import ErklaerTeile from "./ErklaerTeile";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ thema?: string | string[] }> };

/**
 * „Erklär's mir zurück“ (Schalter erklaer_zurueck, lib/erklaer-zurueck.ts): ohne ?thema= erst Fach und Thema wählen
 * (nur Themen, die die Person sehen darf), mit ?thema=fach/thema die Erklärung schreiben, Ergebnis und Verlauf.
 */
export default async function ErklaerenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const kopf = (
    <header className="stapel" style={{ gap: 6 }}>
      <p className="kicker brotkrumen">
        <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.titel}
      </p>
      <h1>
        <span className="mark">{t.titel}</span> <SchalterBeta schalter="erklaer_zurueck" />
      </h1>
      <p className="lead">{t.lead}</p>
    </header>
  );
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 820 }}>
        {kopf}
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }

  const sp = await searchParams;
  const themaId = (Array.isArray(sp.thema) ? sp.thema[0] : sp.thema) ?? "";
  const optionen = await inhaltOptionen(ich);
  const [fachSlug, themaSlug, rest] = themaId.split("/");
  const thema = fachSlug && themaSlug && rest === undefined ? await themaLesen(fachSlug, themaSlug, optionen) : null;

  if (!thema) {
    const faecher = (await faecherLesen(optionen)).filter((f) => f.themen.length > 0);
    return (
      <main className="seite" style={{ maxWidth: 820 }}>
        {kopf}
        {themaId && <p className="panel meldung fehler">{t.nichtGefunden}</p>}
        {faecher.length === 0 ? (
          <LeerZustand ikon="stoff" text={t.keineThemen} knopf={{ href: "/faecher", text: t.faecher }} />
        ) : (
          <form className="panel stapel ez-wahl" method="get" action="/uebungen/erklaeren" data-test="erklaer-wahl">
            <h2 style={{ margin: 0 }}>{t.waehlenTitel}</h2>
            <p className="leise" style={{ margin: 0 }}>
              {t.waehlenText}
            </p>
            <div className="feld">
              <label htmlFor="ez-thema">{t.themaLabel}</label>
              <Auswahl className="eingabe" id="ez-thema" name="thema" defaultValue="" required>
                <option value="" disabled>
                  {t.themaWaehlen}
                </option>
                {faecher.map((f) => (
                  <optgroup key={f.slug} label={f.name}>
                    {f.themen.map((th) => (
                      <option key={th.id} value={th.id}>
                        {th.titel}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Auswahl>
            </div>
            <div>
              <button type="submit" className="knopf">
                {t.los}
              </button>
            </div>
          </form>
        )}
      </main>
    );
  }

  const [hindernis, verlauf, sprachBereit, muendlich] = await Promise.all([
    kiHindernis(ich),
    versucheLesen(ich.id, thema.id),
    tutorSpracheBereit(),
    darf(ich, "tutor_muendlich"),
  ]);
  // Diktieren über die Spracheingabe des Tutors (components/TutorStimme.tsx, /api/tutor/sprache) – nur, wenn sie dort auch ginge
  const diktieren = !hindernis && sprachBereit && muendlich.erlaubt && (await schalterAn("ki_tutor", ich));
  const fachName = (await faecherLesen(optionen)).find((f) => f.slug === thema.fach)?.name ?? thema.fach;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      {kopf}
      <div className="reihe" style={{ gap: 8 }}>
        <span className="abzeichen grau">{fachName}</span>
        <Link href={`/${thema.fach}/${thema.slug}`} className="knopf geist klein">
          {t.zumThema}
        </Link>
        <Link href="/uebungen/erklaeren" className="knopf geist klein" data-test="anderes-thema">
          {t.anderesThema}
        </Link>
      </div>
      <ErklaerTeile
        themaId={thema.id}
        fach={thema.fach}
        themaTitel={thema.titel}
        hindernis={hindernis ? (hindernis.text ?? t.hindernis[hindernis.art]) : null}
        einwilligungFehlt={hindernis?.art === "einwilligung"}
        diktieren={diktieren}
        minWoerter={MIN_WOERTER}
        verlauf={verlauf}
      />
    </main>
  );
}
