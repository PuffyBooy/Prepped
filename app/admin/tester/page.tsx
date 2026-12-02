import Link from "next/link";
import { inArray } from "drizzle-orm";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { db } from "@/lib/db";
import { schule, user } from "@/lib/db/schema";
import { schalterStand, testerListe } from "@/lib/schalter";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import SchalterZeile from "./SchalterZeile";
import TesterGruppe from "./TesterGruppe";

export const metadata = { title: "Tester & Schalter" };

const ROLLE: Record<string, string> = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" };

/**
 * Admin → Personen → Tester & Schalter (Etappe 3c): neue Funktionen stufenweise freischalten
 * (Aus · Nur Tester · Eine Schule · Alle, lib/schalter.ts) und die Tester-Gruppe pflegen.
 */
export default async function TesterSeite() {
  await adminPflicht();
  const [stand, tester] = await Promise.all([schalterStand(), testerListe()]);
  const schulIds = [...new Set(stand.map((s) => s.schuleId).filter((x): x is number => Boolean(x)))];
  const vonIds = [...new Set(stand.map((s) => s.geaendertVon).filter((x): x is string => Boolean(x)))];
  const [schulen, von] = await Promise.all([
    schulIds.length ? db.select({ id: schule.id, name: schule.name, ort: schule.ort }).from(schule).where(inArray(schule.id, schulIds)) : [],
    vonIds.length ? db.select({ id: user.id, name: user.username }).from(user).where(inArray(user.id, vonIds)) : [],
  ]);
  const schulName = new Map(schulen.map((s) => [s.id, [s.name, s.ort].filter(Boolean).join(", ")]));
  const vonName = new Map(von.map((v) => [v.id, v.name ?? ""]));

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel" id="schalter">
        <h2>Feature-Schalter</h2>
        <p className="leise klein">
          Neue Funktionen zuerst nur für Tester, dann für eine Schule, dann für alle. „Aus“ versteckt die Funktion für alle.
          Du als Admin siehst alles, was nicht „Aus“ ist. Änderungen gelten nach höchstens 30 Sekunden überall.
        </p>
        <div className="tabelle-wrap">
          <table className="schalter-tabelle">
            <thead>
              <tr>
                <th>Funktion</th>
                <th>Wer sieht sie?</th>
                <th>Zuletzt geändert</th>
              </tr>
            </thead>
            <tbody>
              {stand.map((s) => (
                <tr key={s.schluessel} data-schalter={s.schluessel}>
                  <td>
                    <b>{s.name}</b>
                    <div className="leise klein">{s.beschreibung}</div>
                    <div className="mono leise klein">{s.schluessel}</div>
                  </td>
                  <td>
                    <SchalterZeile schluessel={s.schluessel} name={s.name} stufe={s.stufe} schuleId={s.schuleId} schulName={s.schuleId ? (schulName.get(s.schuleId) ?? null) : null} />
                  </td>
                  <td className="klein">
                    {s.gespeichert ? (
                      <>
                        {datumMitZeit(s.geaendertAm)}
                        {s.geaendertVon && <div className="leise mono">{vonName.get(s.geaendertVon) ?? ""}</div>}
                      </>
                    ) : (
                      <span className="leise">noch nie (Vorgabe)</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" id="tester">
        <h2>
          Tester-Gruppe ({tester.length}) <BetaAbzeichen titel="Tester sehen neue Funktionen zuerst" />
        </h2>
        <p className="leise klein">
          Tester sehen alles, was auf „Nur Tester“ steht, und bekommen oben neben ihrem Namen das Abzeichen „Beta“. Hinzufügen
          per Suche (Name, Benutzername, E-Mail oder #Nummer) – oder unter <Link href="/admin/nutzer">Alle Personen</Link> mit „Tester“.
        </p>
        <TesterGruppe
          tester={tester.map((t) => ({
            id: t.id,
            name: [t.vorname, t.nachname].filter(Boolean).join(" ") || t.username || t.name,
            benutzername: t.username ?? "",
            nummer: t.nummer,
            rolle: ROLLE[t.rolle ?? "mitglied"] ?? "",
          }))}
        />
      </section>
    </div>
  );
}
