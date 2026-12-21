/**
 * Englische Fassungen der Mails an Schüler:innen (Mehrsprachigkeit Etappe 2, lib/sprache.ts). Gleiche Daten wie die
 * deutschen Vorlagen in lib/mail-vorlagen.ts, die daraus mit mailBauen eine zweite Fassung bauen (MailInhalt.en).
 * lib/mail.ts nimmt beim Einreihen die Fassung in der Sprache des Empfängers (user.sprache).
 * Nur Typen aus lib/mail-vorlagen.ts (kein Kreis-Import zur Laufzeit).
 */
import type { MailEintrag, MailTeile, OffenesBeispiel, PruefungThema } from "./mail-vorlagen";

/** wie roh() in lib/mail-vorlagen.ts: Eingaben von außen, ** nicht als fett deuten */
const roh = (s: string) => s.replace(/\*\*/g, "*​*");

/* ---------------------------- Daten und feste Wörter aus dem Deutschen ---------------------------- */

const TAGE: Record<string, string> = {
  Montag: "Monday",
  Dienstag: "Tuesday",
  Mittwoch: "Wednesday",
  Donnerstag: "Thursday",
  Freitag: "Friday",
  Samstag: "Saturday",
  Sonntag: "Sunday",
};
const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONAT_EN: Record<string, string> = {
  ...Object.fromEntries(MONATE.map((m, i) => [m, MONTHS[i]])),
  Januar: "January",
};

/**
 * Deutsch formatierte Daten (de-AT) auf Englisch: „Montag, 14. Dezember“ → „Monday, 14 December“, „30.1.2027“ →
 * „30 January 2027“, „heute um 14:00 Uhr“ → „today at 14:00“, „am Montag um 14:00 Uhr“ → „on Monday at 14:00“.
 */
export function datumEn(text: string): string {
  return text
    .replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g, (_, t, m, j) => `${Number(t)} ${MONTHS[Number(m) - 1] ?? m} ${j}`)
    .replace(/(\d{1,2})\. ([A-Za-zä]+)/g, (alles, t, m) => (MONAT_EN[m] ? `${t} ${MONAT_EN[m]}` : alles))
    .replace(/\b(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\b/g, (t) => TAGE[t])
    .replace(/^heute um /, "today at ")
    .replace(/^am /, "on ")
    .replace(/ um (\d{1,2}:\d{2}) Uhr/, " at $1");
}

/** Prüfungsart (Schularbeit, Test …) */
const ART: Record<string, string> = {
  Schularbeit: "class test",
  Test: "test",
  Stundenwiederholung: "review quiz",
  "Mündliche Prüfung": "oral exam",
  Sonstiges: "event",
};
const art = (a: string) => ART[a] ?? "exam";
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Zeilen des Lernplans (lib/erinnerungen.ts lernplanZeilen) */
function planZeile([wann, was]: [string, string]): [string, string] {
  const w = { Heute: "Today", Morgen: "Tomorrow", Danach: "After that" }[wann] ?? datumEn(wann);
  let v = was;
  if (was === "Nur noch wiederholen – Lernkarten und Probetest, nichts Neues mehr") v = "Just revise: flashcards and the practice test, nothing new";
  else if (was === "Alles schon geöffnet – jetzt mit Übungen festigen") v = "Everything opened already: now lock it in with exercises";
  else if (was === "Wiederholen – Lernkarten und Probetest") v = "Revise: flashcards and the practice test";
  else if (ART[was]) v = gross(ART[was]);
  else {
    const punkte = /^(\d+) Punkte? aus der Checkliste$/.exec(was);
    const etwa = /^jeden Tag etwa (\d+), bis alles durch ist$/.exec(was);
    if (punkte) v = `${punkte[1]} ${punkte[1] === "1" ? "item" : "items"} from the checklist`;
    else if (etwa) v = `about ${etwa[1]} a day until you're through`;
  }
  return [w, v];
}

