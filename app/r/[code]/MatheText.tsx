"use client";

import Md from "@/components/bloecke/Md";

/** Kurzer Text mit $…$-Formeln (Fragen, Optionen, Sätze im Raum). */
export default function MatheText({ text }: { text: string }) {
  return <Md text={text} inline />;
}
