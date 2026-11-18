"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { START_FRAGE } from "@/lib/tutor-start";

/** Eingabefeld auf der Startseite: Frage tippen → Tutor-Seite öffnet sich und schickt sie ab. */
export default function StartFrage({ vorschlaege }: { vorschlaege: string[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const los = (frage: string) => {
    const f = frage.trim().slice(0, 2000);
    if (!f) return router.push("/tutor?neu=1");
    try {
      sessionStorage.setItem(START_FRAGE, f);
    } catch {}
    router.push("/tutor?neu=1");
  };
  return (
    <form
      className="start-frage"
      onSubmit={(e) => {
        e.preventDefault();
        los(text);
      }}
    >
      <label htmlFor="start-frage" className="sr-only">
        Frag den Tutor
      </label>
      <div className="start-frage-feld">
        <input id="start-frage" className="eingabe" value={text} onChange={(e) => setText(e.target.value)} placeholder="Frag den Tutor – zu deinem ganzen Stoff …" autoComplete="off" />
        <button type="submit" className="knopf">
          Fragen
        </button>
      </div>
      {vorschlaege.length > 0 && (
        <div className="start-frage-vorschlaege">
          {vorschlaege.map((v) => (
            <button key={v} type="button" className="start-chip" onClick={() => los(v)}>
              {v}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
