import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { cookies } from "next/headers";
import Kopfzeile from "@/components/Kopfzeile";
import { faecherLesen } from "@/lib/inhalte";
import { ART_KURZ, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerLesen } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import "./globals.css";

// Die drei Schriften der Vorlagen. Next.js lädt sie beim Bauen herunter und liefert
// sie selbst aus (der Browser muss dafür nicht zu Google).
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-bricolage" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: { default: "Ace It", template: "%s · Ace It" },
  description: "Lernmaterial zum Wiederholen und Üben",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#10141b" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Hell/Dunkel-Wahl aus dem Cookie, damit die Seite gleich richtig aussieht (kein Aufblitzen).
  const thema = (await cookies()).get("farbmodus")?.value;
  const dataTheme = thema === "light" || thema === "dark" ? thema : undefined;

  const nutzer = await nutzerLesen();
  const optionen = { auchUnsichtbare: nutzer?.rolle === "admin" };
  const [faecher, pruefungen] = nutzer ? await Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)]) : [[], []];
  const kommend = aufteilen(pruefungen).kommend.slice(0, 6);

  return (
    <html lang="de" data-theme={dataTheme} className={`${bricolage.variable} ${atkinson.variable} ${jetbrains.variable}`}>
      <body>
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
          />
        )}
        {children}
      </body>
    </html>
  );
}
