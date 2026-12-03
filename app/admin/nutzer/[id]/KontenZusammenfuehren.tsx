"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { kontenVergleichenAktion, kontenZusammenfuehrenAktion, type KontoKurz } from "./aktionen";

const ROLLE: Record<string, string> = { mitglied: "Schüler:in", lehrkraft: "Lehrkraft", admin: "Admin" };
const tag = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-AT", { timeZone: "Europe/Vienna" }) : "–");

function Spalte({ k, titel, art }: { k: KontoKurz; titel: string; art: "bleibt" | "weg" }) {
  return (
    <div className="panel stapel" style={{ gap: 6 }} data-konto={art}>
      <span className={`abzeichen${art === "weg" ? " grau" : " gruen"}`}>{titel}</span>
      <b>{k.name || k.benutzername}</b>
      <dl className="klein" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "2px 10px", margin: 0 }}>
        <dt className="leise">ID</dt>
        <dd className="mono">{kurzIdAnzeigen("P", k.kurzId)}</dd>
        <dt className="leise">Nummer</dt>
        <dd className="mono">#{k.nummer}</dd>
        <dt className="leise">Benutzername</dt>
        <dd className="mono">@{k.benutzername}</dd>
        <dt className="leise">Mail</dt>
        <dd className="mono">{k.email ?? "–"}</dd>
        <dt className="leise">Rolle</dt>
        <dd>{ROLLE[k.rolle] ?? k.rolle}</dd>
        <dt className="leise">Registriert</dt>
        <dd>{tag(k.registriert)}</dd>
        <dt className="leise">Letzter Login</dt>
        <dd>{tag(k.letzterLogin)}</dd>
        <dt className="leise">Anmelden</dt>
        <dd>{[...k.anmeldewege, k.passkeys ? `${k.passkeys} Passkey${k.passkeys === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ") || "–"}</dd>
        <dt className="leise">Schulen</dt>
        <dd>{k.schulen.join(", ") || "–"}</dd>
        <dt className="leise">Klassen/Gruppen</dt>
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
  const [laeuft, starten] = useTransition();
  const [kennung, setKennung] = useState("");
  const [paar, setPaar] = useState<{ a: KontoKurz; b: KontoKurz } | null>(null);
  const [bestaetigung, setBestaetigung] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);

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
      const r = await kontenZusammenfuehrenAktion(paar.a.id, paar.b.id, bestaetigung);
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
          placeholder="P-ID, #Nummer, @Benutzername oder Mail"
          aria-label="Anderes Konto"
          name="kennung"
          maxLength={200}
          required
        />
        <button type="submit" className="knopf geist klein" disabled={laeuft}>
          Vergleichen
        </button>
      </form>
      {paar && (
        <>
          <div className="admin-spalten">
            <Spalte k={paar.a} titel="Bleibt" art="bleibt" />
            <Spalte k={paar.b} titel="Wird aufgelöst" art="weg" />
          </div>
          <div className="reihe">
            <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => (setPaar({ a: paar.b, b: paar.a }), setBestaetigung(""))}>
              ⇄ Seiten tauschen
            </button>
          </div>
          <div className="meldung fehler stapel" style={{ gap: 6 }} role="note">
            <b>Das lässt sich nicht rückgängig machen.</b>
            <span className="klein">
              Alles von <b>#{paar.b.nummer}</b> (Fortschritt, Klassen, Gruppen, Abgaben, Chats, Anmeldewege, Passkeys …) gehört danach{" "}
              <b>#{paar.a.nummer}</b>. Doppeltes (z. B. beide in derselben Klasse) wird bei #{paar.b.nummer} gelöscht. Name, Mail, Nummer und Rolle von #
              {paar.b.nummer} fallen weg; das Passwort von #{paar.b.nummer} nur dann nicht, wenn #{paar.a.nummer} keins hat. Danach gibt es #{paar.b.nummer} nicht mehr.
            </span>
          </div>
          <label className="stapel klein" style={{ gap: 4 }}>
            Zum Bestätigen die Nummer des Kontos eintippen, das aufgelöst wird (#{paar.b.nummer}):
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
              #{paar.b.nummer} in #{paar.a.nummer} zusammenführen
            </button>
          </div>
        </>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {meldung.text}
        </p>
      )}
    </div>
  );
}
