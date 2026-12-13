import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import AuthRahmen from "@/components/AuthRahmen";
import Avatar from "@/components/Avatar";
import SozialKnoepfe from "@/components/SozialKnoepfe";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { BONUS_TAGE, guthabenAb, programmAn } from "@/lib/einladen-programm";
import { EINLADER_COOKIE, einladerGueltig } from "@/lib/einladungslinks";
import { datumLang } from "@/lib/oeffentlich";
import { bildVon } from "@/lib/profil";
import { schalterAn } from "@/lib/schalter";
import { offeneRegistrierungLesen } from "@/lib/schulwahl";
import { nutzerLesen } from "@/lib/session";
import { sozialSichtbar } from "@/lib/sozial-login";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

/**
 * Etappe 9 · „Lena lädt dich ein“ (Entwurf „Freunde einladen“, Handy 3): Startseite nach einem persönlichen
 * Einladungslink /e/<benutzername> bzw. /e/<code> (app/e/[code]/route.ts hat den Code ins Cookie gelegt).
 * Zeigt nur Avatar und Vorname der einladenden Person – bei Schüler:innen ohne „mindestens 14“ nicht einmal den Namen. Der Bonus (+7 Tage Plus)
 * kommt aufs Guthaben und läuft erst nach der Startphase (lib/einladen-programm.ts).
 */
export default async function EingeladenSeite() {
  if (await nutzerLesen()) redirect("/");
  const code = (await cookies()).get(EINLADER_COOKIE)?.value;
  const e = code ? await einladerGueltig(code) : null;
  if (!e || !(await programmAn(e))) redirect("/registrieren");
  const [[u], offen, ab] = await Promise.all([
    db.select({ vorname: user.vorname, mind14: user.mind14, rolle: user.role }).from(user).where(eq(user.id, e.id)),
    offeneRegistrierungLesen(),
    guthabenAb(),
  ]);
  // Kinderschutz: Vorname und Avatar nur, wenn die einladende Person kein Kind ist (Schüler:innen nur mit „mindestens 14“) –
  // die Seite ist ohne Anmeldung erreichbar
  const vorname = u?.rolle === "mitglied" && u.mind14 !== true ? "" : (u?.vorname.trim().split(/\s+/)[0] ?? "");
  const bild = await bildVon(e.id, await schalterAn("avatar", e));
  const anbieter = offen ? await sozialSichtbar() : [];
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const wer = vorname || t.jemand;
  return (
    <AuthRahmen handy={t.handy} fuss={<>{t.schonRegistriert} <Link href="/login">{t.anmelden}</Link></>}>
      <div className="stapel" id="eingeladen" data-einlader={vorname} style={{ gap: 16 }}>
        <div className="reihe" style={{ gap: 14, justifyContent: "flex-start" }}>
          {vorname ? <Avatar bild={bild} groesse={64} /> : null}
          <h1 style={{ fontSize: 30, margin: 0 }}>{t.laedtEin(wer)}</h1>
        </div>
        <p>
          {t.lernMit(vorname)} <b>{t.plusTage(BONUS_TAGE)}</b> {t.extra}
        </p>
        <p className="leise klein">
          {t.gratis(BONUS_TAGE, datumLang(ab, sprache))}
        </p>
        <div className="stapel" style={{ gap: 10 }}>
          <Link href={offen ? "/registrieren" : "/e/hinweis"} className="auth-knopf" id="eingeladen-registrieren">
            {t.kontoAnlegen}
          </Link>
          <Link href="/login" className="auth-knopf zweit" id="eingeladen-anmelden">
            {t.habSchon}
          </Link>
        </div>
        {anbieter.length > 0 && (
          <>
            <div className="auth-oder">{t.oder}</div>
            <SozialKnoepfe anbieter={anbieter} oder={null} />
          </>
        )}
        <p className="leise klein">{t.siehtNur(vorname)}</p>
      </div>
    </AuthRahmen>
  );
}
