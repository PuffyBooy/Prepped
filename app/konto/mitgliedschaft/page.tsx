import { redirect } from "next/navigation";

/** Etappe 6.3: „Mitgliedschaft“ liegt weiter unter /konto/plan (alte Links aus Mails bleiben gültig) */
export default function MitgliedschaftWeiter() {
  redirect("/konto/plan");
}