/** Infos zu offenen Beispielen (lib/erinnerungen.ts): „Teile a, b · Frage beantwortet“ */
const beispielInfo = (info?: string) =>
  info
    ?.replace(/^Teile /, "Parts ")
    .replace("Frage beantwortet", "question answered")
    .replace("Frage von dir offen", "your question is still open");

/** Plus-Funktionen (lib/plaene-katalog.ts FUNKTIONEN) */
const FUNKTION: Record<string, string> = {
  "Fotos im Tutor": "Photos in the tutor",
  "Mündlich mit dem Tutor": "Talking to the tutor",
  "Eigene Übungen mit KI": "Your own exercises with AI",
  Probetests: "Practice tests",
  "Matura-Training": "Matura training",
  "Podcasts und Hörfassung": "Podcasts and audio versions",
  "Hochladen: Übungen und Probetests": "Uploading: exercises and practice tests",
  "Hochladen: Nochmal mit Hinweis": "Uploading: redo with a hint",
};

const ROLLE: Record<string, string> = {
  Admin: "admin",
  Lehrkraft: "teacher",
  "Schüler:in": "student",
};

const KNOPF_KAPUTT = "Button not working? Copy this address into your browser:";

/* ---------------------------- die einzelnen Mails ---------------------------- */

export function ersteSchrittListeEn(rolle: string | null | undefined): MailEintrag[] {
  return rolle === "lehrkraft" || rolle === "admin"
    ? [
        { text: "Create a course", info: "and invite the class with a link" },
        {
          text: "Upload material",
          info: "PDF, photos or Word. The AI turns it into a study page.",
        },
        {
          text: "Create an exercise sheet",
          info: "as a Teams assignment straight away, if you like",
        },
      ]
    : [
        {
          text: "Take a photo of your material",
          info: "Exercise book, board or worksheet. Prepped builds the study page.",
        },
        {
          text: "Add an exam",
          info: "Then you get a checklist and a countdown.",
        },
        {
          text: "Ask the tutor when you're stuck",
          info: "It explains instead of just giving you the answer.",
        },
      ];
}

export function willkommenEn(
  name: string,
  url: string,
  bestaetigenUrl?: string,
  rolle?: string | null,
  bestaetigen?: { code: string; minuten: number },
): MailTeile {
  const lehrkraft = rolle === "lehrkraft" || rolle === "admin";
  return {
    sprache: "en",
    betreff: bestaetigen ? `Welcome to Prepped! Your code: ${bestaetigen.code}` : "Welcome to Prepped!",
    vorschau: bestaetigen ? `Your confirmation code: ${bestaetigen.code}` : "Your account is ready. Here's how to get started.",
    ueberzeile: "Welcome",
    titel: lehrkraft ? `Welcome, ${name}.` : `Great to have you here, ${name}.`,
    absaetze: [
      lehrkraft
        ? bestaetigenUrl
          ? "Your account is ready. Just confirm your address, then you can turn your material into study pages for the whole class."
          : "Your account is ready. From now on, you can turn your material into study pages for the whole class."
        : bestaetigenUrl
          ? `From now on: photo of your material in, study page out. First, quickly confirm your address${bestaetigen ? " with this code:" : "."}`
          : "From now on: photo of your material in, study page out.",
    ],
    code: bestaetigen
      ? {
          wert: bestaetigen.code,
          info: `Valid for ${bestaetigen.minuten} minutes.${bestaetigenUrl ? " Rather click? The button below works too." : ""}`,
        }
      : undefined,
    liste: {
      titel: lehrkraft ? "Three steps to your first study page" : "Here's how to start",
      eintraege: ersteSchrittListeEn(rolle),
    },
    hoehepunkt: bestaetigen ? undefined : "liste",
    fakten: [["Username", name, true]],
    knopf: bestaetigenUrl ? ["Confirm email", bestaetigenUrl] : ["Go to Prepped", url],
    nachsatz: bestaetigenUrl ? `The link is valid for 24 hours. ${KNOPF_KAPUTT}` : undefined,
    linkZeigen: Boolean(bestaetigenUrl),
  };
}

