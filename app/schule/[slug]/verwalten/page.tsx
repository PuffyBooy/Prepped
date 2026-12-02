import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { darfSchuleVerwalten, mitgliederDerSchule, schuleZuSlug, STATUS_TEXT, type SchulStatus } from "@/lib/schulen";
import { einstellungenVon } from "@/lib/schul-verwaltung";
import { nutzerPflicht } from "@/lib/session";
import { AussehenFormular, BestaetigungFormular, EinstellungenFormular, PersonenListe } from "./Formulare";
import BotschafterBereich from "./Botschafter";

export const metadata: Metadata = { title: "Schule verwalten", robots: { index: false, follow: false } };

/**
 * Schul-Verwaltung (Etappe 2): nur Plattform-Admin und Schul-Admins dieser Schule (sonst 404, die Seite gibt es für
 * andere nicht). Aussehen nur für offizielle Schulen; Personen, Bestätigung (Mail-Domains, Schul-Code), Einstellungen.
 */
export default async function SchuleVerwalten({ params }: { params: Promise<{ slug: string }> }) {
  const ich = await nutzerPflicht();
  const s = await schuleZuSlug((await params).slug);
  if (!s || !(await darfSchuleVerwalten(ich, s.id))) notFound();
  const mitglieder = await mitgliederDerSchule(s.id);
  const e = einstellungenVon(s);
  const nurAnsehen = Boolean(ich.ansichtVon);

  return (
    <main className="seite stapel" style={{ maxWidth: 900 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">Schule verwalten</span>
        <h1>{s.name}</h1>
        <p className="reihe leise" style={{ gap: 8 }}>
          <span className={s.offiziell ? "abzeichen gruen" : "abzeichen grau"}>{s.offiziell ? "offiziell" : "inoffiziell"}</span>
          <span className="klein">{STATUS_TEXT[s.status as SchulStatus] ?? s.status}</span>
          <Link href={`/schule/${s.slug}`} className="klein">
            Öffentliche Seite ansehen
          </Link>
        </p>
        {nurAnsehen && <p className="hinweis">Du siehst die Seite nur an (als andere Person). Ändern geht hier nicht.</p>}
      </header>

      {s.offiziell ? (
        <section className="panel stapel" id="aussehen">
          <h2>Aussehen</h2>
          <p className="leise klein" style={{ margin: 0 }}>
            Das Grunddesign von Prepped bleibt für alle gleich. Eure Schule bringt Name, Logo und eine Akzentfarbe mit – sie erscheinen in der Kopfzeile
            bei allen, deren Hauptschule diese Schule ist.
          </p>
          <AussehenFormular schuleId={s.id} name={s.name} farbe={s.akzentfarbe} logo={s.logo} />
        </section>
      ) : (
        <section className="panel">
          <h2>Aussehen</h2>
          <p className="leise klein" style={{ margin: 0 }}>
            Logo und Akzentfarbe gibt es nur für offizielle Schulen. Diese Schule wird von Schülern genutzt und zeigt nur ihren Namen.
          </p>
        </section>
      )}

      <section className="panel stapel" id="personen">
        <h2>Personen ({mitglieder.length})</h2>
        <PersonenListe
          schuleId={s.id}
          ichId={ich.id}
          personen={mitglieder.map((m) => ({
            id: m.id,
            name: [m.vorname, m.nachname].filter(Boolean).join(" ") || m.benutzername || "—",
            benutzername: m.benutzername ?? "",
            nummer: m.nummer,
            email: m.email,
            rolle: m.rolle,
            bestaetigtDurch: m.bestaetigtDurch,
          }))}
        />
      </section>

      <BotschafterBereich schuleId={s.id} ich={ich} nurAnsehen={nurAnsehen} />

      <section className="panel stapel" id="bestaetigung">
        <h2>Bestätigung</h2>
        <p className="leise klein" style={{ margin: 0 }}>
          Wer sich mit einer Adresse eurer Mail-Domain registriert oder den Schul-Code eingibt, ist automatisch als Person dieser Schule bestätigt.
        </p>
        <BestaetigungFormular schuleId={s.id} domains={s.mailDomains} code={nurAnsehen ? null : s.code} codeDa={Boolean(s.code)} />
      </section>

      <section className="panel stapel" id="einstellungen">
        <h2>Einstellungen</h2>
        <p className="hinweis" style={{ margin: 0 }}>
          Diese Einstellungen werden gespeichert und gelten Schritt für Schritt – nicht alles wirkt schon sofort überall. Leere Felder = Vorgabe von Prepped.
        </p>
        <EinstellungenFormular
          schuleId={s.id}
          offiziell={s.offiziell}
          werte={{
            ki: e.ki !== false,
            uploadMaxMb: e.uploadMaxMb ?? null,
            mitschriften: e.loeschfristMonate?.mitschriften ?? null,
            abgaben: e.loeschfristMonate?.abgaben ?? null,
            tutorChats: e.loeschfristMonate?.tutorChats ?? null,
            avv: Boolean(e.avv),
            verantwortlich: e.verantwortlich ?? "",
          }}
        />
      </section>
    </main>
  );
}
