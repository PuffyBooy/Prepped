import { NurWennAn } from "@/components/Abgeschaltet";

/** „Erklär's mir zurück“: nur, wenn der Feature-Schalter „erklaer_zurueck“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="erklaer_zurueck">{children}</NurWennAn>;
}
