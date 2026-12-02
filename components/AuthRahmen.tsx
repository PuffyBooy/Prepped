import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Logo from "@/components/Logo";
import { akzentVariablen } from "@/lib/schul-verwaltung";

/** Ein Punkt der Liste links: erledigt (ja), gerade dran (jetzt) oder offen */
export type AuthPunkt = { text: string; stand?: "ja" | "jetzt" };

/** Schule, über deren Seite man kommt (nur offizielle Schulen: Logo und Farbe) */
export type AuthSchule = { name: string; slug: string; logo: string | null; akzentfarbe: string | null };

const STANDARD_LISTE: AuthPunkt[] = [{ text: "Vokabeln", stand: "ja" }, { text: "Übersetzen", stand: "ja" }, { text: "Probetest" }];

/**
 * Login, Registrieren, Passwort vergessen: links die Marke (dunkel, „Be prepared.“ mit kleiner Checkliste – beim
 * Registrieren die Schritte), rechts das Formular. Mit `schule` Logo, Name und Farbe der Schule. Am Handy wird die
 * Marke zu einer schmalen Leiste oben (`handy` = kurzer Text rechts darin).
 */
export default function AuthRahmen({
  titel,
  unter,
  children,
  liste = STANDARD_LISTE,
  schule,
  fuss,
  handy = "Be prepared.",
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
  const farbe = schule ? akzentVariablen(schule.akzentfarbe) : null;
  return (
    <main className={`auth${schule ? " mit-schule" : ""}`} style={farbe ?? undefined} {...(farbe ? { "data-schule": "" } : {})}>
      <aside className="auth-marke">
        {schule ? (
          <Link href={`/schule/${schule.slug}`} className="auth-schule">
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
              <small>Lernen mit prepped</small>
            </span>
          </Link>
        ) : (
          <Link href="/" className="logo auth-logo" aria-label="Zur Startseite">
            <Logo hoehe={32} />
          </Link>
        )}
        <span className="auth-handy">{handy}</span>
        <div className="auth-spruch">
          <h2>
            Be <span>prepared.</span>
          </h2>
          <ul className="auth-liste" aria-hidden={liste === STANDARD_LISTE}>
            {liste.map((p) => (
              <li key={p.text} className={p.stand ?? ""} aria-current={p.stand === "jetzt" ? "step" : undefined}>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        {schule ? (
          <p className="auth-mit-prepped">
            Eine Lernplattform von{" "}
            <Link href="/" className="logo">
              <Logo hoehe={17} schlicht />
            </Link>
          </p>
        ) : (
          <p className="auth-fuss">
            {fuss ?? (
              <>
                Noch keine Schule dabei? <Link href="/demo">Demo ausprobieren</Link>
              </>
            )}
          </p>
        )}
      </aside>
      <section className="auth-form">
        <div className="auth-ecke">
          <FarbmodusWahl />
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
