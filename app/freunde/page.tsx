import type { Metadata } from "next";
import Link from "next/link";
import Abgeschaltet from "@/components/Abgeschaltet";
import Avatar from "@/components/Avatar";
import { EinladeRahmen, EinladeSticker } from "@/components/EinladeSchmuck";
import SchalterBeta from "@/components/SchalterBeta";
import Kopieren from "@/app/konto/Kopieren";
import { FRIST_TAGE, LERNTAGE, MONATS_GRENZE, programmstand, STUFEN, type MeineEinladung } from "@/lib/einladen-programm";
import { einladeCodeVon } from "@/lib/einladungslinks";
import { qrSvg } from "@/lib/einladungen";
import { seitenUrl } from "@/lib/mail";
import { datumLang } from "@/lib/oeffentlich";
import { bildVon } from "@/lib/profil";
import { schalterAn } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import RahmenWahl from "./RahmenWahl";

export const metadata: Metadata = { title: "Freunde einladen" };

const ZUSTAND: Record<MeineEinladung["zustand"], string> = {
  echt: "zählt",
  monat: "zählt im nächsten Monat",
  laeuft: "läuft",
  abgelaufen: "zählt nicht (Frist vorbei)",
  pruefung: "wird geprüft",
  gesperrt: "zählt nicht",
};

function wasFehlt(e: MeineEinladung): string {
  if (e.zustand === "echt") return `Anmeldung fertig und an ${LERNTAGE} Tagen gelernt.`;
  if (e.zustand === "monat") return `Echt dabei – diesen Monat sind schon ${MONATS_GRENZE} gezählt.`;
  if (e.zustand === "pruefung") return "Wir schauen uns diese Einladung kurz an.";
  if (e.zustand === "gesperrt" || e.zustand === "abgelaufen") return e.zustand === "abgelaufen" ? `Nicht an ${LERNTAGE} Tagen in ${FRIST_TAGE} Tagen gelernt.` : "Diese Einladung zählt nicht.";
  // neutral: ob die Mail oder (unter 14) die Eltern-Zustimmung fehlt, verraten wir nicht (kein Hinweis aufs Alter)
  if (!e.startklar) return "Angemeldet, aber noch nicht ganz startklar.";
  const fehlt = LERNTAGE - e.lerntage;
  return `Noch ${fehlt} ${fehlt === 1 ? "Lerntag" : "Lerntage"}, ${e.tageRest} ${e.tageRest === 1 ? "Tag" : "Tage"} Zeit.`;
}

/**
 * Etappe 9 · „Freunde einladen“ (Schalter „einladen_programm“, lib/einladen-programm.ts; Entwurf ideen.html#einladen):
 * Wunsch-Link /e/<benutzername> und Kurz-Link /e/<code>, QR, Fortschritt zur nächsten Stufe, Liste der Einladungen
 * (nur Vorname, ob die Anmeldung fertig ist, und die Lerntage – wie auf /eingeladen versprochen), Belohnungen und Plus-Guthaben (läuft erst nach der Startphase).
 */
