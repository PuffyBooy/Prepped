import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Logo from "@/components/Logo";
import { basisDomain } from "@/lib/login-cookie";

/** Login und Registrieren: links die Marke (dunkel, mit kleiner Checkliste), rechts das Formular. */
export default function AuthRahmen({ titel, unter, children }: { titel: string; unter?: React.ReactNode; children: React.ReactNode }) {
  // die Demo ist auf prepped.at (proxy.ts leitet /demo dorthin um)
  const basis = basisDomain();
  const demo = basis ? `https://${basis}/demo` : "/demo";
  return (
    <main className="auth">
      <aside className="auth-marke" aria-hidden="false">
        <Link href="/login" className="logo auth-logo" aria-label="Zum Login">
          <Logo groesse={34} />
        </Link>
        <div className="auth-spruch">
          <h2>
            Be <span>prepared.</span>
          </h2>
          <ul className="auth-liste" aria-hidden>
            <li>Vokabeln</li>
            <li>Übersetzen</li>
            <li>Probetest</li>
          </ul>
        </div>
        <p className="auth-fuss">
          Noch keine Schule dabei? <a href={demo}>Demo ausprobieren</a>
        </p>
      </aside>
      <section className="auth-form">
        <div className="auth-ecke">
          <FarbmodusWahl />
        </div>
        <div className="auth-inhalt stapel">
          <div className="stapel" style={{ gap: 6 }}>
            <h1>{titel}</h1>
            {unter && <p className="leise">{unter}</p>}
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
