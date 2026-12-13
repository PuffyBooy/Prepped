import type { Metadata } from "next";
import Link from "next/link";
import Abgeschaltet from "@/components/Abgeschaltet";
import Avatar from "@/components/Avatar";
import { EinladeRahmen, EinladeSticker } from "@/components/EinladeSchmuck";
import SchalterBeta from "@/components/SchalterBeta";
import Kopieren from "@/app/konto/Kopieren";
import { TeilenLink } from "@/components/NutzungPunkt";
import { FRIST_TAGE, LERNTAGE, MONATS_GRENZE, programmstand, STUFEN, type MeineEinladung } from "@/lib/einladen-programm";
import { einladeCodeVon } from "@/lib/einladungslinks";
import { qrSvg } from "@/lib/einladungen";
import { seitenUrl } from "@/lib/mail";
import { datumLang } from "@/lib/oeffentlich";
import { bildVon } from "@/lib/profil";
import { schalterAn } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import { meldung } from "@/lib/texte/meldungen";
import { spracheAktuell } from "@/lib/sprache-server";
import RahmenWahl from "./RahmenWahl";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

function wasFehlt(e: MeineEinladung, t: (typeof TEXTE)["de"]): string {
  if (e.zustand === "echt") return t.fehlt.echt(LERNTAGE);
  if (e.zustand === "monat") return t.fehlt.monat(MONATS_GRENZE);
  if (e.zustand === "pruefung") return t.fehlt.pruefung;
  if (e.zustand === "gesperrt" || e.zustand === "abgelaufen") return e.zustand === "abgelaufen" ? t.fehlt.abgelaufen(LERNTAGE, FRIST_TAGE) : t.fehlt.gesperrt;
  // neutral: ob die Mail oder (unter 14) die Eltern-Zustimmung fehlt, verraten wir nicht (kein Hinweis aufs Alter)
  if (!e.startklar) return t.fehlt.nichtStartklar;
  const fehlt = LERNTAGE - e.lerntage;
  return t.fehlt.laeuft(fehlt, e.tageRest);
}

/**
 * Etappe 9 · „Freunde einladen“ (Schalter „einladen_programm“, lib/einladen-programm.ts; Entwurf ideen.html#einladen):
 * Wunsch-Link /e/<benutzername> und Kurz-Link /e/<code>, QR, Fortschritt zur nächsten Stufe, Liste der Einladungen
 * (nur Vorname, ob die Anmeldung fertig ist, und die Lerntage – wie auf /eingeladen versprochen), Belohnungen und Plus-Guthaben (läuft erst nach der Startphase).
 */
