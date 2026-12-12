import MailFormular from "../einstellungen/MailFormular";
import MailListe from "../einstellungen/MailListe";
import MailZugangFormular from "../einstellungen/MailZugangFormular";
import ErinnerungenFormular from "../einstellungen/ErinnerungenFormular";
import MonatsberichtFormular from "../einstellungen/MonatsberichtFormular";
import MailVorschau from "../einstellungen/MailVorschau";
import { mailBeispiele } from "@/lib/mail-beispiele";
import { monatName, monatsberichtAn, monatsberichtLetzter } from "@/lib/monatsbericht";
import { EREIGNISSE, type Ereignis, letzteMails, mailBereit, mailEinstellungenLesen, mailKonfigLesen, seitenUrl } from "@/lib/mail";
import { ERINNERUNG_ARTEN, erinnerungEinstellungenLesen, type ErinnerungArt } from "@/lib/erinnerungen";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeitIn } from "../system/datum";
import { TEXTE } from "./texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].titel };
}

/** Admin → System → E-Mail: Zugang, Benachrichtigungen, Erinnerungen, Vorschau aller Mails, zuletzt verschickt */
export default async function EmailSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [mail, zugang, mailAn, mails, erinnerungen, berichtAn, berichtLetzter, seite] = await Promise.all([
    mailEinstellungenLesen(),
    mailKonfigLesen(),
    mailBereit(),
    letzteMails(25),
    erinnerungEinstellungenLesen(),
    monatsberichtAn(),
    monatsberichtLetzter(),
    seitenUrl(),
  ]);
  return (
    <div className="stapel">
      <p className="leise">{mailAn ? t.absender(zugang.absender) : t.nichtEingerichtet}</p>
      <section className="panel stapel">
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
      </section>
      <section className="panel stapel">
        <MailFormular
          eingerichtet={mailAn}
          empfaenger={mail.empfaenger}
          ereignisse={(Object.keys(EREIGNISSE) as Ereignis[]).map((n) => ({ name: n, text: (t.ereignisse ?? EREIGNISSE)[n].name, hilfe: (t.ereignisse ?? EREIGNISSE)[n].hilfe, an: mail.ereignisse[n] }))}
        />
      </section>
      <section className="panel stapel">
        <ErinnerungenFormular
          eingerichtet={mailAn}
          arten={(Object.keys(ERINNERUNG_ARTEN) as ErinnerungArt[]).map((a) => ({ art: a, ...(t.erinnerungen ?? ERINNERUNG_ARTEN)[a], an: erinnerungen[a] }))}
        />
      </section>
      <section className="panel stapel" id="monatsbericht">
        <MonatsberichtFormular an={berichtAn} eingerichtet={mailAn} empfaenger={mail.empfaenger} letzter={berichtLetzter ? monatName(berichtLetzter) : null} />
      </section>
      <section className="panel stapel" id="vorschau">
        <h2>{t.vorschauTitel}</h2>
        <p className="leise klein">{t.vorschauHilfe}</p>
        {/* Bilder der Mails (public/mail) in der Vorschau von hier laden – die eingetragene Adresse kann eine andere sein */}
        <MailVorschau
          mails={mailBeispiele(seite).map((b) => ({
            schluessel: b.schluessel,
            name: b.name,
            betreff: b.mail.betreff,
            html: b.mail.html.split(`${seite.replace(/\/+$/, "")}/mail/`).join("/mail/"),
            text: b.mail.text,
          }))}
        />
      </section>
      <section className="panel stapel">
        <h2>{t.zuletzt}</h2>
        <MailListe
          mails={mails.map((m) => ({
            id: m.id,
            an: m.an,
            betreff: m.betreff,
            art: m.art,
            erstellt: datumMitZeitIn(m.erstelltAm, sprache),
            gesendet: m.gesendetAm ? datumMitZeitIn(m.gesendetAm, sprache) : null,
            versuche: m.versuche,
            fehler: m.fehler,
          }))}
        />
      </section>
    </div>
  );
}
