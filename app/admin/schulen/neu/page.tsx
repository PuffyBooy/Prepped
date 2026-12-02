import Link from "next/link";
import { idAusText } from "@/lib/eingaben";
import { adminPflicht } from "@/lib/session";
import { NeueSchuleFormular } from "../Formulare";

export const metadata = { title: "Neue Schule" };

const feld = (w: unknown, max: number) => String(w ?? "").trim().slice(0, max);

/** Admin → Schulen → neue Schule (nicht im Verzeichnis). Aus einer Schulanfrage kommt sie vorausgefüllt (?name=…&ort=…&anfrage=…). */
export default async function NeueSchuleSeite({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await adminPflicht();
  const sp = await searchParams;
  return (
    <div className="stapel" style={{ gap: 20 }}>
      <p className="klein">
        <Link href="/admin/schulen">← Alle Schulen</Link>
      </p>
      <NeueSchuleFormular
        anfrage={idAusText(sp.anfrage) ?? 0}
        vorgabe={{ name: feld(sp.name, 200), ort: feld(sp.ort, 120), plz: feld(sp.plz, 4), bundesland: feld(sp.bundesland, 40), schultyp: feld(sp.schultyp, 40) }}
      />
    </div>
  );
}
