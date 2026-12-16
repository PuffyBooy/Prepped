import type { RatgeberArtikel } from "../typ";

export default {
  slug: "learn-vocabulary-fast",
  art: "ratgeber",
  thema: "lernen",
  titel: "How to learn vocabulary fast (and actually keep it)",
  h1: "How to learn vocabulary fast, and still remember it next month",
  beschreibung:
    "Learned the words, forgot them by Friday? How to learn vocabulary so it sticks: small daily sets, self-testing both ways, context and spacing.",
  kurz:
    "The fastest way to learn vocabulary is to test yourself often in small sets, not to stare at a long list. Learn 10 to 20 new words a day, quiz yourself in both directions, and bring back the words you miss more often than the ones you know. Learn words in a sentence, say them out loud and use them in your own sentences.",
  gegenstueck: "vokabeln-lernen",
  abschnitte: [
    {
      h2: "Why words disappear so quickly",
      absaetze: [
        "Reading through a vocabulary list feels like learning, because every word looks familiar the second time. But familiarity fades within days. What makes a word stick is retrieving it: seeing the prompt and having to come up with the word yourself, several times, on different days.",
        "A study by Karpicke and Roediger (2008) shows how big this effect is. Students learned 40 Swahili words. After they had recalled a word once, some kept being tested on it, others only studied it again. A week later, the students who kept testing remembered about 80 percent. Those who only restudied remembered about a third.",
      ],
    },
    {
      h2: "Small sets, every day",
      absaetze: [
        "Ten to twenty new words a day plus your reviews is a good pace for school. Seventy words the night before a test will not survive the week. Spreading the same words over several days, with short reviews in between, is one of the most reliable findings in memory research.",
        "Use small pockets of time: the bus, waiting for someone, the five minutes after lunch. Vocabulary is ideal for this because each item takes seconds.",
      ],
    },
    {
      h2: "Test yourself in both directions",
      absaetze: [
        "Recognising a foreign word and translating it into your language is the easier direction. Producing the foreign word from your own language is harder, and it is what you need for writing and speaking. Practise both, and give the harder direction more time.",
      ],
      liste: [
        "Say or write your answer **before** you check. “I sort of knew it” counts as wrong.",
        "Words you got wrong come back in the same session and again the next day.",
        "Words you got right move to longer gaps: a few days, then a week, then two weeks.",
        "Check spelling, gender and irregular forms as part of the answer, not as an extra.",
      ],
    },
    {
      h2: "Learn words in context",
      absaetze: [
        "A word on its own is hard to use. Write each new word with a short example sentence, ideally one from your textbook or one you made up yourself. Note the words that usually go with it: “make a decision”, not “do a decision”; “interested in”, not “interested on”.",
        "Say the word and the sentence out loud. Hearing yourself pronounce it adds another way to remember it and prepares you for speaking.",
      ],
    },
    {
      h2: "Tricks for stubborn words",
      absaetze: [
        "Some words just will not stay. For those, a memory hook helps: a funny image, a sound-alike in your own language, or a connection to a related word you already know. Many words in European languages share roots, so look for them. French “la fenêtre”, Latin “fenestra” and German “Fenster” all mean window.",
        "Use these hooks for the few difficult words, not for every word. In the review by Dunlosky and colleagues (2013), the keyword method was rated low utility overall: it takes time and its benefit does not always last. It is a helper for stubborn words, not a replacement for regular self-testing.",
      ],
    },
    {
      h2: "Use the words",
      absaetze: [
        "You really own a word once you can use it without thinking. After learning a set, write three or four sentences of your own with the new words, or a short text about your day. Read and listen to things you enjoy in the language: series with subtitles, songs, articles. You will meet the words again in real contexts, which is the best review there is.",
      ],
    },
  ],
  fragen: [
    {
      f: "How many new words can I learn per day?",
      a: "For most students, 10 to 20 new words a day plus reviews is realistic. Doing it every day matters more than the number.",
    },
    {
      f: "Is it better to learn vocabulary with flashcards or lists?",
      a: "Flashcards, paper or app, because they make you answer before you see the solution and let you sort out the words you already know. A list only works if you cover one side and test yourself.",
    },
    {
      f: "How can I learn vocabulary the night before a test?",
      a: "Test yourself in short rounds, focus on the words you miss and sleep afterwards. It will help for the test, but the words will fade quickly. Next time, start a week earlier.",
    },
    {
      f: "Should I learn words from the foreign language to mine or the other way?",
      a: "Both. Your language to the foreign language is harder and is what you need for writing and speaking, so give that direction extra practice.",
    },
  ],
  verwandt: ["spaced-repetition", "active-recall", "notes-to-flashcards"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app works in English too. It turns your vocabulary lists into flashcards, and the words you do not know yet come back more often.",
  aktualisiert: "2026-12-11",
  quellen: [
    {
      titel: "Karpicke & Roediger (2008): The critical importance of retrieval for learning. Science",
      url: "https://pubmed.ncbi.nlm.nih.gov/18276894/",
    },
    {
      titel: "Cepeda et al. (2006): Distributed practice in verbal recall tasks. Psychological Bulletin",
      url: "https://doi.org/10.1037/0033-2909.132.3.354",
    },
    {
      titel: "Dunlosky et al. (2013): Improving students' learning with effective learning techniques. Psychological Science in the Public Interest",
      url: "https://doi.org/10.1177/1529100612453266",
    },
  ],
} satisfies RatgeberArtikel;
