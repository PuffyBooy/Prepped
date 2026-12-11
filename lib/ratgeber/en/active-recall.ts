import type { RatgeberArtikel } from "../typ";

export default {
  slug: "active-recall",
  art: "ratgeber",
  titel: "Active recall: the study method that actually works",
  h1: "Active recall: stop rereading and start testing yourself",
  beschreibung:
    "Rereading and highlighting feel productive but teach you little. What active recall is, why it works, what the research says and how to use it today.",
  kurz:
    "Active recall means pulling information out of your memory instead of putting it in again. Close your notes, try to answer a question or explain a topic, then check what you missed. It feels harder than rereading, and that is the point. Studies show that testing yourself leads to much better long-term memory than studying the same material again.",
  gegenstueck: "lernkarten-lernen",
  abschnitte: [
    {
      h2: "Why rereading feels good but does not work",
      absaetze: [
        "When you reread your notes, everything looks familiar. Your brain takes that familiarity as a sign that you know the material. But in the exam there are no notes in front of you. You have to produce the answer yourself, and recognising something is a much easier task than recalling it.",
        "In a large review of study techniques, Dunlosky and colleagues (2013) rated rereading and highlighting as **low utility**. Practice testing, which is active recall, was one of only two techniques rated **high utility**.",
      ],
    },
    {
      h2: "What the research shows",
      absaetze: [
        "In a well-known experiment, Roediger and Karpicke (2006) had students learn short texts on science topics. Some read a text four times. Others read it once and then wrote down what they remembered three times. Five minutes later, the rereaders were ahead. A week later the picture had flipped: the students who had tested themselves recalled about 61 percent of the ideas, the rereaders about 40 percent. The rereaders also predicted they would remember the most.",
        "In another study (Karpicke and Roediger, 2008), students learned 40 Swahili words. Once a word had been recalled correctly, it was either still tested or only studied again. A week later, students who kept being tested remembered about 80 percent of the words. Those who only kept studying remembered about a third. Retrieval, not extra reading, made the difference.",
      ],
    },
    {
      h2: "How to use active recall",
      absaetze: ["Any method that makes you answer before you look counts. Pick what fits the subject:"],
      liste: [
        "**Flashcards:** a question on the front, a short answer on the back. Say or write your answer before you flip the card.",
        "**Blank page:** write a topic at the top of an empty sheet and note everything you remember. Then compare with your notes and fill the gaps in a different colour.",
        "**Questions from headings:** turn every heading in your notes into a question (“What causes inflation?”) and answer it with the notes covered.",
        "**Past papers and practice questions:** the closest thing to the real exam. Do them without help and under time pressure.",
        "**Teach it:** explain the topic out loud to a friend, a family member or an empty room. Where you get stuck is where your gap is.",
      ],
    },
    {
      h2: "Make it a little hard, and be honest",
      absaetze: [
        "Active recall feels slower and more frustrating than rereading. Getting things wrong is part of how it works: an answer you struggled for and then checked sticks better than one you just read. Do not peek too early. Give yourself a real attempt first, even if it is only a guess.",
        "Be strict when you check. “I sort of knew it” counts as wrong. Mark those items and come back to them sooner. That honesty is what turns testing into learning.",
      ],
    },
    {
      h2: "Combine it with spacing",
      absaetze: [
        "Active recall is most powerful when you repeat it over several days instead of all in one evening. Test yourself on new material the next day, again a few days later and again the week after. Items you keep getting right can wait longer, items you miss come back soon. This combination of testing and spacing is what most flashcard systems are built on.",
      ],
    },
    {
      h2: "Does it work for maths and science too?",
      absaetze: [
        "Yes, but recall is only part of it. Use flashcards for definitions, formulas and the first step of each problem type (“How do you start a related rates problem?”). Then practise full problems without looking at worked solutions. For essays and languages, recall the key arguments, quotes or vocabulary, then write your own answers. Active recall gets the knowledge ready; practice turns it into skill.",
      ],
    },
  ],
  fragen: [
    {
      f: "What is the difference between active recall and passive review?",
      a: "Passive review is reading, highlighting or watching the material again. Active recall means producing the answer from memory first, then checking it.",
    },
    {
      f: "Is active recall better than making notes?",
      a: "Making notes is useful for understanding. But for remembering, testing yourself works better than rewriting or summarising. Use your notes as the source for questions.",
    },
    {
      f: "How long should an active recall session be?",
      a: "Short sessions work well: 20 to 30 minutes of focused self-testing, then a break. Several short sessions over a few days beat one long one.",
    },
    {
      f: "Why does active recall feel so hard?",
      a: "Because you notice what you do not know, which rereading hides. That effort is part of what makes the memory stronger.",
    },
  ],
  verwandt: ["spaced-repetition", "notes-to-flashcards", "study-for-a-test-in-a-week"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app is in German for now. It makes flashcards from your notes, you rate each answer honestly, and the cards you missed come back sooner.",
  inPrepped: [
    {
      nachAbschnitt: 2,
      titel: "Flashcards from a photo of your notes",
      text: "Take a photo of your notes and Prepped turns them into flashcards. Think of the answer, flip the card and rate yourself honestly. The app is in German for now.",
      bild: "/bilder/ratgeber/lernkarten.webp",
      bildHoehe: 1229,
      alt: "A flipped flashcard in Prepped (German interface) with three buttons below it: “didn't know”, “shaky” and “knew it”",
      knopf: { text: "Try the demo (in German)", href: "/demo" },
    },
  ],
  aktualisiert: "2026-12-11",
  quellen: [
    {
      titel: "Roediger & Karpicke (2006): Test-enhanced learning. Psychological Science",
      url: "https://pubmed.ncbi.nlm.nih.gov/16507066/",
    },
    {
      titel: "Karpicke & Roediger (2008): The critical importance of retrieval for learning. Science",
      url: "https://pubmed.ncbi.nlm.nih.gov/18276894/",
    },
    {
      titel: "Dunlosky et al. (2013): Improving students' learning with effective learning techniques. Psychological Science in the Public Interest",
      url: "https://doi.org/10.1177/1529100612453266",
    },
    { titel: "Wikipedia: Testing effect", url: "https://en.wikipedia.org/wiki/Testing_effect" },
  ],
} satisfies RatgeberArtikel;
