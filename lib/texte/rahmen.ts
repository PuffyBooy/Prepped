/**
 * Sprachdatei (lib/sprache.ts) für den gemeinsamen Rahmen: Kopf und Fuß der öffentlichen Seiten, Fußzeile,
 * Cookie-Banner und Sprach-Hinweis. Läuft am Server und im Browser.
 */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  nav: {
    funktionen: "Funktionen",
    soFunktionierts: "So funktioniert's",
    preise: "Preise",
    fuerSchulen: "Für Schulen",
    ratgeber: "Ratgeber",
    faq: "FAQ",
  },
  startseite: "prepped Startseite",
  hauptnavigation: "Hauptnavigation",
  menue: "Menü",
  anmelden: "Anmelden",
  kostenlosStarten: "Kostenlos starten",
  fuss: {
    label: "Fußzeile",
    produkt: "Produkt",
    hilfe: "Hilfe",
    rechtliches: "Rechtliches",
    ratgeber: "Ratgeber",
    kontakt: "Kontakt",
    impressum: "Impressum",
    datenschutz: "Datenschutz",
    nutzungsbedingungen: "Nutzungsbedingungen",
    sprache: "Sprache",
    /** Hinweis auf übersetzten Seiten, dass die App selbst noch Deutsch ist (leer = kein Hinweis) */
    appSprache: "",
  },
  cookies: {
    titel: "Cookies",
    text: "Ein paar Cookies braucht Prepped, damit du angemeldet bleibst. Wenn du magst, hilfst du uns, Prepped besser zu machen: Wir sehen dann, welche Seiten und Knöpfe genutzt werden – ohne deinen Namen und ohne das, was du eintippst. Außerdem lädt Prepped schneller.",
    unter14: "Unter 14?",
    unter14Text: "Dann wähl bitte „Nur nötige“.",
    mehr: "Mehr dazu",
    noetig: "Nötig – Anmeldung, Hell/Dunkel und Sprache",
    statistik: "Statistik – welche Seiten und Knöpfe genutzt werden, auch Aufzeichnungen mit verdeckten Texten (PostHog, Server in der EU), dazu Ladezeiten und Sitzungen beim Fehler-Dienst (Sentry)",
    /** statt „statistik“ für Konten mit Schulbezug (lib/nutzung.ts hatSchulbezug): dort misst PostHog nie */
    statistikSchule: "Statistik – anonyme Besucherzählung auf unserem Server, Ladezeiten und Sitzungen beim Fehler-Dienst (Sentry). Die Nutzungsmessung mit PostHog ist bei Schulkonten immer aus.",
    cache: "Schneller laden – Teile von Prepped bleiben auf deinem Gerät",
    alle: "Alle erlauben",
    noetige: "Nur nötige",
    speichern: "Auswahl speichern",
    auswaehlen: "Auswählen",
  },
  /** Sprach-Hinweis: in der Sprache, die vorgeschlagen wird (also in den Texten DIESER Sprache) */
  hinweis: {
    text: "Diese Seite gibt es auch auf Deutsch.",
    wechseln: "Auf Deutsch lesen",
    bleiben: "Nein, danke",
  },
};

export const RAHMEN: Sprachdatei<typeof de> = {
  de,
  en: {
    nav: {
      funktionen: "Features",
      soFunktionierts: "How it works",
      preise: "Pricing",
      fuerSchulen: "For schools",
      ratgeber: "Guides",
      faq: "FAQ",
    },
    startseite: "prepped home",
    hauptnavigation: "Main navigation",
    menue: "Menu",
    anmelden: "Log in",
    kostenlosStarten: "Start for free",
    fuss: {
      label: "Footer",
      produkt: "Product",
      hilfe: "Help",
      rechtliches: "Legal",
      ratgeber: "Guides",
      kontakt: "Contact",
      impressum: "Imprint",
      datenschutz: "Privacy",
      nutzungsbedingungen: "Terms of use",
      sprache: "Language",
      appSprache: "Good to know: the app is in English too. Learning content written in German stays in German.",
    },
    cookies: {
      titel: "Cookies",
      text: "Prepped needs a few cookies to keep you logged in. If you like, you can help us make Prepped better: we then see which pages and buttons are used, without your name and without what you type. Prepped also loads faster.",
      unter14: "Under 14?",
      unter14Text: "Then please choose “Only necessary”.",
      mehr: "Learn more",
      noetig: "Necessary – login, light/dark mode and language",
      statistik: "Statistics – which pages and buttons are used, including recordings with hidden text (PostHog, servers in the EU), plus loading times and sessions at the error service (Sentry)",
      statistikSchule: "Statistics – anonymous visitor count on our server, loading times and sessions at the error service (Sentry). Usage analytics with PostHog are always off for school accounts.",
      cache: "Faster loading – parts of Prepped stay on your device",
      alle: "Allow all",
      noetige: "Only necessary",
      speichern: "Save choice",
      auswaehlen: "Choose",
    },
    hinweis: {
      text: "This page is also available in English.",
      wechseln: "Read in English",
      bleiben: "No, thanks",
    },
  },
};
