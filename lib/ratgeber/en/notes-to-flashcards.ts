import type { RatgeberArtikel } from "../typ";

export default {
  slug: "notes-to-flashcards",
  art: "ratgeber",
  titel: "How to turn class notes into flashcards that work",
  h1: "How to turn your class notes into flashcards that actually work",
  beschreibung:
    "Messy class notes? How to turn notes, slides and worksheets into good flashcards: fill the gaps, one idea per card, real questions, honest testing.",
  kurz:
    "Go through your notes within a day or two, fill any gaps and make sure you understand them. Then turn each key idea into a question with a short answer, one idea per card. Write questions the way your teacher might ask them, add an example where it helps, and test yourself before you flip. A good card takes seconds to answer.",
  gegenstueck: "aus-mitschrift-lernen",
  abschnitte: [
    {
      h2: "Step 1: collect everything and fill the gaps",
      absaetze: [
        "Before you write a single card, gather all your material for the topic: your notes, slides, worksheets, photos of the board and the textbook pages. Compare your notes with a classmate's or the textbook and fill in what you missed. Do this soon after class, ideally within a day or two, while you still remember what the teacher meant.",
        "If something in your notes makes no sense, sort it out now. Ask your teacher, check the textbook or look it up. Flashcards help you remember, but they do not help you understand. A card about something you never understood will just be memorised word for word and forgotten.",
      ],
    },
    {
      h2: "Step 2: find what is worth a card",
      absaetze: [
        "Not everything in your notes needs a card. Look for the things you will be asked about: key terms and definitions, formulas, rules, dates, causes and effects, steps of a process, and examples your teacher stressed. Headings and anything your teacher wrote on the board twice are good clues.",
        "A useful trick from the Cornell note-taking method: draw a narrow column on the left of your notes and write a question next to each important part. Those questions are your flashcards, almost ready made.",
      ],
    },
    {
      h2: "Step 3: write good cards",
      absaetze: ["The most important rule: **one idea per card**. Small cards are quick to answer and show you exactly what you know and what you do not."],
      liste: [
        "**Ask a real question.** Not “Mitosis” but “What happens to the chromosomes in anaphase?”",
        "**Keep the answer short.** A word, a number, a formula or one sentence. If you need a paragraph, split it into several cards.",
        "**Write it in your own words.** Copying sentences from your notes makes you memorise wording instead of meaning.",
        "**Ask in different ways.** For important ideas, make two cards: one from the term to the meaning and one from the meaning back to the term.",
        "**Add an example.** For grammar, a sentence. For maths, a quick worked step. For history, a concrete event.",
        "**Avoid long lists on one card.** “Name all seven causes” is hard to check. Split it, or ask for them one at a time with a hint.",
      ],
    },
    {
      h2: "Step 4: study the cards the right way",
      absaetze: [
        "Look at the question, say or write your answer, then flip. Be honest: if you only half knew it, it counts as wrong. Cards you missed come back soon, cards you knew come back after longer gaps. A paper box with several sections (the Leitner system) or a flashcard app does this sorting for you.",
        "Start reviewing a few days after you made the cards and keep going until the test. Short daily sessions work better than one long one the night before.",
      ],
    },
    {
      h2: "What flashcards cannot do",
      absaetze: [
        "Flashcards are great for facts, terms and formulas. They are not enough for skills. In maths and science you still need to solve full problems. In languages you need to write and speak. For essay subjects, practise explaining connections in your own words, for example by writing a short answer to a past exam question. Use cards as the base and practice on top of it.",
      ],
    },
    {
      h2: "Common mistakes",
      absaetze: [],
      liste: [
        "Making cards from notes you do not understand yet.",
        "Putting a whole paragraph on the back of a card.",
        "Spending more time decorating cards than reviewing them.",
        "Flipping the card before you have tried to answer.",
        "Making all the cards the night before the test.",
      ],
    },
  ],
  fragen: [
    {
      f: "How many flashcards should I make per lesson?",
      a: "It depends on the subject, but 5 to 15 cards for a typical lesson is common. If you have many more, check whether some cards repeat the same idea.",
    },
    {
      f: "Is it better to make flashcards by hand or in an app?",
      a: "Both work. Writing cards by hand is already a form of review but takes time. Apps sort your cards automatically and are always with you. What matters most is that you test yourself regularly.",
    },
    {
      f: "Should I use flashcards someone else made?",
      a: "They can save time, but check them against your own notes. Other people's cards may cover different material or contain mistakes, and making your own cards is part of learning.",
    },
    {
      f: "Can I turn slides or a textbook into flashcards the same way?",
      a: "Yes. Pick out the key ideas, turn each one into a question with a short answer, and add an example where it helps.",
    },
  ],
  verwandt: ["active-recall", "spaced-repetition", "learn-vocabulary-fast", "study-with-ai-without-cheating"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app is in German for now. You take photos of your notes, board or worksheets, or upload PDF, Word or GoodNotes files, and Prepped makes a short study page, flashcards and exercises from them.",
  inPrepped: [
    {
      nachAbschnitt: 0,
      titel: "Upload everything at once",
      text: "Photos of your notes, the board or worksheets, plus PDF, Word and GoodNotes files: in Prepped you upload everything for one topic, and it makes flashcards from it. The app is in German for now.",
      bild: "/bilder/ratgeber/hochladen.webp",
      bildHoehe: 1258,
      alt: "The upload screen in Prepped (German interface): drag in or choose photos of notes, PDFs or worksheets",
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
      titel: "Wozniak: Effective learning: Twenty rules of formulating knowledge (SuperMemo)",
      url: "https://www.supermemo.com/en/archives1990-2015/articles/20rules",
    },
    { titel: "Wikipedia: Cornell Notes", url: "https://en.wikipedia.org/wiki/Cornell_Notes" },
    { titel: "Wikipedia: Leitner system", url: "https://en.wikipedia.org/wiki/Leitner_system" },
  ],
} satisfies RatgeberArtikel;