export default async function FreundeSeite() {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  // der Link selbst hängt am Schalter „einladungslinks“ (Etappe 5)
  if (!(await schalterAn("einladungslinks", ich))) return <Abgeschaltet />;
  if (ich.demo) {
    return (
      <main className="seite" style={{ maxWidth: 640 }}>
        <section className="panel">
          <h1>{t.titel}</h1>
          <p>{t.demo}</p>
        </section>
      </main>
    );
  }
  const code = await einladeCodeVon(ich.id, !ich.ansichtVon);
  const [stand, wunsch, kurz, bild] = await Promise.all([
    programmstand(ich.id),
    ich.ohneBenutzername ? Promise.resolve("") : seitenUrl(`/e/${ich.benutzername}`),
    code ? seitenUrl(`/e/${code}`) : Promise.resolve(""),
    bildVon(ich.id, await schalterAn("avatar", ich)),
  ]);
  const link = wunsch || kurz;
  const qr = link ? await qrSvg(link) : "";
  const naechste = stand.naechste;
  const vorher = [...STUFEN].reverse().find((s) => s.leute <= stand.echt)?.leute ?? 0;
  const anteil = naechste ? Math.round(((stand.echt - vorher) / (naechste.leute - vorher)) * 100) : 100;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(t.whatsapp(link))}`;

  return (
    <main className="seite stapel" style={{ maxWidth: 860, gap: 20 }} id="freunde">
      <div>
        <h1>
          {t.titel} <SchalterBeta schalter="einladen_programm" titel={t.beta} />
        </h1>
        <p className="leise">{t.lead}</p>
      </div>

      <section className="sticker lime stapel" id="freunde-link">
        <h2 style={{ margin: 0 }}>{t.linkTitel}</h2>
        {link ? (
          <>
            <div className="reihe" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-start" }}>
              <code className="mono" id="wunsch-link" style={{ overflowWrap: "anywhere", fontSize: 18 }}>
                {link}
              </code>
              <Kopieren text={link} label={t.kopieren} einladung="freunde" />
              <TeilenLink weg="whatsapp" ort="freunde" className="knopf geist klein" href={whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </TeilenLink>
            </div>
            {wunsch && kurz && (
              <p className="klein">
                {t.kurzLink}
                <span className="mono" id="kurz-link">
                  {kurz}
                </span>
                {t.selbesZiel}
              </p>
            )}
            <div className="einladen-qr" style={{ maxWidth: 160, background: "#fff", borderRadius: 12 }} dangerouslySetInnerHTML={{ __html: qr }} />
          </>
        ) : (
          <p>{t.keinLink}</p>
        )}
      </section>

      <div className="zahlen">
        <div className="zahl-kachel" id="freunde-anzahl">
          <b>{stand.einladungen.length}</b>
          <span>{t.einladungen(stand.einladungen.length)}</span>
        </div>
        <div className="zahl-kachel" id="freunde-echt" data-echt={stand.echt}>
          <b>{stand.echt}</b>
          <span>{t.echtDabei}</span>
        </div>
        <div className="zahl-kachel" id="freunde-guthaben" data-tage={stand.guthabenTage}>
          <b>{t.tage(stand.guthabenTage)}</b>
          <span>{t.guthabenAb(datumLang(stand.guthabenAb, sprache))}</span>
        </div>
      </div>

      <section className="panel stapel" id="freunde-leiter">
        <h2>{t.leiter}</h2>
        <p id="freunde-naechste">
          {naechste ? (
            <>
              {t.nochBis(naechste.leute - stand.echt)[0]}
              <b>{naechste.leute - stand.echt}</b>
              {t.nochBis(naechste.leute - stand.echt)[1]}
              {t.stufen?.[naechste.leute]?.titel ?? naechste.titel}
              {t.nochBis(naechste.leute - stand.echt)[2]}
            </>
          ) : (
            <>{t.ganzOben}</>
          )}
        </p>
        <div className="balken" aria-hidden>
          <i style={{ width: `${Math.max(0, Math.min(100, anteil))}%` }} />
        </div>
        <ol className="stapel" style={{ listStyle: "none", padding: 0, margin: 0, gap: 8 }}>
          {STUFEN.map((s) => {
            const da = stand.erreicht.includes(s.leute);
            const st = t.stufen?.[s.leute] ?? s;
            return (
              <li key={s.leute} className="reihe" data-stufe={s.leute} data-erreicht={da ? "ja" : "nein"} style={{ gap: 12, justifyContent: "flex-start", alignItems: "flex-start" }}>
                <span className={`konto-tag ${da ? "lime" : ""}`} style={{ minWidth: 92, justifyContent: "center" }}>
                  {da ? t.geschafft : t.noch(Math.max(0, s.leute - stand.echt))}
                </span>
                <div>
                  <b>
                    {t.leute(s.leute)} · {st.titel}
                  </b>
                  <div className="leise klein">
                    {st.belohnung}
                    {st.plusText ? t.aufsGuthaben(st.plusText) : ""}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {stand.erreicht.length > 0 && (
        <section className="panel stapel" id="freunde-belohnungen">
          <h2>{t.freigeschaltet}</h2>
          <div className="reihe" style={{ gap: 16, justifyContent: "flex-start", flexWrap: "wrap" }}>
            <EinladeRahmen rahmen={stand.erreicht.includes(3) ? (stand.rahmen ?? "limette") : "limette"}>
              <Avatar bild={bild} groesse={64} />
            </EinladeRahmen>
            <EinladeSticker stufen={stand.erreicht} />
          </div>
          <p className="leise klein">{t.stickerHinweis}</p>
          {stand.erreicht.includes(3) && !ich.ansichtVon && (
            <>
              <b>{t.rahmenFarbe}</b>
              <RahmenWahl start={stand.rahmen} />
            </>
          )}
        </section>
      )}

      <section className="panel stapel" id="freunde-liste">
        <h2>{t.deineEinladungen}</h2>
        {stand.einladungen.length === 0 ? (
          <p className="leise">{t.niemand}</p>
        ) : (
          <ul className="stapel" style={{ listStyle: "none", padding: 0, margin: 0, gap: 10 }}>
            {stand.einladungen.map((e) => (
              <li key={e.id} className="reihe" data-zustand={e.zustand} style={{ gap: 12, justifyContent: "space-between", flexWrap: "wrap" }}>
                <div>
                  <b>{e.vorname}</b>
                  <div className="leise klein">{wasFehlt(e, t)}</div>
                </div>
                <span className={`konto-tag ${e.zustand === "echt" ? "gut" : e.zustand === "laeuft" || e.zustand === "monat" ? "hinweis" : ""}`}>{t.zustand[e.zustand]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {stand.guthaben.length > 0 && (
        <section className="panel stapel" id="freunde-guthaben-liste">
          <h2>{t.guthabenTitel}</h2>
          <ul className="stapel" style={{ paddingLeft: 18, margin: 0, gap: 4 }}>
            {stand.guthaben.map((g, i) => (
              <li key={i}>{t.guthabenZeile(g.tage, meldung(g.grund, sprache))}</li>
            ))}
          </ul>
          <p className="leise klein">
            {t.guthabenText(datumLang(stand.guthabenAb, sprache))}
          </p>
        </section>
      )}

      <section className="panel stapel" id="freunde-regeln">
        <h2>{t.regelnTitel}</h2>
        <p>
          {t.regeln(LERNTAGE, FRIST_TAGE)}
        </p>
        <p className="leise klein">
          {t.regelnKlein(MONATS_GRENZE)}
        </p>
        <p className="leise klein">
          {t.alterLink}
          <Link href="/konto/schule#einladen">{t.alterLinkZiel}</Link>.
        </p>
      </section>
    </main>
  );
}