export function anmeldeCodeEn(name: string, code: string, artMail: "anmelden" | "bestaetigen", minuten: number): MailTeile {
  const anmelden = artMail === "anmelden";
  return {
    sprache: "en",
    betreff: anmelden ? `${code} is your code for Prepped` : `${code}: confirm your address`,
    vorschau: anmelden ? `Valid for ${minuten} minutes. Type it in, done.` : "One code, and the address is officially yours.",
    ueberzeile: anmelden ? "Sign in" : "Confirm email",
    titel: anmelden ? "Here's your code." : "Almost done.",
    absaetze: [
      anmelden ? `Hi ${name}, type it into Prepped and you're in.` : `Hi ${name}, type this code into Prepped. Then we know the address really belongs to you.`,
    ],
    code: { wert: code, info: `Valid for ${minuten} minutes and only once.` },
    hinweis: anmelden
      ? [
          "Wasn't you? Then just ignore this email. Nobody can get into your account without the code. Never share it, not even with teachers.",
          "gefahr",
          "schild",
        ]
      : ["You didn't sign up for Prepped? Then you can ignore this email.", "info"],
  };
}

export function emailBestaetigenEn(name: string, url: string): MailTeile {
  return {
    sprache: "en",
    betreff: "Is this your address? One click is all it takes",
    vorschau: "Confirm it, and you can reset your password yourself any time.",
    ueberzeile: "Confirm email",
    titel: "Is this your address?",
    absaetze: [`Hi ${name}, please confirm that this address belongs to your Prepped account. Then you can reset a forgotten password yourself any time.`],
    knopf: ["Yes, that's me", url],
    nachsatz: "The link is valid for 24 hours. Wasn't you? Then just ignore this email.",
    linkZeigen: false,
  };
}

export function passwortVergessenEn(name: string, url: string): MailTeile {
  return {
    sprache: "en",
    betreff: "Your link for a new password",
    vorschau: "Valid for one hour. If it wasn't you, just ignore it.",
    ueberzeile: "Password",
    titel: "Forgot your password? It happens.",
    absaetze: [`Hi ${name}, use the button to set a new one. The link is valid for one hour and works only once.`],
    hinweis: ["Didn't ask for this? Then ignore this email. Your old password stays as it is.", "info", "schloss"],
    knopf: ["Set new password", url],
  };
}

export function passwortGeaendertEn(name: string, url: string): MailTeile {
  return {
    sprache: "en",
    betreff: "Your password has been changed",
    vorschau: "Was that you? Then everything is fine.",
    ueberzeile: "Security",
    titel: "Your new password is active.",
    absaetze: [`Hi ${name}, the password for your Prepped account has just been changed. If that was you, there's nothing else to do.`],
    hinweis: ["**Wasn't you?** Set a new password right away and reply to this email so we can look into it.", "gefahr", "schild"],
    knopf: ["Reset password", url],
    linkZeigen: false,
  };
}

export function kontoInaktivEn(d: { name: string; benutzername: string; tage: number; datumText: string; datumTextEn: string; url: string }): MailTeile {
  return {
    sprache: "en",
    betreff: `Your Prepped account will be deleted in ${d.tage} days`,
    vorschau: "Just log in to keep it.",
    ueberzeile: "Your account",
    titel: `We will delete your account in ${d.tage} days.`,
    unterzeile: `Not before ${d.datumTextEn}`,
    absaetze: [
      `Hi ${d.name}, you haven't logged in to Prepped for more than two years. So that we don't keep data nobody needs anymore, we will delete your account (username: ${d.benutzername}) and all its data in ${d.tage} days.`,
      "Want to keep it? Just log in once – that's all you need to do.",
    ],
    knopf: ["Log in and keep my account", d.url],
    linkZeigen: false,
    grund: "You are getting this email once because your account hasn't been used for 24 months.",
  };
}

