import Link from "next/link";
import { istSchulInstallation } from "@/lib/schul-installation";
import Abmelden from "@/components/Abmelden";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Befehle, { type Befehl } from "@/components/nav/Befehle";
import NavLink from "@/components/nav/NavLink";
import NavMenue from "@/components/nav/NavMenue";
import SuchKnopf from "@/components/nav/SuchKnopf";
import UntenLeiste from "@/components/nav/UntenLeiste";
import NavSymbol from "@/components/nav/Symbol";
import Ikon from "@/components/Ikon";
import { ADMIN_BEREICHE } from "@/lib/admin-menue";
import { pfadAn } from "@/lib/funktion-pfade";
import { menueHrefs, navigation, type NavEintrag, type NavGruppe, type NavPunkt } from "@/lib/navigation";
import type { AktuellerNutzer } from "@/lib/session";
import Logo from "@/components/Logo";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import Avatar from "@/components/Avatar";
import type { PersonBild } from "@/lib/avatar";
import { BILD_FARBEN, initialen, type BildFarbe } from "@/lib/konto-bereiche";

export type NavPruefung = { id: string; titel: string; artKurz: string; fachName: string; datumKurz: string };

type Props = {
  nutzer: AktuellerNutzer;
  pruefungen: NavPruefung[];
  farbmodus: "light" | "dark" | "auto";
  /** offene Aufgabenblätter (Zahl bei „Lernen“) */
  offeneAbgaben: number;
  /** Neues im Postfach (Zahl an der Glocke) */
  postfachNeu: number;
  /** Einreichungen von Schülern, die die Lehrkraft noch freigeben muss (Zahl bei „Stoff“) */
  zurFreigabe: number;
  /** Klassen und Gruppen, in denen die Person ist (Menü „Gruppen“) */
  gruppen: NavGruppe[];
  /** Slugs der Fächer (ihre Seiten gehören zu „Lernen“) */
  faecher: string[];
  /** Einträge für die Schnellsuche (Strg+K) */
  befehle: Befehl[];
  /** Hauptschule, wenn sie offiziell ist: Name und Logo neben dem Prepped-Logo (lib/schulen.ts schulMarke) */
  schule?: { name: string; slug: string; logo: string | null } | null;
  /** Etappe 3c: in der Tester-Gruppe (lib/schalter.ts) – „Beta“-Abzeichen neben dem Namen */
  tester?: boolean;
  /** eingeschaltete Feature-Schalter (lib/schalter.ts aktiveFunktionen): Links zu abgeschalteten Funktionen fehlen */
  funktionen?: string[];
  /** Etappe 8: Profilbild (Schalter „avatar“ an – sonst null, dann das Personen-Symbol wie bisher) */
  bild?: PersonBild | null;
  /** Etappe 8: dieses Gerät merkt sich die Person (lib/geraet-merken.ts) – Haken „Auf diesem Gerät vergessen“ beim Abmelden */
  geraetGemerkt?: boolean;
  /** Schüler:in hat eine Lehrkraft (sonst fehlt „Frage an die Lehrkraft“ im Menü „Gruppen“) */
  mitLehrkraft?: boolean;
  /** Farbe des Profilbilds (Konto → Profil) */
  bildFarbe?: BildFarbe;
};

/** Admin-Bereiche fürs Blatt „Admin“ am Handy (gleiche Reihenfolge wie die Seitenleiste) */
export function adminLinks() {
  return ADMIN_BEREICHE.map((b) => ({ href: b.href, name: b.name, symbol: b.symbol }));
}

const ROLLE_TEXT: Record<AktuellerNutzer["rolle"], string> = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" };

function Zaehler({ zahl, titel }: { zahl?: number; titel?: string }) {
  return zahl ? (
    <b className="zaehler" title={titel ?? `${zahl} neu`}>
      {zahl}
    </b>
  ) : null;
}

