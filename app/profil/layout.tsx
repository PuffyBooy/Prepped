import { NurWennAn } from "@/components/Abgeschaltet";

/** Etappe 8 · Mini-Profil: nur, wenn der Feature-Schalter „mini_profil“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="mini_profil">{children}</NurWennAn>;
}
