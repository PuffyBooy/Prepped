import { NurWennAn } from "@/components/Abgeschaltet";

/** Genetik zum Üben: nur, wenn der Feature-Schalter „genetik“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="genetik">{children}</NurWennAn>;
}
