import { NurWennAn } from "@/components/Abgeschaltet";

/** Mitschriften hochladen: nur, wenn der Feature-Schalter „mitschriften“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="mitschriften">{children}</NurWennAn>;
}
