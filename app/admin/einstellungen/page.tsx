import Link from "next/link";
import { ChatFristFormular, KlassenCodeFormular, TageslimitFormular } from "./EinstellungenFormulare";
import MailFormular from "./MailFormular";
import RechtlichesFormular from "./RechtlichesFormular";
import { chatAufbewahrungLesen, klassenCodeLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import { EREIGNISSE, type Ereignis, mailEingerichtet, mailEinstellungenLesen, mailKonfig } from "@/lib/mail";
import { betreiberLesen, fehlendeAngaben, HOSTING_VORSCHLAG, kiAnbieterLesen } from "@/lib/rechtliches";
import { tutorEinstellungen } from "@/lib/tutor";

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
  const [code, limit, chatTage, fehlt, betreiber, ki, mail] = await Promise.all([
    klassenCodeLesen(),
    tageslimitLesen(),
    chatAufbewahrungLesen(),
    fehlendeAngaben(),
    betreiberLesen(),
    kiAnbieterLesen(),
    mailEinstellungenLesen(),
  ]);
  const mailAn = mailEingerichtet();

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
          <Status ok={mailAn}>{mailAn ? `E-Mail eingerichtet (${mailKonfig.user})` : "E-Mail nicht eingerichtet"}</Status>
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
        {mailAn ? (
          <p className="leise">
            Verschickt wird über <span className="mono">{mailKonfig.host}</span> als <span className="mono">{mailKonfig.absender}</span>
            {mailKonfig.antwortAn && (
              <>
                , Antworten gehen an <span className="mono">{mailKonfig.antwortAn}</span>
              </>
            )}
            . Zugangsdaten ändern: in der <span className="mono">.env</span> am Server, danach <span className="mono">deploy.sh</span>.
          </p>
        ) : (
          <p className="meldung fehler">
            Noch keine Zugangsdaten. Trag in der <span className="mono">.env</span> am Server <span className="mono">SMTP_HOST</span>,{" "}
            <span className="mono">SMTP_USER</span>, <span className="mono">SMTP_PASS</span> und <span className="mono">MAIL_ABSENDER</span> ein
            (Anleitung: <span className="mono">docs/email.md</span>) und führe <span className="mono">deploy.sh</span> aus.
          </p>
        )}
        <MailFormular
          eingerichtet={mailAn}
          empfaenger={mail.empfaenger}
          ereignisse={(Object.keys(EREIGNISSE) as Ereignis[]).map((n) => ({ name: n, text: EREIGNISSE[n].name, hilfe: EREIGNISSE[n].hilfe, an: mail.ereignisse[n] }))}
        />
      </section>

      <section id="tutor" className="panel einstellung-bereich">
        <header>
          <span className="tag">3</span>
          <h2>KI-Tutor</h2>
        </header>
        <TageslimitFormular limit={limit} standardLimit={STANDARD_TAGESLIMIT} />
        <ChatFristFormular chatTage={chatTage} />
        <h3>Aus der .env</h3>
        <div className="tabelle-wrap">
          <table>
            <tbody>
              <tr>
                <th>API-Key</th>
                <td>{tutorEinstellungen.apiKeyVorhanden ? "eingetragen ✓" : "fehlt – der Tutor ist ausgeschaltet"}</td>
              </tr>
              <tr>
                <th>Anbieter</th>
                <td>{ki.name}</td>
              </tr>
              <tr>
                <th>Modell</th>
                <td className="mono">{tutorEinstellungen.modell}</td>
              </tr>
              <tr>
                <th>Max. Antwortlänge</th>
                <td className="mono">{tutorEinstellungen.maxTokens} Tokens</td>
              </tr>
              <tr>
                <th>Denk-Aufwand</th>
                <td className="mono">{tutorEinstellungen.effort}</td>
              </tr>
            </tbody>
          </table>
        </div>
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
