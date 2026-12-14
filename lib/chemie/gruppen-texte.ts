/**
 * Funktionelle Gruppen (lib/chemie/molekuel.ts): Name, Kurzformel und Erklärung zum Antippen im Baustein „molekuel“
 * (Schalter molekuel) – Deutsch und Englisch. Auch für den Text-Ersatz und die KI-Beschreibung.
 */
import type { GruppenArt } from "./molekuel";

export type GruppenText = { name: string; formel: string; erklaerung: string };

export const GRUPPEN_DE: Record<GruppenArt, GruppenText> = {
  hydroxy: { name: "Hydroxy-Gruppe", formel: "–OH", erklaerung: "Ein O-Atom mit einem H-Atom, an ein C-Atom gebunden. Kennzeichen der Alkohole (Endung -ol). Sie macht Moleküle polar und gut wasserlöslich (Wasserstoffbrücken)." },
  carboxy: { name: "Carboxy-Gruppe", formel: "–COOH", erklaerung: "Ein C-Atom mit einem doppelt gebundenen O-Atom und einer OH-Gruppe. Kennzeichen der Carbonsäuren (Endung -säure): Sie gibt ein H⁺-Ion ab – darum sauer." },
  carbonyl: { name: "Carbonyl-Gruppe", formel: "C=O", erklaerung: "Ein C-Atom mit einem doppelt gebundenen O-Atom. Am Kettenende (mit H) heißt das Molekül Aldehyd (Endung -al), mitten in der Kette Keton (Endung -on)." },
  amino: { name: "Amino-Gruppe", formel: "–NH₂", erklaerung: "Ein N-Atom mit (meist zwei) H-Atomen. Kennzeichen der Amine; reagiert basisch (nimmt H⁺ auf). In Aminosäuren steht sie neben der Carboxy-Gruppe." },
  ester: { name: "Ester-Gruppe", formel: "–COO–", erklaerung: "Entsteht aus einer Carbonsäure und einem Alkohol (dabei wird Wasser abgespalten). Viele Ester riechen fruchtig; auch Fette sind Ester." },
  ether: { name: "Ether-Bindung", formel: "C–O–C", erklaerung: "Ein O-Atom zwischen zwei C-Atomen. In Zuckerringen (z. B. Glucose) schließt es den Ring." },
  amid: { name: "Amid-Gruppe", formel: "–CO–NH–", erklaerung: "Eine C=O-Gruppe direkt neben einem N-Atom. In Eiweißen verbindet sie die Aminosäuren (Peptidbindung)." },
  halogen: { name: "Halogen-Atom", formel: "–X", erklaerung: "Fluor, Chlor, Brom oder Iod an einem C-Atom (Halogenalkane, z. B. in Lösungsmitteln)." },
};

export const GRUPPEN_EN: Record<GruppenArt, GruppenText> = {
  hydroxy: { name: "Hydroxy group", formel: "–OH", erklaerung: "An O atom with one H atom, bonded to a C atom. Typical of alcohols (ending -ol). It makes molecules polar and water-soluble (hydrogen bonds)." },
  carboxy: { name: "Carboxy group", formel: "–COOH", erklaerung: "A C atom with a double-bonded O atom and an OH group. Typical of carboxylic acids: it releases an H⁺ ion – that is why they are acidic." },
  carbonyl: { name: "Carbonyl group", formel: "C=O", erklaerung: "A C atom with a double-bonded O atom. At the end of a chain (with H) the molecule is an aldehyde (-al), inside the chain a ketone (-one)." },
  amino: { name: "Amino group", formel: "–NH₂", erklaerung: "An N atom with (usually two) H atoms. Typical of amines; it is basic (accepts H⁺). In amino acids it sits next to the carboxy group." },
  ester: { name: "Ester group", formel: "–COO–", erklaerung: "Formed from a carboxylic acid and an alcohol (water is split off). Many esters smell fruity; fats are esters too." },
  ether: { name: "Ether bond", formel: "C–O–C", erklaerung: "An O atom between two C atoms. In sugar rings (e.g. glucose) it closes the ring." },
  amid: { name: "Amide group", formel: "–CO–NH–", erklaerung: "A C=O group right next to an N atom. In proteins it links the amino acids (peptide bond)." },
  halogen: { name: "Halogen atom", formel: "–X", erklaerung: "Fluorine, chlorine, bromine or iodine on a C atom (haloalkanes, e.g. in solvents)." },
};

export const GRUPPEN_TEXTE = { de: GRUPPEN_DE, en: GRUPPEN_EN };
