"use client";
import { Blockieren } from "@/components/MeldenBlockieren";
import { useSprache } from "@/components/SprachKontext";
import { MELDEN_TEXTE } from "@/components/melden-texte";
import { SPRACHEN } from "@/lib/sprache";

/** Kinderschutz: Konto → Profil → „Blockiert“ (lib/blockieren.ts) – wen ich blockiert habe, mit „Aufheben“ */
export default function Blockiert({ liste, nurAnsehen }: { liste: { id: string; benutzername: string; name: string; seit: string }[]; nurAnsehen: boolean }) {
  const sprache = useSprache();
  const t = MELDEN_TEXTE[sprache];
  return (
    <section className="konto-karte sprung-ziel" id="blockiert">
      <h2>{t.listeTitel}</h2>
      <p className="leise klein">{t.listeText}</p>
      {liste.length === 0 ? (
        <p className="leise klein" data-test="blockiert-leer">
          {t.listeLeer}
        </p>
      ) : (
        <ul className="stapel" style={{ gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
          {liste.map((b) => (
            <li key={b.id} className="reihe" style={{ justifyContent: "space-between" }} data-blockiert={b.benutzername}>
              <span>
                <b>{b.name}</b> <span className="mono leise klein">@{b.benutzername}</span>{" "}
                <span className="leise klein">· {t.seit(new Date(b.seit).toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: "Europe/Vienna" }))}</span>
              </span>
              {!nurAnsehen && <Blockieren userId={b.id} name={b.name} blockiert />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
