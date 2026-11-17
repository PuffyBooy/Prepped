import { redirect } from "next/navigation";

/** Früher alle Einstellungen auf einer Seite – jetzt unter System (E-Mail, KI, Impressum) und Schule → Einladungen & Codes. */
export default function EinstellungenSeite() {
  redirect("/admin/email");
}
