import SchalterBeta from "@/components/SchalterBeta";
import { botschafterDerSchule } from "@/lib/einladungslinks";
import { schalterAn } from "@/lib/schalter";
import { mitgliederDerSchule } from "@/lib/schulen";
import type { AktuellerNutzer } from "@/lib/session";
import { BotschafterEntfernen, BotschafterMachen } from "./BotschafterKnoepfe";

/**
 * Botschafter:innen einer Schule (Etappe 5, Schalter „einladungslinks“): Liste mit der Zahl ihrer Einladungen über den
 * persönlichen Link (lib/einladungslinks.ts). Schul-Admin und Plattform-Admin können Personen der Schule dazu machen oder
 * entfernen (Schulrolle „botschafter“). Steht in der Schul-Verwaltung und im Admin bei der Schule.
 */
export default async function BotschafterBereich({ schuleId, ich, nurAnsehen }: { schuleId: number; ich: AktuellerNutzer; nurAnsehen: boolean }) {
  if (!(await schalterAn("einladungslinks", ich))) return null;
  const [liste, mitglieder] = await Promise.all([botschafterDerSchule(schuleId), mitgliederDerSchule(schuleId)]);
  const name = (p: { vorname: string; nachname: string; benutzername: string | null; nummer: number }) =>
    [p.vorname, p.nachname].filter(Boolean).join(" ") || p.benutzername || `#${p.nummer}`;
  // nur Schüler:innen (die Schulrolle ist eine: „Entfernen“ macht wieder Schüler:in – Lehrkräfte und Schul-Admins
  // behalten so ihre Rolle; wer sie trotzdem ändern will, nimmt die Personen-Liste)
  const waehlbar = mitglieder.filter((m) => m.rolle === "schueler").map((m) => ({ id: m.id, name: `${name(m)} (${m.benutzername ?? "#" + m.nummer})` }));
  return (
    <section className="panel stapel" id="botschafter">
      <h2>
        Botschafter:innen ({liste.length}) <SchalterBeta schalter="einladungslinks" titel="Neue Funktion, noch nicht für alle" />
      </h2>
      <p className="leise klein" style={{ margin: 0 }}>
        Botschafter:innen erzählen an der Schule von Prepped. Gezählt wird, wie viele sich über ihren persönlichen Einladungslink (Konto → Schule &amp; Klassen)
        registriert haben. Es gibt dafür keine Belohnung.
      </p>
      {liste.length === 0 ? (
        <p className="leise">Noch keine Botschafter:innen.</p>
      ) : (
        <div className="tabelle-wrap">
          <table id="botschafter-liste">
            <thead>
              <tr>
                <th>Person</th>
                <th>Einladungen</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liste.map((b) => (
                <tr key={b.id} data-botschafter={b.benutzername ?? ""}>
                  <td>
                    <b>{name(b)}</b>{" "}
                    <span className="mono leise klein">
                      {b.benutzername} · #{b.nummer}
                    </span>
                  </td>
                  <td data-anzahl={b.anzahl}>{b.anzahl}</td>
                  <td>{!nurAnsehen && <BotschafterEntfernen schuleId={schuleId} id={b.id} name={name(b)} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!nurAnsehen && <BotschafterMachen schuleId={schuleId} personen={waehlbar} />}
    </section>
  );
}
