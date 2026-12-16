import { demoWeltLesen, restMinuten } from "@/lib/demo";
import CookieBanner from "@/components/CookieBanner";
import NutzungMessen from "@/components/NutzungMessen";
import { hatSchulbezug, nutzungErlaubt, nutzungKonfig } from "@/lib/nutzung";
import { COOKIE_WAHL } from "@/lib/cookie-wahl";
import type { Metadata, Viewport } from "next";
import { Caveat, Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { cookies, headers } from "next/headers";
import { ipAusHeadern } from "@/lib/versuchsbremse";
import EmailFormular from "@/app/konto/EmailFormular";
import NameFormular from "@/app/konto/NameFormular";
import FastFertig from "@/app/fast-fertig/FastFertig";
import AlterFrageFenster from "@/components/AlterFrageFenster";
import { elternAnzeige } from "@/lib/eltern";
import Fusszeile from "@/components/Fusszeile";
import Kopfzeile from "@/components/Kopfzeile";
import FeedbackKnopf from "@/components/FeedbackKnopf";
import UmfrageHost from "@/components/umfrage/UmfrageHost";
import Unterwegs from "@/components/nav/Unterwegs";
import { aktiveFunktionen, istMind14, istTester, schalterAn } from "@/lib/schalter";
import { postfachNeu } from "@/lib/postfach";
import { planVon, startphaseStand } from "@/lib/plaene";
import { faecherLesen } from "@/lib/inhalte";
import { ART_KURZ, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import Hinweisleisten from "@/components/Hinweisleisten";
import FehlerMelder from "@/components/FehlerMelder";
import { browserKonfig, nutzerKennung } from "@/lib/fehler-sammler";
import { StartphaseBanner } from "@/components/StartphaseHinweis";
import { offeneBlaetterAnzahl } from "@/lib/abgaben";
import { offeneEinreichungen } from "@/lib/einreichungen";
import { meineGruppenFuerNav } from "@/lib/klassen";
import { bannerLesen } from "@/lib/banner";
import { befehleLesen } from "@/lib/befehle";
import { nutzerLesen } from "@/lib/session";
import { bildVon } from "@/lib/profil";
import { GERAET_COOKIE } from "@/lib/geraet-merken";
import { BEWEGUNG_COOKIE } from "@/components/wow/bewegung";
import { datumKurz } from "@/lib/zeit";
import { BESCHREIBUNG, basisUrl, OG_STANDARD } from "@/lib/suchmaschinen";
import "@/lib/stile/checkliste.css";
import "@/lib/stile/schule.css";
import "./globals.css";
import "./lehrkraft-admin.css";
import "./app-schueler.css";
import "@/components/wow/wow.css";
// Handy/iPad-Korrekturen (Rundgang 15.12.2026, tests/e2e/p210.js) – nach allen anderen Stilen
import "./mobil-schwebend.css";
import "./mobil-tutor.css";
import "./mobil-konto.css";
import "./mobil-admin.css";
import { inhaltOptionen } from "@/lib/zugang";
import { hatLehrkraft } from "@/lib/kurse";
import { STANDARD_STIL } from "@/lib/stile";
import { schulMarke } from "@/lib/schulen";
import { akzentVariablen } from "@/lib/schul-verwaltung";
import { bildFarbeVon } from "@/app/konto/konto-daten";
import { spracheAktuell } from "@/lib/sprache-server";
import { SprachRahmen } from "@/components/SprachKontext";

// Die Schriften von „Prepped“. Next.js lädt sie beim Bauen herunter und liefert
// sie selbst aus (der Browser muss dafür nicht zu Google).
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-intertight" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" });
// Handschrift nur für Randnotizen (components/wow/Textmarker.tsx), daher nicht vorladen
const hand = Caveat({ subsets: ["latin"], weight: ["600"], variable: "--font-caveat", preload: false });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-jetbrains" });

