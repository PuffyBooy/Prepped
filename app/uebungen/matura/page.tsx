import type { Metadata } from "next";
import Link from "next/link";
import { budgetStand } from "@/lib/ki-bau";
import { MATURA_FAECHER, MATURA_LINK, maturaReihenfolge } from "@/lib/matura";
import { schulformFuer } from "@/lib/schulform-server";
import { nutzerPflicht } from "@/lib/session";
import MaturaFormular from "./MaturaFormular";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";
import { FORMELSAMMLUNG } from "@/lib/formelsammlung";
import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { funktionAn } from "@/lib/funktion-pflicht";
import { maturaFachIn, TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Matura-Training: Aufgaben im Format der standardisierten Matura (SRDP), von der KI neu gebaut */
export default async function MaturaSeite() {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [budget, plus, pmAn, schulform] = await Promise.all([budgetStand(ich), plusAnzeige(ich), funktionAn("probe_matura"), schulformFuer(ich)]);
  const gesperrt = ich.demo ? t.demo : ich.ansichtVon ? t.ansicht : !budget.aktiv ? meldung(budget.grund, sprache) : null;
  const links = (
    <>
      {pmAn && (
        <section className="rand-karte" data-test="matura-probe-matura">
          <h4>{t.pmTitel}</h4>
          <p className="leise klein" style={{ margin: 0 }}>
            {t.pmText}
          </p>
          <Link href="/uebungen/probe-matura" className="lern-link">
            <span className="sym" aria-hidden>
              ⏱
            </span>
            <span>
              <b>{t.pmLink}</b>
              <small>{t.pmKlein}</small>
            </span>
          </Link>
        </section>
      )}
      <section className="rand-karte">
        <h4>{t.echteTitel}</h4>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.echteText}
        </p>
        <a href={MATURA_LINK} target="_blank" rel="noopener noreferrer" className="lern-link">
          <span className="sym" aria-hidden>
            ☑
          </span>
          <span>
            <b>{t.frueher}</b>
            <small>{t.oeffnen}</small>
          </span>
        </a>
      </section>
      <section className="rand-karte matura-formeln">
        <h4>{t.formelTitel}</h4>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.formelText(FORMELSAMMLUNG.stand)}
        </p>
        <Link href="/formelsammlung" className="lern-link">
          <span className="sym" aria-hidden>
            ∑
          </span>
          <span>
            <b>{t.zurFormel}</b>
            <small>{t.nachschlagen}</small>
          </span>
        </Link>
      </section>
    </>
  );
  return (
    <main className="lern-seite matura-seite">
      <nav className="matura-weg" aria-label={t.weg}>
        <Link href="/uebungen" className="knopf geist klein">
          {t.zurueck}
        </Link>
        <span className="trenn" aria-hidden>
          /
        </span>
        <b>{t.titel}</b>
      </nav>
      <header className="kopfteil matura-kopf">
        <div>
          <span className="kicker">
            <span className="fach-punkt" aria-hidden style={{ background: "var(--ink)" }} />
            <b>Matura</b> · {t.kickerTraining}
          </span>
          <h1>{t.titel} {plus.plus.matura && <PlusAbzeichen titel={plus.titel} />}</h1>
          <p className="vorspann">{t.vorspann}</p>
        </div>
        <p className="matura-band">
          <span className="stempel">{t.stempel}</span>{t.keineOffizielle}
        </p>
      </header>
      {gesperrt ? (
        <>
          <p className="panel meldung fehler">{gesperrt}</p>
          <div className="matura-raster">
            <div />
            <aside className="rand">{links}</aside>
          </div>
        </>
      ) : (
        <PlusSperre funktion="matura" erlaubt={plus.frei.matura} titel={plus.titel}>
        <MaturaFormular
          faecher={maturaReihenfolge(MATURA_FAECHER, schulform).map((f) => maturaFachIn({
            id: f.id,
            name: f.name,
            kurz: f.kurz,
            teile: f.teile.map((t) => ({ id: t.id, name: t.name, minuten: t.minuten })),
            bereiche: f.bereiche ?? [],
            niveaus: f.niveaus ?? [],
            thema: f.thema ?? null,
          }, sprache))}
          rand={links}
        />
        </PlusSperre>
      )}
      {!gesperrt && plus.frei.matura && (await hinweisOffen(ich, "matura")) && <SeitenTour id="matura" />}
    </main>
  );
}
