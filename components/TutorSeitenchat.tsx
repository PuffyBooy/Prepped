import Tutor from "@/components/Tutor";
import { chatAufbewahrungLesen, tageslimitFuer } from "@/lib/einstellungen";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { elternAnzeige, kiSperre } from "@/lib/eltern";
import { plusAnzeige } from "@/lib/plaene";
import type { PlusAnzeige } from "@/lib/plaene-katalog";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { hinweisOffen } from "@/lib/start";
import { fragenHeute, tutorEinstellungenLesen } from "@/lib/tutor";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";

type Props = {
  nutzer: AktuellerNutzer;
  /** Lernseite: "fach/thema/bereich"; sonst allgemein: "allgemein/<fach>" bzw. "allgemein/alle" (siehe seitenchatKontext) */
  bereichId: string;
  /** Lernseite: Titel des Themas; allgemein: „deinem Stoff in <Fach>“ bzw. „deinem ganzen Stoff“ (wie auf /tutor) */
  titel: string;
  /** Gespräch gleich öffnen (?chat=12 von „Meine Tutor-Chats“) */
  startChat?: number | null;
  /** Einmalige Sprechblase neben dem Knopf (nur Lernseite: „Ich kenne diese Seite …“) */
  knopfHinweis?: boolean;
  /** Schalter ki_tutor schon geprüft (spart die Abfrage, wenn die Seite ihn ohnehin braucht) */
  an?: boolean;
  /** Plus-Anzeige, falls die Seite sie schon geladen hat */
  plus?: PlusAnzeige;
};

/** bereichId und Titel für den allgemeinen Seitenchat: zu einem Fach oder (ohne Fach) zum ganzen Stoff – wie die große Tutor-Seite */
export function seitenchatKontext(fach: { slug: string; name: string } | null | undefined) {
  return fach ? { bereichId: `allgemein/${fach.slug}`, titel: `deinem Stoff in ${fach.name}` } : { bereichId: "allgemein/alle", titel: "deinem ganzen Stoff" };
}

/**
 * Der KI-Tutor als Seitenchat: schwebender Knopf unten rechts, Chatfenster darüber (components/Tutor.tsx ohne `seite`).
 * Lädt alles, was der Tutor braucht (Limit, Einwilligung, Plus, Stimme …). Nicht beim „Ansehen als“ (Gespräche sind privat)
 * und nicht, wenn der Schalter ki_tutor aus ist. In der Demo wie auf der Lernseite: sichtbar, die API antwortet nicht.
 * Ob die Seite gerade keinen Tutor zeigen darf (laufende Probeschularbeit), entscheidet die Seite selbst.
 */
export default async function TutorSeitenchat({ nutzer, bereichId, titel, startChat = null, knopfHinweis = false, an, plus }: Props) {
  if (nutzer.ansichtVon) return null;
  if (!(an ?? (await schalterAn("ki_tutor", nutzer)))) return null;
  const allgemein = bereichId.startsWith("allgemein/");
  const [limit, gestellt, einwilligung, chatTage, einst, anbieter, hinweis, stimme, kiZaehler, plusDaten, sperre] = await Promise.all([
    tageslimitFuer(nutzer.id),
    fragenHeute(nutzer.id),
    kiEinwilligungLesen(nutzer.id),
    chatAufbewahrungLesen(),
    tutorEinstellungenLesen(),
    kiAnbieterLesen(),
    knopfHinweis ? hinweisOffen(nutzer, "tutor-knopf") : false,
    !nutzer.demo && tutorSpracheBereit(),
    schalterAn("baukasten_modi", nutzer),
    plus ?? plusAnzeige(nutzer),
    // allgemein wie auf /tutor: fehlt Alter/Eltern-Zustimmung, zeigt der Tutor das gleich (Lernseite: erst als Antwort der API)
    allgemein ? kiSperre(nutzer).then((s) => (s ? elternAnzeige(nutzer.id) : null)) : null,
  ]);
  return (
    <Tutor
      bereichId={bereichId}
      titel={titel}
      uebrigStart={Math.max(0, limit - gestellt)}
      limit={limit}
      eingerichtet={einst.apiKeyVorhanden}
      startChat={startChat}
      einwilligung={einwilligung.erteilt}
      kiAnbieter={anbieter.name}
      chatTage={chatTage}
      knopfHinweis={hinweis}
      stimme={stimme}
      plus={plusDaten}
      kiSperre={sperre}
      kiZaehler={kiZaehler}
    />
  );
}