/** Zur Laufzeit (nicht beim Bauen), damit BETTER_AUTH_URL und GOOGLE_SITE_VERIFICATION aus der .env gelten */
export async function generateMetadata(): Promise<Metadata> {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  return {
    // Grundlage für alle Adressen in den Metadaten (canonical, og:image …)
    metadataBase: basisUrl(),
    title: { default: "Prepped – Lernplattform für Schulen in Österreich", template: "%s · Prepped" },
    description: BESCHREIBUNG,
    // Standard: nicht in Suchmaschinen. Öffentliche Seiten schalten es selbst ein (lib/suchmaschinen.ts oeffentlicheSeite).
    robots: { index: false, follow: false },
    openGraph: { ...OG_STANDARD },
    twitter: { card: "summary_large_image" },
    ...(google ? { verification: { google } } : {}),
    // „Zum Startbildschirm hinzufügen“ (iPhone): eigenes Symbol, ohne Browser-Leiste
    appleWebApp: { capable: true, title: "Prepped", statusBarStyle: "default" },
    // Ausdrücklich alle Favicons: setzt das Layout „icons“, fallen die Datei-Symbole aus app/ (icon.svg) sonst weg.
    // Das 96-px-PNG ist fürs Google-Suchergebnis (will ein Vielfaches von 48 px).
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon-96.png", sizes: "96x96", type: "image/png" },
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      apple: "/apple-touch-icon.png",
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0f0c" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Hell/Dunkel-Wahl aus dem Cookie, damit die Seite gleich richtig aussieht (kein Aufblitzen).
  const glas = await cookies();
  // Sprache der Seite (lib/sprache.ts): /en/… ist Englisch, sonst Deutsch
  const sprache = await spracheAktuell();
  const thema = glas.get("farbmodus")?.value;
  const cookieWahl = glas.get(COOKIE_WAHL)?.value ?? null;
  const dataTheme = thema === "light" || thema === "dark" ? thema : undefined;
  // Wow-Momente (Schalter „wow_momente“) und „Bewegung reduzieren“ (Konto → Darstellung, Cookie „bewegung“):
  // als Attribute an <html>, damit CSS und components/wow/bewegung.ts sie ohne Umweg lesen können
  const bewegung = glas.get(BEWEGUNG_COOKIE)?.value;
  const dataBewegung = bewegung === "ruhig" || bewegung === "voll" ? bewegung : undefined;

  const nutzer = await nutzerLesen();
  // Vorladen: das Startphase-Banner (components/StartphaseHinweis.tsx) braucht den Plan der Person erst beim Zeichnen –
  // so läuft die Abfrage schon jetzt nebenher (planVon merkt sich das Ergebnis pro Anfrage). Gleiche Bedingungen wie dort.
  if (nutzer && nutzer.rolle !== "admin" && !nutzer.demo) void startphaseStand().then((sp) => (sp.vorankuendigung ? planVon(nutzer) : null)).catch(() => {});
  // Leistung: alles, was nur die Person braucht, gleichzeitig holen statt nacheinander (jede Runde zur Datenbank kostet)
  const [[faecher, pruefungen], banner, fehlerSammlerRoh, demoBis, funktionen, mitLehrkraft, [marke, bildFarbe], [tester, feedbackKnopf]] = await Promise.all([
    nutzer ? inhaltOptionen(nutzer).then((optionen) => Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)])) : Promise.resolve([[], []] as [Awaited<ReturnType<typeof faecherLesen>>, Awaited<ReturnType<typeof pruefungenLesen>>]),
    bannerLesen(),
    // Fehler-Sammler (Admin → Überwachung): Sentry im Browser nachladen, falls eingetragen (instrumentation-client.ts)
    // dazu Nutzungsmessung (PostHog, lib/nutzung.ts) – sagt auch, ob die Person unter 14 ist (dann kein Replay)
    Promise.all([browserKonfig(), nutzungErlaubt(nutzer).catch(() => false)]),
    nutzer?.demo ? demoWeltLesen(nutzer.demo).then((w) => w?.bis) : Promise.resolve(null),
    // Feature-Schalter (lib/schalter.ts): Links zu abgeschalteten Funktionen fehlen in Menüs und Schnellsuche
    nutzer ? aktiveFunktionen(nutzer) : Promise.resolve(null),
    // „Frage an die Lehrkraft“ nur für Schüler:innen, die wirklich eine Lehrkraft haben
    nutzer?.rolle === "mitglied" ? hatLehrkraft(nutzer.id) : Promise.resolve(true),
    // Etappe 2: Logo, Name und Akzentfarbe der Hauptschule (nur offizielle Schulen; lib/stile/schule.css)
    nutzer ? Promise.all([schulMarke(nutzer.id), bildFarbeVon(nutzer.id)]) : Promise.resolve([null, undefined] as const),
    // Etappe 3c: Tester-Abzeichen und Feedback-Knopf (Feature-Schalter, lib/schalter.ts); nicht in der Demo und nicht beim „Ansehen als“
    nutzer && !nutzer.demo && !nutzer.ansichtVon ? Promise.all([istTester(nutzer.id), schalterAn("feedback_knopf", nutzer)]) : Promise.resolve([false, false] as const),
  ]);
  const [fehlerKonfig, replayErlaubt] = fehlerSammlerRoh;
  // Konten mit Schulbezug: PostHog misst dort nie (lib/nutzung.ts) – das Cookie-Banner sagt das bei „Statistik“ dazu
  const schulkonto = Boolean(nutzer && !nutzer.demo && !nutzer.ansichtVon && (await hatSchulbezug(nutzer.id, nutzer.rolle).catch(() => false)));
  // Feedback mit Bild: nicht für Schüler:innen ohne ausdrückliches „mindestens 14“ (wie app/api/feedback/route.ts)
  const feedbackBild = feedbackKnopf && nutzer ? nutzer.rolle !== "mitglied" || (await istMind14(nutzer.id)) : false;
  // Land für die Messung (lib/herkunft.ts): nur das Land geht an den Browser, nie die IP
  const nutzung = nutzungKonfig(nutzer, replayErlaubt, ipAusHeadern(await headers()));
  // Sentry-Session-Replay nie für unter 14 (und „noch nicht beantwortet“), Demo und „Als Nutzer ansehen“
  const fehlerSammler = fehlerKonfig && !replayErlaubt ? { ...fehlerKonfig, replay: 0, replayFehler: 0 } : fehlerKonfig;
  // Aktives Feedback (lib/umfragen.ts): die Karte „Wie war das?“ – nur, wenn der Schalter „umfragen“ an ist
  // „Bist du mindestens 14?“ als Fenster für ältere Schüler-Konten ohne Antwort (components/AlterFrageFenster.tsx) –
  // nicht in der Demo, nicht beim „Als Nutzer ansehen“ und erst, wenn die Pflicht-Formulare unten erledigt sind
  // (für Schüler:innen immer eingebaut, damit das Fenster nach „Nein“ stehen bleibt, wenn die Antwort das Layout neu lädt)
  const alterFrageDa = Boolean(
    nutzer && nutzer.rolle === "mitglied" && !nutzer.demo && !nutzer.ansichtVon && !nutzer.ohneBenutzername && nutzer.email && nutzer.vorname && nutzer.nachname,
  );
  const alterFrage = alterFrageDa && nutzer ? await elternAnzeige(nutzer.id).then((s) => (s.mind14 === null ? s : null)).catch(() => null) : null;
  const umfragenAn = Boolean(nutzer && !nutzer.demo && !nutzer.ansichtVon && !nutzer.ohneBenutzername && (await schalterAn("umfragen", nutzer)));
  const alleKommend = aufteilen(pruefungen).kommend;
  const kommend = alleKommend.slice(0, 6);
  const demoInfo = nutzer?.demo && demoBis ? { lehrkraft: nutzer.rolle !== "mitglied", minuten: restMinuten(demoBis) } : null;
  const [offeneAbgaben, befehle, postfachZahl, zurFreigabe, gruppen, kopfBild] = nutzer && funktionen
    ? await Promise.all([
        nutzer.rolle === "mitglied" && funktionen.has("abgaben") ? offeneBlaetterAnzahl(nutzer.id) : Promise.resolve(0),
        befehleLesen(nutzer, faecher, alleKommend.slice(0, 20), new Map(faecher.map((f) => [f.slug, f.name])), mitLehrkraft),
        funktionen.has("postfach") ? postfachNeu(nutzer) : Promise.resolve(0),
        // Lehrkräfte: Einreichungen von Schülern, die noch auf Freigabe warten (Zahl bei „Stoff“)
        nutzer.rolle === "mitglied" || !funktionen.has("stoff") ? Promise.resolve(0) : offeneEinreichungen(nutzer),
        // Schüler: Klassen und Gruppen fürs Menü „Gruppen“
        nutzer.rolle === "mitglied" && funktionen.has("gruppen") ? meineGruppenFuerNav(nutzer.id) : Promise.resolve([]),
        // Etappe 8: Profilbild in der Kopfzeile (Schalter „avatar“)
        funktionen.has("avatar") ? bildVon(nutzer.id, true) : Promise.resolve(null),
      ])
    : [0, [], 0, 0, [], null];
  const schulFarbe = akzentVariablen(marke?.akzentfarbe);
  // „Prepped denkt mit“ (Schalter „mitdenken“) als <html data-mitdenken>, der Client liest es über components/mitdenken/an.ts
  const [wowAn, mitdenkenAn] = await Promise.all([schalterAn("wow_momente", nutzer), schalterAn("mitdenken", nutzer)]);
  // „Feld meldet sich sofort“ (Schalter „feld_sofort“) als <html data-feld-sofort>, gelesen in components/ueben/FeldSofort.tsx
  const feldSofortAn = await schalterAn("feld_sofort", nutzer);
  // „Auf diesem Gerät vergessen“ beim Abmelden
  const geraetGemerkt = glas.has(GERAET_COOKIE);
  // Etappe 17 (Schalter „app_installieren“): Offline-Speicher von „Prepped als App“ – nie in der Demo und nie beim
  // „Als Nutzer ansehen“ (sonst lägen Seiten einer anderen Person auf dem Gerät)
  const appOffline = Boolean(nutzer && !nutzer.demo && !nutzer.ansichtVon && funktionen?.has("app_installieren"));

  return (
    <html
      lang={sprache}
      data-stil={STANDARD_STIL}
      data-theme={dataTheme}
      data-bewegung={dataBewegung}
      data-wow={wowAn ? undefined : "aus"}
      data-mitdenken={mitdenkenAn ? "" : undefined}
      data-feld-sofort={feldSofortAn ? "" : undefined}
      data-schule={schulFarbe ? "" : undefined}
      style={schulFarbe ?? undefined}
      className={`${interTight.variable} ${inter.variable} ${jetbrains.variable} ${hand.variable}`}
    >
      <body>
        <SprachRahmen sprache={sprache}>
        {fehlerSammler && (
          <>
            {/* React hängt das <meta> in den <head>; instrumentation-client.ts liest es vor dem Start der App */}
            <meta name="prepped-fehler" content={JSON.stringify(fehlerSammler)} />
            <FehlerMelder kennung={nutzer ? nutzerKennung(nutzer.ansichtVon ?? nutzer.id) : null} rolle={nutzer ? (nutzer.ansichtVon ? "admin" : nutzer.rolle) : undefined} />
          </>
        )}
        {/* Rückmeldung nach dem Tippen auf einen Link, bis die nächste Seite da ist */}
        <Unterwegs />
        <Hinweisleisten
          banner={banner ? { text: banner.text, art: banner.art } : null}
          demo={demoInfo}
          ansicht={nutzer?.ansichtVon ? { name: nutzer.benutzername, rolle: { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" }[nutzer.rolle] } : null}
        />
        {/* Etappe 3: Vorankündigung „Startphase endet“ (neben dem Admin-Banner, ändert ihn nicht) */}
        {nutzer && !nutzer.demo && <StartphaseBanner ich={nutzer} />}
        {nutzer && (
          <Kopfzeile
            nutzer={nutzer}
            pruefungen={kommend.map((p) => ({
              id: p.id,
              titel: p.titel,
              artKurz: ART_KURZ[p.art],
              fachName: p.fachName,
              datumKurz: datumKurz(p.datum),
            }))}
            farbmodus={dataTheme ?? "auto"}
            offeneAbgaben={offeneAbgaben}
            postfachNeu={postfachZahl}
            zurFreigabe={zurFreigabe}
            gruppen={gruppen}
            faecher={faecher.map((f) => f.slug)}
            befehle={befehle}
            schule={marke ? { name: marke.name, slug: marke.slug, logo: marke.logo } : null}
            tester={tester}
            funktionen={funktionen ? [...funktionen] : undefined}
            bild={kopfBild}
            geraetGemerkt={geraetGemerkt}
            mitLehrkraft={mitLehrkraft}
            bildFarbe={bildFarbe}
          />
        )}
        {nutzer && nutzer.ohneBenutzername && !nutzer.ansichtVon ? (
          // Etappe 9: neues Konto über Google/Apple – zuerst Benutzername, Alter und Hinweis („Fast fertig“)
          <main className="seite" style={{ maxWidth: 620 }}>
            <FastFertig vorname={nutzer.vorname} nachname={nutzer.nachname} email={nutzer.email} schueler={nutzer.rolle === "mitglied"} />
          </main>
        ) : nutzer && !nutzer.email ? (
          // Ältere Accounts ohne E-Mail-Adresse: zuerst nachtragen, dann geht es weiter
          <main className="seite" style={{ maxWidth: 560 }}>
            <EmailFormular email={null} bestaetigt={false} pflicht />
          </main>
        ) : nutzer && !nutzer.ansichtVon && (!nutzer.vorname || !nutzer.nachname) ? (
          // Ebenso Vor- und Nachname (damit Lehrkräfte die Person finden)
          <main className="seite" style={{ maxWidth: 620 }}>
            <NameFormular vorname={nutzer.vorname} nachname={nutzer.nachname} nummer={nutzer.nummer} pflicht />
          </main>
        ) : (
          children
        )}
        {alterFrageDa && <AlterFrageFenster start={alterFrage} />}
        {feedbackKnopf && <FeedbackKnopf bild={feedbackBild} />}
        {umfragenAn && <UmfrageHost />}
        <Fusszeile feedback={Boolean(feedbackKnopf)} sprache={sprache} />
        <CookieBanner start={cookieWahl} app={appOffline} sprache={sprache} schulkonto={schulkonto} />
        {nutzung && <NutzungMessen konfig={nutzung} />}
        </SprachRahmen>
      </body>
    </html>
  );
}
