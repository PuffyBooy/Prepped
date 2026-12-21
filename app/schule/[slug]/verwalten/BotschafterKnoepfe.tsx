"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rolleAendern, type Ergebnis } from "./aktionen";

/**
 * Botschafter:in machen / entfernen (Etappe 5). Nutzt die vorhandene Rollen-Änderung der Schul-Verwaltung
 * (rolleAendern prüft am Server: Schul-Admin dieser Schule oder Plattform-Admin). Entfernen setzt die Rolle auf Schüler:in.
 */
function useAktion() {
  const router = useRouter();
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      try {
        const r = await f();
        setE(r);
        if (r.ok) router.refresh();
      } catch (err) {
        setE({ ok: false, text: err instanceof Error ? err.message : "Das hat nicht geklappt." });
      }
    });
  return { e, laeuft, los };
}

function Meldung({ e }: { e: Ergebnis | null }) {
  if (!e) return null;
  return (
    <p className={`meldung klein ${e.ok ? "ok" : "fehler"}`} role="status" style={{ margin: 0 }}>
      {e.text}
    </p>
  );
}

export function BotschafterMachen({ schuleId, personen }: { schuleId: number; personen: { id: string; name: string }[] }) {
  const [wahl, setWahl] = useState("");
  const a = useAktion();
  if (!personen.length) return null;
  return (
    <div className="reihe" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <Auswahl className="eingabe klein" id="botschafter-wahl" aria-label="Person wählen" value={wahl} onChange={(ev) => setWahl(ev.target.value)} disabled={a.laeuft}>
        <option value="">Person aus der Schule wählen …</option>
        {personen.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Auswahl>
      <button type="button" className="knopf klein" id="botschafter-machen" disabled={!wahl || a.laeuft} onClick={() => a.los(() => rolleAendern(schuleId, wahl, "botschafter"))}>
        Zur Botschafter:in machen
      </button>
      <Meldung e={a.e} />
    </div>
  );
}

export function BotschafterEntfernen({ schuleId, id, name }: { schuleId: number; id: string; name: string }) {
  const a = useAktion();
  return (
    <>
      <button
        type="button"
        className="knopf geist klein"
        data-botschafter-entfernen=""
        disabled={a.laeuft}
        onClick={() => {
          if (confirm(`${name} ist dann wieder Schüler:in an der Schule. Weiter?`)) a.los(() => rolleAendern(schuleId, id, "schueler"));
        }}
      >
        Entfernen
      </button>
      {a.e && !a.e.ok && <Meldung e={a.e} />}
    </>
  );
}
