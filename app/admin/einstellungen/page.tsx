import Link from "next/link";
import { ChatFristFormular, KlassenCodeFormular, TageslimitFormular } from "./EinstellungenFormulare";
import MailFormular from "./MailFormular";
import RechtlichesFormular from "./RechtlichesFormular";
import { chatAufbewahrungLesen, klassenCodeLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import { EREIGNISSE, type Ereignis, letzteMails, mailBereit, mailEinstellungenLesen, mailKonfigLesen } from "@/lib/mail";
import { datumMitZeit } from "@/lib/zeit";
import MailListe from "./MailListe";
import MailZugangFormular from "./MailZugangFormular";
import { betreiberLesen, fehlendeAngaben, HOSTING_VORSCHLAG, kiAnbieterLesen } from "@/lib/rechtliches";
import { KI_MODELLE, tutorEinstellungenLesen } from "@/lib/tutor";
import ErinnerungenFormular from "./ErinnerungenFormular";
import KiFormular from "./KiFormular";
import { ERINNERUNG_ARTEN, erinnerungEinstellungenLesen, type ErinnerungArt } from "@/lib/erinnerungen";

const BEREICHE = [
  { id: "registrierung", name: "Registrierung" },
  { id: "email", name: "E-Mail" },
  { id: "tutor", name: "KI-Tutor" },
  { id: "rechtliches", name: "Impressum & Datenschutz" },
];

/** Zeile „was ist eingestellt“ mit grünem Haken oder Hinweis */
function Status({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={`status-punkt ${ok ? "ok" : "fehlt"}`}>
      <span aria-hidden>{ok ? "✓" : "!"}</span> {children}
    </span>
  );
}

export default async function EinstellungenSeite() {
  const [code, limit, chatTage, fehlt, betreiber, ki, mail, zugang, mailAn, mails] = await Promise.all([
    klassenCodeLesen(),
    tageslimitLesen(),
    chatAufbewahrungLesen(),
    fehlendeAngaben(),
    betreiberLesen(),
    kiAnbieterLesen(),
    mailEinstellungenLesen(),
    mailKonfigLesen(),
    mailBereit(),
    letzteMails(25),
  ]);
  const tutorEinstellungen = await tutorEinstellungenLesen();
  const erinnerungen = await erinnerungEinstellungenLesen();

  return (
    <div className="stapel">
      <nav className="sprung-nav" aria-label="Bereiche der Einstellungen">
        {BEREICHE.map((b) => (
          <a key={b.id} href={`#${b.id}`}>
            {b.name}
          </a>
        ))}
      </nav>

      <section className="panel einstellung-ueberblick">
        <h2>Auf einen Blick</h2>
        <div className="status-liste">
          <Status ok={Boolean(code)}>{code ? "Allgemeiner Klassen-Code gesetzt" : "Kein allgemeiner Klassen-Code"}</Status>
          <Status ok={mailAn}>{mailAn ? `E-Mail an (${zugang.absender})` : "E-Mail nicht eingerichtet"}</Status>
          <Status ok={tutorEinstellungen.apiKeyVorhanden}>{tutorEinstellungen.apiKeyVorhanden ? "KI-Tutor an" : "KI-Tutor aus (kein API-Key)"}</Status>
          <Status ok={fehlt.length === 0}>{fehlt.length === 0 ? "Impressum vollständig" : `Impressum: es fehlt ${fehlt.join(", ")}`}</Status>
        </div>
      </section>

      <section id="registrierung" className="panel einstellung-bereich">
        <header>
          <span className="tag">1</span>
          <h2>Registrierung</h2>
        </header>
        <p className="leise">
          Es gibt drei Wege zu einem Account: der <b>allgemeine Klassen-Code</b> (unten), der <b>Code einer Klasse</b> (unter
          „Unterricht“, die Person landet gleich in der Klasse) und <b>Einladungslinks</b> (z. B. für Lehrkräfte).
        </p>
        <KlassenCodeFormular code={code ?? ""} />
        <div className="reihe">
          <Link href="/admin/einladungen" className="knopf geist">
            Einladungslinks verwalten →
          </Link>
          <Link href="/unterricht" className="knopf geist">
            Klassen und ihre Codes →
          </Link>
        </div>
      </section>

      <section id="email" className="panel einstellung-bereich">
        <header>
          <span className="tag">2</span>
          <h2>E-Mail</h2>
        </header>
        <MailZugangFormular
          werte={{
            aktiv: zugang.aktiv,
            host: zugang.host,
            port: zugang.port,
            verschluesselung: zugang.verschluesselung,
            benutzer: zugang.benutzer,
            passwortGesetzt: zugang.passwortGesetzt,
            absender: zugang.absender,
            absenderName: zugang.absenderName,
            antwortAn: zugang.antwortAn,
            adresse: zugang.adresse,
          }}
        />
        <MailFormular
          eingerichtet={mailAn}
          empfaenger={mail.empfaenger}
          ereignisse={(Object.keys(EREIGNISSE) as Ereignis[]).map((n) => ({ name: n, text: EREIGNISSE[n].name, hilfe: EREIGNISSE[n].hilfe, an: mail.ereignisse[n] }))}
        />
        <ErinnerungenFormular
          eingerichtet={mailAn}
          arten={(Object.keys(ERINNERUNG_ARTEN) as ErinnerungArt[]).map((a) => ({ art: a, ...ERINNERUNG_ARTEN[a], an: erinnerungen[a] }))}
        />
        <h3>Zuletzt verschickt</h3>
        <MailListe
          mails={mails.map((m) => ({
            id: m.id,
            an: m.an,
            betreff: m.betreff,
            art: m.art,
            erstellt: datumMitZeit(m.erstelltAm),
            gesendet: m.gesendetAm ? datumMitZeit(m.gesendetAm) : null,
            versuche: m.versuche,
            fehler: m.fehler,
          }))}
        />
      </section>

      <section id="tutor" className="panel einstellung-bereich">
        <header>
          <span className="tag">3</span>
          <h2>KI-Tutor</h2>
        </header>
        <TageslimitFormular limit={limit} standardLimit={STANDARD_TAGESLIMIT} />
        <ChatFristFormular chatTage={chatTage} />
        <KiFormular werte={tutorEinstellungen} modelle={KI_MODELLE.map((m) => ({ ...m }))} />
        <p className="leise klein">Verarbeitung: {ki.name}.</p>
      </section>

      <div id="rechtliches" className="stapel einstellung-bereich">
        {fehlt.length > 0 && (
          <p className="meldung fehler">
            Es fehlen noch: <b>{fehlt.join(", ")}</b>. Bis dahin zeigen <Link href="/impressum">Impressum</Link> und{" "}
            <Link href="/datenschutz">Datenschutzerklärung</Link> einen Platzhalter.
          </p>
        )}
        <RechtlichesFormular werte={betreiber} hostingVorschlag={HOSTING_VORSCHLAG} />
      </div>
    </div>
  );
}
