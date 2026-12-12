/**
 * Anleitungen der Hilfe (lib/hilfe.ts) für Lehrkräfte und den Admin auf Englisch (Etappe 3). Schlüssel = id der
 * Anleitung; fehlt eine, zeigt die Seite die deutsche Fassung. Dazu die Themen-Karten (lib/hilfe-themen.ts) für
 * Lehrkräfte und Admin. Zusammengeführt in ./anleitungen-en.ts.
 */
import type { HilfeArtikel } from "@/lib/hilfe";

type Uebersetzung = Pick<HilfeArtikel, "titel" | "kurz" | "schritte" | "stichworte"> & { linkText?: string };

export const ANLEITUNGEN_LEHRKRAFT_EN: Record<string, Uebersetzung> = {
  /* ------------------------------ Lehrkräfte ------------------------------ */
  "kurs-anlegen": {
    titel: "Create a course and invite students",
    kurz: "A course connects a subject, class(es) and you.",
    schritte: [
      "“Teaching” → “My courses” → “Create a course”: choose the subject and class.",
      "In the course under “Students & invite”: show the code or send the invite link, or create accounts yourself.",
      "Students who use the code end up in the class automatically.",
    ],
    linkText: "Create a course",
    stichworte: "course class invite code students add",
  },
  lernseite: {
    titel: "Build a study page, yourself or with AI",
    kurz: "In the builder you build study pages from blocks.",
    schritte: [
      "“Builder” → create or open a topic.",
      "“Have a page built”: upload material (PDF, photos, Word), choose a type, and the AI builds a draft.",
      "Or do it yourself: add blocks such as text, key-point box, quiz, gap fill, calculations with random numbers.",
      "Large PDFs (e.g. a scanned book) are prepared once by the AI after uploading (“📚 Prepared for the AI”). Only then does it read everything when building pages.",
      "Up to 100 files at once: if together they're too much for one AI request, the AI transcribes the rest first. That takes a bit longer the first time.",
      "Students only see the page once “published” is ticked.",
    ],
    linkText: "Go to material",
    stichworte: "builder page ai build material blocks",
  },
  videos: {
    titel: "Videos: transcript and video timestamps",
    kurz: "Uploaded videos are transcribed automatically. The AI builds pages from them and points to timestamps (“from 12:34”).",
    schritte: [
      "Upload the video in the topic under “Material” (MP4, MOV, WebM). The list shows “Creating transcript …”, then “📝 Transcript ready”.",
      "“View transcript”: correct mistakes and save. “Transcribe again” creates it again (which costs a little again).",
      "YouTube/Vimeo links aren't transcribed automatically. Use “Paste transcript” there (e.g. from “Show transcript” on YouTube).",
      "Tick the video when building a page with AI: the AI uses the transcript and adds video timestamps. One click plays the video from exactly there.",
      "The tutor knows videos that appear on published pages and points to them (“In the video … from 08:15”).",
      "For this, the audio track goes to ElevenLabs (see the privacy policy). The admin can switch it off under Material & videos.",
    ],
    linkText: "Go to material",
    stichworte: "video mp4 transcript transcription subtitles timestamp youtube elevenlabs",
  },
  mediathek: {
    titel: "Media library: all material in one place",
    kurz: "Search and filter all documents, videos and links, reuse them in other topics and see what takes up how much space.",
    schritte: [
      "“Media library” lists everything you've uploaded, with search, filters by type and subject, and “Largest first”.",
      "With ⧉ you reuse material in another topic. The file isn't copied, so it takes up no extra space.",
      "Videos and photos are made smaller in the background after uploading (“🗜 reduced from … to …”): videos as MP4 in 720p, photos rotated correctly and without location data.",
      "If you upload a file that's already there, it's reused, including any finished transcript.",
      "“Duplicate files” shows identical files that are still stored more than once. “Merge” frees up space; titles, topics and pages stay.",
      "A file is only deleted once no entry uses it any more.",
    ],
    linkText: "Go to the media library",
    stichworte: "media library material space storage compress duplicate search reuse",
  },
  "mitschrift-unterricht": {
    titel: "Class notes as the main source",
    kurz: "Mark your board pictures or exercise book pages as class notes, and the AI sticks mainly to them when building pages.",
    schritte: [
      "In the material, tick “✍️ Notes from class” for the file and enter the date of the lesson.",
      "When building pages with AI: spelling, working and focus from the notes take priority over the book; parts taken from them are marked (“as in the notes from 12.11.”).",
      "The AI lists unreadable parts in the note about the page.",
      "The tutor gets the notes too, so its answers match your lessons.",
    ],
    linkText: "Go to material",
    stichworte: "notes board handwriting class priority book",
  },
  "gleich-dazu": {
    titel: "Build flashcards, exercises and an audio version at the same time",
    kurz: "When building a page with AI, everything else can be created automatically from the same material.",
    schritte: [
      "“Have a page built” with “Material summary” or your own instructions: tick “Create at the same time” at the bottom.",
      "Flashcards and exercises become their own pages, the audio version reads the new page aloud, and the podcast discusses the whole topic.",
      "Everything stays a draft: you can listen to the audio version in the page editor; students only after publishing.",
      "Audio versions and podcasts are only available if the admin has set up the voice (ElevenLabs).",
    ],
    linkText: "Go to material",
    stichworte: "flashcards exercises audio version podcast automatic elevenlabs read aloud",
  },
  "matura-lehrkraft": {
    titel: "Add Matura tasks",
    kurz: "Make real Matura tasks interactive or have new ones built in Matura format.",
    schritte: [
      "Download official tasks and solutions as PDF from matura.gv.at and upload them as material in the topic.",
      "“Have a page built” → template “Use official Matura tasks”: the AI turns them into interactive tasks with the official solution.",
      "Or “Matura training (new tasks)”: new tasks in Matura format for your material.",
      "For languages and German: reading texts from newspapers etc. have their own rights. The source stays included; only use them in your own lessons.",
    ],
    linkText: "Go to material",
    stichworte: "matura srdp official tasks pdf central matura",
  },
  "neue-bausteine": {
    titel: "Writing tasks, functions, hints",
    kurz: "New blocks in the page editor.",
    schritte: [
      "“Writing task (AI correction)”: task, language, word count and criteria (Matura standard by default). You'll find your students' texts under “Teaching → Texts”.",
      "“Function with sliders”: a term with x and parameters (e.g. a*(x-b)^2+c); set the sliders and the visible range.",
      "For practice and calculation tasks, add up to 3 hints in stages. The AI adds hints automatically when building pages.",
    ],
    linkText: "Go to texts",
    stichworte: "writing task function graph slider hint texts correction",
  },
  zuweisen: {
    titel: "Assign material to a course",
    kurz: "Under “In class”, students see the topics you assign to their course.",
    schritte: ["Open the course → “Material” section.", "Tick the topics you're covering right now.", "Material from other subjects: use “Assign material from other subjects”."],
    stichworte: "assign in class topics course",
  },
  blatt: {
    titel: "Create an exercise sheet",
    kurz: "Type in the exercises, Prepped recognises them, and the class ticks them off.",
    schritte: [
      "Open the course → “Assignments” → “New exercise sheet”.",
      "Type the exercises as in the book: “2.16a-d 2.18 3.1-3.4”.",
      "Set the deadline, the share needed (e.g. 80 %) and what happens after the deadline. Optional: photo/PDF upload.",
      "Optional: “Bonus exercises”, voluntary exercises for a plus or double plus. They don't count towards the percentage.",
      "On the sheet's page you can see who has done what (bonus in gold), questions about exercises and the CSV export.",
    ],
    stichworte: "homework sheet exercises deadline threshold submission csv bonus plus voluntary gold",
  },
  teams: {
    titel: "Exercise sheet as a Teams assignment",
    kurz: "Create the sheet as an assignment in Microsoft Teams with one click.",
    schritte: [
      "Open the exercise sheet → “Create as Teams assignment”.",
      "In Teams, choose the team and “Create assignment”. The title, instructions and link are already filled in.",
      "Or copy the link and add it in Teams under Assignments → Attach → Link.",
    ],
    stichworte: "microsoft teams assignment share",
  },
  "pruefung-eintragen": {
    titel: "Add exams and import dates",
    kurz: "Exams show up for students with a study plan and reminders.",
    schritte: [
      "Open the course → “Exams” → add one and choose the material.",
      "A whole class test schedule as photo/PDF: “Teaching” → “Exams & dates” → have it imported, check it, accept it.",
    ],
    linkText: "Import dates",
    stichworte: "class test exam date schedule import",
  },
  mitteilung: {
    titel: "Announcement to the course",
    kurz: "A short message to everyone in the course, also by email if you like.",
    schritte: ["Open the course → “Announcements” → write the text.", "It stays in the students' inbox and on the subject page for 3 weeks."],
    stichworte: "message announcement email",
  },
  rueckmeldungen: {
    titel: "Questions, requests and notes",
    kurz: "What your students send you shows up in your inbox.",
    schritte: [
      "“Inbox” shows what's new: questions, requests and submissions. You'll also find submissions under “Builder” → “To approve”.",
      "Answer questions or mark them as resolved, accept notes.",
    ],
    linkText: "Go to inbox",
    stichworte: "questions requests submissions notes",
  },
  beispielkurs: {
    titel: "Sample course to try things out",
    kurz: "A practice course with made-up students, assignments and questions. Try things out safely.",
    schritte: [
      "“Teaching” → “My courses” → “Create sample course”.",
      "Look at everything and try it out. Real students don't see any of it.",
      "Afterwards, “Delete sample course” removes it again.",
    ],
    linkText: "Go to my courses",
    stichworte: "try demo test practice course",
  },
  vorschau: {
    titel: "The course from the students' view",
    kurz: "How your class sees the course: material, assignments, exams, announcements.",
    schritte: ["Open the course → “How the class sees it”.", "View only. Links lead to the same study pages the students see."],
    stichworte: "preview student view",
  },

  /* ------------------------------ Admin ------------------------------ */
  "material-videos": {
    titel: "Videos: set size and transcription",
    kurz: "Admin → Media → Settings: largest video (default 500 MB) and largest other file (default 30 MB), transcription on/off, language.",
    schritte: [
      "The video limit applies straight away. If nginx runs in front of Prepped, the page shows whether nginx goes along with it. If not, it shows the command for the server.",
      "Transcription needs the ElevenLabs key (Admin → AI → Podcasts). Costs count towards the teacher's AI budget and are listed under Admin → AI.",
      "PDFs over 20 MB or 100 pages are prepared once in parts by the AI when uploading. Then it reads the whole document when building pages.",
    ],
    linkText: "Go to media settings",
    stichworte: "video pdf file limit mb nginx upload transcription elevenlabs language large book",
  },
  "admin-ki": {
    titel: "Set up AI",
    kurz: "API key, models, budgets and podcasts, all in the admin area.",
    schritte: [
      "Admin → AI: enter the Anthropic API key.",
      "Monthly budget per teacher and per student, questions per day.",
      "Podcasts: ElevenLabs key, load voices, choose the “Eleven v4” model and expression, “▶ Play sample”, switch on.",
      "Web search in the tutor: switch on or off and optionally allow only certain sites (e.g. de.wikipedia.org).",
      "Voice input in the tutor (🎙, “Oral quiz” with voice): switch on or off. Needs the ElevenLabs key; costs as for transcription.",
    ],
    linkText: "Admin → AI",
    stichworte: "api key anthropic budget elevenlabs podcast voice expression sample",
  },
  "admin-monatsbericht": {
    titel: "Monthly report",
    kurz: "An email on the first of the month with last month's figures.",
    schritte: [
      "Active people, new accounts and courses, AI costs by purpose, errors in the log and whether backups are running.",
      "Admin → Email → Monthly report: switch it on or off, or “Send last month now”.",
      "It goes to the address under “Notifications to you”.",
    ],
    linkText: "Admin → Email",
    stichworte: "report month costs backup statistics email",
  },
  "admin-impressum": {
    titel: "Imprint and privacy",
    kurz: "Who runs Prepped, and the required details.",
    schritte: ["Admin → System → Imprint & privacy.", "Choose the type of operator (private person, association, company, school) and fill in the fields."],
    linkText: "Admin → Imprint",
    stichworte: "imprint privacy legal",
  },
  "admin-personen": {
    titel: "People, classes and codes",
    kurz: "Manage accounts, create classes, create access codes.",
    schritte: [
      "Admin → People: search, change roles, unlock more tutor questions.",
      "Admin → People → Invites & codes: codes for classes or teachers.",
      "“View as user” shows Prepped the way that person sees it (view only).",
    ],
    linkText: "Admin → People",
    stichworte: "users people role code invite classes",
  },
  "admin-schalter": {
    titel: "Feature switches & testers",
    kurz: "Show new features to testers first, then to one school, then to everyone.",
    schritte: [
      "Admin → People → Testers & switches: for each feature choose who sees it: Off, Testers only, One school (search for the school, then save) or Everyone.",
      "Below that, the tester group: search for a person and “+ Tester”, or use the “🧪 Tester” button under All people.",
      "Testers see a “Beta” badge next to their name at the top. Every change is logged.",
    ],
    linkText: "Admin → Testers & switches",
    stichworte: "feature switch tester beta unlock function stage",
  },
  "admin-feedback": {
    titel: "Feedback",
    kurz: "What comes in through the “Feedback” button, with page, device and image.",
    schritte: [
      "Admin → Inbox → Feedback: newest first, filter by status (New, In progress, Done) and feature.",
      "Change the status or “Reply”: the person gets the reply by email (if they have a real address) and in their inbox; the feedback is then done.",
      "You set who sees the button with the “Feedback button” switch under Testers & switches.",
    ],
    linkText: "Admin → Feedback",
    stichworte: "feedback screenshot inbox",
  },
  "admin-meldungen": {
    titel: "Reports (report a mistake)",
    kurz: "What comes in through “Report a mistake” on study pages, and what the pre-check flags for student uploads.",
    schritte: [
      "Admin → Inbox → Reports: newest first, filter by status (New, Hidden, Done, Rejected).",
      "“Hide” makes the page invisible with one click (without a page: the whole topic). To correct it: “Edit in builder”.",
      "“Done” or “Reject”, each with a reason if you like. The person who reported it sees the decision in their inbox, and by email too if there's a reason.",
      "You set who sees the button with the “Report a mistake” switch under Testers & switches.",
    ],
    linkText: "Admin → Reports",
    stichworte: "report mistake ai wrong inappropriate copyright hide dsa",
  },
  "admin-einladungslinks": {
    titel: "Invite links, ambassadors and Group Pass",
    kurz: "Who invited how many people with their personal link, ambassadors per school and the threshold for the Group Pass.",
    schritte: [
      "Admin → People → Invite links: the 50 people with the most invites, and the total.",
      "Ambassadors: at the school (Admin → Schools or “Manage school”), choose a person and “Make ambassador”.",
      "Group Pass: Admin → Plans → “Group Pass from … members” (default 10). What the pass includes is set in the “Group Pass” plan.",
      "You set who sees all this with the “Invite links and Group Pass” switch under Testers & switches.",
    ],
    linkText: "Admin → Invite links",
    stichworte: "invite link invite ambassador group pass threshold promotion",
  },
};

/** Themen-Karten (lib/hilfe-themen.ts) für Lehrkräfte und Admin; „weitere-…“ = automatisch gebildetes Thema „Weitere“ */
export const THEMEN_LEHRKRAFT_EN: Record<string, { titel: string; unter: string }> = {
  kurse: { titel: "Courses", unter: "Create, invite, assign" },
  "stoff-bauen": { titel: "Build material", unter: "Builder with AI" },
  material: { titel: "Material & videos", unter: "Media library, transcript" },
  "abgaben-l": { titel: "Assignments & exams", unter: "80 % rule, dates" },
  klasse: { titel: "With the class", unter: "Announcements, questions" },
  verwaltung: { titel: "Administration", unter: "AI, people, switches" },
  "weitere-lehrkraft": { titel: "More", unter: "Anything else that helps" },
  "weitere-admin": { titel: "More", unter: "Anything else that helps" },
};