export function emailGeaendertEn(name: string, alt: string, neu: string): MailTeile {
  return {
    sprache: "en",
    betreff: "Your email address has been changed",
    vorschau: `From now on, emails go to ${neu}.`,
    ueberzeile: "Security",
    titel: "New address, same account.",
    absaetze: [`Hi ${name}, from now on, emails from Prepped go to the new address. Nothing more will come to this one.`],
    fakten: [
      ["Before", alt],
      ["New", neu],
    ],
    hoehepunkt: "keiner",
    hinweis: ["**Wasn't you?** Reply to this email right away and we'll look into it.", "gefahr", "schild"],
  };
}

export function zugangAngelegtEn(name: string, von: string, klasse: string | null, url: string): MailTeile {
  return {
    sprache: "en",
    betreff: `${von} has created a Prepped account for you`,
    vorschau: "All that's missing is your password.",
    ueberzeile: klasse ? `Access · Class ${klasse}` : "Access",
    titel: klasse ? `Your place in ${klasse} is ready.` : "Your Prepped access is ready.",
    absaetze: [`Hi! ${von} has created an account for you on Prepped. All that's missing is your own password.`],
    fakten: [["Username", name, true], ...(klasse ? ([["Class", klasse]] as [string, string][]) : []), ["Created by", von]],
    knopf: ["Set password", url],
    nachsatz: "The link is valid for 7 days. After that, you can get a new one with “Forgot password”.",
    linkZeigen: false,
  };
}

export function einladungEn(von: string, rolle: string, klasse: string | null, tage: number, url: string, code?: string): MailTeile {
  const lehrkraft = rolle === "Lehrkraft";
  const r = ROLLE[rolle] ?? rolle;
  return {
    sprache: "en",
    betreff: klasse ? `${von} is inviting you to ${klasse}` : `${von} is inviting you to Prepped${lehrkraft ? " as a teacher" : ""}`,
    vorschau: lehrkraft
      ? "Your material becomes study pages for the whole class."
      : "One click, and the material from class is waiting for you as a study page.",
    ueberzeile: "Invitation",
    titel: "You're invited.",
    absaetze: [
      lehrkraft
        ? `Hi! ${von} is inviting you to Prepped as a **teacher**${klasse ? ` (class ${klasse})` : ""}. You create courses, turn your material into study pages and see before the class test where the class is struggling.`
        : `Hi! ${von} would like you on Prepped${klasse ? ` in **${klasse}**` : ""}. The material from class is waiting there as a study page, with flashcards, exercises and a checklist for every exam.`,
    ],
    faktenKopf: {
      label: "Invitation",
      gross: klasse ? `Class ${klasse} · as ${r}` : `as ${r}`,
      unter: `from ${von}`,
    },
    fakten: [...(code ? ([["Invitation code", code, true]] as [string, string, boolean][]) : []), ["Valid for", `${tage} ${tage === 1 ? "day" : "days"}`]],
    hoehepunkt: "fakten",
    knopf: ["Accept invitation", url],
    nachsatz: code ? `Rather sign up in the app? Just type in the invitation code there. ${KNOPF_KAPUTT}` : undefined,
  };
}

/* ---------------------------- Erinnerungen ---------------------------- */

