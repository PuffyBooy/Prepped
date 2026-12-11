"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AvatarSvg } from "@/components/Avatar";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { AVATAR_FARBEN, AVATAR_TEIL_LISTE, AVATAR_TEILE, avatarStart, type Avatar, type AvatarTeil } from "@/lib/avatar";
import { avatarSetzen } from "./konto-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Etappe 8 · Avatar-Baukasten (Konto → Profil, Schalter „avatar“): Form, Farbe, Figur, Extras, Muster – Vorschau live,
 * gespeichert wird erst mit „Speichern“ (Server-Funktion avatarSetzen). „Wieder Initialen“ löscht den Avatar.
 */
export default function AvatarBaukasten({ start, bildFarbe, nurAnsehen, beta }: { start: Avatar | null; bildFarbe: string | null; nurAnsehen: boolean; beta: boolean }) {
  const router = useRouter();
  const tt = TEXTE[useSprache()];
  const t = tt.avatar;
  const m = useMeldung();
  const [a, setA] = useState<Avatar>(start ?? avatarStart(bildFarbe));
  const [reiter, setReiter] = useState<AvatarTeil>("figur");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const geaendert = !start || JSON.stringify(start) !== JSON.stringify(a);

  function speichern(wert: Avatar | null) {
    starten(async () => {
      const r = await avatarSetzen(wert);
      setMeldung(r);
      if (r.ok) router.refresh();
    });
  }

  const werte = Object.keys(AVATAR_TEILE[reiter].werte).map((k) => [k, t.werte[reiter][k] ?? k]) as [string, string][];
  return (
    <section className="konto-karte" id="avatar">
      <div>
        <h2>
          {t.titel} {beta && <BetaAbzeichen titel={t.beta} />}
        </h2>
        <p className="leise klein">{t.text}</p>
      </div>
      <div className="avatar-bau">
        <div className="avatar-bau-vorschau" data-test="avatar-vorschau">
          <AvatarSvg a={a} groesse={132} titel={t.vorschau?.(a)} />
        </div>
        <div>
          <div className="avatar-reiter" role="tablist" aria-label={t.bausteine}>
            {AVATAR_TEIL_LISTE.map((x) => (
              <button key={x} type="button" role="tab" aria-selected={reiter === x} onClick={() => setReiter(x)} data-reiter={x}>
                {t.teile[x]}
              </button>
            ))}
          </div>
          <div className="avatar-wahl" role="radiogroup" aria-label={t.teile[reiter]}>
            {werte.map(([k, name]) => {
              const probe = { ...a, [reiter]: k } as Avatar;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={a[reiter] === k}
                  aria-label={name}
                  title={name}
                  data-wert={k}
                  disabled={laeuft || nurAnsehen}
                  onClick={() => {
                    setA(probe);
                    setMeldung(null);
                  }}
                >
                  {reiter === "farbe" ? (
                    <span className="avatar-farbe" style={{ background: AVATAR_FARBEN[k as keyof typeof AVATAR_FARBEN].farbe }} />
                  ) : (
                    <AvatarSvg a={probe} groesse={44} titel={name} />
                  )}
                  <span>{name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="reihe">
        <button type="button" className="knopf" id="avatar-speichern" disabled={laeuft || nurAnsehen || !geaendert} onClick={() => speichern(a)}>
          {laeuft ? tt.einenMoment : tt.speichern}
        </button>
        {start && (
          <button type="button" className="knopf geist" disabled={laeuft || nurAnsehen} onClick={() => speichern(null)}>
            {t.wiederInitialen}
          </button>
        )}
      </div>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </section>
  );
}
