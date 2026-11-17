import { redirect } from "next/navigation";

/** Früher „Fächer & Themen“ – jetzt Admin → Fächer */
export default function ThemenSeite() {
  redirect("/admin/faecher");
}
