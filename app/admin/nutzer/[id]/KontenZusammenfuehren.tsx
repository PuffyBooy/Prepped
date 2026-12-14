"use client";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { kontenVergleichenAktion, kontenZusammenfuehrenAktion, type KontoKurz } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { TEXTE } from "../texte";

const tagIn = (iso: string | null, sprache: Sprache) => (iso ? new Date(iso).toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: "Europe/Vienna" }) : "–");

function Spalte({ k, titel, art }: { k: KontoKurz; titel: string; art: "bleibt" | "weg" }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const tag = (iso: string | null) => tagIn(iso, sprache);
  return (
    <div className="panel stapel" style={{ gap: 6 }} data-konto={art}>
      <span className={`abzeichen${art === "weg" ? " grau" : " gruen"}`}>{titel}</span>
      <b>{k.name || k.benutzername}</b>
      <dl className="klein" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "2px 10px", margin: 0 }}>
        <dt className="leise">{t.id}</dt>
        <dd className="mono">{kurzIdAnzeigen("P", k.kurzId)}</dd>
        <dt className="leise">{t.nummer}</dt>
        <dd className="mono">#{k.nummer}</dd>
        <dt className="leise">{t.benutzername}</dt>
        <dd className="mono">@{k.benutzername}</dd>
        <dt className="leise">{t.mail}</dt>
        <dd className="mono">{k.email ?? "–"}</dd>
        <dt className="leise">{t.rolleLabel}</dt>
        <dd>{t.rolle[k.rolle] ?? k.rolle}</dd>
        <dt className="leise">{t.registriertKurz}</dt>
        <dd>{tag(k.registriert)}</dd>
        <dt className="leise">{t.spalte.login}</dt>
        <dd>{tag(k.letzterLogin)}</dd>
        <dt className="leise">{t.anmelden}</dt>
        <dd>{[...k.anmeldewege.map((w) => t.anmeldeweg[w] ?? w), k.passkeys ? t.passkeysKurz(k.passkeys) : ""].filter(Boolean).join(", ") || "–"}</dd>
        <dt className="leise">{t.schulen}</dt>
        <dd>{k.schulen.join(", ") || "–"}</dd>
        <dt className="leise">{t.klassenGruppenKurz}</dt>
        <dd>{k.gruppen.join(", ") || "–"}</dd>
      </dl>
    </div>
  );
}

/**
 * Etappe 8: Doppel-Konto in dieses Konto übernehmen (lib/konten-zusammenfuehren.ts). Zuerst das andere Konto über eine
 * Kennung suchen, dann beide nebeneinander, Seiten tauschbar, Bestätigung durch Eintippen der Nummer des Kontos, das
 * aufgelöst wird.
 */
export default function KontenZusammenfuehren({ hierId }: { hierId: string }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [kennung, setKennung] = useState("");
  const [paar, setPaar] = useState<{ a: KontoKurz; b: KontoKurz } | null>(null);
  const [bestaetigung, setBestaetigung] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  // Konten zusammenführen = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();

  function vergleichen(e: React.FormEvent) {
    e.preventDefault();
    setMeldung(null);
    starten(async () => {
      const r = await kontenVergleichenAktion(hierId, kennung);
      if (r.ok) {
        setPaar({ a: r.a, b: r.b });
        setBestaetigung("");
      } else setMeldung({ ok: false, text: r.text });
    });
  }

  function zusammenfuehren() {
    if (!paar) return;
    starten(async () => {
      const r = await bestaetigt(() => kontenZusammenfuehrenAktion(paar.a.id, paar.b.id, bestaetigung));
      if (!r) return;
      setMeldung({ ok: r.ok, text: r.text });
      if (r.ok) {
        setPaar(null);
        setKennung("");
        if (r.ziel) router.push(r.ziel);
        router.refresh();
      }
    });
  }

  const passt = paar ? bestaetigung.trim().replace(/^#/, "") === String(paar.b.nummer) : false;
  return (
    <div className="stapel" style={{ gap: 12 }} id="zusammenfuehren-bereich">
      <form className="reihe" onSubmit={vergleichen} style={{ gap: 8 }}>
        <input
          className="eingabe"
          style={{ maxWidth: 360 }}
          value={kennung}
          onChange={(e) => setKennung(e.target.value)}
          placeholder={t.kennungPlatzhalter}
          aria-label={t.anderesKonto}
          name="kennung"
          maxLength={200}
          required
        />
        <button type="submit" className="knopf geist klein" disabled={laeuft}>
          {t.vergleichen}
        </button>
      </form>
      {paar && (
        <>
          <div className="admin-spalten">
            <Spalte k={paar.a} titel={t.bleibt} art="bleibt" />
            <Spalte k={paar.b} titel={t.aufgeloest} art="weg" />
          </div>
          <div className="reihe">
            <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => (setPaar({ a: paar.b, b: paar.a }), setBestaetigung(""))}>
              {t.tauschen}
            </button>
          </div>
          <div className="meldung fehler stapel" style={{ gap: 6 }} role="note">
            <b>{t.nichtRueckgaengig}</b>
            <span className="klein">
              {t.warnung1}
              <b>#{paar.b.nummer}</b>
              {t.warnung2}
              <b>#{paar.a.nummer}</b>
              {t.warnung3(paar.b.nummer, paar.a.nummer)}
            </span>
          </div>
          <label className="stapel klein" style={{ gap: 4 }}>
            {t.bestaetigen(paar.b.nummer)}
            <input
              className="eingabe"
              style={{ maxWidth: 200 }}
              value={bestaetigung}
              onChange={(e) => setBestaetigung(e.target.value)}
              name="bestaetigung"
              autoComplete="off"
              inputMode="numeric"
            />
          </label>
          <div className="reihe">
            <button type="button" className="knopf warn" disabled={laeuft || !passt} onClick={zusammenfuehren} data-test="zusammenfuehren">
              {t.zusammenKnopf(paar.b.nummer, paar.a.nummer)}
            </button>
          </div>
        </>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </div>
  );
}
