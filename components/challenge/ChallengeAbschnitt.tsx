import Link from "next/link";
import Avatar from "@/components/Avatar";
import SchalterBeta from "@/components/SchalterBeta";
import type { PersonBild } from "@/lib/avatar";
import { bilderVon } from "@/lib/profil";
import { schalterAn } from "@/lib/schalter";
import { challengesAn, challengesDerGruppe, MAX_LAUFEND, MAX_TAGE, probetestAuswahl, tagePlus, VORGABE_TAGE, type Challenge } from "@/lib/challenges";
import type { GruppenRechte } from "@/lib/gruppen";
import type { AktuellerNutzer } from "@/lib/session";
import { datumKurz, heuteInWien } from "@/lib/zeit";
import { ChallengeLoeschen, ChallengeStarten } from "./ChallengeTeile";

/**
 * Etappe 5 (Schalter „challenges“): Abschnitt „Challenges“ auf der Gruppenseite – laufende mit Countdown und „Mitmachen“,
 * beendete mit Rangliste, dazu „Challenge starten“ für Mitglieder. Nur in Gruppen (nicht in offiziellen Klassen).
 * Schalter aus → nichts.
 */
export default async function ChallengeAbschnitt({ ich, klasseId, art, rechte }: { ich: AktuellerNutzer; klasseId: number; art: string; rechte: GruppenRechte }) {
  if (art !== "gruppe" || !(await challengesAn(ich))) return null;
  const [{ laufend, beendet }, auswahl] = await Promise.all([
    challengesDerGruppe(klasseId),
    rechte.beitragen && !ich.demo ? probetestAuswahl(ich, klasseId) : Promise.resolve([]),
  ]);
  const heute = heuteInWien();
  // Etappe 8 (Schalter „avatar“): Profilbilder in der Rangliste
  const avatarAn = await schalterAn("avatar", ich);
  const bilder = avatarAn ? await bilderVon([...laufend, ...beendet].flatMap((c) => c.rangliste.map((r) => r.userId)), true) : new Map<string, PersonBild>();
  const darfLoeschen = (c: Challenge) => !ich.demo && !ich.ansichtVon && (rechte.mitgliederVerwalten || (rechte.beitragen && c.erstelltVon === ich.id));
  const mitmachen = rechte.beitragen && !ich.ansichtVon;
  if (!laufend.length && !beendet.length && !rechte.beitragen) return null;

  return (
    <section className="stapel" id="challenges" data-test="challenges">
      <div className="reihe" style={{ justifyContent: "space-between" }}>
        <h2>
          Challenges <SchalterBeta schalter="challenges" titel="Neue Funktion: Challenges (noch im Test)" />
        </h2>
      </div>
      <p className="leise klein" style={{ margin: 0 }}>
        Ein Probetest, den ihr bis zu einem Datum gemeinsam macht. Dein bestes Ergebnis zählt. In der Rangliste steht nur, wer mitgemacht hat.
      </p>

      {laufend.length === 0 ? (
        <p className="panel leise">Gerade läuft keine Challenge.</p>
      ) : (
        <ul className="wunsch-liste">
          {laufend.map((c) => (
            <li key={c.id} className="wunsch" data-challenge={c.id}>
              <div className="wunsch-kopf">
                <span className="abzeichen">{c.tage === 0 ? "endet heute" : c.tage === 1 ? "noch 1 Tag" : `noch ${c.tage} Tage`}</span>
                <span className="leise klein">bis {datumKurz(c.bis)}</span>
                {c.vonName && <span className="leise klein">gestartet von {c.vonName}</span>}
                <span className="leise klein">{c.rangliste.length === 1 ? "1 macht mit" : `${c.rangliste.length} machen mit`}</span>
              </div>
              <div className="reihe" style={{ justifyContent: "space-between" }}>
                <b className="wunsch-text">{c.titel}</b>
                <span className="reihe" style={{ gap: 6 }}>
                  {mitmachen && c.href && (
                    <Link href={c.href} className="knopf klein" data-test="mitmachen">
                      Mitmachen
                    </Link>
                  )}
                  {darfLoeschen(c) && <ChallengeLoeschen id={c.id} titel={c.titel} />}
                </span>
              </div>
              {c.rangliste.length > 0 && <Rangliste c={c} ichId={ich.id} bilder={bilder} />}
            </li>
          ))}
        </ul>
      )}

      {rechte.beitragen && !ich.demo && !ich.ansichtVon && (
        laufend.length >= MAX_LAUFEND ? (
          <p className="leise klein">Es laufen schon {MAX_LAUFEND} Challenges – eine neue geht, sobald eine vorbei ist.</p>
        ) : (
          <ChallengeStarten klasseId={klasseId} auswahl={auswahl.map((p) => ({ seiteId: p.seiteId, titel: p.titel, fachName: p.fachName }))} vorgabe={tagePlus(heute, VORGABE_TAGE)} min={heute} max={tagePlus(heute, MAX_TAGE)} />
        )
      )}

      {beendet.length > 0 && (
        <details className="panel" id="challenges-beendet">
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Beendete Challenges ({beendet.length})</summary>
          <div className="stapel" style={{ marginTop: 12 }}>
            {beendet.map((c) => (
              <div key={c.id} className="stapel" style={{ gap: 6 }} data-challenge={c.id}>
                <div className="reihe" style={{ justifyContent: "space-between" }}>
                  <span>
                    <b>{c.titel}</b> <span className="leise klein">· bis {datumKurz(c.bis)}</span>
                  </span>
                  {darfLoeschen(c) && <ChallengeLoeschen id={c.id} titel={c.titel} />}
                </div>
                {c.rangliste.length ? <Rangliste c={c} ichId={ich.id} bilder={bilder} /> : <span className="leise klein">Niemand hat mitgemacht.</span>}
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

/** Rangliste: Platz, Name, Prozent, Versuche – Platz 1–3 hervorgehoben, die eigene Zeile markiert */
function Rangliste({ c, ichId, bilder }: { c: Challenge; ichId: string; bilder: Map<string, PersonBild> }) {
  // gleiche Prozent = gleicher Platz (Platz = 1 + wie viele besser sind)
  const zeilen = c.rangliste.map((r) => ({ ...r, platz: 1 + c.rangliste.filter((x) => x.prozent > r.prozent).length }));
  return (
    <div className="tabelle-wrap">
      <table className="klein" data-test="rangliste">
        <thead>
          <tr>
            <th className="zahl">Platz</th>
            <th>Name</th>
            <th className="zahl">Ergebnis</th>
            <th className="zahl">Versuche</th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((r) => {
            const ich = r.userId === ichId;
            return (
              <tr
                key={r.userId}
                data-ich={ich ? "" : undefined}
                data-platz={r.platz}
                style={{ background: ich ? "var(--accent-soft)" : undefined, fontWeight: r.platz <= 3 ? 700 : undefined }}
              >
                <td className="zahl">{r.platz <= 3 ? <span className="abzeichen">{r.platz}.</span> : `${r.platz}.`}</td>
                <td>
                  <span className="person-zeile" style={{ gap: 8 }}>
                    {bilder.get(r.userId) && <Avatar bild={bilder.get(r.userId)!} groesse={22} />}
                    <span>
                      {r.name}
                      {ich && <span className="leise"> (du)</span>}
                    </span>
                  </span>
                </td>
                <td className="zahl">{r.prozent} %</td>
                <td className="zahl">{r.versuche}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