export function pruefungBaldEn(d: {
  name: string;
  art: string;
  titel: string;
  kurs: string;
  datumText: string;
  tage: number;
  themen: PruefungThema[];
  geoeffnet?: number;
  plan?: [string, string][];
  notiz: string;
  url: string;
  abmeldenUrl: string;
}): MailTeile {
  const n = d.themen.length;
  const morgen = d.tage === 1;
  const a = art(d.art);
  const datum = datumEn(d.datumText);
  const stand = d.geoeffnet !== undefined && n ? `You've already looked at ${d.geoeffnet} of ${n} ${n === 1 ? "topic" : "topics"}.` : "";
  return {
    sprache: "en",
    betreff: morgen ? `Tomorrow: ${d.titel} (${d.kurs})` : `${d.tage} days to go until ${d.titel} (${d.kurs})`,
    vorschau: `${gross(a)} on ${datum}${
      n
        ? `. Topics: ${d.themen
            .slice(0, 3)
            .map((t) => t.titel)
            .join(", ")}`
        : ""
    }`,
    ueberzeile: `${gross(a)} · ${d.kurs}`,
    titel: morgen ? `The ${a} is tomorrow. Today, just revise.` : `${d.tage} days to go. That's enough time.`,
    unterzeile: `${d.titel} · ${datum}`,
    absaetze: [
      morgen
        ? `Hi ${d.name}, don't start anything new. Do your flashcards once, the practice test once, then off to bed.`
        : `Hi ${d.name}, ${d.tage} days to go until the ${a}.${stand ? ` ${stand}` : ""} ${d.plan?.length ? "Your study plan tells you what's on today." : "Now is a good time to start."}`,
    ],
    fortschritt: d.geoeffnet !== undefined && n ? { wert: d.geoeffnet, von: n, text: "Topics viewed" } : undefined,
    liste: n
      ? {
          eintraege: d.themen.map((t) => ({
            text: t.titel,
            info: t.info,
            erledigt: t.erledigt,
          })),
        }
      : undefined,
    plan: d.plan?.length
      ? {
          titel: "Your study plan",
          zeilen: d.plan.map(planZeile),
          fuss: "You can tick things off in the checklist on the exam page.",
        }
      : undefined,
    hinweis: d.notiz ? [`**From your teacher:** ${roh(d.notiz)}`, "info", "chat"] : undefined,
    knopf: [d.plan?.length ? "Go to study plan" : "View material", d.url],
    linkZeigen: false,
    abmelden: d.abmeldenUrl,
    grund: `You're getting this reminder because you're in the course ${d.kurs}.`,
  };
}

export function abgabeBaldEn(d: {
  name: string;
  titel: string;
  kurs: string;
  fristText: string;
  erledigt: number;
  noetig: number;
  gesamt?: number;
  offen?: OffenesBeispiel[];
  url: string;
  abmeldenUrl: string;
}): MailTeile {
  const fehlt = Math.max(0, d.noetig - d.erledigt);
  const offen = d.offen ?? [];
  const zeigen = offen.slice(0, 8).map((b) => ({ text: b.text, info: beispielInfo(b.info) }));
  const frist = datumEn(d.fristText);
  const bsp = (z: number) => `${z} ${z === 1 ? "exercise" : "exercises"}`;
  const fuss = [
    offen.length > zeigen.length ? `… and ${offen.length - zeigen.length} more.` : "",
    d.gesamt && d.gesamt !== d.noetig ? `${d.gesamt} exercises in total, ${d.noetig} of them required.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    sprache: "en",
    betreff: fehlt ? `${bsp(fehlt)} left for “${d.titel}”, due ${frist}` : `Assignment “${d.titel}” is due ${frist}`,
    vorschau: `You've ticked off ${d.erledigt} of ${d.noetig} required exercises.`,
    ueberzeile: d.kurs ? `Assignment · ${d.kurs}` : "Assignment",
    titel: fehlt ? `${bsp(fehlt)} to go, then you're done.` : `“${d.titel}” is due soon.`,
    unterzeile: `${d.titel} · Due ${frist}`,
    absaetze: [`Hi ${d.name}, you've ticked off ${d.erledigt} of ${d.noetig} required exercises.${zeigen.length ? " This is still open:" : ""}`],
    fortschritt: {
      wert: d.erledigt,
      von: d.noetig,
      text: "Required exercises",
    },
    liste: zeigen.length ? { eintraege: zeigen, fuss: fuss || undefined } : undefined,
    knopf: ["Go to exercise sheet", d.url],
    linkZeigen: false,
    abmelden: d.abmeldenUrl,
    grund: d.kurs
      ? `You're getting this reminder because you're in the course ${d.kurs}.`
      : "You're getting this reminder because the exercise sheet applies to you.",
  };
}

