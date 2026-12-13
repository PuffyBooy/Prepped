import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Avatar from "@/components/Avatar";
import SchalterBeta from "@/components/SchalterBeta";
import { EinladeRahmen, EinladeSticker } from "@/components/EinladeSchmuck";
import { Blockieren, Melden } from "@/components/MeldenBlockieren";
import { profilSchmuck } from "@/lib/einladen-programm";
import { gruppenPfad } from "@/lib/kurz-id";
import { miniProfil } from "@/lib/profil";
import { schalterAn, schalterStufeAn } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";

// nie in Suchmaschinen (Kinderprofile gehören nicht ins offene Netz) – das Layout der App sperrt schon alles, hier ausdrücklich
export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel, robots: { index: false, follow: false } };
}

type Props = { params: Promise<{ benutzername: string }> };

/**
 * Etappe 8 · Mini-Profil (/@lena.maier → /profil/lena.maier, Rewrite in next.config.ts). Schalter „mini_profil“.
 * Nur für Eingeloggte, die mit der Person in mindestens einer Gruppe oder Klasse sind – sonst „nicht gefunden“.
 * Zeigt Avatar, Name, @Benutzername, Klassen, Schule, Lerntage (falls welche und erlaubt) und gemeinsame Gruppen.
 * Keine Noten, keine Fehlerquoten. Ein früherer Benutzername (90 Tage reserviert) leitet auf den heutigen weiter.
 */
export default async function ProfilSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const roh = decodeURIComponent((await params).benutzername ?? "").slice(0, 60);
  const p = await miniProfil(ich, roh, await schalterAn("avatar", ich));
  if (!p) notFound();
  if ("weiter" in p) redirect(`/@${p.weiter}`);
  // andere Schreibweise (Lena.Maier, lena_maier) → die richtige Adresse
  if (roh !== p.benutzername && roh.replace(/^@/, "") !== p.benutzername) redirect(`/@${p.benutzername}`);
  // Etappe 9: Sticker und Rahmen aus dem Einladungs-Programm (nur, wenn der Schalter für die Person, die schaut, an ist;
  // ohne Kinderschutz-Regel: fremde Sticker anschauen ist auch unter 14 harmlos, nur selbst werben nicht)
  const schmuck = (await schalterStufeAn("einladen_programm", ich)) ? await profilSchmuck(p.id) : { stufen: [], rahmen: null };
  // Kinderschutz (Schalter „melden“): Person melden oder blockieren (nicht in der Demo, nicht beim „Ansehen als“)
  const meldenAn = !p.ichSelbst && !ich.demo && !ich.ansichtVon && (await schalterAn("melden", ich));
  return (
    <main className="seite profil-seite" data-profil={p.benutzername}>
      <section className="panel profil-karte">
        <div className="reihe" style={{ justifyContent: "flex-end" }}>
          <SchalterBeta schalter="mini_profil" titel="Neu: Mini-Profil" />
        </div>
        <EinladeRahmen rahmen={schmuck.rahmen}>
          <Avatar bild={p.bild} groesse={120} titel={t.bildVon(p.name)} className="profil-bild" />
        </EinladeRahmen>
        <div className="profil-name">
          <h1>{p.name}</h1>
          <p className="mono leise">@{p.benutzername}</p>
        </div>
        <EinladeSticker stufen={schmuck.stufen} />
        {(p.klassen.length > 0 || p.schule) && (
          <ul className="profil-chips" aria-label={t.klasseSchule}>
            {p.klassen.map((k) => (
              <li key={k} className="mono">
                {k}
              </li>
            ))}
            {p.schule && <li className="mono">{p.schule}</li>}
          </ul>
        )}
        {p.lernen && (
          <div className="profil-zahlen" data-test="lernen">
            {p.lernen.serie > 1 && (
              <div>
                <b>{p.lernen.serie}</b>
                <span>{t.serie}</span>
              </div>
            )}
            <div>
              <b>{p.lernen.tage}</b>
              <span>{t.lerntage(p.lernen.tage)}</span>
            </div>
          </div>
        )}
        {p.ichSelbst ? (
          <p className="leise klein">
            {t.ichSelbst}
            <Link href="/konto/profil">{t.konto}</Link>.
          </p>
        ) : (
          <div className="stapel" style={{ gap: 8, justifyItems: "center" }}>
            <h2 className="profil-titel">{t.gemeinsam}</h2>
            <ul className="profil-chips" data-test="gemeinsam">
              {p.gemeinsam.map((g) => (
                <li key={g.id}>
                  <Link href={gruppenPfad(g)}>{g.name}</Link>
                </li>
              ))}
            </ul>
            {meldenAn && (
              <div className="reihe" style={{ gap: 6, justifyContent: "center" }} data-test="profil-melden">
                <Melden art="person" ziel={p.id} />
                <Blockieren userId={p.id} name={p.name} blockiert={p.vonMirBlockiert} />
              </div>
            )}
          </div>
        )}
      </section>
      <p className="leise klein" style={{ textAlign: "center", margin: "0 auto" }}>
        {t.fuss}
      </p>
    </main>
  );
}
