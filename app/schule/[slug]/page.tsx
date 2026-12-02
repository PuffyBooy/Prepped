import { LIZENZ_URL, NAMENSNENNUNG } from "@/lib/schulverzeichnis";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { akzentVariablen, schuleGenutzt } from "@/lib/schul-verwaltung";
import { darfSchuleVerwalten, rolleAnSchule, schuleZuSlug, SCHUL_ROLLEN } from "@/lib/schulen";
import { nutzerLesen } from "@/lib/session";
import Abgeschaltet from "@/components/Abgeschaltet";
import { schalterAn } from "@/lib/schalter";

/**
 * Öffentliche Seite einer Schule (Etappe 2): ohne Login erreichbar (proxy.ts), vorerst nie in Suchmaschinen.
 * Inoffizielle Schulen: nur der Name, deutlicher Hinweis „keine offizielle Seite der Schule“, kein Logo, keine Farbe.
 * Offizielle Schulen: Logo, Akzentfarbe und Name. Wie viele Personen Prepped dort nutzen, steht nirgends (Datenschutz).
 */

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await schuleZuSlug((await params).slug);
  if (!s) return { title: "Schule nicht gefunden", robots: { index: false, follow: false } };
  return {
    title: s.name,
    description: s.offiziell ? `${s.name} lernt mit Prepped.` : `${s.name} bei Prepped – von Schülern genutzt, keine offizielle Seite der Schule.`,
    robots: { index: false, follow: false },
  };
}

export default async function SchulSeite({ params }: Props) {
  const s = await schuleZuSlug((await params).slug);
  if (!s) notFound();
  const ich = await nutzerLesen();
  // Feature-Schalter „Schulseiten“ (lib/schalter.ts); „Schule verwalten“ (/schule/…/verwalten) bleibt erreichbar
  if (!(await schalterAn("schulseiten", ich))) return <Abgeschaltet />;
  const [genutzt, rolle, verwalten] = await Promise.all([
    schuleGenutzt(s.id),
    ich ? rolleAnSchule(s.id, ich.id) : Promise.resolve(null),
    ich ? darfSchuleVerwalten(ich, s.id) : Promise.resolve(false),
  ]);
  const offiziell = s.offiziell;
  const akzent = offiziell ? akzentVariablen(s.akzentfarbe) : null;
  const ortZeile = [[s.plz, s.ort].filter(Boolean).join(" "), s.bundesland].filter(Boolean).join(", ");
  const nochNiemand = !genutzt && s.status === "verzeichnis";

  return (
    <main
      className="seite stapel"
      style={{ maxWidth: 720, ...(akzent ?? { "--schule": "initial" }) } as React.CSSProperties}
      {...(akzent ? { "data-schule": "" } : {})}
    >
      <header className="stapel" style={{ gap: 10 }}>
        <span className="tag">{offiziell ? "Schule" : "Schule · inoffiziell"}</span>
        <div className="schul-kopf">
          {offiziell && s.logo && (
            // eslint-disable-next-line @next/next/no-img-element -- kleines, geprüftes Logo aus /api/schulen/<id>/logo
            <img src={s.logo} alt={`Logo ${s.name}`} className="schul-logo" />
          )}
          <h1 style={{ margin: 0 }}>{s.name}</h1>
        </div>
        {akzent && <div className="schul-band" aria-hidden />}
        <p className="reihe leise" style={{ gap: 8 }}>
          {s.schultyp && <span className="abzeichen">{s.schultyp}</span>}
          {ortZeile && <span>{ortZeile}</span>}
          {s.aufgelassenAm && <span className="abzeichen grau">laut Schulverzeichnis aufgelassen</span>}
        </p>
      </header>

      {!offiziell && (
        <p className="schul-hinweis" role="note">
          Von Schülern genutzt – keine offizielle Seite der Schule.
        </p>
      )}

      {ich && (rolle || verwalten) && (
        <section className="panel stapel">
          {rolle && (
            <p style={{ margin: 0 }}>
              Du bist hier als <b>{SCHUL_ROLLEN[rolle]}</b> eingetragen.
            </p>
          )}
          <div className="reihe" style={{ gap: 8 }}>
            {rolle && (
              <Link href="/konto/schule#schulen" className="knopf geist klein">
                Meine Schule im Konto
              </Link>
            )}
            {verwalten && (
              <Link href={`/schule/${s.slug}/verwalten`} className={`knopf klein${akzent ? " schul-knopf" : ""}`}>
                Schule verwalten
              </Link>
            )}
          </div>
        </section>
      )}

      {nochNiemand ? (
        <section className="panel stapel">
          <h2>Noch niemand von dieser Schule bei Prepped</h2>
          <p className="leise" style={{ margin: 0 }}>
            Prepped ist eine Lernplattform: Stoff wiederholen, üben, mit dem KI-Tutor lernen. Sei die oder der Erste von deiner Schule.
          </p>
          {!ich && (
            <p style={{ margin: 0 }}>
              <Link href="/registrieren" className="knopf">
                Jetzt registrieren
              </Link>
            </p>
          )}
        </section>
      ) : (
        <section className="panel stapel">
          <h2>{offiziell ? "Diese Schule lernt mit Prepped" : "An dieser Schule wird Prepped genutzt"}</h2>
          <p className="leise" style={{ margin: 0 }}>
            {offiziell
              ? "Schülerinnen, Schüler und Lehrkräfte dieser Schule wiederholen und üben hier ihren Stoff."
              : "Schülerinnen und Schüler dieser Schule lernen mit Prepped. Die Schule selbst betreibt diese Seite nicht."}
          </p>
          {!ich && (
            <p className="reihe" style={{ gap: 8, margin: 0 }}>
              <Link href="/registrieren" className={`knopf${akzent ? " schul-knopf" : ""}`}>
                Registrieren
              </Link>
              <Link href={offiziell ? `/login?schule=${s.slug}` : "/login"} className="knopf geist">
                Anmelden
              </Link>
            </p>
          )}
        </section>
      )}

      {s.webseite && /^https?:\/\//i.test(s.webseite) && (
        <p className="leise klein">
          Webseite der Schule:{" "}
          <a href={s.webseite} rel="nofollow noopener noreferrer" target="_blank">
            {s.webseite.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
          </a>
        </p>
      )}

      {s.skz && (
        <p className="leise klein" id="datenquelle">
          Name und Ort aus dem Schulverzeichnis ({NAMENSNENNUNG},{" "}
          <a href={LIZENZ_URL} rel="noopener noreferrer license" target="_blank">
            CC BY 4.0
          </a>
          ; übernommen wurden nur Name, Gemeinde und Schultyp).
        </p>
      )}
    </main>
  );
}
