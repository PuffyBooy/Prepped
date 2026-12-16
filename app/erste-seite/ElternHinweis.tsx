"use client";
/**
 * /erste-seite ohne „mindestens 14“ bzw. Eltern-OK (lib/eltern.ts kiSperreStreng): statt 404 der ehrliche Grund und der
 * bestehende Weg über Alter und Eltern (components/ElternBereich.tsx). Sobald die KI frei ist, lädt die Seite neu und
 * der Assistent beginnt.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import ElternBereich from "@/components/ElternBereich";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import type { ElternAnzeige } from "@/lib/eltern";
import { TEXTE } from "./texte";
import "@/components/erste-seite.css";

export default function ElternHinweis({ text, stand }: { text: string; stand: ElternAnzeige }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <section className="ers-karte stapel" data-test="es-eltern">
      <h1 className="ers-frage">{t.eltern.titel}</h1>
      <p className="leise">{m(text)}</p>
      <div className="panel">
        <ElternBereich start={stand} imTutor frei={() => router.refresh()} />
      </div>
      <div className="reihe">
        <Link href="/?tour=1" className="knopf geist">
          {t.gesperrt.tour}
        </Link>
      </div>
    </section>
  );
}
