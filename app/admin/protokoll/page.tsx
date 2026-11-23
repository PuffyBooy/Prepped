import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import AutoFilter from "@/components/AutoFilter";
import { BEREICHE, protokollLesen, STUFEN } from "@/lib/protokoll";
import { datumMitZeit } from "@/lib/zeit";
import { adminPflicht } from "@/lib/session";

type Props = { searchParams: Promise<{ stufe?: string; bereich?: string; q?: string; seite?: string }> };

const STUFE_TEXT = { info: "Info", warnung: "Warnung", fehler: "Fehler" } as const;

/** Protokoll: was passiert ist (Anmeldungen, Einladungen, Rollen, Einstellungen, E-Mails …). 1 Jahr aufgehoben. */
export default async function ProtokollSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const p = await searchParams;
  const seite = Math.max(0, Number.parseInt(p.seite ?? "0", 10) || 0);
  const { eintraege, mehr } = await protokollLesen({ stufe: p.stufe, bereich: p.bereich, suche: p.q, seite });
  const link = (aend: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const alle = { stufe: p.stufe, bereich: p.bereich, q: p.q, ...aend };
    for (const [k, v] of Object.entries(alle)) if (v) q.set(k, v);
    const t = q.toString();
    return `/admin/protokoll${t ? `?${t}` : ""}`;
  };

  return (
    <section className="panel">
      <h2>Protokoll</h2>
      <p className="leise klein">
        Was im Hintergrund passiert: Anmeldungen, neue Accounts, Einladungen, Rollen, Passwörter, Einstellungen, E-Mails und Fehler. Einträge
        werden nach einem Jahr gelöscht, IP-Adressen nur gekürzt gespeichert.
      </p>
      <p className="leise klein">
        Jemand hat eine <b>Fehler-Nr.</b> bekommen? Gib sie ins Suchfeld ein – der Eintrag zeigt, was schiefgegangen ist.
      </p>
      <AutoFilter className="reihe" action="/admin/protokoll">
        <Auswahl className="eingabe" name="stufe" defaultValue={p.stufe ?? ""} style={{ width: "auto" }} aria-label="Stufe">
          <option value="">alle Stufen</option>
          {STUFEN.map((s) => (
            <option key={s} value={s}>
              {STUFE_TEXT[s]}
            </option>
          ))}
        </Auswahl>
        <Auswahl className="eingabe" name="bereich" defaultValue={p.bereich ?? ""} style={{ width: "auto" }} aria-label="Bereich">
          <option value="">alle Bereiche</option>
          {Object.entries(BEREICHE).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Auswahl>
        <input className="eingabe" name="q" type="search" defaultValue={p.q ?? ""} placeholder="Suchen (Name, Text, Fehler-Nr.) …" style={{ maxWidth: 240 }} aria-label="Suchen" />
        {(p.stufe || p.bereich || p.q) && (
          <Link href="/admin/protokoll" className="knopf geist klein">
            Zurücksetzen
          </Link>
        )}
      </AutoFilter>
      {eintraege.length === 0 ? (
        <p className="leise">Keine Einträge.</p>
      ) : (
        <div className="tabelle-wrap">
          <table className="protokoll">
            <thead>
              <tr>
                <th>Wann</th>
                <th>Stufe</th>
                <th>Bereich</th>
                <th>Was</th>
                <th>Wer</th>
              </tr>
            </thead>
            <tbody>
              {eintraege.map((e) => (
                <tr key={e.id} className={`stufe-${e.stufe}`}>
                  <td className="klein mono" style={{ whiteSpace: "nowrap" }}>
                    {datumMitZeit(e.zeit)}
                  </td>
                  <td>
                    <span className={`abzeichen ${e.stufe === "info" ? "grau" : ""}`}>{STUFE_TEXT[e.stufe as keyof typeof STUFE_TEXT] ?? e.stufe}</span>
                  </td>
                  <td className="klein">{BEREICHE[e.bereich as keyof typeof BEREICHE] ?? e.bereich}</td>
                  <td>{e.text}</td>
                  <td className="klein mono">
                    {e.wer || <span className="leise">System</span>}
                    {e.ip && <div className="leise">{e.ip}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="reihe">
        {seite > 0 && (
          <Link href={link({ seite: seite > 1 ? String(seite - 1) : undefined })} className="knopf geist klein">
            ← Neuere
          </Link>
        )}
        {mehr && (
          <Link href={link({ seite: String(seite + 1) })} className="knopf geist klein">
            Ältere →
          </Link>
        )}
      </div>
    </section>
  );
}