export function startphaseEndetEn(d: {
  name: string;
  bisText: string;
  tage: number;
  gruenderBisText: string | null;
  funktionen: string[];
  url: string;
  abmeldenUrl: string;
}): MailTeile {
  const tage = `${d.tage} ${d.tage === 1 ? "day" : "days"}`;
  const bis = datumEn(d.bisText);
  const gruenderBis = d.gruenderBisText ? datumEn(d.gruenderBisText) : null;
  // lib/plaene-mail.ts nimmt „du“, wenn kein Name da ist
  const name = d.name === "du" ? "there" : d.name;
  return {
    sprache: "en",
    betreff: `${tage} of the launch phase left: here's what stays`,
    vorschau: gruenderBis ? `As a founder, you have Plus until ${gruenderBis}.` : `Last day: ${bis}. Study pages and flashcards stay free.`,
    ueberzeile: "Your plan",
    titel: `The launch phase ends in ${tage}.`,
    unterzeile: `Last day: ${bis}`,
    absaetze: [
      `Hi ${name}, until then, everything on Prepped is free, including Plus. After that, the most important things stay free: your material, the study pages and flashcards.`,
    ],
    nachricht: gruenderBis
      ? {
          label: "Founder bonus",
          text: `You keep Plus until ${gruenderBis}.`,
          gross: true,
          unter: "Because you've been here from the start. You don't need to do anything.",
          farbe: "plus",
        }
      : undefined,
    liste: d.funktionen.length
      ? {
          titel: "What Plus can do",
          eintraege: d.funktionen.map((f) => ({
            text: FUNKTION[f] ?? f,
            erledigt: true,
          })),
        }
      : undefined,
    hoehepunkt: "keiner",
    hinweis: gruenderBis ? undefined : ["Your plan page explains how to keep using Plus afterwards.", "plus"],
    knopf: ["View my plan", d.url],
    linkZeigen: false,
    abmelden: d.abmeldenUrl,
    abmeldenText: "Unsubscribe from plan updates",
    grund: "You're getting this email once because you're using Prepped during the launch phase.",
  };
}

/* ---------------------------- Antworten & Rückmeldungen ---------------------------- */

export function feedbackAntwortEn(d: { name: string; text: string; antwort: string; url: string }): MailTeile {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  return {
    sprache: "en",
    betreff: "We've read your feedback",
    vorschau: d.antwort.slice(0, 120),
    ueberzeile: "Feedback",
    titel: "Thanks for your feedback!",
    absaetze: [`Hi ${roh(d.name)}, here's our reply.`],
    zitat: kurz ? { label: "You wrote", text: roh(kurz) } : undefined,
    nachricht: { label: "Our reply", text: roh(d.antwort) },
    knopf: ["Go to inbox", d.url],
    linkZeigen: false,
    grund: "You're getting this email because you sent feedback in Prepped.",
  };
}

export function kontaktAntwortEn(d: { name: string; text: string; antwort: string }): MailTeile {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  return {
    sprache: "en",
    betreff: "Reply to your message to Prepped",
    vorschau: d.antwort.slice(0, 120),
    ueberzeile: "Contact",
    titel: "Thanks for your message.",
    absaetze: [`Hi ${roh(d.name)}, here's our reply. If anything is still open, just reply to this email.`],
    zitat: kurz ? { label: "You wrote", text: roh(kurz) } : undefined,
    nachricht: { label: "Our reply", text: roh(d.antwort) },
    grund: "You're getting this email because you wrote to us using the contact form on the Prepped website.",
  };
}

export function meldungAntwortEn(d: {
  name: string;
  text: string;
  status: "ausgeblendet" | "erledigt" | "abgelehnt";
  antwort: string;
  url: string;
}): MailTeile {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  const titel = {
    erledigt: "Well spotted. It's fixed.",
    ausgeblendet: "Thanks! The page is hidden.",
    abgelehnt: "Thanks for reporting.",
  }[d.status];
  const satz = {
    erledigt: "we've looked at the spot and fixed it. Thanks for reporting!",
    ausgeblendet: "we've hidden the page until it has been reworked.",
    abgelehnt: "we've looked at the spot and are leaving it as it is. The reason is below.",
  }[d.status];
  return {
    sprache: "en",
    betreff: "About the mistake you reported",
    vorschau: d.antwort.slice(0, 120),
    ueberzeile: "Mistake reported",
    titel,
    absaetze: [`Hi ${roh(d.name)}, ${satz}`],
    zitat: kurz ? { label: "You reported", text: roh(kurz) } : undefined,
    nachricht: { label: "Reason", text: roh(d.antwort) },
    knopf: ["Go to inbox", d.url],
    linkZeigen: false,
    grund: "You're getting this email because you reported a mistake in Prepped.",
  };
}

