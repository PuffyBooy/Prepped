import Link from "next/link";
import { STATUS_TEXT, type SchulStatus } from "@/lib/schulen";
import { schulenZuAnfrage } from "@/lib/schulen-admin";
import { anfrageSchuleUebernehmen } from "../schulen/aktionen";

/** Schulanfrage → „Schule anlegen/übernehmen“: passende Schulen zum Übernehmen oder eine neue, vorausgefüllt. */
export default async function SchuleZuAnfrage({ id, schule, ort }: { id: number; schule: string; ort: string }) {
  const treffer = await schulenZuAnfrage(schule, ort);
  const neu = `/admin/schulen/neu?${new URLSearchParams({ name: schule, ort, anfrage: String(id) })}`;
  return (
    <details className="schule-zu-anfrage">
      <summary className="klein">Schule anlegen/übernehmen</summary>
      <div className="stapel" style={{ gap: 6, marginTop: 6 }}>
        {treffer.length === 0 ? (
          <p className="leise klein">Keine passende Schule gefunden.</p>
        ) : (
          <ul className="stapel" style={{ gap: 4, listStyle: "none", padding: 0, margin: 0 }}>
            {treffer.map((t) => (
              <li key={t.id} className="reihe klein" style={{ gap: 8 }}>
                <form action={anfrageSchuleUebernehmen.bind(null, id, t.id)}>
                  <button type="submit" className="knopf geist klein">
                    übernehmen
                  </button>
                </form>
                <span>
                  <b>{t.name}</b> <span className="leise">{[t.plz, t.ort].filter(Boolean).join(" ")} · {STATUS_TEXT[t.status as SchulStatus] ?? t.status}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="klein">
          <Link href={neu} className="knopf geist klein">
            Neu anlegen
          </Link>
        </p>
      </div>
    </details>
  );
}
