/**
 * Anleitungen der Hilfe (lib/hilfe.ts) auf Englisch – hier die für Schüler:innen, die für Lehrkräfte und den Admin in
 * ./anleitungen-lehrkraft-en.ts. Schlüssel = id der Anleitung; fehlt eine, zeigt die Seite die deutsche Fassung.
 * Dazu die Themen-Karten (lib/hilfe-themen.ts) für Schüler:innen.
 */
import type { HilfeArtikel } from "@/lib/hilfe";
import type { HilfeThema } from "@/lib/hilfe-themen";
import { ANLEITUNGEN_LEHRKRAFT_EN, THEMEN_LEHRKRAFT_EN } from "./anleitungen-lehrkraft-en";

type Uebersetzung = Pick<HilfeArtikel, "titel" | "kurz" | "schritte" | "stichworte"> & { linkText?: string };

export const ANLEITUNGEN_EN: Record<string, Uebersetzung> = {
  anmelden: {
    titel: "Sign up and log in",
    kurz: "You create your account first. School and class come next, with your teacher's code or invite link.",
    schritte: [
      "Go to “Sign up” and choose a username, name, email and password.",
      "Then school and class: enter your teacher's code if you have one. With an invite link this happens by itself.",
      "Confirm your email: the link comes by email.",
      "Forgot your password? Use “Forgot password” on the login page and the link will come by email.",
    ],
    linkText: "My account",
    stichworte: "login code invite password forgot account sign up register",
  },
  stoff: {
    titel: "Find your study material",
    kurz: "Under “Learn” → “All subjects” you'll find all your material, sorted by subject and topic.",
    schritte: [
      "Open “Learn” → “All subjects” in the sidebar and choose a subject.",
      "At the top is “In class” (what you're doing right now), further down “Revise” (earlier topics).",
      "A topic has several parts: material, flashcards, exercises, practice test.",
    ],
    linkText: "Go to subjects",
    stichworte: "subject topic study page flashcards practice test revise",
  },
  tutor: {
    titel: "Ask the tutor",
    kurz: "The AI tutor knows the material of your courses and your exam dates.",
    schritte: [
      "On the home page, tap the “Ask the tutor” field, or “Tutor” in the sidebar.",
      "Choose a subject on the left and it only searches there. With 📷 you can send a photo from your exercise book.",
      "Buttons: “Oral exam practice”, “Ask me practice questions”. You'll also find the tutor at the bottom right of every study page.",
      "There's a daily limit on questions. Before your first question you need to agree once.",
      "For current topics, for facts it isn't sure about, or when you need sources, it searches the internet by itself, you don't need to say anything. The sources are then shown under the answer. There's a daily limit on searches.",
      "It can look things up for you: “How many exercises do I still have to do?” (your submissions), “What do I keep getting wrong?” (your mistake log), and on study pages also your exam dates. It shows the result as a card.",
      "Say “I did 2.18, tick it off”: it asks you with a card, and it's only ticked off once you tap “Yes, tick off”.",
      "It can draw: function graphs with sliders, geometry sketches, flowcharts, timelines, bar and pie charts, number lines.",
      "Say “Make me flashcards / a summary / 10 exercises on …”: it has them built (this uses your AI budget, like under “Practice”). A card shows the progress, and afterwards everything is under “Practice”.",
      "Speak instead of typing: tap 🎙, say your question (max. 90 seconds) and tap “Done”. The text goes into the field and you can still change it. With “Oral exam practice” → “With voice” it reads each question out to you, and your answer is sent straight away after “Done”. The recording is sent to ElevenLabs to be transcribed and is not stored.",
      "Microphone blocked? Allow it in your browser at the lock next to the address; on an iPhone: Settings → Apps → Safari → Microphone.",
    ],
    linkText: "Go to the tutor",
    stichworte:
      "ai ask chat photo oral practice questions limit internet web search sources submissions tick off exercises mistake log mistakes draw graph sketch chart flashcards summary exercise set create speak voice microphone voice input read aloud",
  },
  erklaeren: {
    titel: "Explain it to me",
    kurz: "You explain a topic, and the AI asks questions until it sticks.",
    schritte: [
      "On a topic page, tap “🗣️ Explain it to me”, or choose a topic under “Practice”.",
      "Explain it in your own words and answer the AI's questions.",
      "With “Done, how did I do?” you get feedback: explained well, what was missing, what's not right.",
    ],
    linkText: "Go to Practice",
    stichworte: "explain mia feynman feedback",
  },
  abgaben: {
    titel: "Tick off worksheets",
    kurz: "Under “Submissions” you tick off which exercises you've worked out.",
    schritte: [
      "Open “Learn” → “Submissions” in the sidebar and choose the sheet.",
      "Tap each exercise you've done, it's saved straight away. At the top you can see how many you need (e.g. 80 %).",
      "To ask a question about an exercise, tap the “?” next to it. If your teacher asks for it, upload a photo or PDF.",
      "After the deadline, depending on the settings, you either can't change anything or it counts as “late”.",
      "Gold exercises are optional (e.g. for a plus): if you tick all of them off, your teacher sees the reward.",
    ],
    linkText: "Go to submissions",
    stichworte: "homework tick off exercises deadline photo upload late bonus plus optional submission",
  },
  "teams-schueler": {
    titel: "Open a worksheet from Teams",
    kurz: "If a Teams assignment has a Prepped link, it takes you straight to the sheet.",
    schritte: [
      "Open the assignment in Teams and click the link.",
      "Log in if needed, then you'll land right on the sheet.",
      "You tick things off in Prepped. You hand in the assignment in Teams if your teacher wants it that way.",
    ],
    stichworte: "microsoft teams assignment link",
  },
  pruefungen: {
    titel: "Exams and study plan",
    kurz: "All your dates with a checklist that spreads the material over the days until the exam.",
    schritte: [
      "“Learn” → “Exams & calendar” in the sidebar.",
      "Open an exam: material, today's study plan, a checklist to tick off.",
      "From there you can also have a practice set built for exactly this exam.",
    ],
    linkText: "Go to exams",
    stichworte: "class test test date study plan checklist exam",
  },
  uebungssets: {
    titel: "Your own practice sets and exam mode",
    kurz: "The AI builds exercises from your material, as often as you like.",
    schritte: [
      "“Learn” → “Exercises” → “New practice set”.",
      "Choose topics, exercise types, difficulty and number.",
      "Practise with solutions, or use “Exam mode” with a timer and a grade at the end.",
      "With “+ Add more exercises” you can extend a set.",
    ],
    linkText: "Build a set",
    stichworte: "exercises practice ai exam mode grade",
  },
  fehlerheft: {
    titel: "Mistake log",
    kurz: "Whatever you got wrong in exercises is collected here so you can go over it again.",
    schritte: [
      "Wrong answers from practice sets and study pages go into the mistake log automatically.",
      "Practise them again under “Practice” → “Mistake log”. Solved correctly = done.",
      "With mistake training (beta), mistakes come back after 1, 3, 7 and 14 days until they stick. “Due today” shows what to practise.",
    ],
    linkText: "Go to the mistake log",
    stichworte: "mistakes revise wrong mistake log",
  },
  podcast: {
    titel: "Podcast and audio version",
    kurz: "Listen to the material: as a conversation about the whole topic or as an audio version of a study page, if it's switched on at your school.",
    schritte: [
      "Open the topic page: the podcast is at the top. If there isn't one yet, tap “Create podcast” and it'll be ready in 1–3 minutes.",
      "If your teacher has made an audio version, it's at the top of the study page.",
      "Tap a chapter, change the speed, and “Read along” shows the text.",
    ],
    stichworte: "listen audio podcast audio version read aloud",
  },
  lernhilfen: {
    titel: "Hints, photo of your working, adapting",
    kurz: "Help with exercises on study pages and in practice sets.",
    schritte: [
      "💡 Hint: first a small nudge, then a more specific one, and only then the solution. How many hints you needed is shown in the mistake log.",
      "📷 Check my working: take a photo of your working. The AI shows where the mistake is but doesn't give away the solution (counts as 1 tutor question, the photo isn't stored).",
      "🎯 Adapt while working: one exercise after another. Twice correct → bigger numbers, wrong → easier ones.",
      "With practice exercises, say after the solution whether you got it right. “Not yet” goes into the mistake log.",
    ],
    stichworte: "hint tip photo camera working check adapt difficulty level",
  },
  schreiben: {
    titel: "Writing task with AI marking",
    kurz: "Write a text (e.g. in Spanish) and the AI marks it using your teacher's criteria.",
    schritte: [
      "Write your text in the box. Below it you can see how many words it has.",
      "“Get it marked”: points for each criterion, the most important mistakes with the rule, and an improved version.",
      "Rework it and have it marked again. Your teacher sees your text; the mistakes go into the mistake log.",
    ],
    stichworte: "writing text essay letter correo marking correction spanish english",
  },
  "typische-fehler": {
    titel: "Typical mistakes and practice class test",
    kurz: "The mistake log spots what often goes wrong for you and builds matching exercises.",
    schritte: [
      "Open the mistake log: “Your typical mistakes” shows things like signs, commas, accents or articles, with a tip for each.",
      "“Targeted practice”: the AI builds a set for exactly this mistake.",
      "“Build a practice class test”: new exercises on your mistakes in the subject, best done in exam mode with a timer.",
    ],
    linkText: "Go to the mistake log",
    stichworte: "mistakes typical signs accent practice class test test preparation",
  },
  matura: {
    titel: "Matura training",
    kurz: "Exercises in the Matura format, new every time, with solutions.",
    schritte: [
      "“Practice” → “Matura training”: choose the subject and part (maths by content area, languages by level, oral Matura for every subject).",
      "“Build a Matura set”, then ideally do it in exam mode with the suggested time.",
      "The real exercises from past Matura dates are on matura.gv.at; your teacher can also add them to Prepped for practice.",
    ],
    linkText: "Go to Matura training",
    stichworte: "matura central matura srdp final exam basic skills part 1 part 2 oral",
  },
  formelsammlung: {
    titel: "Formula booklet (maths)",
    kurz: "The official formula booklet for the maths Matura, as a PDF, with a jump to every chapter.",
    schritte: [
      "Ctrl+K → “Formula booklet”, or the “📐 Formula booklet” button on maths topics, maths practice sets and in Matura training.",
      "Tap a chapter (e.g. “16 Derivative and integral”) and the PDF opens on the right page.",
      "It's allowed in the Matura; your teacher will tell you whether it's also allowed in class tests. The AI exercises in Prepped use its notation.",
    ],
    linkText: "Go to the formula booklet",
    stichworte: "formulas formula booklet srdp matura integral derivative statistics probability look up",
  },
  postfach: {
    titel: "Inbox and announcements",
    kurz: "The bell at the top: announcements from your teachers, replies to your questions, submissions due soon.",
    schritte: ["The number on the bell shows what's new.", "A course's announcements are also shown on the subject page."],
    linkText: "Go to the inbox",
    stichworte: "bell messages announcement notification inbox",
  },
  "lehrkraft-fragen": {
    titel: "Ask your teacher, upload notes",
    kurz: "Under “Groups”: a question for your teacher (if you're in a course with a teacher); notes via “+ Upload”.",
    schritte: [
      "“Question for your teacher”: goes to the teacher of your course. This option is only there if you have a teacher.",
      "“Upload notes”: your notes as a photo/PDF for your teacher.",
    ],
    linkText: "Ask a question",
    stichworte: "question notes upload teacher",
  },
  kalender: {
    titel: "Exams in your phone calendar",
    kurz: "A calendar subscription puts exams and deadlines into your calendar.",
    schritte: ["“My account” → “Calendar subscription” → create a link.", "Subscribe to the link in your iPhone, Google or Outlook calendar."],
    linkText: "My account",
    stichworte: "calendar subscription ical dates phone",
  },
  "gruppen-baukasten": {
    titel: "Improve your group's study material",
    kurz: "Whoever uploaded the documents and the group admins can change the group's study pages in the page builder.",
    schritte: [
      "Open the group's study page → “✎ Edit”. The other members see “Report a mistake” instead.",
      "In the page builder you can change, move or add blocks, and everything saves by itself. Under “Versions” you can bring back earlier versions.",
      "The AI buttons only work with Plus (“Your own exercises with AI”) and, if you're under 14, with your parents' OK.",
    ],
    stichworte: "group page builder edit change correct study page mistake",
  },
  "gruppen-challenges": {
    titel: "Challenges in your group",
    kurz: "Do a practice test together by a set date, with a leaderboard (beta, no prizes).",
    schritte: [
      "Open the group → “Challenges” → “+ Start a challenge”: choose a practice test, a title and an end date (max. 60 days). Each group can have at most 3 running.",
      "“Join in” opens the practice test. For each exercise tap “Check” (for tasks, open the solution and judge it yourself), then “Submit result” at the bottom.",
      "Your best result counts, and every submission is one attempt. Only people who took part are on the leaderboard.",
      "The person who started the challenge and the group admin can delete it.",
    ],
    stichworte: "challenge competition leaderboard practice test group together",
  },
  "gruppen-kalender": {
    titel: "Exam calendar and study plan in your group",
    kurz: "At the top of the group: how long until the next exam, a monthly calendar and your study plan.",
    schritte: [
      "Open the group → “Exam calendar”: countdown (“5 days left”), month view and all upcoming exams.",
      "When adding an exam (“+ Add an exam or date”), tick the topics under “What's coming up?”, including the group's study material.",
      "Each exam shows “My study plan”: what's due today and how much you've already ticked off. You tick things off on the exam page, and that only applies to you and only on this device.",
    ],
    stichworte: "calendar countdown study plan checklist exam date group",
  },
  "gruppen-wer-lernt-was": {
    titel: "Who's studying what",
    kurz: "In the group you can see who opened or practised which topic in the last 7 days, without points.",
    schritte: [
      "Open the group → “Who's studying what”: name, topic and when (e.g. “2 days ago”), at most 3 topics per person.",
      "Only topics everyone in the group is allowed to see are shown, nothing from other groups or courses.",
      "You only appear once you switch it on: My account → Data & privacy → “Show in my groups what I'm studying” (you can switch it off again at any time).",
    ],
    linkText: "Setting in your account",
    stichworte: "who studying what activity members privacy topic group",
  },
  "gruppen-teilen": {
    titel: "Share and pass on study material",
    kurz: "Group admins can share topics with parallel groups or pass the group on to next year's students.",
    schritte: [
      "Open the group → “Share” → for the topic, “Share with parallel groups”. Parallel groups are groups and classes at the same school and in the same year. They can only read the topic.",
      "Without a school or year there are no parallel groups. You set the year there under “Year of the group”.",
      "What other groups in your year have shared is shown in your group under “Shared by parallel groups”.",
      "“Create link for next year”: whoever opens the link creates a new group with a copy of the topics (without members, progress, exams and files). The link is valid for 60 days and only once.",
    ],
    linkText: "Go to groups",
    stichworte: "share parallel group parallel class share pass on year next year copy link",
  },
  konto: {
    titel: "My account",
    kurz: "Password, email, reminders, light/dark, your data.",
    schritte: [
      "Top right, tap your name → “Account & appearance”.",
      "There you can: change your password, change your email, reminder emails, AI consent, download your data, delete your account.",
      "“Watch the tour again” shows the introduction once more.",
    ],
    linkText: "My account",
    stichworte: "password email reminders dark data delete tour account",
  },
  "zwei-faktor": {
    titel: "Two-factor login (optional)",
    kurz: "On top of your password, a code from an app on your phone, so nobody can get in with just your password.",
    schritte: [
      "Put an authenticator app on your phone (e.g. Google Authenticator, Microsoft Authenticator, Aegis).",
      "“My account” → “Two-factor login” → enter your password → scan the QR code with the app → enter the 6-digit code.",
      "Print the 10 backup codes or save them in a password manager. Each one works once if your phone is gone.",
      "Phone gone and no backup codes? The admin can reset your two-factor login.",
    ],
    linkText: "Switch on",
    stichworte: "2fa two factor authenticator totp code security phone backup codes",
  },
  passkeys: {
    titel: "Log in with a passkey (no password)",
    kurz: "Log in with Face ID, your fingerprint or your device PIN, without any password. The secret stays on your device.",
    schritte: [
      "Log in once with your password, then go to “My account” → “Passkeys” → “Add passkey” and confirm on your device.",
      "Next time you log in, tap “Log in with passkey” and confirm with Face ID, fingerprint or PIN.",
      "Create a separate passkey for each device (phone, laptop). You can “Rename” and “Remove” them in “My account”.",
      "Lost a device? Remove the passkey in “My account”, or the admin can remove all passkeys for you.",
    ],
    linkText: "Create a passkey",
    stichworte: "passkey face id fingerprint touch id windows hello pin no password log in login",
  },
  "code-per-mail": {
    titel: "Log in with a code by email",
    kurz: "Don't have your password to hand? Have a code sent to your email address.",
    schritte: [
      "On the login page, enter your username or email address and choose “Send code by email”.",
      "Enter the 6-digit code from the email. It's valid for 10 minutes.",
      "With two-factor login you then also enter the code from your authenticator app.",
      "Accounts without an email address need the password. You can add an address in “My account”.",
    ],
    linkText: "Go to login",
    stichworte: "code mail email one-time code otp login log in no password forgot",
  },
  app: {
    titel: "Prepped as an app",
    kurz: "You can put Prepped on your home screen like an app, no app store needed.",
    schritte: [
      "iPhone/iPad: in Safari tap Share (the box with an arrow pointing up) → “Add to Home Screen” → Add.",
      "Android: in the Chrome menu (⋮) tap “Install app” or “Add to Home screen”.",
      "Computer: in Chrome or Edge, click “Install” on the right of the address bar.",
      "Offline: you can keep reading the study pages you opened most recently (as long as they're already unlocked for you). They're only stored on your device and are deleted when you log out.",
    ],
    stichworte: "app install phone home screen offline pwa iphone android",
  },
  einladen: {
    titel: "Invite friends and group pass",
    kurz: "With your personal link you can invite others to Prepped. Big groups get the group pass (Plus for everyone).",
    schritte: [
      "Account → School & classes → “Invite friends”: copy the link or show the QR code. It also says how many people have signed up through it.",
      "Group pass: if your group has enough members with a confirmed email, everyone in the group gets Plus. How many are still missing is shown at the top of the group.",
    ],
    linkText: "My invite link",
    stichworte: "invite invite link friends link qr ambassador group pass plus group",
  },
};

