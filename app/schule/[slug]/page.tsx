import { BEV_LIZENZ_URL, bevNamensnennung } from "@/lib/bev-adressen";
import { LIZENZ_URL, NAMENSNENNUNG } from "@/lib/schulverzeichnis";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { akzentVariablen, schuleGenutzt } from "@/lib/schul-verwaltung";
import { darfSchuleVerwalten, rolleAnSchule, schuleZuSlug, SCHUL_ROLLEN } from "@/lib/schulen";
import { nutzerLesen } from "@/lib/session";
import { startphaseStand } from "@/lib/plaene";
import Abgeschaltet from "@/components/Abgeschaltet";
import { schalterAn } from "@/lib/schalter";
import "@/components/oeffentlich/css/schulseite.css";

/**
 * Öffentliche Seite einer Schule (Etappe 2, Aussehen Etappe 6.3 nach runde-3/3-oeffentlich/schulseite.html):
 * ohne Login erreichbar (proxy.ts), vorerst nie in Suchmaschinen.
 * Inoffizielle Schulen: nur der Name, deutlicher Hinweis „keine offizielle Seite der Schule“, kein Logo, keine Farbe (Knöpfe bleiben Limette).
 * Offizielle Schulen: Logo, Name und Schulfarbe – die ersetzt die Limette nur im Schul-Kopf (Band) und in den Haupt-Knöpfen.
 * Wie viele Personen Prepped dort nutzen, steht nirgends (Datenschutz).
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

const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const datumLang = (iso: string) => {
  const [j, m, t] = iso.split("-").map(Number);
  return `${t}. ${MONATE[m - 1]} ${j}`;
};

export default async function SchulSeite({ params }: Props) {
  const s = await schuleZuSlug((await params).slug);
  if (!s) notFound();
  const ich = await nutzerLesen();
  // Feature-Schalter „Schulseiten“ (lib/schalter.ts); „Schule verwalten“ (/schule/…/verwalten) bleibt erreichbar
  if (!(await schalterAn("schulseiten", ich))) return <Abgeschaltet />;
  const [genutzt, rolle, verwalten, startphase, gruppenAn] = await Promise.all([
    schuleGenutzt(s.id),
    ich ? rolleAnSchule(s.id, ich.id) : Promise.resolve(null),
    ich ? darfSchuleVerwalten(ich, s.id) : Promise.resolve(false),
    startphaseStand(),
    schalterAn("gruppen", ich),
  ]);
  const offiziell = s.offiziell;
  const akzent = offiziell ? akzentVariablen(s.akzentfarbe) : null;
  const ortZeile = [s.strasse, [s.plz, s.ort].filter(Boolean).join(" "), s.bundesland].filter(Boolean).join(", ");
  const nochNiemand = !genutzt && s.status === "verzeichnis";
  const domains = offiziell ? s.mailDomains.filter(Boolean) : [];
  const mitCode = Boolean(s.code);
  const bestaetigen = domains.length > 0 || mitCode;
  // Schulfarbe nur bei offiziellen Schulen mit Farbe; sonst --schule zurücksetzen, damit die Farbe der eigenen Schule (Mitglieder) nicht durchschlägt
  const stil = (akzent ? { ...akzent, "--akzent": "var(--schule)", "--akzent-text": "var(--schule-text)" } : { "--schule": "initial" }) as unknown as React.CSSProperties;

  return (
    <OeffentlicherRahmen seite="schulseite" familie="f3" stil={stil} schule={Boolean(akzent)}>
      <div className="o-innen">
        <Link className="o-zurueck" href="/schulen">
          ← Alle Schulen
        </Link>

        <header className={`o-schulkopf${akzent ? " o-mit-farbe" : ""}`}>
          <div className="o-farbband" aria-hidden="true" />
          <div className="o-inhalt">
            {offiziell && s.logo && (
              <div className="o-schullogo">
                {/* eslint-disable-next-line @next/next/no-img-element -- kleines, geprüftes Logo aus /api/schulen/<id>/logo */}
                <img src={s.logo} alt={`Logo ${s.name}`} />
              </div>
            )}
            <div className="o-schulname">
              {offiziell ? (
                <span className="o-etikett">
                  <Ok />
                  Offizielle Schulseite
                </span>
              ) : (
                <span className="o-kicker">Schule · inoffiziell</span>
              )}
              <h1>{s.name}</h1>
              <p className="o-meta">
                {s.schultyp && <span className="o-art">{s.schultyp}</span>}
                {ortZeile && <span>{ortZeile}</span>}
                {s.aufgelassenAm && <span className="o-art">laut Schulverzeichnis aufgelassen</span>}
              </p>
            </div>
            {!ich && (
              <div className="o-aktionen">
                <Link className="o-knopf" href="/registrieren">
                  {nochNiemand ? "Jetzt registrieren" : "Registrieren"}
                  <Pfeil />
                </Link>
                <Link className="o-knopf o-geist" href={offiziell ? `/login?schule=${s.slug}` : "/login"}>
                  Anmelden
                </Link>
              </div>
            )}
          </div>
          {!offiziell && (
            <p className="o-hinweis-inoff" role="note">
              Von Schülern genutzt – keine offizielle Seite der Schule.
            </p>
          )}
        </header>

        {ich && (rolle || verwalten) && (
          <section className="o-mitglied" aria-label="Deine Rolle an dieser Schule">
            {rolle && (
              <p>
                <Ok /> Du bist hier als <b>{SCHUL_ROLLEN[rolle]}</b> eingetragen.
              </p>
            )}
            <div className="o-reihe">
              {rolle && (
                <Link href="/konto/schule#schulen" className="o-knopf o-geist o-klein">
                  Meine Schule im Konto
                </Link>
              )}
              {verwalten && (
                <Link href={`/schule/${s.slug}/verwalten`} className="o-knopf o-klein">
                  Schule verwalten
                </Link>
              )}
            </div>
          </section>
        )}
      </div>

      <section className="o-abschnitt" aria-labelledby="t-nutzt">
        <div className="o-innen">
          {nochNiemand ? (
            <div className="o-kopfzeile">
              <div>
                <span className="o-kicker">
                  <Ok leer />
                  Noch nicht dabei
                </span>
                <h2 id="t-nutzt">Noch niemand von dieser Schule bei Prepped</h2>
              </div>
              <p className="o-lead">Prepped ist eine Lernplattform: Stoff wiederholen, üben, mit dem KI-Tutor lernen. Sei die oder der Erste von deiner Schule.</p>
            </div>
          ) : (
            <>
              <div className="o-kopfzeile">
                <div>
                  <span className="o-kicker">
                    <Ok />
                    {offiziell ? "Diese Schule lernt mit Prepped" : "An dieser Schule wird Prepped genutzt"}
                  </span>
                  <h2 id="t-nutzt">
                    So lernt man hier mit <span className="o-hl">Prepped.</span>
                  </h2>
                </div>
                <p className="o-lead">
                  {offiziell
                    ? "Schülerinnen, Schüler und Lehrkräfte dieser Schule wiederholen und üben hier ihren Stoff. Wie viele hier lernen, zeigen wir nicht."
                    : "Schülerinnen und Schüler dieser Schule lernen mit Prepped. Die Schule selbst betreibt diese Seite nicht."}
                </p>
              </div>
              <div className="o-nutzt">
                <div className="o-kachel o-k-stoff">
                  <span className="o-klabel">Stoff von Lehrkräften</span>
                  <h3>Freigegeben für Klassen</h3>
                  <p>Lehrkräfte laden ihren Stoff hoch und geben ihn ihren Klassen frei. Du findest ihn nach der Anmeldung bei deinen Fächern.</p>
                </div>
                {bestaetigen ? (
                  <div className="o-kachel o-k-best o-sticker">
                    <span className="o-klabel">Bestätigung</span>
                    <h3>So bist du bestätigt</h3>
                    <div className="o-wege">
                      {domains.length > 0 && (
                        <div className="o-weg">
                          <Ok />
                          <span>
                            Mit deiner Schul-Mail{" "}
                            {domains.slice(0, 3).map((d) => (
                              <code key={d}>@{d}</code>
                            ))}
                          </span>
                        </div>
                      )}
                      {mitCode && (
                        <div className="o-weg">
                          <Ok />
                          <span>{domains.length > 0 ? "Oder mit dem Schul-Code von deiner Schule" : "Mit dem Schul-Code von deiner Schule"}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="o-kachel o-k-best">
                    <span className="o-klabel">Üben</span>
                    <h3>Wiederholen, bis es sitzt</h3>
                    <p>Lernseiten, Lernkarten und Übungen zum Stoff, abhaken, was du kannst.</p>
                  </div>
                )}
                {gruppenAn && (
                  <div className="o-kachel o-k-gruppe">
                    <span className="o-klabel">Gemeinsam lernen</span>
                    <h3>Gruppen für deine Klasse</h3>
                    <p>Stoff teilen, Prüfungskalender, Challenges. Die Rangliste sehen nur die, die mitmachen.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {!ich && (
        <section className="o-abschnitt" aria-labelledby="t-bei">
          <div className="o-nacht o-nacht-band">
            <div className="o-innen">
              <span className="o-kicker">
                <Ok />
                Beitreten
              </span>
              <h2 id="t-bei" className="o-bei-titel">
                In drei Schritten <span className="o-hl">dabei.</span>
              </h2>
              <div className="o-schritte">
                <div className="o-schritt">
                  <span className="o-nr">01</span>
                  <h3>Registrieren</h3>
                  <p>{startphase.aktiv ? `Konto anlegen, gratis in der Startphase bis ${datumLang(startphase.bis)}.` : "Konto anlegen, mit Benutzername oder E-Mail."}</p>
                </div>
                <div className="o-schritt">
                  <span className="o-nr">02</span>
                  <h3>Schule wählen</h3>
                  <p>Such nach „{s.name}“ und trag dich ein.</p>
                </div>
                <div className="o-schritt">
                  <span className="o-nr">03</span>
                  {bestaetigen ? (
                    <>
                      <h3>Bestätigen</h3>
                      <p>{domains.length > 0 ? "Mit Schul-Mail oder Schul-Code." : "Mit dem Schul-Code."} Dann siehst du den Stoff deiner Lehrkräfte.</p>
                    </>
                  ) : (
                    <>
                      <h3>Loslegen</h3>
                      <p>Stoff wiederholen, üben und abhaken, was sitzt.</p>
                    </>
                  )}
                </div>
              </div>
              <Link className="o-knopf" href="/registrieren">
                Registrieren
                <Pfeil />
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="o-innen">
        <div className="o-unten">
          {s.webseite && /^https?:\/\//i.test(s.webseite) && (
            <p>
              Webseite der Schule:{" "}
              <a href={s.webseite} rel="nofollow noopener noreferrer" target="_blank">
                {s.webseite.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
              </a>
            </p>
          )}
          {s.skz && (
            <p id="datenquelle">
              Name und Ort aus dem Schulverzeichnis ({NAMENSNENNUNG},{" "}
              <a href={LIZENZ_URL} rel="noopener noreferrer license" target="_blank">
                CC BY 4.0
              </a>
              ; übernommen wurden nur Name, Gemeinde und Schultyp).
            </p>
          )}
          {s.adresseStand && s.strasse && (
            <p id="adressquelle">
              Adresse: {bevNamensnennung(s.adresseStand)} (
              <a href={BEV_LIZENZ_URL} rel="noopener noreferrer license" target="_blank">
                CC BY 4.0
              </a>
              ; die nächste Adresse beim Standort laut Schulverzeichnis).
            </p>
          )}
        </div>
      </div>
    </OeffentlicherRahmen>
  );
}