export function einreichungEntschiedenEn(d: { name: string; dateiname: string; angenommen: boolean; antwort: string; url: string }): MailTeile {
  return {
    sprache: "en",
    betreff: d.angenommen ? `“${d.dateiname}” has been accepted, thank you!` : `“${d.dateiname}” wasn't used this time`,
    vorschau: d.angenommen
      ? "It can now become study material for everyone."
      : d.antwort
        ? "With a short message from your teacher."
        : "Your teacher has looked at the file.",
    ueberzeile: "Upload",
    titel: d.angenommen ? "Accepted. Thank you!" : "Not used this time.",
    absaetze: [
      d.angenommen
        ? `Hi ${roh(d.name)}, your teacher has accepted “${roh(d.dateiname)}”. It can now become study material for the whole class.`
        : `Hi ${roh(d.name)}, your teacher has looked at “${roh(d.dateiname)}” and decided not to use it.`,
    ],
    hinweis: d.antwort ? [`**Message:** ${roh(d.antwort)}`, d.angenommen ? "erfolg" : "info", "chat"] : undefined,
    knopf: ["My uploads", d.url],
    linkZeigen: false,
  };
}

/* ---------------------------- Mails an Lehrkräfte und den Admin (Etappe 3) ---------------------------- */

/** Erinnerung an die Lehrkraft vor einer Prüfung (lib/mail-vorlagen.ts mailLehrkraftPruefung) */
export function lehrkraftPruefungEn(d: {
  name: string;
  art: string;
  titel: string;
  kurs: string;
  datumText: string;
  tage: number;
  themen: { titel: string; seiten: number }[];
  url: string;
  abmeldenUrl: string;
}): MailTeile {
  const ohneSeiten = d.themen.filter((t) => t.seiten === 0);
  const kein = d.themen.length === 0;
  const k = ohneSeiten.length;
  const problem = kein ? "No material has been assigned to this exam yet." : k ? `There are no published pages yet for ${ohneSeiten.map((t) => `“${t.titel}”`).join(", ")}.` : "";
  const bereit = d.themen.length - k;
  const a = art(d.art);
  const tage = `${d.tage} ${d.tage === 1 ? "day" : "days"}`;
  return {
    sprache: "en",
    betreff: `${d.titel} in ${tage}: ${kein ? "no material assigned yet" : k ? `${k} ${k === 1 ? "topic is" : "topics are"} missing pages` : "material is ready"} (${d.kurs})`,
    vorschau: problem || "The material is ready.",
    ueberzeile: `${gross(a)} · ${d.kurs}`,
    titel: `The ${a} is in ${tage}. ${problem ? (kein ? "Material still missing." : "Almost everything is ready.") : "Everything is ready."}`,
    unterzeile: `${d.titel} · ${datumEn(d.datumText)}`,
    absaetze: [
      `Hi ${d.name}, your students get a reminder with the material 7 days, 3 days and 1 day before.${kein ? " But nothing has been assigned yet." : k ? ` ${k === 1 ? "One topic is" : `${k} topics are`} still missing pages.` : ""}`,
    ],
    fortschritt: d.themen.length ? { wert: bereit, von: d.themen.length, text: "Topics with pages" } : undefined,
    liste: d.themen.length
      ? { eintraege: d.themen.map((t) => ({ text: t.titel, info: t.seiten === 0 ? "no published pages yet" : t.seiten === 1 ? "1 page" : `${t.seiten} pages`, erledigt: t.seiten > 0 })) }
      : undefined,
    hinweis: problem
      ? [`${problem} Upload material and the AI builds study pages from it. Then you publish them.`, "gefahr", "upload"]
      : ["The material is assigned and has pages. You don't need to do anything.", "erfolg"],
    knopf: [problem ? "Add material" : "View course", d.url],
    linkZeigen: false,
    abmelden: d.abmeldenUrl,
    grund: `You're getting this reminder because you teach ${d.kurs}.`,
  };
}

