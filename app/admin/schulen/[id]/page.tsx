import Link from "next/link";
import { notFound } from "next/navigation";
import { seitenUrl } from "@/lib/mail";
import KopierWert from "@/components/KopierWert";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { idAusText } from "@/lib/eingaben";
import { AKTIV_TAGE, mitgliederDerSchule, SCHUL_ROLLEN, SCHUL_STATUS, schuleZuId, schwelleLesen, STATUS_TEXT, type SchulRolle, type SchulStatus } from "@/lib/schulen";
import { kontaktVorlage, schulZahlen } from "@/lib/schulen-admin";
import { planDerSchule } from "@/lib/plaene-admin";
import { einstellungenVon } from "@/lib/schul-verwaltung";
import { adminPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import { bezugNamen, protokollKurz } from "@/lib/protokoll";
import ProtokollListe from "../../protokoll/Liste";
import { KiBudgetFormular, KontaktVorlage, SchulAdminFormular, SchuleFormular } from "../Formulare";
import BotschafterBereich from "@/app/schule/[slug]/verwalten/Botschafter";

export const metadata = { title: "Schule" };

/** Admin → Schulen → eine Schule: Angaben bearbeiten, Mitglieder (Zahlen + Liste), kontaktieren, Schul-Admin einladen. */
export default async function SchuleSeite({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ neu?: string }> }) {
  const ich = await adminPflicht();
  const id = idAusText((await params).id);
  const s = id ? await schuleZuId(id) : null;
  if (!s) notFound();
  const neu = (await searchParams).neu === "1";
  const [zahlen, mitglieder, schwelle, adresse, plaene, letzte] = await Promise.all([
    schulZahlen(s.id),
    mitgliederDerSchule(s.id),
    schwelleLesen(),
    seitenUrl(),
    planDerSchule(s.id),
    protokollKurz({ schuleId: s.id }, 5),
  ]);
  const letzteNamen = await bezugNamen(letzte);
  const vorlage = kontaktVorlage(s, zahlen, adresse.replace(/^https?:\/\//, ""));
  const name = (m: (typeof mitglieder)[number]) => [m.vorname, m.nachname].filter(Boolean).join(" ") || m.benutzername || `#${m.nummer}`;

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <div className="stapel" style={{ gap: 4 }}>
        <p className="klein">
          <Link href="/admin/schulen">← Alle Schulen</Link>
        </p>
        <h2 style={{ margin: 0 }}>{s.name}</h2>
        <p className="leise klein">
          {[s.plz, s.ort].filter(Boolean).join(" ")}
          {s.bundesland && ` · ${s.bundesland}`}
          {s.skz ? ` · SKZ ${s.skz}` : " · nicht im Schulverzeichnis"} · {STATUS_TEXT[s.status as SchulStatus] ?? s.status}
          {s.offiziell && " · offiziell"}
          {s.aufgelassenAm && ` · laut Verzeichnis aufgelassen (${datumKurz(s.aufgelassenAm)})`}
        </p>
        <p className="klein">
          <KopierWert wert={kurzIdAnzeigen("S", s.kurzId)} name="S-ID" />
        </p>
        <p className="reihe klein" style={{ gap: 12 }}>
          <Link href={`/schule/${s.slug}`}>Öffentliche Seite</Link>
          <Link href={`/schule/${s.slug}/verwalten`}>Bereich der Schule (verwalten)</Link>
        </p>
      </div>
      {neu && <p className="meldung ok">Schule angelegt.</p>}

      <section className="panel stapel" id="mitglieder">
        <h2>Mitglieder</h2>
        <div className="reihe schul-zahlen" style={{ gap: 16 }}>
          <span>
            <b data-zahl="mitglieder">{zahlen.mitglieder}</b> insgesamt
          </span>
          {(Object.keys(SCHUL_ROLLEN) as SchulRolle[]).map((r) => (
            <span key={r}>
              <b>{zahlen.proRolle[r] ?? 0}</b> {SCHUL_ROLLEN[r]}
            </span>
          ))}
          <span>
            <b data-zahl="aktive">{zahlen.aktive}</b> aktive Schüler ({AKTIV_TAGE} Tage)
            {zahlen.aktive >= schwelle && <span className="abzeichen schwelle-hinweis"> über der Schwelle</span>}
          </span>
          {zahlen.seit && <span className="leise">seit {datumKurz(zahlen.seit)}</span>}
        </div>
        {mitglieder.length > 0 && (
          <details>
            <summary>Liste ({mitglieder.length})</summary>
            <div className="tabelle-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Person</th>
                    <th>Rolle</th>
                    <th>Bestätigt</th>
                    <th>Zuletzt da</th>
                  </tr>
                </thead>
                <tbody>
                  {mitglieder.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {/* eine eigene Seite pro Person gibt es (noch) nicht – die Personenliste filtert nach dem Benutzernamen */}
                        <Link href={`/admin/nutzer?q=${encodeURIComponent(m.benutzername ?? String(m.nummer))}`}>{name(m)}</Link>
                        <span className="leise klein"> #{m.nummer}</span>
                      </td>
                      <td>{SCHUL_ROLLEN[m.rolle as SchulRolle] ?? m.rolle}</td>
                      <td className="klein">{m.bestaetigtDurch ? `${m.bestaetigtDurch}${m.bestaetigtAm ? ", " + datumKurz(m.bestaetigtAm) : ""}` : <span className="leise">nein</span>}</td>
                      <td className="klein">{m.zuletzt ? datumKurz(m.zuletzt) : <span className="leise">–</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </section>

      <BotschafterBereich schuleId={s.id} ich={ich} nurAnsehen={Boolean(ich.ansichtVon)} />

      <section className="panel stapel" id="kontakt">
        <h2>Kontakt</h2>
        <p className="leise klein">
          Eine Vorlage für die erste Mail an die Schule – nur mit Zahlen, ohne Namen.{s.webseite && <> Webseite der Schule: {s.webseite}</>}
        </p>
        <KontaktVorlage betreff={vorlage.betreff} text={vorlage.text} />
      </section>

      <section className="panel stapel" id="plan">
        <h2>Plan und KI-Budget</h2>
        <p className="klein" id="schul-plan">
          {plaene.length > 0 ? (
            <>
              Plan:{" "}
              {plaene.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && ", "}
                  <b>{p.planName}</b> {p.bis ? `bis ${datumKurz(p.bis)}` : "ohne Ende"}
                  {!p.aktiv && " (Plan ist aus)"}
                </span>
              ))}
              . Gilt für bestätigte Mitglieder. <Link href="/admin/plaene#zuweisungen">Pläne verwalten</Link>
            </>
          ) : (
            <>
              Kein Plan. <Link href={`/admin/plaene?schule=${s.id}#zuweisungen`}>Plan geben</Link>
            </>
          )}
        </p>
        <KiBudgetFormular id={s.id} wert={einstellungenVon(s).kiBudgetDollar ?? null} />
      </section>

      <section className="panel stapel" id="protokoll">
        <h2>Protokoll</h2>
        <p className="klein">
          <Link href={`/admin/protokoll?schule=${s.id}`}>Protokoll zu dieser Schule →</Link>
          <span className="leise"> – wer hat wann was an dieser Schule geändert oder freigegeben.</span>
        </p>
        {letzte.length ? <ProtokollListe eintraege={letzte} namen={letzteNamen} kurz /> : <p className="leise klein">Noch keine Einträge zu dieser Schule.</p>}
      </section>

      <section className="panel stapel">
        <h2>Schul-Admin</h2>
        <SchulAdminFormular id={s.id} />
      </section>

      <SchuleFormular
        id={s.id}
        status={SCHUL_STATUS.map((x) => ({ wert: x, text: STATUS_TEXT[x] }))}
        w={{
          name: s.name,
          ort: s.ort,
          plz: s.plz,
          strasse: s.strasse,
          bundesland: s.bundesland,
          schultyp: s.schultyp,
          status: s.status,
          offiziell: s.offiziell,
          subdomain: s.subdomain ?? "",
          mailDomains: s.mailDomains.join(", "),
        }}
      />
    </div>
  );
}
