"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Fach für den Tutor wählen – wechselt sofort (neues Gespräch in diesem Fach), ohne extra Knopf */
export default function FachWahl({ wert, faecher }: { wert: string; faecher: { slug: string; name: string }[] }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  return (
    <div className="tutor-seite-fach">
      <label className="klein leise" htmlFor="tutor-fach">
        {t.worum}
      </label>
      <Auswahl
        className="eingabe"
        id="tutor-fach"
        value={wert}
        onChange={(e) => router.push(e.target.value === "alle" ? "/tutor?neu=1" : `/tutor?neu=1&fach=${e.target.value}`)}
      >
        <option value="alle">{t.alleFaecher}</option>
        {faecher.map((f) => (
          <option key={f.slug} value={f.slug}>
            {f.name}
          </option>
        ))}
      </Auswahl>
    </div>
  );
}
