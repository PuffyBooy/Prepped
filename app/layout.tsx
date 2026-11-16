import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { cookies } from "next/headers";
import EmailFormular from "@/app/konto/EmailFormular";
import Fusszeile from "@/components/Fusszeile";
import Kopfzeile from "@/components/Kopfzeile";
import { faecherLesen } from "@/lib/inhalte";
import { ART_KURZ, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import Hinweisleisten from "@/components/Hinweisleisten";
import { offeneBlaetterAnzahl } from "@/lib/abgaben";
import { bannerLesen } from "@/lib/banner";
import { befehleLesen } from "@/lib/befehle";
import { nutzerLesen } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import "./globals.css";
import { inhaltOptionen } from "@/lib/zugang";

// Die Schriften von „Prepped“. Next.js lädt sie beim Bauen herunter und liefert
// sie selbst aus (der Browser muss dafür nicht zu Google).
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-intertight" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: { default: "Prepped", template: "%s · Prepped" },
  description: "Lernmaterial zum Wiederholen und Üben",
  robots: { index: false, follow: false },
  // „Zum Startbildschirm hinzufügen“ (iPhone): eigenes Symbol, ohne Browser-Leiste
  appleWebApp: { capable: true, title: "Prepped", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1c1a" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Hell/Dunkel-Wahl aus dem Cookie, damit die Seite gleich richtig aussieht (kein Aufblitzen).
  const thema = (await cookies()).get("farbmodus")?.value;
  const dataTheme = thema === "light" || thema === "dark" ? thema : undefined;

  const nutzer = await nutzerLesen();
  const optionen = await inhaltOptionen(nutzer);
  const [faecher, pruefungen] = nutzer ? await Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)]) : [[], []];
  const alleKommend = aufteilen(pruefungen).kommend;
  const kommend = alleKommend.slice(0, 6);
  const banner = await bannerLesen();
  const [offeneAbgaben, befehle] = nutzer
    ? await Promise.all([
        nutzer.rolle === "mitglied" ? offeneBlaetterAnzahl(nutzer.id) : Promise.resolve(0),
        befehleLesen(nutzer, faecher, alleKommend.slice(0, 20), new Map(faecher.map((f) => [f.slug, f.name]))),
      ])
    : [0, []];

  return (
    <html lang="de" data-theme={dataTheme} className={`${interTight.variable} ${inter.variable} ${jetbrains.variable}`}>
      <body>
        <Hinweisleisten
          banner={banner ? { text: banner.text, art: banner.art } : null}
          ansicht={nutzer?.ansichtVon ? { name: nutzer.benutzername, rolle: { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" }[nutzer.rolle] } : null}
        />
        {nutzer && (
          <Kopfzeile
            nutzer={nutzer}
            faecher={faecher.map((f) => ({
              slug: f.slug,
              name: f.name,
              symbol: f.symbol,
              themen: f.themen.map((t) => ({
                slug: t.slug,
                titel: t.titel,
                // Nachschlage-Seite mit nur einem Bereich: gleich dorthin
                href: t.nachschlagen && t.bereiche.length === 1 ? `/${f.slug}/${t.slug}/${t.bereiche[0].slug}` : `/${f.slug}/${t.slug}`,
                nachschlagen: t.nachschlagen,
              })),
            }))}
            pruefungen={kommend.map((p) => ({
              id: p.id,
              titel: p.titel,
              artKurz: ART_KURZ[p.art],
              fachName: p.fachName,
              datumKurz: datumKurz(p.datum),
            }))}
            farbmodus={dataTheme ?? "auto"}
            offeneAbgaben={offeneAbgaben}
            befehle={befehle}
          />
        )}
        {nutzer && !nutzer.email ? (
          // Ältere Accounts ohne E-Mail-Adresse: zuerst nachtragen, dann geht es weiter
          <main className="seite" style={{ maxWidth: 560 }}>
            <EmailFormular email={null} bestaetigt={false} pflicht />
          </main>
        ) : (
          children
        )}
        <Fusszeile />
      </body>
    </html>
  );
}
