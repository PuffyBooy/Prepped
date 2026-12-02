import Link from "next/link";
import { type AntwortTeil, type Frage } from "@/lib/faq";

/** Antwort mit Links (lib/faq.ts) */
export function Antwort({ a }: { a: AntwortTeil[] }) {
  return (
    <>
      {a.map((t, i) =>
        typeof t === "string" ? (
          t
        ) : (
          <Link key={i} href={t.href}>
            {t.text}
          </Link>
        ),
      )}
    </>
  );
}

/** Fragen als aufklappbare Liste; die erste ist offen, wenn erstesOffen */
export default function Fragen({ fragen, erstesOffen = false }: { fragen: Frage[]; erstesOffen?: boolean }) {
  return (
    <>
      {fragen.map((q, i) => (
        <details key={q.f} open={erstesOffen && i === 0}>
          <summary>{q.f}</summary>
          <p>
            <Antwort a={q.a} />
          </p>
        </details>
      ))}
    </>
  );
}
