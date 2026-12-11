import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { account } from "@/lib/db/schema";
import { geraeteVon, zuletztText } from "@/lib/geraete";
import { passkeysVon } from "@/lib/passkeys";
import { zweiFaktorAn } from "@/lib/zwei-faktor";
import BereichKopf, { NurAnsehenHinweis } from "../BereichKopf";
import EmailFormular from "../EmailFormular";
import Geraete from "../Geraete";
import GeraetVergessen from "../GeraetVergessen";
import { geraetLesen } from "@/lib/geraet-merken";
import KontoSymbol from "../KontoSymbol";
import Passkeys from "../Passkeys";
import PasswortAendern from "../PasswortAendern";
import ZweiFaktor from "../ZweiFaktor";
import { kontoNutzer } from "../konto-daten";
import SozialVerbinden from "../SozialVerbinden";
import { sozialSichtbar, verbundeneAnbieter } from "@/lib/sozial-login";
import { ANBIETER_NAME } from "@/lib/sozial-anbieter";
import { SPRACHEN } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta.sicherheit };
}

export default async function SicherheitSeite() {
  const nutzer = await kontoNutzer();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].sicherheit;
  const DATUM = new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { day: "numeric", month: "numeric", year: "numeric", timeZone: "Europe/Vienna" });
  // Passkeys, Zwei-Faktor und Geräte nur für die Person selbst (nicht beim „Ansehen als“, nicht in der Demo)
  const selbst = !nutzer.ansichtVon && !nutzer.demo;
  // Etappe 8: merkt sich dieses Gerät die Person für „Willkommen zurück“? (lib/geraet-merken.ts)
  const gemerkt = selbst ? await geraetLesen() : null;
  const [passkeys, zweiFaktor, geraete, [pw]] = await Promise.all([
    selbst ? passkeysVon(nutzer.id) : [],
    selbst ? zweiFaktorAn(nutzer.id) : false,
    selbst ? geraeteVon(nutzer.id) : [],
    db
      .select({ am: account.updatedAt })
      .from(account)
      .where(and(eq(account.userId, nutzer.id), eq(account.providerId, "credential"))),
  ]);
  const codeLogin = Boolean(nutzer.email && nutzer.emailBestaetigt);
  // Etappe 9: Google/Apple – Zeile, wenn verbunden oder für die Person sichtbar (Zugangsdaten + Schalter)
  const [verbunden, sichtbar] = await Promise.all([verbundeneAnbieter(nutzer.id), selbst ? sozialSichtbar(nutzer) : Promise.resolve([])]);
  const sozialZeilen = (["google", "apple"] as const).filter((a) => sichtbar.includes(a) || verbunden.some((v) => v.anbieter === a));
  return (
    <div className="konto-seite">
      {nutzer.ansichtVon && <NurAnsehenHinweis benutzername={nutzer.benutzername} />}
      <BereichKopf slug="sicherheit" />
      <div className="sprung-ziel" id="e-mail">
        <EmailFormular email={nutzer.email} bestaetigt={nutzer.emailBestaetigt} />
      </div>

      <section className="konto-karte" id="anmeldewege">
        <h2>{t.soMeldest}</h2>
        <div className="konto-zeilen">
          <div className="konto-zeile" data-weg="code">
            <span className="konto-sym-box">
              <KontoSymbol name="mail" />
            </span>
            <div className="konto-zeile-text">
              <b>{t.codeMail}</b>
              <span>{codeLogin ? t.codeAn : t.codeAus}</span>
            </div>
            <div className="konto-zeile-rechts">{codeLogin ? <span className="konto-tag gut">{t.an}</span> : <span className="konto-tag hinweis">{nutzer.email ? t.emailNicht : t.emailFehlt}</span>}</div>
          </div>
          <div className="konto-zeile" data-weg="passwort">
            <span className="konto-sym-box">
              <KontoSymbol name="schluessel" />
            </span>
            <div className="konto-zeile-text">
              <b>{t.passwort}</b>
              <span>{pw?.am ? t.zuletztGeaendert(DATUM.format(pw.am)) : t.keinPasswort}</span>
            </div>
            <div className="konto-zeile-rechts">
              <a href="#passwort" className="knopf geist klein">
                {TEXTE[sprache].aendern}
              </a>
            </div>
          </div>
          {selbst && (
            <div className="konto-zeile" data-weg="passkey">
              <span className="konto-sym-box">
                <KontoSymbol name="geraet" />
              </span>
              <div className="konto-zeile-text">
                <b>{t.passkeys}</b>
                <span>{passkeys.length ? t.passkeyAnzahl(passkeys.length) : t.passkeyKeine}</span>
              </div>
              <div className="konto-zeile-rechts">
                {passkeys.length ? <span className="konto-tag gut">{t.an}</span> : <span className="konto-tag hinweis">{t.tipp}</span>}
                <a href="#passkeys" className="knopf geist klein">
                  {passkeys.length ? t.ansehen : t.hinzufuegen}
                </a>
              </div>
            </div>
          )}
          {sozialZeilen.map((a) => {
            const v = verbunden.find((x) => x.anbieter === a);
            return (
              <div className="konto-zeile" data-weg={a} key={a}>
                <span className="konto-sym-box">
                  <KontoSymbol name="ab" />
                </span>
                <div className="konto-zeile-text">
                  <b>{ANBIETER_NAME[a]}</b>
                  <span>{v ? t.verbundenSeit(DATUM.format(v.seit)) : t.mitAnbieter(ANBIETER_NAME[a])}</span>
                </div>
                <div className="konto-zeile-rechts">
                  <SozialVerbinden anbieter={a} kontoId={v?.kontoId ?? null} darfVerbinden={selbst && sichtbar.includes(a)} />
                </div>
              </div>
            );
          })}
        </div>
        {sozialZeilen.length > 0 && <p className="leise klein">{t.einWeg}</p>}
      </section>

      <div className="sprung-ziel" id="passwort">
        <PasswortAendern />
      </div>
      <p className="leise klein">{t.vergessen}</p>
      {selbst && (
        <section className="konto-karte sprung-ziel" id="passkeys">
          <h2>{t.passkeys}</h2>
          <Passkeys passkeys={passkeys} />
        </section>
      )}
      {selbst && (
        <section className="konto-karte sprung-ziel" id="zwei-faktor">
          <h2>
            {t.zweiFaktor} {zweiFaktor ? <span className="konto-tag gut">{t.an}</span> : <span className="konto-tag">{t.aus}</span>}
          </h2>
          {!zweiFaktor && <p className="konto-tipp klein">{t.zweiFaktorTipp}</p>}
          <ZweiFaktor aktiv={zweiFaktor} />
        </section>
      )}
      {selbst && (
        <section className="konto-karte sprung-ziel" id="geraete">
          <h2>{t.geraete}</h2>
          <p className="leise klein">{t.geraeteText}</p>
          <Geraete geraete={geraete.map((g) => ({ id: g.id, geraet: t.geraetName(g.geraet), browser: g.browser, aktuell: g.aktuell, zuletztText: t.angemeldet(zuletztText(g.erstellt)) }))} />
          {gemerkt && <GeraetVergessen benutzername={gemerkt.benutzername} />}
        </section>
      )}
    </div>
  );
}
