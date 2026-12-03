import { NurWennAn } from "@/components/Abgeschaltet";

/** Probeschularbeit: nur, wenn der Feature-Schalter „probeschularbeit“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="probeschularbeit">{children}</NurWennAn>;
}
