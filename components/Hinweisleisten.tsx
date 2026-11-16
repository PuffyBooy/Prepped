"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { demoBeendenAktion, demoWechseln } from "@/app/demo/aktionen";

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
  const [laeuft, setLaeuft] = useState(false);
  return (
    <>
      {demo && (
        <div className="demo-leiste" role="status">
          <span>
            🧪 <b>Demo</b> als {demo.lehrkraft ? "Lehrkraft" : "Schüler:in"} · wird in {demo.minuten >= 60 ? `${Math.floor(demo.minuten / 60)} Std. ${demo.minuten % 60} Min.` : `${demo.minuten} Min.`} gelöscht
          </span>
          <span className="reihe" style={{ gap: 8 }}>
            <form action={demoWechseln}>
              <button className="knopf klein" type="submit">
                {demo.lehrkraft ? "Als Schüler:in ansehen" : "Als Lehrkraft ansehen"}
              </button>
            </form>
            <form action={demoBeendenAktion}>
              <button className="knopf geist klein" type="submit">
                Demo beenden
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
