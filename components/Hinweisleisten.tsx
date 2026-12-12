"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { demoBeendenAktion, demoWechseln } from "@/app/demo/aktionen";
import { useSprache } from "@/components/SprachKontext";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";

/** Oben auf jeder Seite: Hinweis-Banner vom Admin und – beim „Als Nutzer ansehen“ – die Leiste zum Zurückkehren. */
export default function Hinweisleisten({
  banner,
  ansicht,
  demo,
}: {
  banner: { text: string; art: string } | null;
  ansicht: { name: string; rolle: string } | null;
  /** Demo zum Ausprobieren: Rolle und Minuten bis zum Löschen */
  demo?: { lehrkraft: boolean; minuten: number } | null;
}) {
  const router = useRouter();
  // Demo-Leiste in der Sprache der Seite; die Leiste „Als Nutzer ansehen“ sieht nur der Admin (bleibt Deutsch)
  const t = HINWEIS_TEXTE[useSprache()].demo;
  const [laeuft, setLaeuft] = useState(false);
  return (
    <>
      {demo && (
        <div className="demo-leiste" role="status">
          <span>
            🧪 <b>Demo</b>{t.als}{t.rolle(demo.lehrkraft)}{t.geloescht(demo.minuten)}
          </span>
          <span className="reihe" style={{ gap: 8 }}>
            <form action={demoWechseln}>
              <button className="knopf klein" type="submit">
                {t.wechseln(demo.lehrkraft)}
              </button>
            </form>
            <form action={demoBeendenAktion}>
              <button className="knopf geist klein" type="submit">
                {t.beenden}
              </button>
            </form>
          </span>
        </div>
      )}
      {ansicht && (
        <div className="ansicht-leiste" role="status">
          <span>
            👁 Du siehst Prepped als <b>{ansicht.name}</b> ({ansicht.rolle}) – nur ansehen, ändern geht nicht.
          </span>
          <button
            type="button"
            className="knopf klein"
            disabled={laeuft}
            onClick={async () => {
              setLaeuft(true);
              await fetch("/api/ansicht/beenden", { method: "POST" }).catch(() => {});
              router.replace("/admin/nutzer");
              router.refresh();
            }}
          >
            Zurück zum Admin
          </button>
        </div>
      )}
      {banner && (
        <div className={`banner-leiste ${banner.art}`} role="note">
          {banner.art === "warnung" ? "⚠️ " : "ℹ️ "}
          {banner.text}
        </div>
      )}
    </>
  );
}