/** Ein Eintrag im Aufklapp-Menü (markiert sich, wenn man auf der Seite ist) */
function MenueEintrag({ e }: { e: NavEintrag }) {
  return (
    <NavLink href={e.href} className="menue-mit-symbol">
      <NavSymbol name={e.symbol} groesse={18} />
      {e.unter ? (
        <span className="menue-zweizeilig">
          <span className="menue-text">{e.text}</span>
          <small>{e.unter}</small>
        </span>
      ) : (
        <span className="menue-text">{e.text}</span>
      )}
      <Zaehler zahl={e.zahl} titel={e.zahl ? `${e.zahl} offen` : undefined} />
    </NavLink>
  );
}

/** Kommende Prüfungen (im Menü „Lernen“, breit als rechte Spalte) */
function PruefungenListe({ pruefungen }: { pruefungen: NavPruefung[] }) {
  if (pruefungen.length === 0) return null;
  return (
    <div className="menue-rechts" role="group" aria-label="Als Nächstes">
      <span className="menue-titel">Als Nächstes</span>
      {pruefungen.slice(0, 3).map((p) => (
        <Link key={p.id} href={`/pruefungen/${p.id}`} className="menue-zweizeilig">
          <span>
            {p.fachName}: {p.titel}
          </span>
          <small>
            {p.artKurz} · {p.datumKurz}
          </small>
        </Link>
      ))}
    </div>
  );
}

/** Ein Punkt der Leiste oben: Link, „+ Hochladen“ oder Aufklapp-Menü */
function Punkt({ p, pruefungen }: { p: NavPunkt; pruefungen: NavPruefung[] }) {
  if (p.art === "link")
    return (
      <NavLink href={p.href}>
        {p.text}
        <Zaehler zahl={p.zahl} />
      </NavLink>
    );
  if (p.art === "hochladen")
    return (
      <NavLink href={p.href} className="kopf-hochladen">
        <NavSymbol name="plus" groesse={16} />
        {p.text}
      </NavLink>
    );
  return (
    <NavMenue
      id={p.id}
      hrefs={menueHrefs(p)}
      breit={p.id === "lernen" || p.id === "gruppen"}
      titel={
        <>
          {p.text}
          <Zaehler zahl={p.zahl} />
        </>
      }
      label={p.zahl ? `${p.text}, ${p.zahl} offen` : undefined}
    >
      <div className="menue-links">
        {p.abschnitte.map((a, i) => (
          <div key={i} className="menue-gruppe" role="group" aria-label={a.titel ?? p.text}>
            {i > 0 && <div className="menue-trenner" />}
            {a.titel && <span className="menue-titel">{a.titel}</span>}
            {a.eintraege.map((e) => (
              <MenueEintrag key={e.href} e={e} />
            ))}
          </div>
        ))}
      </div>
      {p.id === "lernen" && <PruefungenListe pruefungen={pruefungen} />}
    </NavMenue>
  );
}

/** Glocke: Postfach mit Zahl (Schüler; Lehrkräfte haben das Postfach in der Leiste) */
function Glocke({ zahl }: { zahl: number }) {
  return (
    <Link href="/postfach" className="glocke" aria-label={zahl ? `Postfach, ${zahl} neu` : "Postfach"}>
      <Ikon name="glocke" groesse={20} />
      {zahl > 0 && <b className="zaehler">{zahl}</b>}
    </Link>
  );
}

/** Rundes Profilbild mit Initialen (am Handy steht nur das, ohne Namen) */
function PersonSymbol({ nutzer, farbe }: { nutzer: AktuellerNutzer; farbe?: BildFarbe }) {
  // gewählte Farbe des Profilbilds (Konto → Profil); ohne Wahl Limette aus dem CSS
  const f = farbe && farbe !== "limette" ? BILD_FARBEN[farbe] : null;
  return (
    <span className="konto-avatar" aria-hidden style={f ? { background: f.farbe, color: f.text } : undefined}>
      {initialen(nutzer)}
    </span>
  );
}

/**
 * Die Leiste ganz oben, je nach Rolle (lib/navigation.ts).
 * Breit: Logo · Hauptpunkte (Menüs klappen auf) · Suche · Glocke · Hell/Dunkel · Konto ▾.
 * Handy: oben Logo · Suche · Glocke · Konto ▾, unten die Leiste; Menüpunkte öffnen dort ein Blatt von unten.
 */
