import type { Metadata } from "next";
import Link from "next/link";
import { abmeldungenLesen } from "@/lib/erinnerungen";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kalenderTokenLesen } from "@/lib/kalender";
import { KONTO_BEREICHE } from "@/lib/konto-bereiche";
import { datumDeutsch } from "@/lib/plaene-katalog";
import Ikon from "@/components/Ikon";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { NurAnsehenHinweis } from "./BereichKopf";
import KontoSymbol from "./KontoSymbol";
import ProfilKopf from "./ProfilKopf";
import { bildFarbeVon, erinnerungsArten, kontoAvatar, kontoCheck, kontoKlassen, kontoNutzer, kontoPlan, kontoSchulen } from "./konto-daten";

export const metadata: Metadata = { title: "Mein Konto" };

/** Konto neu: Übersicht – Profilkopf, Konto-Check und je Bereich ein kurzer Stand */
export default async function KontoUebersicht() {
  const nutzer = await kontoNutzer();
  const lehrkraft = nutzer.rolle !== "mitglied";
  const [farbe, check, plan, schulen, klassen, abgemeldet, ki, kalender, avatar] = await Promise.all([
    bildFarbeVon(nutzer.id),
    kontoCheck(nutzer),
    kontoPlan(nutzer),
    kontoSchulen(nutzer.id),
    kontoKlassen(nutzer),
    abmeldungenLesen(nutzer.id),
    kiEinwilligungLesen(nutzer.id),
    nutzer.ansichtVon ? null : kalenderTokenLesen(nutzer.id),
    kontoAvatar(nutzer),
  ]);
  const haupt = schulen.find((s) => s.haupt) ?? schulen[0];
  const zeile = [haupt?.schule.name, klassen.length ? `${lehrkraft ? "unterrichtet " : ""}${klassen.map((k) => k.name).join(", ")}` : ""].filter(Boolean).join(" · ");
  const erledigt = check.filter((p) => p.erledigt).length;
  // Eine Limette pro Bildschirm: nur der erste offene Schritt bekommt den Limetten-Knopf
  const ersterOffen = check.find((p) => !p.erledigt)?.schluessel;
  const arten = erinnerungsArten(nutzer);
  const mailsAn = nutzer.email ? arten.filter((a) => !abgemeldet.has(a)).length : 0;
  const offenSicher = check.filter((p) => p.bereich === "sicherheit" && !p.erledigt).length;
  const planName = plan.quelle === "startphase" ? "Plus (Startphase)" : plan.plan.name;

  const stand: Record<string, string> = {
    profil: `Name, @${nutzer.benutzername}, Nummer #${nutzer.nummer}`,
    schule: [schulen.length ? schulen.map((s) => s.schule.name).join(", ") : "Noch keine Schule", klassen.length ? `${klassen.length} ${klassen.length === 1 ? "Klasse" : "Klassen"}` : ""].filter(Boolean).join(" · "),
    plan: plan.quelle === "admin" ? "Als Admin ist alles frei" : `${planName}${plan.bis ? ` bis ${datumDeutsch(plan.bis)}` : ""}`,
    sicherheit: offenSicher ? `${offenSicher} ${offenSicher === 1 ? "Tipp" : "Tipps"} offen` : nutzer.demo ? "In der Demo ausgeblendet" : "Alles erledigt",
    benachrichtigungen: [nutzer.email ? `${mailsAn} von ${arten.length} Mails an` : "Keine E-Mail eingetragen", kalender ? "Kalender verbunden" : ""].filter(Boolean).join(" · "),
    darstellung: "Hell oder dunkel · Tour · Hilfe",
    daten: `${ki.erteilt ? "KI-Tutor erlaubt" : "KI-Tutor noch nicht erlaubt"} · Daten laden · löschen`,
  };

  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <header className="konto-kopf">
        <span className="konto-eyebrow">Mein Konto</span>
        <h1>
          Hallo <span className="mark">{nutzer.vorname || nutzer.benutzername}</span>
        </h1>
      </header>
      <ProfilKopf nutzer={nutzer} farbe={farbe} gruender={plan.gruender} zeile={zeile} avatar={avatar.avatar} />

      <section className="sticker konto-check" id="konto-check" aria-labelledby="konto-check-titel">
        <div>
          <span className="konto-eyebrow" id="konto-check-titel">
            Konto-Check
          </span>
          <p className="konto-check-zahl">
            {erledigt}
            <small> / {check.length}</small>
          </p>
          <div className="fortschritt-balken" role="progressbar" aria-valuemin={0} aria-valuemax={check.length} aria-valuenow={erledigt} aria-label="Konto-Check">
            <i style={{ width: `${Math.round((erledigt / Math.max(1, check.length)) * 100)}%` }} />
          </div>
          <p className="leise klein">
            {erledigt === check.length ? "Alles erledigt. Dein Konto ist gut geschützt." : check.length - erledigt === 1 ? "Ein kleiner Schritt fehlt noch." : `${check.length - erledigt} kleine Schritte fehlen noch.`}
          </p>
        </div>
        <ul className="konto-liste">
          {check.map((p) => (
            <li key={p.schluessel} className={p.erledigt ? "ja" : ""} data-check={p.schluessel} data-erledigt={p.erledigt ? "ja" : "nein"}>
              <span className={p.erledigt ? "haken-box" : "haken-box leer"} aria-hidden />
              <span className="t">
                {p.text}
                <span className="sr-only">{p.erledigt ? " (erledigt)" : " (offen)"}</span>
              </span>
              {!p.erledigt && !nutzer.ansichtVon && (
                <Link href={p.href} className={p.schluessel === ersterOffen ? "knopf lime klein" : "knopf geist klein"}>
                  Los
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="konto-kacheln">
        {KONTO_BEREICHE.map((b) => (
          <Link key={b.slug} href={`/konto/${b.slug}`} className="konto-kachel" data-kachel={b.slug}>
            <span className="konto-sym-box">
              <KontoSymbol name={b.symbol} />
            </span>
            <span>
              <b>
                {b.titel}
                {b.slug === "plan" && plan.plan.schluessel !== "gratis" && plan.quelle !== "admin" ? <PlusAbzeichen still /> : null}
              </b>
              <span>{stand[b.slug]}</span>
            </span>
            <Ikon name="weiter" className="konto-pfeil" />
          </Link>
        ))}
      </div>
    </div>
  );
}
