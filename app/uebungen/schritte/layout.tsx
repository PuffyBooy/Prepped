import { NurWennAn } from "@/components/Abgeschaltet";

/** „Schritt für Schritt lösen“: nur, wenn der Feature-Schalter „schritt_loesen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="schritt_loesen">{children}</NurWennAn>;
}
