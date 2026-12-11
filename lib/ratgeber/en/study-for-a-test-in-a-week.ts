import type { RatgeberArtikel } from "../typ";

export default {
  slug: "study-for-a-test-in-a-week",
  art: "ratgeber",
  titel: "How to study for a test in a week: a 7-day plan",
  h1: "How to study for a test in a week: a day-by-day plan",
  beschreibung:
    "Test in seven days? A day-by-day study plan: find out what is on the test, spot your gaps, practise with active recall, take a mock test and sleep well.",
  kurz:
    "A week is enough if you use it well. On day one, find out exactly what is on the test and make a checklist. Then test yourself to find your gaps and spend most of your time on those. Two days before, do a timed practice test. The evening before, only review briefly, learn nothing new and get a full night of sleep.",
  gegenstueck: "schularbeit-vorbereiten",
  abschnitte: [
    {
      h2: "Day 7: find out what is on the test",
      absaetze: [
        "Most wasted study time comes from studying the wrong things. Before you open a book, collect the facts: which topics, which chapters, what kind of questions (multiple choice, short answers, essays, calculations), how long the test is and what you are allowed to bring. Ask your teacher if you are not sure, and check with classmates.",
        "Then write a checklist of every topic. Keep it short and concrete, for example “solve quadratic equations” rather than “algebra”. This list is your plan for the week.",
      ],
    },
    {
      h2: "Day 6 and 5: test yourself first, then fill the gaps",
      absaetze: [
        "Do not start by rereading everything. Start by testing yourself on each topic of your checklist: a few practice questions, a blank page where you write what you remember, or flashcards. Mark each topic green (I can do it), yellow (shaky) or red (I cannot do it yet).",
        "Spend most of these two days on the red topics. Go back to your notes or textbook, make sure you understand the idea, and then try the questions again with the book closed. If a topic is still unclear, ask your teacher or a classmate now, not the day before.",
      ],
    },
    {
      h2: "Day 4 and 3: practise the way the test will ask",
      absaetze: [
        "Now switch from understanding to doing. Work through practice questions that look like the real test: past papers, textbook exercises, worksheets from class. Do them without looking at the solutions first. In maths and science, solve full problems. In languages, write your own sentences and short texts. In subjects with lots of facts, use flashcards and explain topics out loud.",
        "Keep coming back to topics from day six. A short review of yesterday's material at the start of each session is spacing in action: it makes the knowledge last until test day and beyond.",
      ],
    },
    {
      h2: "Day 2: take a practice test",
      absaetze: [
        "Write a mock test under real conditions: a timer, no notes, no phone. Use a past paper, mix questions from your exercises or ask a friend to put one together for you. Afterwards, mark it honestly and write down what went wrong.",
        "This day does two things. It shows you the last gaps, and it makes the real situation feel familiar, which takes a lot of the stress out of it.",
      ],
    },
    {
      h2: "Day 1: review lightly and sleep",
      absaetze: [
        "Fix the mistakes from your practice test and go over your red and yellow topics one more time. Then stop. Learning something completely new the evening before rarely helps and often makes you more nervous.",
        "Pack your things, do something relaxing and go to bed at a normal time. Sleep is when your brain consolidates what you learned during the week. An all-nighter costs you more than the extra hour of study gives you.",
      ],
    },
    {
      h2: "How long should you study each day?",
      absaetze: [
        "For a normal school test, 45 to 90 minutes a day for a week is usually enough, split into blocks of 25 to 30 minutes with short breaks. That spreads your study across several days, which works better than the same number of hours in one weekend. Put your phone in another room while you study. Constant interruptions make everything take longer.",
      ],
      liste: [
        "Start each session by testing yourself on yesterday's topics (5 to 10 minutes).",
        "Work on one or two topics from your checklist.",
        "End with a few quick questions on what you just did.",
      ],
      nummeriert: true,
    },
  ],
  fragen: [
    {
      f: "Is one week enough to study for a test?",
      a: "For a normal school test, yes, if you start by finding your gaps and practise actively. For a big final exam that covers a whole year, start several weeks earlier.",
    },
    {
      f: "What if I only have two or three days?",
      a: "Shorten the plan: one day to check what is on the test and find your gaps, one day of practice questions, and a short mock test. Focus on the topics that are most likely to come up.",
    },
    {
      f: "Should I study the night before a test?",
      a: "A short review, yes. Learning lots of new material, no. A full night of sleep helps you more than a few extra hours of cramming.",
    },
    {
      f: "What is the best way to remember everything for the test?",
      a: "Test yourself instead of rereading, and spread your study over several days. Both are among the most effective techniques in learning research.",
    },
  ],
  verwandt: ["active-recall", "exam-anxiety", "spaced-repetition", "notes-to-flashcards"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app is in German for now. You enter your test and its topics, and Prepped gives you a checklist, practice questions and a timed practice test with a grade.",
  inPrepped: [
    {
      nachAbschnitt: 3,
      titel: "A practice test with a timer",
      text: "Prepped builds a practice test from your topics, with a time limit like the real thing, and marks it afterwards. The app is in German for now.",
      bild: "/bilder/ratgeber/probetest.webp",
      bildHoehe: 1600,
      alt: "Practice test screen in Prepped (German interface): choose short or normal length, a time limit like in class, and a start button",
      knopf: { text: "Sign up free (in German)", href: "/registrieren" },
    },
  ],
  aktualisiert: "2026-12-11",
  quellen: [
    {
      titel: "Dunlosky et al. (2013): Improving students' learning with effective learning techniques. Psychological Science in the Public Interest",
      url: "https://doi.org/10.1177/1529100612453266",
    },
    {
      titel: "Roediger & Karpicke (2006): Test-enhanced learning. Psychological Science",
      url: "https://pubmed.ncbi.nlm.nih.gov/16507066/",
    },
    {
      titel: "Cepeda et al. (2006): Distributed practice in verbal recall tasks. Psychological Bulletin",
      url: "https://doi.org/10.1037/0033-2909.132.3.354",
    },
  ],
} satisfies RatgeberArtikel;
