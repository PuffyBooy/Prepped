"use client";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import Link from "next/link";
import { useActionState } from "react";
import { chatAufbewahrungSpeichern, klassenCodeSpeichern, tageslimitSpeichern, type Ergebnis } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

function Meldung({ e }: { e: Ergebnis | null }) {
  const m = useMeldung();
  if (!e) return null;
  return (
    <p className={`meldung ${e.ok ? "ok" : "fehler"}`} role="status">
      {m(e.text)}
    </p>
  );
}

function useSpeichern(aktion: (v: Ergebnis | null, f: FormData) => Promise<Ergebnis>) {
  return useActionState(aktion, null);
}

/** Allgemeiner Klassen-Code (zusätzlich hat jede Klasse unter „Klassen & Kurse“ ihren eigenen). */
export function KlassenCodeFormular({ code }: { code: string }) {
  const [ergebnis, aktion, laeuft] = useSpeichern(klassenCodeSpeichern);
  const t = TEXTE[useSprache()];
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>{t.codeTitel}</h3>
      <p className="leise klein">{t.codeHilfe}</p>
      {!code && <p className="meldung fehler klein">{t.codeFehlt}</p>}
      <div className="reihe">
        <input className="eingabe mono" style={{ maxWidth: 280 }} id="klassenCode" name="klassenCode" aria-label={t.codeAria} defaultValue={code} required minLength={4} maxLength={64} autoComplete="off" />
        {laeuft && <span className="leise klein">{t.speichert}</span>}
      </div>
      <Meldung e={ergebnis} />
    </form>
  );
}

export function TageslimitFormular({ limit, standardLimit }: { limit: number; standardLimit: number }) {
  const [ergebnis, aktion, laeuft] = useSpeichern(tageslimitSpeichern);
  const t = TEXTE[useSprache()];
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>{t.limitTitel}</h3>
      <p className="leise klein">
        {t.limitHilfe1} <Link href="/admin/plaene">{t.limitLinkPlaene}</Link>
        {t.limitHilfe2}
        <Link href="/admin/nutzung">{t.limitLinkNutzung}</Link>
        {t.limitHilfe3(standardLimit)}
      </p>
      <div className="reihe">
        <input className="eingabe mono" style={{ maxWidth: 120 }} id="tageslimit" name="tageslimit" aria-label={t.limitAria} type="number" min={0} max={1000} defaultValue={limit} required />
        {laeuft && <span className="leise klein">{t.speichert}</span>}
      </div>
      <Meldung e={ergebnis} />
    </form>
  );
}

export function ChatFristFormular({ chatTage }: { chatTage: number }) {
  const [ergebnis, aktion, laeuft] = useSpeichern(chatAufbewahrungSpeichern);
  const t = TEXTE[useSprache()];
  return (
    <form className="stapel" action={aktion} {...AUTO_SPEICHERN}>
      <h3>{t.chatTitel}</h3>
      <p className="leise klein">{t.chatHilfe}</p>
      <div className="reihe">
        <input className="eingabe mono" style={{ maxWidth: 120 }} id="chattage" name="chattage" aria-label={t.tage} type="number" min={1} max={365} defaultValue={chatTage} required />
        <span className="leise">{t.tage}</span>
        {laeuft && <span className="leise klein">{t.speichert}</span>}
      </div>
      <Meldung e={ergebnis} />
    </form>
  );
}
