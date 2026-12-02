import { NurWennAn } from "@/components/Abgeschaltet";

/** Formelsammlung: nur, wenn der Feature-Schalter „formelsammlung“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="formelsammlung">{children}</NurWennAn>;
}
