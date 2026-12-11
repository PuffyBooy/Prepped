import Link from "next/link";
import { cookies } from "next/headers";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Logo from "@/components/Logo";
import { demoAn } from "@/lib/oeffentlich";
import { akzentVariablen } from "@/lib/schul-verwaltung";
import { istSchulInstallation } from "@/lib/schul-installation";
import { installationsMarke } from "@/lib/schulen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "@/components/anmelden-texte";

/** Ein Punkt der Liste links: erledigt (ja), gerade dran (jetzt) oder offen */
export type AuthPunkt = { text: string; stand?: "ja" | "jetzt" };

/** Schule, über deren Seite man kommt (nur offizielle Schulen: Logo und Farbe) */
export type AuthSchule = { name: string; slug: string; logo: string | null; akzentfarbe: string | null };

/**
 * Login, Registrieren, Passwort vergessen: links die Marke (dunkel, „Be prepped.“ mit kleiner Checkliste – beim
 * Registrieren die Schritte), rechts das Formular. Mit `schule` Logo, Name und Farbe der Schule. Am Handy wird die
 * Marke zu einer schmalen Leiste oben (`handy` = kurzer Text rechts darin).
 * Etappe 6: Look der öffentlichen Seiten (Vorlage anmelden/registrieren) – Formular als Sticker-Karte, Limetten-Knopf;
 * Logik und Felder der Formulare bleiben unverändert. Impressum/Datenschutz/Cookies stehen in der Fußzeile darunter.
 */
export default async function AuthRahmen({
  titel,
  unter,
  children,
  liste: listeVorgabe,
  schule,
  fuss,
  handy,
  vorTitel,
}: {
  /** ohne Titel: das Formular bringt ihn selbst mit (z. B. Login, der Titel wechselt je Schritt) */
  titel?: string;
  unter?: React.ReactNode;
  children: React.ReactNode;
  liste?: AuthPunkt[];
  schule?: AuthSchule | null;
  fuss?: React.ReactNode;
  handy?: string;
  /** über dem Titel, z. B. die Schritte beim Registrieren */
  vorTitel?: React.ReactNode;
}) {
  const t = TEXTE[await spracheAktuell()].rahmen;
  const standard = listeVorgabe === undefined;
  const liste: AuthPunkt[] = listeVorgabe ?? [{ text: t.standardListe[0], stand: "ja" }, { text: t.standardListe[1], stand: "ja" }, { text: t.standardListe[2] }];
  // Schul-Installation (lib/schul-installation.ts): ohne Angabe immer die Schule der Installation
  const eigene = istSchulInstallation();
  if (schule === undefined && eigene) schule = await installationsMarke();
  const farbe = schule ? akzentVariablen(schule.akzentfarbe) : null;
  const wert = (await cookies()).get("farbmodus")?.value;
  const modus = wert === "light" || wert === "dark" ? wert : "auto";
  const demo = fuss ? false : await demoAn();
  return (
    <main className={`auth${schule ? " mit-schule" : ""}`} style={farbe ?? undefined} {...(farbe ? { "data-schule": "" } : {})}>
      <aside className="auth-marke">
        {schule ? (
          <Link href={eigene ? "/" : `/schule/${schule.slug}`} className="auth-schule">
            <span className="auth-wappen">
              {schule.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- kleines, geprüftes Logo aus /api/schulen/<id>/logo
                <img src={schule.logo} alt="" />
              ) : (
                <b>{schule.name.slice(0, 1)}</b>
              )}
            </span>
            <span>
              <strong>{schule.name}</strong>
              <small>{t.lernenMit}</small>
            </span>
          </Link>
        ) : (
          <Link href="/" className="logo auth-logo" aria-label={t.zurStartseite}>
            <Logo hoehe={32} />
          </Link>
        )}
        <span className="auth-handy">{handy ?? t.handy}</span>
        <div className="auth-spruch">
          <h2>
            Be <span className="auth-mark">prepped.</span>
          </h2>
          <ul className="auth-liste" aria-hidden={standard}>
            {liste.map((p) => (
              <li key={p.text} className={p.stand ?? ""} aria-current={p.stand === "jetzt" ? "step" : undefined}>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        {schule ? (
          <p className="auth-mit-prepped">
            {t.plattformVon}{" "}
            <Link href="/" className="logo">
              <Logo hoehe={17} schlicht />
            </Link>
          </p>
        ) : (
          <p className="auth-fuss">
            {fuss ??
              (demo ? (
                <>
                  {t.keineSchule} <Link href="/demo">{t.demo}</Link>
                </>
              ) : (
                <>
                  {t.keineSchule} <Link href="/schulen">{t.findeSchule}</Link>
                </>
              ))}
          </p>
        )}
      </aside>
      <section className="auth-form">
        <div className="auth-ecke">
          <Link href="/" className="auth-zurueck">
            {t.zurueck}
          </Link>
          <FarbmodusKnopf start={modus} />
        </div>
        <div className="auth-inhalt">
          {vorTitel}
          {titel && (
            <div className="auth-kopf">
              <h1>{titel}</h1>
              {unter && <p className="leise">{unter}</p>}
            </div>
          )}
          {children}
        </div>
      </section>
    </main>
  );
}
