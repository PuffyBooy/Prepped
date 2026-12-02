import { NurWennAn } from "@/components/Abgeschaltet";

/** Matura-Training: nur, wenn der Feature-Schalter „matura“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="matura">{children}</NurWennAn>;
}
