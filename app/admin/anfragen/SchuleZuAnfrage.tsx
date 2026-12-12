import Link from "next/link";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { schulenZuAnfrage } from "@/lib/schulen-admin";
import { anfrageSchuleUebernehmen } from "../schulen/aktionen";

/** Schulanfrage → „Schule anlegen/übernehmen“: passende Schulen zum Übernehmen oder eine neue, vorausgefüllt. */
export default async function SchuleZuAnfrage({ id, schule, ort }: { id: number; schule: string; ort: string }) {
  const treffer = await schulenZuAnfrage(schule, ort);
  const t = TEXTE[await spracheAktuell()];
  const neu = `/admin/schulen/neu?${new URLSearchParams({ name: schule, ort, anfrage: String(id) })}`;
  return (
    <details className="schule-zu-anfrage">
      <summary className="klein">{t.anlegen}</summary>
      <div className="stapel" style={{ gap: 6, marginTop: 6 }}>
        {treffer.length === 0 ? (
          <p className="leise klein">{t.keineSchule}</p>
        ) : (
          <ul className="stapel" style={{ gap: 4, listStyle: "none", padding: 0, margin: 0 }}>
            {treffer.map((tr) => (
              <li key={tr.id} className="reihe klein" style={{ gap: 8 }}>
                <form action={anfrageSchuleUebernehmen.bind(null, id, tr.id)}>
                  <button type="submit" className="knopf geist klein">
                    {t.uebernehmen}
                  </button>
                </form>
                <span>
                  <b>{tr.name}</b> <span className="leise">{[tr.plz, tr.ort].filter(Boolean).join(" ")} · {t.schulStatus[tr.status] ?? tr.status}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="klein">
          <Link href={neu} className="knopf geist klein">
            {t.neu}
          </Link>
        </p>
      </div>
    </details>
  );
}
