"use client";
/**
 * Kurzer KI-Hinweis zum Zustimmen – überall dort, wo sonst nur „Bitte stimme zuerst im Tutor dem Hinweis zur KI zu“
 * stünde: im Assistenten „Deine erste Seite“ vor dem Dateiwähler, beim Hochladen und auf /ki-hinweis (Rücksprung).
 * Gespeichert wird dieselbe Einwilligung wie im Tutor (app/ki-hinweis/aktionen.ts → lib/einwilligung.ts).
 *
 * KiZustimmenLink: steht neben einer Meldung über die fehlende Einwilligung und führt nach /ki-hinweis?zurueck=…
 * (zustimmen, dann zurück auf die Seite, von der man kam). Bei anderen Meldungen zeigt er nichts.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { kiHinweisZustimmen } from "@/app/ki-hinweis/aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { KI_FEHLT_MUSTER, TEXTE } from "@/components/ki-zustimmen-texte";

export default function KiZustimmen({ fertig, testId = "ki-zustimmen" }: { fertig: () => void; testId?: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [fehler, setFehler] = useState("");
  const [laeuft, starten] = useTransition();
  return (
    <div className="panel stapel ki-zustimmen" style={{ gap: 8 }} data-test={testId}>
      <b>{t.titel}</b>
      <p className="klein" style={{ margin: 0 }}>
        {t.text1} {t.text2}{" "}
        <a href="/datenschutz#ki" target="_blank" rel="noopener">
          {t.mehr}
        </a>
      </p>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.widerrufen}
      </p>
      {fehler && (
        <p className="meldung fehler klein" role="alert">
          {m(fehler)}{" "}
          <Link href="/konto/daten#eltern">{t.elternKonto}</Link>
        </p>
      )}
      <div>
        <button
          type="button"
          className="knopf lime"
          data-test={`${testId}-ja`}
          disabled={laeuft}
          onClick={() =>
            starten(async () => {
              setFehler("");
              const r = await kiHinweisZustimmen();
              if (!r.ok) return setFehler(r.text);
              fertig();
            })
          }
        >
          {laeuft ? t.laeuft : t.einverstanden}
        </button>
      </div>
    </div>
  );
}

export const kiHinweisAdresse = (zurueck: string) => `/ki-hinweis?zurueck=${encodeURIComponent(zurueck)}`;

/** Link „Jetzt zustimmen“ → /ki-hinweis, danach zurück auf diese Seite */
export function KiJetztZustimmen({ className }: { className?: string }) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const pfad = usePathname();
  return (
    <Link
      href={kiHinweisAdresse(pfad)}
      className={className}
      data-test="ki-zustimmen-link"
      onClick={(e) => {
        // Rücksprung samt Suchteil (z. B. ?aufgabe=…), den usePathname nicht kennt
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        router.push(kiHinweisAdresse(window.location.pathname + window.location.search));
      }}
    >
      {t.jetzt}
    </Link>
  );
}

/** „Jetzt zustimmen“ nur, wenn `text` eine fehlende KI-Einwilligung meldet */
export function KiZustimmenLink({ text }: { text: string | null | undefined }) {
  if (!text || !KI_FEHLT_MUSTER.test(text)) return null;
  return (
    <>
      {" "}
      <KiJetztZustimmen />
    </>
  );
}

/** Der Hinweis direkt auf einer Seite (z. B. Hochladen): nach dem Zustimmen lädt die Seite neu, ohne Umweg */
export function KiZustimmenHier() {
  const router = useRouter();
  return <KiZustimmen fertig={() => router.refresh()} />;
}
