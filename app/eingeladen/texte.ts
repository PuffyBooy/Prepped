/** Sprachdatei (lib/sprache.ts) für /eingeladen („Lena lädt dich ein“). */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Du bist eingeladen",
  handy: "Einladung",
  schonRegistriert: "Schon registriert?",
  anmelden: "Anmelden",
  jemand: "Jemand aus deiner Klasse",
  laedtEin: (wer: string) => `${wer} lädt dich ein.`,
  lernMit: (vorname: string) => `Lern mit ${vorname || "uns"} auf Prepped. Für dich gibt es`,
  plusTage: (n: number) => `+${n} Tage Plus`,
  extra: "extra, zusätzlich zu allem anderen.",
  gratis: (n: number, ab: string) => `Gerade ist sowieso alles gratis. Deine ${n} Tage kommen auf dein Guthaben und laufen ab ${ab}.`,
  kontoAnlegen: "Konto anlegen",
  habSchon: "Hab schon eins, anmelden",
  oder: "oder",
  siehtNur: (vorname: string) =>
    `${vorname || "Die Person, die dich eingeladen hat,"} sieht nur deinen Vornamen, ob deine Anmeldung fertig ist und an wie vielen Tagen du gelernt hast. Sonst nichts.`,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "You're invited",
    handy: "Invitation",
    schonRegistriert: "Already signed up?",
    anmelden: "Sign in",
    jemand: "Someone from your class",
    laedtEin: (wer) => `${wer} is inviting you.`,
    lernMit: (vorname) => `Learn with ${vorname || "us"} on Prepped. You get`,
    plusTage: (n) => (n === 1 ? "+1 day of Plus" : `+${n} days of Plus`),
    extra: "extra, on top of everything else.",
    gratis: (n, ab) => `Right now everything is free anyway. Your ${n === 1 ? "1 day goes" : `${n} days go`} onto your credit and start on ${ab}.`,
    kontoAnlegen: "Create account",
    habSchon: "I already have one, sign in",
    oder: "or",
    siehtNur: (vorname) =>
      `${vorname || "The person who invited you"} only sees your first name, whether your sign-up is complete and on how many days you've studied. Nothing else.`,
  },
};
