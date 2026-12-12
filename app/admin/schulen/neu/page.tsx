import Link from "next/link";
import { idAusText } from "@/lib/eingaben";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { NeueSchuleFormular } from "../Formulare";
import { TEXTE } from "../texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].neuMetaTitel };
}

const feld = (w: unknown, max: number) => String(w ?? "").trim().slice(0, max);

/** Admin → Schulen → neue Schule (nicht im Verzeichnis). Aus einer Schulanfrage kommt sie vorausgefüllt (?name=…&ort=…&anfrage=…). */
export default async function NeueSchuleSeite({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const sp = await searchParams;
  return (
    <div className="stapel" style={{ gap: 20 }}>
      <p className="klein">
        <Link href="/admin/schulen">{t.alleSchulen}</Link>
      </p>
      <NeueSchuleFormular
        anfrage={idAusText(sp.anfrage) ?? 0}
        vorgabe={{ name: feld(sp.name, 200), ort: feld(sp.ort, 120), plz: feld(sp.plz, 4), bundesland: feld(sp.bundesland, 40), schultyp: feld(sp.schultyp, 40) }}
      />
    </div>
  );
}
