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

export const metadata: Metadata = { title: "Du bist eingeladen", robots: { index: false, follow: false } };

/**
 * Etappe 9 · „Lena lädt dich ein“ (Entwurf „Freunde einladen“, Handy 3): Startseite nach einem persönlichen
 * Einladungslink /e/<benutzername> bzw. /e/<code> (app/e/[code]/route.ts hat den Code ins Cookie gelegt).
 * Zeigt nur Avatar und Vorname der einladenden Person – unter 14 nicht einmal den Namen. Der Bonus (+7 Tage Plus)
 * kommt aufs Guthaben und läuft erst nach der Startphase (lib/einladen-programm.ts).
 */
export default async function EingeladenSeite() {
  if (await nutzerLesen()) redirect("/");
  const code = (await cookies()).get(EINLADER_COOKIE)?.value;
  const e = code ? await einladerGueltig(code) : null;
  if (!e || !(await programmAn(e))) redirect("/registrieren");
  const [[u], offen, ab] = await Promise.all([
    db.select({ vorname: user.vorname, mind14: user.mind14 }).from(user).where(eq(user.id, e.id)),
    offeneRegistrierungLesen(),
    guthabenAb(),
  ]);
  const vorname = u?.mind14 === false ? "" : (u?.vorname.trim().split(/\s+/)[0] ?? "");
  const bild = await bildVon(e.id, await schalterAn("avatar", e));
  const anbieter = offen ? await sozialSichtbar() : [];
  const wer = vorname || "Jemand aus deiner Klasse";
  return (
    <AuthRahmen handy="Einladung" fuss={<>Schon registriert? <Link href="/login">Anmelden</Link></>}>
      <div className="stapel" id="eingeladen" data-einlader={vorname} style={{ gap: 16 }}>
        <div className="reihe" style={{ gap: 14, justifyContent: "flex-start" }}>
          {vorname ? <Avatar bild={bild} groesse={64} /> : null}
          <h1 style={{ fontSize: 30, margin: 0 }}>{wer} lädt dich ein.</h1>
        </div>
        <p>
          Lern mit {vorname || "uns"} auf Prepped. Für dich gibt es <b>+{BONUS_TAGE} Tage Plus</b> extra, zusätzlich zu allem anderen.
        </p>
        <p className="leise klein">
          Gerade ist sowieso alles gratis. Deine {BONUS_TAGE} Tage kommen auf dein Guthaben und laufen ab {datumLang(ab)}.
        </p>
        <div className="stapel" style={{ gap: 10 }}>
          <Link href={offen ? "/registrieren" : "/e/hinweis"} className="auth-knopf" id="eingeladen-registrieren">
            Konto anlegen
          </Link>
          <Link href="/login" className="auth-knopf zweit" id="eingeladen-anmelden">
            Hab schon eins, anmelden
          </Link>
        </div>
        {anbieter.length > 0 && (
          <>
            <div className="auth-oder">oder</div>
            <SozialKnoepfe anbieter={anbieter} oder={null} />
          </>
        )}
        <p className="leise klein">{vorname || "Die Person, die dich eingeladen hat,"} sieht nur deinen Vornamen, ob deine Anmeldung fertig ist und an wie vielen Tagen du gelernt hast. Sonst nichts.</p>
      </div>
    </AuthRahmen>
  );
}
