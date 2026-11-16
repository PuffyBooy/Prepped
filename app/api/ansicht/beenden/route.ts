/** „Als Nutzer ansehen“ beenden: zurück zur Admin-Sitzung (Better Auth), Hinweis-Cookie löschen, ins Admin-Panel. */
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { protokollieren } from "@/lib/protokoll";
import { nutzerLesen } from "@/lib/session";

export async function POST() {
  const ich = await nutzerLesen();
  try {
    await auth.api.stopImpersonating({ headers: await headers() });
    if (ich) await protokollieren("info", "konten", `Ansicht als ${ich.benutzername} beendet`);
  } catch {
    // Ansicht war schon abgelaufen – dann einfach neu anmelden
  }
  (await cookies()).delete("prepped_ansicht");
  return Response.json({ ok: true });
}
