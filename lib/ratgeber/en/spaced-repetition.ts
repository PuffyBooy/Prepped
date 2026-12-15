import type { RatgeberArtikel } from "../typ";

export default {
  slug: "spaced-repetition",
  art: "ratgeber",
  thema: "lernen",
  titel: "Spaced repetition: how to beat the forgetting curve",
  h1: "Spaced repetition: remember what you study for weeks, not hours",
  beschreibung:
    "Why you forget most of what you study within days, what the forgetting curve really shows, and a simple spaced repetition schedule you can start today.",
  kurz:
    "Spaced repetition means reviewing material in growing gaps, for example after one day, three days and a week, instead of cramming it all at once. Each review is a quick self-test, not a reread. Forgetting is fastest right after you learn something, so early reviews matter most. Research shows spaced study beats massed study for long-term memory.",
  abschnitte: [
    {
      h2: "What is the forgetting curve?",
      absaetze: [
        "In the 1880s the German psychologist Hermann Ebbinghaus memorised lists of nonsense syllables and tested himself after different delays. He found that forgetting is steep at first and then slows down: much of what he had learned was gone within a day, while what was left faded far more slowly over the following weeks. This shape is called the **forgetting curve**.",
        "A careful replication in 2015 (Murre and Dros) found a very similar curve. Keep in mind that nonsense syllables are the hardest case. Material you understand and can connect to what you already know is forgotten more slowly. But the basic pattern holds: if you learn something once and never come back to it, most of it will not be there on test day.",
      ],
    },
    {
      h2: "Why spacing works better than cramming",
      absaetze: [
        "Cramming can get you through a test tomorrow morning, but the memory is fragile and fades quickly. When you come back to the same material after a gap, you have to work a little to bring it back. That effort is what makes the memory stronger and longer lasting.",
        "This is one of the best-researched findings in learning science. A large review by Cepeda and colleagues (2006) pulled together hundreds of experiments and found that spreading study over several sessions leads to better long-term recall than the same amount of study in one block. Dunlosky and colleagues (2013) rated distributed practice as one of only two study techniques with **high utility** for students, next to practice testing.",
      ],
    },
    {
      h2: "How long should the gaps be?",
      absaetze: [
        "There is no single perfect schedule, but there is a useful rule: the further away your test is, the longer your gaps can be. In a study by Cepeda and colleagues (2008), the best gap for a test a few weeks away was roughly a fifth of the time until the test. For much longer delays, the best gap was a smaller share. If your test is in a week, review after a day or two. If it is in two months, gaps of a week or more work well.",
        "Expanding gaps are a practical way to do this. After you first learn something, review it:",
      ],
      liste: ["the next day", "about three days later", "about a week later", "two to three weeks later", "once more shortly before the exam"],
      nummeriert: true,
    },
    {
      h2: "Each review should be a test, not a reread",
      absaetze: [
        "Spacing works best together with **active recall**: close the book and try to answer from memory, then check. Rereading your notes after a gap feels productive because everything looks familiar, but recognising something is not the same as being able to produce it in an exam.",
        "Quick ways to test yourself: flashcards, questions you wrote in the margin of your notes, past papers, or explaining a topic out loud as if to a friend. When you get something wrong, that item needs a shorter gap next time. When you get it right easily, the gap can grow.",
      ],
    },
    {
      h2: "A simple system you can start today",
      absaetze: [
        "You do not need special software. The Leitner system uses a box of paper flashcards with several sections. New cards go into box 1. Each time you answer a card correctly, it moves one box up. Each time you get it wrong, it goes back to box 1. Box 1 is reviewed every day, box 2 every few days, box 3 once a week and so on.",
        "Flashcard apps such as Anki do the same thing automatically and decide when each card comes back. Whatever you use, the habit matters more than the tool: 15 to 20 minutes of review every day beats three hours once a week.",
      ],
    },
    {
      h2: "Common mistakes",
      absaetze: [],
      liste: [
        "**Only reviewing what you already know.** It feels good but teaches you little. Give the hard items more turns, not fewer.",
        "**Letting reviews pile up.** Missing a few days creates a mountain of overdue cards. Keep new material small so daily reviews stay manageable.",
        "**Starting too late.** Spacing needs time. If the test is tomorrow, you can only cram. Start as soon as the topic is taught.",
        "**Memorising without understanding.** Spaced repetition helps you keep things, but it works much better on material you have understood first.",
      ],
    },
  ],
  fragen: [
    {
      f: "What is spaced repetition in simple terms?",
      a: "It means reviewing what you learned several times with growing gaps in between, for example after one day, three days and a week. Each review is a short self-test.",
    },
    {
      f: "Is the forgetting curve real?",
      a: "Yes. Ebbinghaus first described it in 1885, and it has been replicated since, for example by Murre and Dros in 2015. How fast you forget depends on the material: meaningful, well-understood content fades more slowly than nonsense syllables.",
    },
    {
      f: "How many times do I need to review something?",
      a: "For a test a few weeks away, three to five well-spaced reviews are usually enough for most items. Difficult items need more. Stop counting and keep reviewing anything you still get wrong.",
    },
    {
      f: "Can I use spaced repetition if my test is in a few days?",
      a: "Yes, with shorter gaps. Review on day one, day two and the day before the test. It still works better than one long session, but starting earlier gives you more benefit.",
    },
  ],
  verwandt: ["active-recall", "notes-to-flashcards", "study-for-a-test-in-a-week", "learn-vocabulary-fast"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app works in English too. It turns your class notes into flashcards and brings the ones you do not know back more often.",
  aktualisiert: "2026-12-11",
  quellen: [
    { titel: "Wikipedia: Forgetting curve", url: "https://en.wikipedia.org/wiki/Forgetting_curve" },
    {
      titel: "Murre & Dros (2015): Replication and analysis of Ebbinghaus' forgetting curve. PLOS ONE",
      url: "https://doi.org/10.1371/journal.pone.0120644",
    },
    {
      titel: "Cepeda et al. (2006): Distributed practice in verbal recall tasks. Psychological Bulletin",
      url: "https://doi.org/10.1037/0033-2909.132.3.354",
    },
    {
      titel: "Cepeda et al. (2008): Spacing effects in learning: a temporal ridgeline of optimal retention. Psychological Science",
      url: "https://pubmed.ncbi.nlm.nih.gov/19076480/",
    },
    {
      titel: "Dunlosky et al. (2013): Improving students' learning with effective learning techniques. Psychological Science in the Public Interest",
      url: "https://doi.org/10.1177/1529100612453266",
    },
    { titel: "Wikipedia: Leitner system", url: "https://en.wikipedia.org/wiki/Leitner_system" },
  ],
} satisfies RatgeberArtikel;
