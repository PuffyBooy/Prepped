import Link from "next/link";
import { inArray } from "drizzle-orm";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { db } from "@/lib/db";
import { schule, user } from "@/lib/db/schema";
import { GRUPPEN, schalterStand, STUFEN, testerListe, type SchalterGruppe, type SchalterStufe } from "@/lib/schalter";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import FreigabeKnopf from "./FreigabeKnopf";
import SchalterZeile from "./SchalterZeile";
import TesterGruppe from "./TesterGruppe";
import { schalterVerlauf, zuletztNotfall, type VerlaufEintrag } from "./verlauf";

export const metadata = { title: "Tester & Schalter" };

const ROLLE: Record<string, string> = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" };

/** Überblick oben: so viele Schalter stehen auf welcher Stufe */
const UEBERBLICK: [SchalterStufe, string][] = [
  ["tester", "Im Test (nur Tester)"],
  ["schule", "Eine Schule"],
  ["alle", "Alle (noch Beta)"],
  ["fertig", "Dauerhaft für alle"],
  ["aus", "Aus"],
];

/** Aufklappbarer Verlauf eines Schalters (letzte Einträge aus dem Protokoll) */
function Verlauf({ eintraege }: { eintraege: VerlaufEintrag[] | undefined }) {
  return (
    <details className="schalter-verlauf">
      <summary className="klein">Verlauf ({eintraege?.length ?? 0})</summary>
      {eintraege?.length ? (
        <ol className="klein">
          {eintraege.map((e) => (
            <li key={e.id}>
              <span className="mono leise">{datumMitZeit(e.zeit)}</span> {e.text.replace(/^Feature-Schalter „[^“]*“: /, "")}
              {e.wer && <span className="leise"> – {e.wer}</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="leise klein">Noch keine Änderungen.</p>
      )}
    </details>
  );
}

/**
 * Admin → Personen → Tester & Schalter (Etappe 3c): neue Funktionen stufenweise freischalten
 * (Aus · Nur Tester · Eine Schule · Alle, lib/schalter.ts), fertige dauerhaft freigeben (ohne „Beta“), im Notfall
 * abschalten oder zurück in den Test nehmen, und die Tester-Gruppe pflegen. Oben ein Überblick, pro Schalter ein Verlauf.
 */
export default async function TesterSeite() {
  await adminPflicht();
  const [stand, tester, verlauf] = await Promise.all([schalterStand(), testerListe(), schalterVerlauf()]);
  const schulIds = [...new Set(stand.map((s) => s.schuleId).filter((x): x is number => Boolean(x)))];
  const vonIds = [...new Set(stand.map((s) => s.geaendertVon).filter((x): x is string => Boolean(x)))];
  const [schulen, von] = await Promise.all([
    schulIds.length ? db.select({ id: schule.id, name: schule.name, ort: schule.ort }).from(schule).where(inArray(schule.id, schulIds)) : [],
    vonIds.length ? db.select({ id: user.id, name: user.username }).from(user).where(inArray(user.id, vonIds)) : [],
  ]);
  const schulName = new Map(schulen.map((s) => [s.id, [s.name, s.ort].filter(Boolean).join(", ")]));
  const vonName = new Map(von.map((v) => [v.id, v.name ?? ""]));

  // Aufteilen: „Dauerhaft freigegeben“ = Stufe fertig, dazu fertige Funktionen, die im Notfall abgeschaltet wurden
  // (Vorgabe „fertig“ oder zuletzt „Notfall: abschalten“). Alles andere ist „Im Test“.
  const istFertigBereich = (s: (typeof stand)[number]) => s.stufe === "fertig" || (s.stufe === "aus" && (s.vorgabe === "fertig" || zuletztNotfall(verlauf.get(s.schluessel))));
  const imTest = stand.filter((s) => !istFertigBereich(s));
  const fertig = stand.filter(istFertigBereich);
  const abgeschaltet = fertig.filter((s) => s.stufe === "aus").length;
  const gruppen = (Object.keys(GRUPPEN) as SchalterGruppe[])
    .map((g) => [g, fertig.filter((s) => (s.gruppe ?? "neu") === g).sort((x, y) => Number(y.stufe === "aus") - Number(x.stufe === "aus"))] as const)
    .filter(([, liste]) => liste.length > 0);
  const zahl = Object.fromEntries(STUFEN.map((st) => [st, stand.filter((s) => s.stufe === st).length])) as Record<SchalterStufe, number>;

  const geaendert = (s: (typeof stand)[number]) => {
    if (!s.gespeichert) return <span className="leise">noch nie (Vorgabe)</span>;
    return (
      <>
        {datumMitZeit(s.geaendertAm)}
        {s.geaendertVon && <div className="leise mono">{vonName.get(s.geaendertVon) ?? ""}</div>}
      </>
    );
  };

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel" id="schalter">
        <h2>Feature-Schalter</h2>
        <p className="leise klein">
          Neue Funktionen zuerst nur für Tester, dann für eine Schule, dann für alle. Passt alles, gibst du sie „dauerhaft für alle“
          frei – dann verschwindet das „Beta“-Abzeichen. „Aus“ versteckt die Funktion für alle. Du als Admin siehst alles, was nicht
          „Aus“ ist. Änderungen gelten nach höchstens 30 Sekunden überall.
        </p>
        <div className="zahlen schalter-zahlen" aria-label="Überblick">
          {UEBERBLICK.map(([st, text]) => (
            <div key={st} className={`zahl-kachel${st === "aus" && abgeschaltet > 0 ? " schalter-alarm" : ""}`} data-zahl={st}>
              <b>{zahl[st]}</b>
              <span>{text}</span>
              {st === "aus" && abgeschaltet > 0 && <span className="schalter-alarm-text">davon {abgeschaltet} fertige im Notfall abgeschaltet</span>}
            </div>
          ))}
        </div>

        <h3 id="schalter-test-titel">Im Test ({imTest.length})</h3>
        <p className="leise klein">Hier wählst du, wer die Funktion sieht. „Dauerhaft freigeben“, wenn sie fertig ist.</p>
        {imTest.length === 0 ? (
          <p className="leise">Gerade ist nichts im Test.</p>
        ) : (
          <div className="tabelle-wrap" id="schalter-test">
            <table className="schalter-tabelle" aria-labelledby="schalter-test-titel">
              <thead>
                <tr>
                  <th>Funktion</th>
                  <th>Wer sieht sie?</th>
                  <th>Zuletzt geändert</th>
                </tr>
              </thead>
              <tbody>
                {imTest.map((s) => (
                  <tr key={s.schluessel} data-schalter={s.schluessel} data-stufe={s.stufe}>
                    <td>
                      <b>{s.name}</b>
                      <div className="leise klein">{s.beschreibung}</div>
                      <div className="mono leise klein">{s.schluessel}</div>
                      <Verlauf eintraege={verlauf.get(s.schluessel)} />
                    </td>
                    <td>
                      <div className="stapel" style={{ gap: 8 }}>
                        <SchalterZeile schluessel={s.schluessel} name={s.name} stufe={s.stufe === "fertig" ? "alle" : s.stufe} schuleId={s.schuleId} schulName={s.schuleId ? (schulName.get(s.schuleId) ?? null) : null} />
                        <FreigabeKnopf schluessel={s.schluessel} stufe="fertig" text="Dauerhaft freigeben" frage="Wirklich dauerhaft freigeben?" aktion="freigeben" />
                      </div>
                    </td>
                    <td className="klein">
                      {geaendert(s)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h3 id="schalter-fertig-titel">Dauerhaft freigegeben ({fertig.length})</h3>
        <p className="leise klein">
          Fertige Funktionen für alle, ohne „Beta“. Macht eine Probleme: „Notfall: abschalten“ (sofort für alle aus) oder „Zurück in den Test“
          (nur noch Tester sehen sie).
        </p>
        <div id="schalter-fertig" className="stapel" style={{ gap: 14 }}>
          {fertig.length === 0 && <p className="leise">Noch nichts dauerhaft freigegeben.</p>}
          {gruppen.map(([g, liste]) => (
            <div key={g} className="stapel" style={{ gap: 6 }} data-gruppe={g}>
              <h4>{GRUPPEN[g]}</h4>
              <div className="tabelle-wrap">
                <table className="schalter-tabelle">
                  <tbody>
                    {liste.map((s) => {
                      const aus = s.stufe === "aus";
                      return (
                        <tr key={s.schluessel} data-schalter={s.schluessel} data-stufe={s.stufe} className={aus ? "schalter-abgeschaltet" : undefined}>
                          <td>
                            <b>{s.name}</b>
                            <div className="leise klein">{s.beschreibung}</div>
                            <div className="mono leise klein">{s.schluessel}</div>
                            <Verlauf eintraege={verlauf.get(s.schluessel)} />
                          </td>
                          <td>
                            {aus ? (
                              <span className="abzeichen warn" data-status="abgeschaltet">
                                Abgeschaltet
                              </span>
                            ) : (
                              <span className="abzeichen gruen" data-status="fertig">
                                Dauerhaft für alle
                              </span>
                            )}
                            <div className="klein" style={{ marginTop: 6 }}>
                              {geaendert(s)}
                            </div>
                          </td>
                          <td>
                            <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
                              {aus ? (
                                <FreigabeKnopf schluessel={s.schluessel} stufe="fertig" text="Wieder einschalten" frage="Wirklich wieder für alle einschalten?" art="haupt" aktion="wieder" />
                              ) : (
                                <>
                                  <FreigabeKnopf schluessel={s.schluessel} stufe="tester" text="Zurück in den Test" frage="Wirklich zurück in den Test (nur Tester)?" aktion="test" />
                                  <FreigabeKnopf schluessel={s.schluessel} stufe="aus" text="Notfall: abschalten" frage="Wirklich für alle abschalten?" art="warn" aktion="notfall" />
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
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
