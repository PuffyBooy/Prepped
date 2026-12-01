import type { Metadata } from "next";
import Link from "next/link";
import MeineDaten from "./MeineDaten";
import EmailFormular from "./EmailFormular";
import NameFormular from "./NameFormular";
import Erinnerungen from "./Erinnerungen";
import KalenderAbo from "./KalenderAbo";
import Beitreten from "@/app/abgaben/Beitreten";
import PasswortAendern from "./PasswortAendern";
import ZweiFaktor from "./ZweiFaktor";
import MeineSchulen from "./MeineSchulen";
import { SCHUL_ROLLEN, schulenDerPerson } from "@/lib/schulen";
import { zweiFaktorAn } from "@/lib/zwei-faktor";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kalenderTokenLesen } from "@/lib/kalender";
import { seitenUrl } from "@/lib/mail";
import { abmeldungenLesen, ERINNERUNG_ARTEN, type ErinnerungArt } from "@/lib/erinnerungen";
import { klassenDerLehrkraft, klassenDesSchuelers } from "@/lib/klassen";
import { nutzerPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Mein Konto" };

const ROLLE_TEXT = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" } as const;

export default async function KontoSeite() {
  const nutzer = await nutzerPflicht();
  const lehrkraft = nutzer.rolle !== "mitglied";
  const [ki, klassen, abgemeldet, zweiFaktor, schulen] = await Promise.all([
    kiEinwilligungLesen(nutzer.id),
    lehrkraft ? klassenDerLehrkraft(nutzer) : klassenDesSchuelers(nutzer.id),
    abmeldungenLesen(nutzer.id),
    zweiFaktorAn(nutzer.id),
    schulenDerPerson(nutzer.id),
  ]);
  // beim „Als Nutzer ansehen“ den geheimen Kalender-Link der Person nicht zeigen
  const kalender = nutzer.ansichtVon ? null : await kalenderTokenLesen(nutzer.id);
  const kalenderUrl = kalender ? await seitenUrl(`/api/kalender/${kalender.token}.ics`) : null;
  const arten = (Object.keys(ERINNERUNG_ARTEN) as ErinnerungArt[]).filter((a) => (a === "lehrkraft" ? lehrkraft : true));
  return (
    <main className="seite" style={{ maxWidth: 640 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">Mein Konto</span>
        <h1>{nutzer.benutzername}</h1>
        <p className="reihe" style={{ gap: 8 }}>
          <span className="abzeichen">{ROLLE_TEXT[nutzer.rolle]}</span>
          {klassen.length > 0 && (
            <span className="leise klein">
              {lehrkraft ? "unterrichtet" : "in"} {klassen.map((k) => k.name).join(", ")}
            </span>
          )}
        </p>
      </header>

      <section className="panel sprung-ziel" id="einstellungen">
        <h2>Darstellung</h2>
        <p className="leise klein">Automatisch richtet sich nach deinem Gerät (hell am Tag, dunkel wenn dein Handy auf dunkel steht).</p>
        <FarbmodusWahl mitText />
      </section>

      <section className="panel">
        <h2>Schnell erreichbar</h2>
        <div className="reihe" style={{ gap: 8 }}>
          <Link href="/?tour=1" className="knopf geist klein">
            🧭 Tour nochmal ansehen
          </Link>
          {lehrkraft && (
            <Link href="/unterricht" className="knopf geist klein">
              🏫 Unterricht
            </Link>
          )}
          <Link href="/abgaben" className="knopf geist klein">
            ✅ Abgaben
          </Link>
          <Link href="/merkzettel" className="knopf geist klein">
            ⭐ Merkzettel
          </Link>
          <Link href="/chats" className="knopf geist klein">
            💬 Tutor-Chats
          </Link>
          {nutzer.rolle === "admin" && (
            <Link href="/admin" className="knopf geist klein">
              Admin-Bereich
            </Link>
          )}
        </div>
      </section>

      <NameFormular vorname={nutzer.vorname} nachname={nutzer.nachname} nummer={nutzer.nummer} />
      <EmailFormular email={nutzer.email} bestaetigt={nutzer.emailBestaetigt} />
      <MeineSchulen
        nurAnsehen={Boolean(nutzer.ansichtVon)}
        schulen={schulen.map((m) => ({
          id: m.schule.id,
          slug: m.schule.slug,
          name: m.schule.name,
          ort: [m.schule.plz, m.schule.ort].filter(Boolean).join(" "),
          rolleText: SCHUL_ROLLEN[m.rolle] ?? m.rolle,
          bestaetigtDurch: m.bestaetigtDurch,
          haupt: m.haupt,
          mailDomains: m.schule.mailDomains,
        }))}
      />
      <Erinnerungen arten={arten.map((a) => ({ art: a, ...ERINNERUNG_ARTEN[a], an: !abgemeldet.has(a) }))} hatEmail={Boolean(nutzer.email)} />
      {!nutzer.ansichtVon && <KalenderAbo start={kalenderUrl} />}
      {!nutzer.ansichtVon && <Beitreten id="code" titel="Code einlösen" text="Klassen-Code oder Zugangscode – bringt dich in eine Klasse oder gibt dir eine neue Rolle." />}
      <PasswortAendern />
      <p className="leise klein">Passwort vergessen? Über „Passwort vergessen“ beim Login bekommst du einen Link an deine E-Mail-Adresse.</p>
      {!nutzer.ansichtVon && !nutzer.demo && (
        <section className="panel" id="zwei-faktor">
          <h2>Zwei-Faktor-Anmeldung</h2>
          <ZweiFaktor aktiv={zweiFaktor} />
        </section>
      )}
      <MeineDaten kiErteiltAm={ki.erteilt && ki.am ? ki.am.toISOString() : null} istAdmin={nutzer.rolle === "admin"} benutzername={nutzer.benutzername} />
      <p className="leise klein">
        Mehr dazu in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
      </p>
    </main>
  );
}
