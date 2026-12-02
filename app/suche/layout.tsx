import { NurWennAn } from "@/components/Abgeschaltet";

/** Suche im Stoff: nur, wenn der Feature-Schalter „suche“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="suche">{children}</NurWennAn>;
}
