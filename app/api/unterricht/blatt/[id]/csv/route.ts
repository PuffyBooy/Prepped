/** GET /api/unterricht/blatt/12/csv – Stand eines Aufgabenblatts als CSV für Excel (nur Lehrkraft der Klasse). */
import { blattCsv, blattLesen, darfBlatt } from "@/lib/abgaben";
import { nutzerLesen } from "@/lib/session";
import { idAusText } from "@/lib/eingaben";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

export async function GET(_anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const ich = await nutzerLesen();
  if (!ich) return new Response("Bitte melde dich an.", { status: 401 });
  const sperre = await funktionApiSperre("unterricht");
  if (sperre) return sperre;
  const id = idAusText((await params).id);
  const blatt = id ? await blattLesen(id) : null;
  if (!blatt || !(await darfBlatt(ich, blatt))) return new Response("Nicht gefunden.", { status: 404 });
  const name = blatt.titel.replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, "").trim().replace(/\s+/g, "-") || "blatt";
  return new Response(await blattCsv(blatt), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="abgaben-${encodeURIComponent(name)}.csv"; filename*=UTF-8''abgaben-${encodeURIComponent(name)}.csv`,
      "Cache-Control": "no-store",
    },
  });
}
