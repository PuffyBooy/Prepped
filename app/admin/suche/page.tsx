import Link from "next/link";
import { adminSuchen } from "@/lib/admin-suche";
import { adminPflicht } from "@/lib/session";

export const metadata = { title: "Suche" };

/**
 * Etappe 3c: Ergebnisseite der Admin-Suche (/admin/suche?q=…) – alle Treffer, gruppiert nach Personen, Schulen,
 * Klassen & Gruppen, Kurse, Fächer & Themen und Admin-Seiten (je höchstens 50). Das Suchfeld oben führt mit Enter hierher.
 */
export default async function AdminSucheSeite({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await adminPflicht();
  const q = String((await searchParams).q ?? "").trim().slice(0, 80);
  const gruppen = q ? await adminSuchen(q, 50) : [];
  const anzahl = gruppen.reduce((s, g) => s + g.eintraege.length, 0);

  return (
    <div className="stapel" style={{ gap: 18 }}>
      <form className="reihe" role="search" action="/admin/suche">
        <input className="eingabe" style={{ maxWidth: 420 }} type="search" name="q" defaultValue={q} placeholder="Name, #Nummer, E-Mail, Schule, Klasse, Kurs, Thema …" aria-label="Suchbegriff" />
        <button className="knopf geist klein" type="submit">
          Suchen
        </button>
      </form>
      {!q ? (
        <p className="leise">Gib oben einen Namen, eine #Nummer, eine E-Mail-Adresse, eine Schule, Klasse, einen Kurs oder ein Thema ein. Tipp: „/“ springt auf jeder Admin-Seite ins Suchfeld.</p>
      ) : anzahl === 0 ? (
        <p className="panel leise" id="admin-suche-nichts">
          Nichts gefunden zu „{q}“. Tipp: weniger Wörter oder nur einen Teil des Namens eingeben.
        </p>
      ) : (
        <>
          <p className="leise klein" id="admin-suche-anzahl">
            {anzahl === 1 ? "1 Treffer" : `${anzahl} Treffer`} zu „{q}“
          </p>
          <div className="admin-suche-ergebnis">
            {gruppen.map((g) => (
              <section key={g.id} className="panel stapel" style={{ gap: 4 }} data-gruppe={g.id}>
                <h2>
                  {g.name} <span className="leise klein">{g.eintraege.length >= 50 ? "50+" : g.eintraege.length}</span>
                </h2>
                <ul className="admin-suche-treffer">
                  {g.eintraege.map((t) => (
                    <li key={t.href + t.titel}>
                      <Link href={t.href}>
                        <b>{t.titel}</b>
                      </Link>
                      {t.unter && <span className="leise klein">{t.unter}</span>}
                      {t.aktionen && t.aktionen.length > 0 && (
                        <span className="admin-suche-aktionen klein">
                          {t.aktionen.map((a) => (
                            <Link key={a.href} href={a.href}>
                              {a.text}
                            </Link>
                          ))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
