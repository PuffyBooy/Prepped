import type { RatgeberArtikel } from "../typ";

export default {
  slug: "study-with-ai-without-cheating",
  art: "ratgeber",
  titel: "How to use AI to study without cheating yourself",
  h1: "How to use AI to study without cheating yourself",
  beschreibung:
    "ChatGPT can make you learn more or learn nothing. How to use AI as a tutor, not an answer machine: explain, quiz, check your work, and when to put it away.",
  kurz:
    "Use AI so that you still do the thinking. Ask it to explain, to quiz you and to find mistakes in your own work. Do not let it write your homework, because in the exam you will not have it. Check its answers against your notes or textbook, since AI can be confidently wrong. And follow your school's rules on when AI is allowed.",
  gegenstueck: "ki-zum-lernen",
  abschnitte: [
    {
      h2: "The problem: AI can make practice feel easy and learning disappear",
      absaetze: [
        "A study with almost 1,000 high school maths students in Turkey (Bastani and colleagues, published in PNAS in 2025) shows the risk clearly. Students who practised with a standard GPT-4 chat solved far more practice problems correctly, about 48 percent more than students without AI. But on the exam without AI, they did about 17 percent worse than the students who had never used it. Many had simply asked for the answers.",
        "A second group used a version built to act like a tutor: it gave hints instead of solutions. Those students did even better during practice, and on the exam they did about as well as the students without AI. The tool was the same technology. What mattered was whether it did the thinking for them.",
      ],
    },
    {
      h2: "Good ways to use AI for studying",
      absaetze: ["Use prompts that make you work. A few that work well:"],
      liste: [
        "**Explain it differently:** “Explain photosynthesis to me as if I were 12, then ask me two questions to check I understood.”",
        "**Quiz me:** “Here are my notes on the French Revolution. Ask me ten questions one at a time and tell me after each answer what I missed.”",
        "**Hints, not answers:** “I'm stuck on this equation. Don't solve it. Give me only the next step as a hint.”",
        "**Check my work:** “Here is my solution. Tell me where the first mistake is, but don't correct it for me.”",
        "**Feedback on writing:** “Here is my essay. Point out the three weakest arguments and explain why, without rewriting them.”",
      ],
    },
    {
      h2: "What to avoid",
      absaetze: [
        "Avoid anything where the AI produces what you are supposed to produce: full homework answers, essays, translations, lab reports. You might get a good mark on the homework, but you skip exactly the practice the exam will test. If your teacher has not allowed it, handing in AI work as your own is also cheating, and many schools treat it as such.",
        "Watch out for the shortcut of reading an AI explanation and feeling that you understand. That is the same trap as rereading your notes. After an explanation, close the chat and try the problem yourself.",
      ],
    },
    {
      h2: "AI makes mistakes: always check",
      absaetze: [
        "Chatbots can give wrong answers that sound completely sure of themselves. They make calculation errors, invent sources and quotes, and may not know what your teacher actually covered. Check important facts against your notes, your textbook or another reliable source, especially dates, formulas, definitions and anything you plan to write in an exam.",
        "A good habit: ask the AI where its answer could be wrong, or ask it to solve the problem a second way. If the two do not match, find out which is right.",
      ],
    },
    {
      h2: "Know your school's rules",
      absaetze: [
        "Schools and teachers handle AI very differently. Some encourage it for practice, some forbid it for certain tasks, and most exams do not allow it at all. If you are not sure, ask. Being open about how you used AI is always safer than hoping nobody notices.",
      ],
    },
    {
      h2: "A simple routine",
      absaetze: [],
      liste: [
        "Try the topic or task on your own first.",
        "Where you get stuck, ask the AI for an explanation or a hint, not the answer.",
        "Close the chat and do the task again without help.",
        "Ask the AI to quiz you on the topic, and check its answers against your notes.",
        "A day later, test yourself again without AI.",
      ],
      nummeriert: true,
    },
  ],
  fragen: [
    {
      f: "Is using ChatGPT to study cheating?",
      a: "Using it to explain things, quiz you or give feedback is not cheating. Handing in work the AI wrote as your own usually is, unless your teacher allowed it. Check your school's rules.",
    },
    {
      f: "Can AI help me learn faster?",
      a: "Yes, if you use it for explanations, practice questions and hints. If it does the work for you, research suggests you may learn less than without it.",
    },
    {
      f: "How do I stop AI from just giving me the answer?",
      a: "Say so in your prompt: “Don't solve it, give me only a hint” or “Ask me questions instead of explaining.” Remind it if it slips.",
    },
    {
      f: "Can I trust what AI tells me?",
      a: "Not blindly. AI can be wrong while sounding sure. Check key facts against your notes, your textbook or a reliable source.",
    },
  ],
  verwandt: ["active-recall", "notes-to-flashcards", "study-for-a-test-in-a-week"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app is in German for now. Its AI tutor knows the material you uploaded and gives hints until you get to the answer yourself, instead of handing you finished solutions.",
  inPrepped: [
    {
      nachAbschnitt: 1,
      titel: "A tutor that does not just give you the answer",
      text: "The AI tutor in Prepped gives hints and asks questions instead of writing out solutions. It knows the material you uploaded and can quiz you on it. The app is in German for now.",
      bild: "/bilder/ratgeber/tutor-start.webp",
      bildHoehe: 909,
      alt: "The “Ask the tutor” box in Prepped (German interface) with suggestions such as practice questions, oral quiz and explaining integration simply",
      knopf: { text: "Sign up free (in German)", href: "/registrieren" },
    },
  ],
  aktualisiert: "2026-12-11",
  quellen: [
    {
      titel: "Bastani et al. (2025): Generative AI without guardrails can harm learning: Evidence from high school mathematics. PNAS",
      url: "https://doi.org/10.1073/pnas.2422633122",
    },
    {
      titel: "Knowledge at Wharton: Without guardrails, generative AI can harm education",
      url: "https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education/",
    },
  ],
} satisfies RatgeberArtikel;
