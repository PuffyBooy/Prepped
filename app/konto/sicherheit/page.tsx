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

export const metadata: Metadata = { title: "Anmeldung und Sicherheit – Mein Konto" };

const DATUM = new Intl.DateTimeFormat("de-AT", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Europe/Vienna" });

export default async function SicherheitSeite() {
  const nutzer = await kontoNutzer();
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
        <h2>So meldest du dich an</h2>
        <div className="konto-zeilen">
          <div className="konto-zeile" data-weg="code">
            <span className="konto-sym-box">
              <KontoSymbol name="mail" />
            </span>
            <div className="konto-zeile-text">
              <b>Code per Mail</b>
              <span>{codeLogin ? "6-stelliger Code an deine E-Mail, ohne Passwort" : "Geht, sobald deine E-Mail-Adresse bestätigt ist"}</span>
            </div>
            <div className="konto-zeile-rechts">{codeLogin ? <span className="konto-tag gut">an</span> : <span className="konto-tag hinweis">{nutzer.email ? "E-Mail nicht bestätigt" : "E-Mail fehlt"}</span>}</div>
          </div>
          <div className="konto-zeile" data-weg="passwort">
            <span className="konto-sym-box">
              <KontoSymbol name="schluessel" />
            </span>
            <div className="konto-zeile-text">
              <b>Passwort</b>
              <span>{pw?.am ? `Zuletzt geändert am ${DATUM.format(pw.am)}` : "Kein Passwort gesetzt"}</span>
            </div>
            <div className="konto-zeile-rechts">
              <a href="#passwort" className="knopf geist klein">
                Ändern
              </a>
            </div>
          </div>
          {selbst && (
            <div className="konto-zeile" data-weg="passkey">
              <span className="konto-sym-box">
                <KontoSymbol name="geraet" />
              </span>
              <div className="konto-zeile-text">
                <b>Passkeys</b>
                <span>{passkeys.length ? `${passkeys.length} ${passkeys.length === 1 ? "Passkey" : "Passkeys"} – mit Fingerabdruck oder Gesicht anmelden` : "Mit Fingerabdruck oder Gesicht anmelden, ohne Passwort"}</span>
              </div>
              <div className="konto-zeile-rechts">
                {passkeys.length ? <span className="konto-tag gut">an</span> : <span className="konto-tag hinweis">Tipp</span>}
                <a href="#passkeys" className="knopf geist klein">
                  {passkeys.length ? "Ansehen" : "Hinzufügen"}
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
                  <span>{v ? `Verbunden seit ${DATUM.format(v.seit)}` : `Mit deinem ${ANBIETER_NAME[a]}-Konto anmelden, ohne Passwort`}</span>
                </div>
                <div className="konto-zeile-rechts">
                  <SozialVerbinden anbieter={a} kontoId={v?.kontoId ?? null} darfVerbinden={selbst && sichtbar.includes(a)} />
                </div>
              </div>
            );
          })}
        </div>
        {sozialZeilen.length > 0 && <p className="leise klein">Mindestens ein Anmeldeweg bleibt immer an.</p>}
      </section>

      <div className="sprung-ziel" id="passwort">
        <PasswortAendern />
      </div>
      <p className="leise klein">Passwort vergessen? Über „Passwort vergessen“ beim Login bekommst du einen Link an deine E-Mail-Adresse.</p>
      {selbst && (
        <section className="konto-karte sprung-ziel" id="passkeys">
          <h2>Passkeys</h2>
          <Passkeys passkeys={passkeys} />
        </section>
      )}
      {selbst && (
        <section className="konto-karte sprung-ziel" id="zwei-faktor">
          <h2>
            Zwei-Faktor-Anmeldung {zweiFaktor ? <span className="konto-tag gut">an</span> : <span className="konto-tag">aus</span>}
          </h2>
          {!zweiFaktor && <p className="konto-tipp klein">Empfohlen, wenn du dein Passwort auch woanders benutzt. Ersatzcodes bekommst du beim Einschalten.</p>}
          <ZweiFaktor aktiv={zweiFaktor} />
        </section>
      )}
      {selbst && (
        <section className="konto-karte sprung-ziel" id="geraete">
          <h2>Angemeldete Geräte</h2>
          <p className="leise klein">Hier bist du gerade angemeldet. Kennst du ein Gerät nicht, melde es ab und ändere dein Passwort.</p>
          <Geraete geraete={geraete.map((g) => ({ id: g.id, geraet: g.geraet, browser: g.browser, aktuell: g.aktuell, zuletztText: `angemeldet ${zuletztText(g.erstellt).replace("jetzt aktiv", "gerade eben")}` }))} />
          {gemerkt && <GeraetVergessen benutzername={gemerkt.benutzername} />}
        </section>
      )}
    </div>
  );
}
