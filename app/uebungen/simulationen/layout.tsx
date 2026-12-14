import { NurWennAn } from "@/components/Abgeschaltet";

/** Simulationen zum Ausprobieren: nur, wenn der Feature-Schalter „simulationen“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="simulationen">{children}</NurWennAn>;
}
