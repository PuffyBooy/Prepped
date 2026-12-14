import { NurWennAn } from "@/components/Abgeschaltet";

/** Probe-Matura: nur, wenn der Feature-Schalter „probe_matura“ an ist (lib/schalter.ts) */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <NurWennAn schalter="probe_matura">{children}</NurWennAn>;
}
