"use client";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { stoffZuweisenAktion } from "@/app/unterricht/kurs-aktionen";
import { LEHRKRAFT_TEXTE } from "@/components/lehrkraft-texte";
import { useMeldung, useSprache } from "@/components/SprachKontext";

/**
 * „Für Kurs freigeben“ bei Stoff, der noch keinem Kurs zugewiesen ist: ein Kurs → gleich zuweisen,
 * mehrere → erst Kurs wählen, keiner → Kurs anlegen.
 */
export default function FreigebenKnopf({ themaId, kurse }: { themaId: string; kurse: { id: number; anzeige: string }[] }) {
  const t = LEHRKRAFT_TEXTE[useSprache()].freigeben;
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [waehlen, setWaehlen] = useState(false);
  const [kursId, setKursId] = useState(kurse[0]?.id ?? 0);
  const [fehler, setFehler] = useState("");

  if (kurse.length === 0)
    return (
      <Link href="/unterricht/kurs-neu" className="knopf lime klein">
        {t.erstKurs}
      </Link>
    );

  const freigeben = (id: number) =>
    starten(async () => {
      setFehler("");
      const r = await stoffZuweisenAktion(id, themaId, true);
      if (r.ok) router.refresh();
      else setFehler(m(r.text) ?? r.text);
    });

  return (
    <span className="frei-knopf" data-test="freigeben">
      {waehlen && (
        <Auswahl aria-label={t.kurs} value={kursId} onChange={(e) => setKursId(Number(e.target.value))}>
          {kurse.map((k) => (
            <option key={k.id} value={k.id}>
              {k.anzeige}
            </option>
          ))}
        </Auswahl>
      )}
      <button
        type="button"
        className="knopf lime klein"
        disabled={laeuft}
        onClick={() => (kurse.length === 1 || waehlen ? freigeben(waehlen ? kursId : kurse[0].id) : setWaehlen(true))}
      >
        {laeuft ? t.gibtFrei : waehlen ? t.freigeben : t.fuerKurs}
      </button>
      {fehler && (
        <span className="frei-fehler" role="alert">
          {fehler}
        </span>
      )}
    </span>
  );
}
