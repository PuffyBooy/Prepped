import { redirect } from "next/navigation";

/** Alte Adresse: Blätter haben jetzt /unterricht/blatt/<nr> (für Kurse und Klassen gleich). */
export default async function AlteBlattSeite({ params }: { params: Promise<{ blattId: string }> }) {
  redirect(`/unterricht/blatt/${(await params).blattId}`);
}
