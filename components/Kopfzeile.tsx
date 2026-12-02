import Link from "next/link";
import Abmelden from "@/components/Abmelden";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Befehle, { type Befehl } from "@/components/nav/Befehle";
import NavLink from "@/components/nav/NavLink";
import NavMenue from "@/components/nav/NavMenue";
import SuchKnopf from "@/components/nav/SuchKnopf";
import UntenLeiste from "@/components/nav/UntenLeiste";
import NavSymbol, { type SymbolName } from "@/components/nav/Symbol";
import { ADMIN_BEREICHE } from "@/lib/admin-menue";
import { pfadAn } from "@/lib/funktion-pfade";
import { menueHrefs, navigation, type NavEintrag, type NavGruppe, type NavPunkt } from "@/lib/navigation";
import type { AktuellerNutzer } from "@/lib/session";
import Logo from "@/components/Logo";
import BetaAbzeichen from "@/components/BetaAbzeichen";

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
};

const ADMIN_SYMBOL: Record<string, SymbolName> = {
  Übersicht: "uebersicht",
  Schulen: "klassen",
  Inhalte: "faecher",
  Personen: "personen",
  Pläne: "stern",
  Medien: "material",
  KI: "tutor",
  Postfach: "postfach",
  Server: "einstellungen",
  System: "einstellungen",
};

/** Admin-Bereiche fürs Blatt „Admin“ am Handy (gleiche Reihenfolge wie die Seitenleiste) */
export function adminLinks() {
  return ADMIN_BEREICHE.map((b) => ({ href: b.href, name: b.name, symbol: ADMIN_SYMBOL[b.name] ?? "einstellungen" }));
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
      <span className="menue-text">{e.text}</span>
      <Zaehler zahl={e.zahl} titel={e.zahl ? `${e.zahl} offen` : undefined} />
    </NavLink>
  );
}

/** Kommende Prüfungen (im Menü „Lernen“) */
function PruefungenListe({ pruefungen }: { pruefungen: NavPruefung[] }) {
  if (pruefungen.length === 0) return null;
  return (
    <>
      <div className="menue-trenner" />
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
    </>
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
        <span aria-hidden>+</span> {p.text}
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
      {p.abschnitte.map((a, i) => (
        <div key={i} className="menue-gruppe" role="group" aria-label={a.titel ?? p.text}>
          {i > 0 && <div className="menue-trenner" />}
          {a.titel && <span className="menue-titel">{a.titel}</span>}
          {a.eintraege.map((e) => (
            <MenueEintrag key={e.href} e={e} />
          ))}
        </div>
      ))}
      {p.id === "lernen" && <PruefungenListe pruefungen={pruefungen} />}
    </NavMenue>
  );
}

/** Glocke: Postfach mit Zahl (Schüler; Lehrkräfte haben das Postfach in der Leiste) */
function Glocke({ zahl }: { zahl: number }) {
  return (
    <Link href="/postfach" className="glocke" aria-label={zahl ? `Postfach, ${zahl} neu` : "Postfach"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {zahl > 0 && <b className="zaehler">{zahl}</b>}
    </Link>
  );
}

/** Personen-Symbol: wird am Handy statt des Benutzernamens angezeigt (Platz sparen). */
function PersonSymbol() {
  return (
    <svg className="konto-symbol" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  );
}

/**
 * Die Leiste ganz oben, je nach Rolle (lib/navigation.ts).
 * Breit: Logo · Hauptpunkte (Menüs klappen auf) · Suche · Glocke · Hell/Dunkel · Konto ▾.
 * Handy: oben Logo · Suche · Glocke · Konto ▾, unten die Leiste; Menüpunkte öffnen dort ein Blatt von unten.
 */
export default function Kopfzeile({ nutzer, pruefungen, farbmodus, offeneAbgaben, postfachNeu, zurFreigabe, gruppen, faecher, befehle, schule = null, tester = false, funktionen }: Props) {
  const nav = navigation(nutzer.rolle, {
    zahlen: { offeneAbgaben, postfachNeu, zurFreigabe },
    gruppen,
    fachPfade: faecher.map((f) => `/${f}`),
    adminBereiche: nutzer.rolle === "admin" ? adminLinks() : [],
    funktionen,
  });
  const an = (k: string) => !funktionen || funktionen.includes(k);
  const rolle = ROLLE_TEXT[nutzer.rolle];
  return (
    <>
      <header className="kopf">
        <div className="kopf-innen">
          <Link href="/" className="logo" aria-label={nutzer.rolle === "mitglied" ? "Zu Heute" : "Zur Startseite"}>
            <Logo groesse={30} />
          </Link>
          {schule && (
            // Feature-Schalter „Schulseiten“ aus: Logo und Name bleiben, nur ohne Link
            <Link href={an("schulseiten") ? `/schule/${schule.slug}` : "/"} className="kopf-schule" title={schule.name}>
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
                <span className={nutzer.vorname ? "konto-name" : "mono konto-name"}>{nutzer.vorname || nutzer.benutzername}</span>
                {tester && <BetaAbzeichen className="konto-beta" />}
                <PersonSymbol />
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
            <Abmelden />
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
