import type { Metadata } from "next";
import Link from "next/link";
import { abmeldungenLesen } from "@/lib/erinnerungen";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kalenderTokenLesen } from "@/lib/kalender";
import { KONTO_BEREICHE } from "@/lib/konto-bereiche";
import { spracheAktuell } from "@/lib/sprache-server";
import Ikon from "@/components/Ikon";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { NurAnsehenHinweis } from "./BereichKopf";
import KontoSymbol from "./KontoSymbol";
import ProfilKopf from "./ProfilKopf";
import { TEXTE } from "./texte";
import { TEXTE as PLAN_TEXTE } from "./plan/texte";
import { bildFarbeVon, erinnerungsArten, kontoAvatar, kontoCheck, kontoKlassen, kontoNutzer, kontoPlan, kontoSchulen } from "./konto-daten";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta.uebersicht };
}

/** Konto neu: Übersicht – Profilkopf, Konto-Check und je Bereich ein kurzer Stand */
export default async function KontoUebersicht() {
  const nutzer = await kontoNutzer();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const pt = PLAN_TEXTE[sprache];
  const u = t.uebersicht;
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
  const zeile = [haupt?.schule.name, klassen.length ? `${lehrkraft ? TEXTE[sprache].lehrkraft.unterrichtet : ""}${klassen.map((k) => k.name).join(", ")}` : ""].filter(Boolean).join(" · ");
  const erledigt = check.filter((p) => p.erledigt).length;
  // Eine Limette pro Bildschirm: nur der erste offene Schritt bekommt den Limetten-Knopf
  const ersterOffen = check.find((p) => !p.erledigt)?.schluessel;
  const arten = erinnerungsArten(nutzer);
  const mailsAn = nutzer.email ? arten.filter((a) => !abgemeldet.has(a)).length : 0;
  const offenSicher = check.filter((p) => p.bereich === "sicherheit" && !p.erledigt).length;
  const planName = plan.quelle === "startphase" ? u.planStartphase : pt.planName(plan.plan.name);

  const stand: Record<string, string> = {
    profil: u.profil(nutzer.benutzername, nutzer.nummer),
    schule: [schulen.length ? schulen.map((s) => s.schule.name).join(", ") : u.keineSchule, klassen.length ? u.klassen(klassen.length) : ""].filter(Boolean).join(" · "),
    plan: plan.quelle === "admin" ? pt.admin.quelle : u.planBis(planName, plan.bis ? pt.datum(plan.bis) : null),
    sicherheit: offenSicher ? u.tippsOffen(offenSicher) : nutzer.demo ? u.demoAus : u.allesErledigt,
    benachrichtigungen: [nutzer.email ? u.mailsAn(mailsAn, arten.length) : u.keineEmail, kalender ? u.kalender : ""].filter(Boolean).join(" · "),
    darstellung: u.darstellung,
    daten: u.daten(ki.erteilt),
  };

  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <header className="konto-kopf">
        <span className="konto-eyebrow">{u.eyebrow}</span>
        <h1>
          {u.hallo}
          <span className="mark">{nutzer.vorname || nutzer.benutzername}</span>
        </h1>
      </header>
      <ProfilKopf nutzer={nutzer} farbe={farbe} gruender={plan.gruender} zeile={zeile} avatar={avatar.avatar} />

      <section className="sticker konto-check" id="konto-check" aria-labelledby="konto-check-titel">
        <div>
          <span className="konto-eyebrow" id="konto-check-titel">
            {u.check}
          </span>
          <p className="konto-check-zahl">
            {erledigt}
            <small> / {check.length}</small>
          </p>
          <div className="fortschritt-balken" role="progressbar" aria-valuemin={0} aria-valuemax={check.length} aria-valuenow={erledigt} aria-label={u.check}>
            <i style={{ width: `${Math.round((erledigt / Math.max(1, check.length)) * 100)}%` }} />
          </div>
          <p className="leise klein">
            {erledigt === check.length ? u.checkFertig : check.length - erledigt === 1 ? u.checkEiner : u.checkMehr(check.length - erledigt)}
          </p>
        </div>
        <ul className="konto-liste">
          {check.map((p) => (
            <li key={p.schluessel} className={p.erledigt ? "ja" : ""} data-check={p.schluessel} data-erledigt={p.erledigt ? "ja" : "nein"}>
              <span className={p.erledigt ? "haken-box" : "haken-box leer"} aria-hidden />
              <span className="t">
                {checkText(p, t)}
                <span className="sr-only">{p.erledigt ? u.erledigt : u.offen}</span>
              </span>
              {!p.erledigt && !nutzer.ansichtVon && (
                <Link href={p.href} className={p.schluessel === ersterOffen ? "knopf lime klein" : "knopf geist klein"}>
                  {u.los}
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
                {t.bereiche[b.slug]?.titel ?? b.titel}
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

/** Text eines Konto-Check-Punkts in der Sprache der Seite (Deutsch kommt fertig aus konto-daten.ts) */
function checkText(p: { schluessel: string; text: string }, t: (typeof TEXTE)["de"]) {
  if (t === TEXTE.de) return p.text;
  const schluessel = p.schluessel === "email" && p.text === "E-Mail-Adresse eintragen" ? "emailFehlt" : p.schluessel;
  return t.checkPunkte[schluessel] ?? p.text;
}