/** Englische Teile einer Mail an die Lehrkräfte eines Kurses (lib/einreichungen.ts anKursLehrkraefte) */
export type AnLehrkraftEn = {
  betreff: string;
  ueberzeile: string;
  titel: string;
  absaetze: string[];
  fakten?: [string, string][];
  knopf: string;
};

export function anLehrkraftEn(d: { name: string; zitat?: string; url: string; en: AnLehrkraftEn }): MailTeile {
  return {
    sprache: "en",
    betreff: d.en.betreff,
    vorschau: d.en.absaetze[0],
    ueberzeile: d.en.ueberzeile,
    titel: d.en.titel,
    absaetze: [`Hi ${roh(d.name)}, ${d.en.absaetze[0]}`, ...d.en.absaetze.slice(1)],
    fakten: d.en.fakten,
    nachricht: d.zitat ? { label: "Request", text: `“${roh(d.zitat)}”`, gross: true } : undefined,
    knopf: [d.en.knopf, d.url],
    linkZeigen: false,
  };
}

/** Test-Mail aus Admin → E-Mail (lib/mail-vorlagen.ts mailTest) */
export function testEn(name: string, url: string): MailTeile {
  return {
    sprache: "en",
    betreff: "Test: emails from Prepped are arriving",
    vorschau: "Email sending is set up correctly.",
    ueberzeile: "Test",
    titel: "It works.",
    absaetze: [`Hi ${name}, if you're reading this, email sending is set up correctly. That's all this email needs to do.`],
    knopf: ["Go to settings", url],
    linkZeigen: false,
  };
}

/* ---------------------------- Paying for Plus ---------------------------- */

/** Englische Fassung von mailPlusBestaetigung (nur selbst zahlend; Daten wie dort) */
export function plusBestaetigungEn(d: {
  name: string;
  preis: string;
  intervall: string;
  beginnText: string;
  bisText: string | null;
  zustimmungText: string;
  url: string;
  testmodus: boolean;
  managedPayments: boolean;
}): MailTeile {
  const intervall: Record<string, string> = { "pro Monat": "per month", "pro Jahr": "per year", "pro Woche": "per week", "pro Tag": "per day" };
  const iv = intervall[d.intervall] ?? d.intervall;
  const verzicht = `Before buying, you expressly asked for Plus to start immediately and confirmed that you know you thereby lose your right of withdrawal (§ 18 (1) 11 FAGG, Austrian Distance and Off-Premises Contracts Act). Agreed on ${d.zustimmungText}.`;
  return {
    sprache: "en",
    betreff: "Confirmation: Plus is active",
    vorschau: `${d.preis} ${iv}, cancel anytime for the end of the current period.`,
    ueberzeile: d.testmodus ? "Plus · Test mode" : "Plus",
    titel: "Thanks! You now have Plus.",
    absaetze: [`Hi ${roh(d.name)}, here is the confirmation of your purchase. Please keep this email. You can manage the subscription (cancel, change card, receipts) under "My account → Membership".`],
    fakten: [
      ["What", "Plus"],
      ["Price", `${d.preis} ${iv} (incl. VAT)`],
      ["Start", d.beginnText],
      ...(d.bisText ? ([["Paid until", d.bisText]] as [string, string][]) : []),
      ["Term", "renews automatically; cancel anytime for the end of the current period"],
    ],
    hoehepunkt: "fakten",
    hinweis: [d.testmodus ? `Test mode: no real money was charged (Stripe test card). ${verzicht}` : verzicht, "info", "schild"],
    knopf: ["My membership", d.url],
    nachsatz: d.managedPayments
      ? "Stripe handles the payment as the seller (merchant of record); invoice and receipts come from Stripe."
      : "Our payment provider Stripe handles the payment; receipts come from Stripe.",
    linkZeigen: false,
    grund: "You're getting this email because you bought Plus on Prepped.",
  };
}