export default async function FreundeSeite() {
  const ich = await nutzerPflicht();
  // der Link selbst hängt am Schalter „einladungslinks“ (Etappe 5)
  if (!(await schalterAn("einladungslinks", ich))) return <Abgeschaltet />;
  if (ich.demo) {
    return (
      <main className="seite" style={{ maxWidth: 640 }}>
        <section className="panel">
          <h1>Freunde einladen</h1>
          <p>In der Demo gibt es keinen Einladungslink – an eurer Schule schon.</p>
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
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Lern mit mir auf Prepped – über meinen Link bekommst du +7 Tage Plus: ${link}`)}`;

  return (
    <main className="seite stapel" style={{ maxWidth: 860, gap: 20 }} id="freunde">
      <div>
        <h1>
          Freunde einladen <SchalterBeta schalter="einladen_programm" titel="Neue Funktion, noch nicht für alle" />
        </h1>
        <p className="leise">Bring Leute mit, mit denen du lernst. Beide Seiten bekommen etwas.</p>
      </div>

      <section className="sticker lime stapel" id="freunde-link">
        <h2 style={{ margin: 0 }}>Dein Link, dein Name</h2>
        {link ? (
          <>
            <div className="reihe" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-start" }}>
              <code className="mono" id="wunsch-link" style={{ overflowWrap: "anywhere", fontSize: 18 }}>
                {link}
              </code>
              <Kopieren text={link} label="Kopieren" />
              <a className="knopf geist klein" href={whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </div>
            {wunsch && kurz && (
              <p className="klein">
                Kurz-Link: <span className="mono" id="kurz-link">{kurz}</span> – führt zum selben Ziel.
              </p>
            )}
            <div className="einladen-qr" style={{ maxWidth: 160, background: "#fff", borderRadius: 12 }} dangerouslySetInnerHTML={{ __html: qr }} />
          </>
        ) : (
          <p>Noch kein Link angelegt.</p>
        )}
      </section>

      <div className="zahlen">
        <div className="zahl-kachel" id="freunde-anzahl">
          <b>{stand.einladungen.length}</b>
          <span>{stand.einladungen.length === 1 ? "Einladung" : "Einladungen"}</span>
        </div>
        <div className="zahl-kachel" id="freunde-echt" data-echt={stand.echt}>
          <b>{stand.echt}</b>
          <span>echt dabei</span>
        </div>
        <div className="zahl-kachel" id="freunde-guthaben" data-tage={stand.guthabenTage}>
          <b>{stand.guthabenTage} Tage</b>
          <span>Plus-Guthaben, läuft ab {datumLang(stand.guthabenAb)}</span>
        </div>
      </div>

      <section className="panel stapel" id="freunde-leiter">
        <h2>Deine Leiter</h2>
        <p id="freunde-naechste">
          {naechste ? (
            <>
              Noch <b>{naechste.leute - stand.echt}</b> {naechste.leute - stand.echt === 1 ? "Person" : "Leute"} bis „{naechste.titel}“.
            </>
          ) : (
            <>Ganz oben angekommen. Danke!</>
          )}
        </p>
        <div className="balken" aria-hidden>
          <i style={{ width: `${Math.max(0, Math.min(100, anteil))}%` }} />
        </div>
        <ol className="stapel" style={{ listStyle: "none", padding: 0, margin: 0, gap: 8 }}>
          {STUFEN.map((s) => {
            const da = stand.erreicht.includes(s.leute);
            return (
              <li key={s.leute} className="reihe" data-stufe={s.leute} data-erreicht={da ? "ja" : "nein"} style={{ gap: 12, justifyContent: "flex-start", alignItems: "flex-start" }}>
                <span className={`konto-tag ${da ? "lime" : ""}`} style={{ minWidth: 92, justifyContent: "center" }}>
                  {da ? "geschafft" : `noch ${Math.max(0, s.leute - stand.echt)}`}
                </span>
                <div>
                  <b>
                    {s.leute} {s.leute === 1 ? "Freund:in" : "Leute"} · {s.titel}
                  </b>
                  <div className="leise klein">
                    {s.belohnung}
                    {s.plusText ? ` · ${s.plusText} aufs Guthaben` : ""}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {stand.erreicht.length > 0 && (
        <section className="panel stapel" id="freunde-belohnungen">
          <h2>Schon freigeschaltet</h2>
          <div className="reihe" style={{ gap: 16, justifyContent: "flex-start", flexWrap: "wrap" }}>
            <EinladeRahmen rahmen={stand.erreicht.includes(3) ? (stand.rahmen ?? "limette") : "limette"}>
              <Avatar bild={bild} groesse={64} />
            </EinladeRahmen>
            <EinladeSticker stufen={stand.erreicht} />
          </div>
          <p className="leise klein">Sticker und Rahmen sehen Leute aus deinen Gruppen in deinem Profil.</p>
          {stand.erreicht.includes(3) && !ich.ansichtVon && (
            <>
              <b>Farbe deines Rahmens</b>
              <RahmenWahl start={stand.rahmen} />
            </>
          )}
        </section>
      )}

      <section className="panel stapel" id="freunde-liste">
        <h2>Deine Einladungen</h2>
        {stand.einladungen.length === 0 ? (
          <p className="leise">Noch niemand. Schick deinen Link in die Klassengruppe.</p>
        ) : (
          <ul className="stapel" style={{ listStyle: "none", padding: 0, margin: 0, gap: 10 }}>
            {stand.einladungen.map((e) => (
              <li key={e.id} className="reihe" data-zustand={e.zustand} style={{ gap: 12, justifyContent: "space-between", flexWrap: "wrap" }}>
                <div>
                  <b>{e.vorname}</b>
                  <div className="leise klein">{wasFehlt(e)}</div>
                </div>
                <span className={`konto-tag ${e.zustand === "echt" ? "gut" : e.zustand === "laeuft" || e.zustand === "monat" ? "hinweis" : ""}`}>{ZUSTAND[e.zustand]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {stand.guthaben.length > 0 && (
        <section className="panel stapel" id="freunde-guthaben-liste">
          <h2>Dein Plus-Guthaben</h2>
          <ul className="stapel" style={{ paddingLeft: 18, margin: 0, gap: 4 }}>
            {stand.guthaben.map((g, i) => (
              <li key={i}>
                +{g.tage} Tage · {g.grund}
              </li>
            ))}
          </ul>
          <p className="leise klein">
            Plus ist bis zum Ende der Startphase für alle gratis. Dein Guthaben startet am {datumLang(stand.guthabenAb)} und hängt sich ohne Lücke an. Es startet kein
            Abo.
          </p>
        </section>
      )}

      <section className="panel stapel" id="freunde-regeln">
        <h2>Wann zählt eine Einladung?</h2>
        <p>
          Erst, wenn die Person echt dabei ist: Anmeldung fertig (Mail bestätigt) und an {LERNTAGE} verschiedenen Tagen gelernt, innerhalb von {FRIST_TAGE} Tagen nach der Anmeldung.
          Ein Lerntag ist ein Tag mit einer geöffneten Lernseite oder einer Übung.
        </p>
        <p className="leise klein">
          Pro Monat zählen höchstens {MONATS_GRENZE} Einladungen, der Rest im nächsten Monat. Eingeladene sehen von dir nur Vorname und Profilbild. Du siehst von
          ihnen nur den Vornamen, ob die Anmeldung fertig ist und an wie vielen Tagen sie gelernt haben. Eigene Zweit-Konten zählen nicht.
        </p>
        <p className="leise klein">
          Deinen alten Link findest du weiter unter <Link href="/konto/schule#einladen">Konto → Schule &amp; Klassen</Link>.
        </p>
      </section>
    </main>
  );
}
