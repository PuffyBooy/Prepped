import Link from "next/link";
import { notFound } from "next/navigation";
import { seitenUrl } from "@/lib/mail";
import KopierWert from "@/components/KopierWert";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { idAusText } from "@/lib/eingaben";
import { AKTIV_TAGE, mitgliederDerSchule, SCHUL_ROLLEN, SCHUL_STATUS, schuleZuId, schwelleLesen, type SchulRolle } from "@/lib/schulen";
import { spracheAktuell } from "@/lib/sprache-server";
import { kontaktVorlage, schulZahlen } from "@/lib/schulen-admin";
import { planDerSchule } from "@/lib/plaene-admin";
import { einstellungenVon } from "@/lib/schul-verwaltung";
import { adminPflicht } from "@/lib/session";
import { datumKurzIn } from "../../texte";
import { TEXTE } from "../texte";
import { bezugNamen, protokollKurz } from "@/lib/protokoll";
import ProtokollListe from "../../protokoll/Liste";
import { KiBudgetFormular, KontaktVorlage, SchulAdminFormular, SchuleFormular } from "../Formulare";
import BotschafterBereich from "@/app/schule/[slug]/verwalten/Botschafter";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].schuleMetaTitel };
}

/** Admin → Schulen → eine Schule: Angaben bearbeiten, Mitglieder (Zahlen + Liste), kontaktieren, Schul-Admin einladen. */
export default async function SchuleSeite({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ neu?: string }> }) {
  const ich = await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumKurz = (d: Date | string | null | undefined) => datumKurzIn(d, sprache);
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
          <Link href="/admin/schulen">{t.alleSchulen}</Link>
        </p>
        <h2 style={{ margin: 0 }}>{s.name}</h2>
        <p className="leise klein">
          {[s.plz, s.ort].filter(Boolean).join(" ")}
          {s.bundesland && ` · ${s.bundesland}`}
          {s.skz ? ` · SKZ ${s.skz}` : t.nichtImVerzeichnis} · {t.status[s.status] ?? s.status}
          {s.offiziell && t.offiziellKurz}
          {s.aufgelassenAm && t.aufgelassen(datumKurz(s.aufgelassenAm))}
        </p>
        <p className="klein">
          <KopierWert wert={kurzIdAnzeigen("S", s.kurzId)} name="S-ID" />
        </p>
        <p className="reihe klein" style={{ gap: 12 }}>
          <Link href={`/schule/${s.slug}`}>{t.oeffentlich}</Link>
          <Link href={`/schule/${s.slug}/verwalten`}>{t.bereich}</Link>
        </p>
      </div>
      {neu && <p className="meldung ok">{t.angelegt}</p>}

      <section className="panel stapel" id="mitglieder">
        <h2>{t.mitgliederTitel}</h2>
        <div className="reihe schul-zahlen" style={{ gap: 16 }}>
          <span>
            <b data-zahl="mitglieder">{zahlen.mitglieder}</b>
            {t.insgesamt}
          </span>
          {(Object.keys(SCHUL_ROLLEN) as SchulRolle[]).map((r) => (
            <span key={r}>
              <b>{zahlen.proRolle[r] ?? 0}</b> {t.schulRolle[r]}
            </span>
          ))}
          <span>
            <b data-zahl="aktive">{zahlen.aktive}</b>
            {t.aktiveSchueler(AKTIV_TAGE)}
            {zahlen.aktive >= schwelle && <span className="abzeichen schwelle-hinweis">{t.ueberSchwelleAbz}</span>}
          </span>
          {zahlen.seit && <span className="leise">{t.seit(datumKurz(zahlen.seit))}</span>}
        </div>
        {mitglieder.length > 0 && (
          <details>
            <summary>{t.liste(mitglieder.length)}</summary>
            <div className="tabelle-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t.person}</th>
                    <th>{t.rolle}</th>
                    <th>{t.bestaetigt}</th>
                    <th>{t.zuletzt}</th>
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
                      <td>{sprache === "de" ? (SCHUL_ROLLEN[m.rolle as SchulRolle] ?? m.rolle) : (t.schulRolle[m.rolle] ?? m.rolle)}</td>
                      <td className="klein">{m.bestaetigtDurch ? `${m.bestaetigtDurch}${m.bestaetigtAm ? ", " + datumKurz(m.bestaetigtAm) : ""}` : <span className="leise">{t.nein}</span>}</td>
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
        <h2>{t.kontakt}</h2>
        <p className="leise klein">
          {t.kontaktText}
          {s.webseite && t.webseite(s.webseite)}
        </p>
        <KontaktVorlage betreff={vorlage.betreff} text={vorlage.text} />
      </section>

      <section className="panel stapel" id="plan">
        <h2>{t.planTitel}</h2>
        <p className="klein" id="schul-plan">
          {plaene.length > 0 ? (
            <>
              {t.plan}{" "}
              {plaene.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && ", "}
                  <b>{p.planName}</b> {p.bis ? t.bis(datumKurz(p.bis)) : t.ohneEnde}
                  {!p.aktiv && t.planAus}
                </span>
              ))}
              {t.giltFuer}
              <Link href="/admin/plaene#zuweisungen">{t.planVerwalten}</Link>
            </>
          ) : (
            <>
              {t.keinPlan}
              <Link href={`/admin/plaene?schule=${s.id}#zuweisungen`}>{t.planGeben}</Link>
            </>
          )}
        </p>
        <KiBudgetFormular id={s.id} wert={einstellungenVon(s).kiBudgetDollar ?? null} />
      </section>

      <section className="panel stapel" id="protokoll">
        <h2>{t.protokoll}</h2>
        <p className="klein">
          <Link href={`/admin/protokoll?schule=${s.id}`}>{t.protokollLink}</Link>
          <span className="leise">{t.protokollText}</span>
        </p>
        {letzte.length ? <ProtokollListe eintraege={letzte} namen={letzteNamen} kurz /> : <p className="leise klein">{t.keinProtokoll}</p>}
      </section>

      <section className="panel stapel">
        <h2>{t.schulAdmin}</h2>
        <SchulAdminFormular id={s.id} />
      </section>

      <SchuleFormular
        id={s.id}
        status={SCHUL_STATUS.map((x) => ({ wert: x, text: t.status[x] }))}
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
