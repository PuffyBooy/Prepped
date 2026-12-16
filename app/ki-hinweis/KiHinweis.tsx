"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ElternBereich from "@/components/ElternBereich";
import KiZustimmen from "@/components/KiZustimmen";
import { TEXTE } from "@/components/ki-zustimmen-texte";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import type { ElternAnzeige } from "@/lib/eltern";

/** /ki-hinweis: zustimmen und zurück – oder (ohne „mindestens 14“/Eltern-OK) erst Alter und Eltern */
export default function KiHinweis({ zurueck, sperre, eltern }: { zurueck: string; sperre: string | null; eltern: ElternAnzeige | null }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const weiter = () => {
    router.replace(zurueck);
    router.refresh();
  };
  return (
    <section className="stapel" style={{ gap: 14 }} data-test="ki-hinweis">
      {sperre ? (
        <div className="panel stapel" style={{ gap: 10 }} data-test="ki-hinweis-eltern">
          <b>{t.elternTitel}</b>
          <p className="klein" style={{ margin: 0 }}>
            {m(sperre)}
          </p>
          {eltern && <ElternBereich start={eltern} imTutor frei={() => router.refresh()} />}
        </div>
      ) : (
        <KiZustimmen fertig={weiter} />
      )}
      <div>
        <Link href={zurueck} className="knopf geist klein">
          ← {t.zurueck}
        </Link>
      </div>
    </section>
  );
}