export default function Kopfzeile({ nutzer, pruefungen, farbmodus, offeneAbgaben, postfachNeu, zurFreigabe, gruppen, faecher, befehle, schule = null, tester = false, funktionen, bild = null, geraetGemerkt = false, mitLehrkraft = true, bildFarbe }: Props) {
  const nav = navigation(nutzer.rolle, {
    zahlen: { offeneAbgaben, postfachNeu, zurFreigabe },
    gruppen,
    fachPfade: faecher.map((f) => `/${f}`),
    adminBereiche: nutzer.rolle === "admin" ? adminLinks() : [],
    funktionen,
    mitLehrkraft,
  });
  const an = (k: string) => !funktionen || funktionen.includes(k);
  const rolle = ROLLE_TEXT[nutzer.rolle];
  return (
    <>
      <header className="kopf">
        <div className="kopf-innen">
          <Link href="/" className="logo" aria-label={nutzer.rolle === "mitglied" ? "Zu Heute" : "Zur Startseite"}>
            <Logo hoehe={25} schlicht />
          </Link>
          {schule && (
            // Feature-Schalter „Schulseiten“ aus: Logo und Name bleiben, nur ohne Link. In einer Schul-Installation
            // (lib/schul-installation.ts) gibt es keine öffentliche Schulseite – dort führt der Name zu „Heute“.
            <Link
              href={an("schulseiten") && !istSchulInstallation() ? `/schule/${schule.slug}` : "/"}
              className="kopf-schule"
              title={schule.name}
            >
              {schule.logo && (
                // eslint-disable-next-line @next/next/no-img-element -- kleines, geprüftes Schullogo (/api/schulen/<id>/logo)
                <img src={schule.logo} alt={`Logo ${schule.name}`} height={28} />
              )}
              <span className="kopf-schule-name">{schule.name}</span>
            </Link>
          )}

          <nav className="kopf-nav nav-breit" aria-label="Hauptmenü">
            {nav.oben.map((p) => (
              <Punkt key={p.id} p={p} pruefungen={an("pruefungen") ? pruefungen : []} />
            ))}
          </nav>

          <div className="kopf-abstand" />

          <span className="nav-breit">
            <SuchKnopf breit />
          </span>
          <span className="nav-schmal">
            <SuchKnopf />
          </span>

          {!an("postfach") ? null : nutzer.rolle === "mitglied" ? (
            <Glocke zahl={postfachNeu} />
          ) : (
            // Lehrkräfte haben das Postfach oben in der Leiste; am Handy nicht in der Leiste unten, darum dort die Glocke
            <span className="nav-schmal">
              <Glocke zahl={postfachNeu} />
            </span>
          )}

          <span className="nav-breit">
            <FarbmodusKnopf start={farbmodus} />
          </span>

          <NavMenue
            id="konto"
            rechts
            hrefs={nav.konto.map((k) => k.href)}
            titel={
              <>
                {bild ? <Avatar bild={bild} groesse={28} className="kopf-avatar" /> : <PersonSymbol nutzer={nutzer} farbe={bildFarbe} />}
                <span className={nutzer.vorname ? "konto-name" : "mono konto-name"}>{nutzer.vorname || nutzer.benutzername}</span>
                {tester && <BetaAbzeichen className="konto-beta" />}
              </>
            }
            label={`Konto: ${nutzer.benutzername}`}
          >
            <span className="menue-titel">
              {nutzer.benutzername} · {rolle}
              {tester && (
                <>
                  {" "}
                  <BetaAbzeichen />
                </>
              )}
            </span>
            {nav.konto.map((e) => (
              <MenueEintrag key={e.href} e={e} />
            ))}
            <div className="nav-schmal-block">
              <div className="menue-zeile">
                <span>Darstellung</span>
                <FarbmodusWahl />
              </div>
            </div>
            <div className="menue-trenner" />
            <Abmelden gemerkt={geraetGemerkt} />
          </NavMenue>
        </div>
      </header>
      <div className="nav-schmal-block">
        <UntenLeiste punkte={nav.unten} />
      </div>
      <Befehle eintraege={befehle.filter((b) => pfadAn(b.href, funktionen))} adminSuche={nutzer.rolle === "admin" && !nutzer.ansichtVon} stoffSuche={an("suche")} />
    </>
  );
}
