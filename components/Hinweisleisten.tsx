"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Oben auf jeder Seite: Hinweis-Banner vom Admin und – beim „Als Nutzer ansehen“ – die Leiste zum Zurückkehren. */
export default function Hinweisleisten({ banner, ansicht }: { banner: { text: string; art: string } | null; ansicht: { name: string; rolle: string } | null }) {
  const router = useRouter();
  const [laeuft, setLaeuft] = useState(false);
  return (
    <>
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
