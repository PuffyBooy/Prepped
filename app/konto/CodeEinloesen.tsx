"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { codeEinloesenAlle } from "./konto-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Ein Feld für alle Codes: Plus-Code, Klassen-Code, Gruppen-Code oder Zugangscode – Prepped erkennt selbst, was es ist */
export default function CodeEinloesen({ text, beispiel }: { text: string; beispiel?: string }) {
  const t = TEXTE[useSprache()].code;
  const m = useMeldung();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <section className="konto-karte sprung-ziel" id="code">
      <div>
        <h2>{t.titel}</h2>
        <p className="leise klein">{text}</p>
      </div>
      <form
        className="konto-code-zeile"
        onSubmit={(e) => {
          e.preventDefault();
          starten(async () => {
            const r = await codeEinloesenAlle(code);
            setMeldung(r);
            if (r.ok) {
              setCode("");
              router.refresh();
            }
          });
        }}
      >
        <input
          className="eingabe mono"
          name="code"
          aria-label={t.code}
          placeholder={beispiel ?? t.beispiel}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={{ textTransform: "uppercase" }}
          required
        />
        <button className="knopf" type="submit" disabled={laeuft || !code.trim()}>
          {laeuft ? t.pruefen : t.einloesen}
        </button>
      </form>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </section>
  );
}