/** Themen-Karten (lib/hilfe-themen.ts) für Schüler:innen; „weitere-schueler“ = automatisch gebildetes Thema „Weitere“ */
export const THEMEN_EN: Record<string, { titel: string; unter: string }> = {
  konto: { titel: "Getting started & account", unter: "Logging in, app, security" },
  lernen: { titel: "Learning", unter: "Find and read material" },
  ueben: { titel: "Practice & exams", unter: "Exercises, practice test, Matura" },
  "ki-tutor": { titel: "AI tutor", unter: "Questions, hints, photo check" },
  "abgaben-s": { titel: "Submissions", unter: "Tick off worksheets" },
  gruppen: { titel: "Groups & friends", unter: "Challenges, calendar, inviting" },
  "weitere-schueler": { titel: "More", unter: "Anything else that helps" },
};

/** Anleitung auf Englisch (ohne Übersetzung: unverändert) */
export function anleitungEn(a: HilfeArtikel): HilfeArtikel {
  const u = a.gruppe === "schueler" ? ANLEITUNGEN_EN[a.id] : ANLEITUNGEN_LEHRKRAFT_EN[a.id];
  if (!u) return a;
  const { linkText, ...rest } = u;
  return { ...a, ...rest, link: a.link && { href: a.link.href, text: linkText ?? a.link.text } };
}

/** Themen samt Anleitungen auf Englisch */
export function themenEn<T extends HilfeThema & { liste: HilfeArtikel[] }>(themen: T[]): T[] {
  return themen.map((t) => ({ ...t, ...(t.gruppe === "schueler" ? THEMEN_EN[t.id] : THEMEN_LEHRKRAFT_EN[t.id]), liste: t.liste.map(anleitungEn) }));
}
