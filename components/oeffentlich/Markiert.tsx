import { Textmarker } from "@/components/wow/Textmarker";

/**
 * Idee 7 auf den öffentlichen Seiten: Textmarker nur, wenn der Schalter „wow_momente“ an ist (die Seite fragt ihn am
 * Server ab und gibt ihn als „an“ mit). Ohne Schalter bleibt es normaler Text, ganz ohne <mark>.
 */
export default function Markiert({ an, verzoegerung, children }: { an: boolean; verzoegerung?: number; children: React.ReactNode }) {
  return an ? <Textmarker verzoegerung={verzoegerung}>{children}</Textmarker> : <>{children}</>;
}
