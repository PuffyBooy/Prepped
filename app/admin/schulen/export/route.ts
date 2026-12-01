/** GET /admin/schulen/export – alle Schulen mit Prepped als CSV für Excel (nur Admin; nur Schul-Daten und Zahlen, keine Personen). */
import { schulenCsv, schulenNachAktiven } from "@/lib/schulen-admin";
import { adminPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";

export const dynamic = "force-dynamic";

export async function GET() {
  await adminPflicht();
  const { zeilen } = await schulenNachAktiven();
  const datei = `schulen-${heuteInWien()}.csv`;
  return new Response(schulenCsv(zeilen), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${datei}"`,
      "Cache-Control": "no-store",
    },
  });
}
