import type { RatgeberArtikel } from "../typ";

export default {
  slug: "exam-anxiety",
  art: "ratgeber",
  thema: "schularbeit",
  titel: "Exam anxiety: what helps before and during a test",
  h1: "Exam anxiety: what actually helps, and when to get support",
  beschreibung:
    "Racing heart, mind going blank, no sleep? Practical ways to handle exam anxiety before and during a test, and where to get help if it is too much.",
  kurz:
    "Some nerves before an exam are normal and can even help you focus. What helps most: prepare early with practice tests, learn nothing new the night before, sleep, and start the exam with an easy question. Writing your worries down for ten minutes before a test can also help. If anxiety stops you from sleeping, eating or going to school, talk to someone you trust.",
  gegenstueck: "pruefungsangst",
  abschnitte: [
    {
      h2: "Is it normal to be nervous before an exam?",
      absaetze: [
        "Yes. Almost everyone feels tense before an important test. Your body gets ready for a challenge: your heart beats faster and you feel more alert. In moderate amounts, that energy helps. It becomes a problem when the fear is so strong that you cannot sleep, feel sick, avoid studying altogether or go blank in the exam even though you prepared.",
      ],
    },
    {
      h2: "In the days before: prepare in a way that builds confidence",
      absaetze: [
        "The best thing against exam nerves is the feeling that you are ready. That feeling does not come from rereading your notes for hours. It comes from practising under conditions that are close to the real exam.",
      ],
      liste: [
        "**Start early.** A week or more before, in short sessions. Starting the night before gives you every reason to panic.",
        "**Take practice tests.** With a timer and without notes. Once you have done it a few times, the exam situation is no longer new.",
        "**Write down exactly what worries you.** “I can't do the word problems” is something you can work on. “I'm bad at maths” is not.",
        "**Move.** A walk, a run or any kind of sport reduces tension quickly.",
        "**Keep your phone away while studying.** Constant notifications make you restless and everything takes longer.",
      ],
    },
    {
      h2: "The night before and the morning of the exam",
      absaetze: [
        "In the evening, do not start anything new. Look over your notes briefly, pack your bag and then do something that takes your mind off it. If you cannot fall asleep, get up for a moment, read something light and try again. Lying in bed worrying makes it worse.",
        "In the morning, eat something, even if it is only a banana, and leave in good time. Avoid going through the material with classmates right before the exam. Hearing “Did you learn that?” about something you skipped only shakes your confidence.",
      ],
    },
    {
      h2: "Write your worries down",
      absaetze: [
        "In a study published in Science, Ramirez and Beilock (2011) asked students to spend ten minutes before an exam writing openly about their feelings and worries about it. Anxious students who did this performed better than anxious students who did not. The idea is that worries take up working memory, the mental space you need to solve problems, and writing them down frees some of it.",
        "It costs nothing to try. Before your next test, take a sheet of paper and write for a few minutes about what you are worried about. Then put it away. Some studies also suggest that it helps to see a racing heart as your body getting ready, rather than as a sign that something is wrong.",
      ],
    },
    {
      h2: "If your mind goes blank during the exam",
      absaetze: ["A blank usually passes after a minute or two if you do not let it turn into panic."],
      liste: [
        "Put your pen down, feet flat on the floor, breathe out slowly. Make each breath out longer than the breath in, a few times.",
        "Read through all the questions and start with the easiest one. A first small success often breaks the block.",
        "Write down anything you remember about the topic, even keywords or a formula. The rest often follows.",
        "Stuck on one question? Mark it, move on and come back later.",
        "If nothing works, tell the teacher or invigilator. A glass of water or a moment to breathe is often possible.",
      ],
      nummeriert: true,
    },
    {
      h2: "When to get help",
      absaetze: [
        "Get support if the anxiety is not only there before exams but most of the time, if school keeps you from sleeping, gives you stomach aches or headaches, if you avoid school, or if everything feels like too much. This is not a sign of weakness, and you do not have to deal with it alone.",
        "Talk to someone you trust: a parent, a teacher, your school counsellor or your doctor. Many schools have a counsellor or school psychologist exactly for this.",
        "Free and confidential helplines for young people include **Rat auf Draht** in Austria (call 147), **Childline** in the UK (call 0800 1111) and the **988 Suicide & Crisis Lifeline** in the US (call or text 988). If you are in danger right now, call your local emergency number.",
      ],
    },
  ],
  fragen: [
    {
      f: "How do I calm down right before an exam?",
      a: "Breathe out slowly a few times, longer out than in. Avoid last-minute cramming with classmates. In the exam, read all the questions first and begin with one you can do.",
    },
    {
      f: "Does writing about exam worries really help?",
      a: "In a study by Ramirez and Beilock (2011), anxious students who wrote about their worries for ten minutes before an exam scored higher than anxious students who did not. It is quick and free to try.",
    },
    {
      f: "Why do I go blank in exams even when I studied?",
      a: "Strong stress uses up the working memory you need to think. Practising under exam conditions makes the situation familiar, and a fixed routine at the start of the exam gives your mind something to hold on to.",
    },
    {
      f: "When is exam anxiety more than normal nerves?",
      a: "When it lasts beyond exams, affects your sleep, eating or health, or makes you avoid school. Then talk to someone you trust, your school counsellor or a doctor.",
    },
  ],
  verwandt: ["study-for-a-test-in-a-week", "active-recall", "spaced-repetition"],
  prepped:
    "Prepped is a study app built for schools in Austria, and the app works in English too. Its practice tests with a time limit help you get used to the exam situation before the real thing.",
  aktualisiert: "2026-12-11",
  quellen: [
    {
      titel: "Ramirez & Beilock (2011): Writing about testing worries boosts exam performance in the classroom. Science",
      url: "https://pubmed.ncbi.nlm.nih.gov/21233387/",
    },
    { titel: "Wikipedia: Test anxiety", url: "https://en.wikipedia.org/wiki/Test_anxiety" },
    { titel: "Rat auf Draht (Austria): 147", url: "https://www.rataufdraht.at/" },
    { titel: "Childline (UK): 0800 1111", url: "https://www.childline.org.uk/" },
    { titel: "988 Suicide & Crisis Lifeline (US)", url: "https://988lifeline.org/" },
  ],
} satisfies RatgeberArtikel;
