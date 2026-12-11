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
import type { Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { artKurzText, befehlUnter, navText, NAV_TEXTE } from "@/components/nav/texte";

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

/** Navigation in der Sprache der Seite: Texte aus lib/navigation.ts übersetzen (components/nav/texte.ts) */
function eintragIn(e: NavEintrag, sprache: Sprache): NavEintrag {
  return { ...e, text: navText(e.text, sprache), kurz: navText(e.kurz, sprache), unter: navText(e.unter, sprache) };
}
function punktIn(p: NavPunkt, sprache: Sprache): NavPunkt {
  if (p.art !== "menue") return { ...p, ...eintragIn(p, sprache) };
  return {
    ...p,
    text: navText(p.text, sprache),
    kurz: navText(p.kurz, sprache),
    abschnitte: p.abschnitte.map((a) => ({ titel: navText(a.titel, sprache), eintraege: a.eintraege.map((e) => eintragIn(e, sprache)) })),
  };
}

function Zaehler({ zahl, titel, sprache }: { zahl?: number; titel?: string; sprache: Sprache }) {
  return zahl ? (
    <b className="zaehler" title={titel ?? NAV_TEXTE[sprache].neu(zahl)}>
      {zahl}
    </b>
  ) : null;
}

/** Ein Eintrag im Aufklapp-Menü (markiert sich, wenn man auf der Seite ist) */
function MenueEintrag({ e, sprache }: { e: NavEintrag; sprache: Sprache }) {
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
      <Zaehler zahl={e.zahl} titel={e.zahl ? NAV_TEXTE[sprache].offen(e.zahl) : undefined} sprache={sprache} />
    </NavLink>
  );
}

/** Kommende Prüfungen (im Menü „Lernen“, breit als rechte Spalte) */
function PruefungenListe({ pruefungen, sprache }: { pruefungen: NavPruefung[]; sprache: Sprache }) {
  if (pruefungen.length === 0) return null;
  const t = NAV_TEXTE[sprache];
  return (
    <div className="menue-rechts" role="group" aria-label={t.alsNaechstes}>
      <span className="menue-titel">{t.alsNaechstes}</span>
      {pruefungen.slice(0, 3).map((p) => (
        <Link key={p.id} href={`/pruefungen/${p.id}`} className="menue-zweizeilig">
          <span>
            {p.fachName}: {p.titel}
          </span>
          <small>
            {artKurzText(p.artKurz, sprache)} · {p.datumKurz}
          </small>
        </Link>
      ))}
    </div>
  );
}

/** Ein Punkt der Leiste oben: Link, „+ Hochladen“ oder Aufklapp-Menü */
function Punkt({ p, pruefungen, sprache }: { p: NavPunkt; pruefungen: NavPruefung[]; sprache: Sprache }) {
  if (p.art === "link")
    return (
      <NavLink href={p.href}>
        {p.text}
        <Zaehler zahl={p.zahl} sprache={sprache} />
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
          <Zaehler zahl={p.zahl} sprache={sprache} />
        </>
      }
      label={p.zahl ? NAV_TEXTE[sprache].mitOffen(p.text, p.zahl) : undefined}
    >
      <div className="menue-links">
        {p.abschnitte.map((a, i) => (
          <div key={i} className="menue-gruppe" role="group" aria-label={a.titel ?? p.text}>
            {i > 0 && <div className="menue-trenner" />}
            {a.titel && <span className="menue-titel">{a.titel}</span>}
            {a.eintraege.map((e) => (
              <MenueEintrag key={e.href} e={e} sprache={sprache} />
            ))}
          </div>
        ))}
      </div>
      {p.id === "lernen" && <PruefungenListe pruefungen={pruefungen} sprache={sprache} />}
    </NavMenue>
  );
}

/** Glocke: Postfach mit Zahl (Schüler; Lehrkräfte haben das Postfach in der Leiste) */
function Glocke({ zahl, sprache }: { zahl: number; sprache: Sprache }) {
  const t = NAV_TEXTE[sprache];
  return (
    <Link href="/postfach" className="glocke" aria-label={zahl ? t.postfachNeu(zahl) : t.postfach}>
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
export default async function Kopfzeile({ nutzer, pruefungen, farbmodus, offeneAbgaben, postfachNeu, zurFreigabe, gruppen, faecher, befehle, schule = null, tester = false, funktionen, bild = null, geraetGemerkt = false, mitLehrkraft = true, bildFarbe }: Props) {
  const sprache = await spracheAktuell();
  const t = NAV_TEXTE[sprache];
  const navRoh = navigation(nutzer.rolle, {
    zahlen: { offeneAbgaben, postfachNeu, zurFreigabe },
    gruppen,
    fachPfade: faecher.map((f) => `/${f}`),
    adminBereiche: nutzer.rolle === "admin" ? adminLinks() : [],
    funktionen,
    mitLehrkraft,
  });
  const nav = { oben: navRoh.oben.map((p) => punktIn(p, sprache)), unten: navRoh.unten.map((p) => punktIn(p, sprache)), konto: navRoh.konto.map((e) => eintragIn(e, sprache)) };
  const an = (k: string) => !funktionen || funktionen.includes(k);
  const rolle = t.rolle[nutzer.rolle];
  return (
    <>
      <header className="kopf">
        <div className="kopf-innen">
          <Link href="/" className="logo" aria-label={nutzer.rolle === "mitglied" ? t.zuHeute : t.zurStartseite}>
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
                <img src={schule.logo} alt={t.logoVon(schule.name)} height={28} />
              )}
              <span className="kopf-schule-name">{schule.name}</span>
            </Link>
          )}

          <nav className="kopf-nav nav-breit" aria-label={t.hauptmenue}>
            {nav.oben.map((p) => (
              <Punkt key={p.id} p={p} pruefungen={an("pruefungen") ? pruefungen : []} sprache={sprache} />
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
            <Glocke zahl={postfachNeu} sprache={sprache} />
          ) : (
            // Lehrkräfte haben das Postfach oben in der Leiste; am Handy nicht in der Leiste unten, darum dort die Glocke
            <span className="nav-schmal">
              <Glocke zahl={postfachNeu} sprache={sprache} />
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
            label={t.konto(nutzer.benutzername)}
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
              <MenueEintrag key={e.href} e={e} sprache={sprache} />
            ))}
            <div className="nav-schmal-block">
              <div className="menue-zeile">
                <span>{t.darstellung}</span>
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
      <Befehle eintraege={befehle.filter((b) => pfadAn(b.href, funktionen)).map((b) => (sprache === "de" ? b : { ...b, titel: navText(b.titel, sprache), unter: befehlUnter(b.unter, sprache) }))} adminSuche={nutzer.rolle === "admin" && !nutzer.ansichtVon} stoffSuche={an("suche")} />
    </>
  );
}
