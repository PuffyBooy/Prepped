import Link from "next/link";
import { titelFuer } from "@/components/oeffentlich/RechtsRahmen";
import type { Betreiber } from "@/lib/rechtliches";
import { link } from "@/lib/sprache";
import { gruppeFuer } from "./gruppe";
import { IDS, TEXTE } from "./texte";

const Gruppe = gruppeFuer(TEXTE.en.spalten);
const Titel = titelFuer(IDS, TEXTE.en.inhalt);
const l = (pfad: string) => link("en", pfad);
const PLATZHALTER_EN = "[missing: please add in the admin area]";

/**
 * Englische Übersetzung der Datenschutzerklärung (page.tsx). Nur zur Information – verbindlich ist die deutsche Fassung.
 * Gleiche Abschnitte, gleiche Reihenfolge, gleiche Schalter wie auf Deutsch: Ändert sich der deutsche Text, hier
 * mitziehen. Angaben aus dem Admin-Bereich (Name, Beschreibung, Hosting …) erscheinen so, wie sie eingetragen sind.
 */
export default function Englisch({
  b,
  kiUsa,
  mailHost,
  chatTage,
  podcastsAn,
  transkriptAn,
  spracheAn,
  schule,
  stripeVerkaeufer,
}: {
  b: Betreiber;
  /** aus kiAnbieterLesen() (lib/rechtliches.ts) */
  kiUsa: boolean;
  /** Mailserver, wenn der E-Mail-Versand eingerichtet ist, sonst null */
  mailHost: string | null;
  chatTage: number;
  podcastsAn: boolean;
  transkriptAn: boolean;
  spracheAn: boolean;
  schule: boolean;
  /** Bezahlen für Plus: Stripe verkauft selbst (Managed Payments, STRIPE_MANAGED_PAYMENTS) */
  stripeVerkaeufer: boolean;
}) {
  // Übersetzung von kiAnbieterLesen().name (lib/rechtliches.ts) – bei Änderungen dort hier mitziehen
  const kiName = kiUsa ? "Anthropic PBC, San Francisco, USA (AI model “Claude”)" : "Anthropic (Claude) via a cloud provider with processing in the EU";
  const fehlt = PLATZHALTER_EN;
  // School installation: the school's legal basis; otherwise contract of use, in lessons on behalf of the school (section „schule“)
  const nutzung = schule ? "Art. 6(1)(e) GDPR in conjunction with school law (the school’s legal basis)" : "Art. 6(1)(b) GDPR (use of Prepped)";
  const unterricht = schule
    ? nutzung
    : "Art. 6(1)(b) GDPR; if your school uses Prepped in lessons, we process on behalf of the school (see “If you use Prepped through your school”)";
  const interesse = "Art. 6(1)(f) GDPR (legitimate interest: security, operation)";
  const einwilligung = "Art. 6(1)(a) GDPR (consent)";
  // First mention: the German abbreviation once in brackets
  const nutzungErst = nutzung.replace("GDPR", "GDPR (General Data Protection Regulation, German: DSGVO)");

  return (
    <>
      <section className="o-kurz-box" id="kurz">
        <h2>In short</h2>
        <ul>
          <li>We only store what Prepped needs for learning. No advertising, no selling of data.</li>
          <li>
            Only if you allow <b>“Statistics”</b> in the cookie banner do we measure how Prepped is used (with PostHog, servers in the EU, without
            your IP address, without names). If you are under 14 or your account is linked to a school (teacher, member of a school, in a class or course), this is always off in your account. You can withdraw your consent at any time
            via “Cookies” at the bottom of every page.
          </li>
          <li>
            Your exercises, results, your mistake log (Fehlerheft), your grades in the grade calculator and your tutor conversations are seen{" "}
            <b>only by you</b>, not even by teachers. In groups, the other members see what you share there and, only if you switch it on, what
            you are currently learning.
          </li>
          <li>
            Learning pages you build just for yourself via “+ Upload” (“+ Hochladen”) are seen by you, the teachers of your courses in that subject
            and the admin. Nobody checks them beforehand – use them at your own risk.
          </li>
          <li>
            If you ask the <b>AI tutor</b> or use another AI feature, what you enter goes to {kiName}
            {kiUsa ? ", and we ask for your consent before this happens" : ""}. Your name is never sent along; please do not write any personal data
            into it yourself either.
          </li>
          <li>
            If you are under 14, the AI features need your parents’ consent. You can use everything else straight away. The AI tutor is called
            “Mia” and is always labelled as AI.
          </li>
          <li>
            If your school uses Prepped in lessons, the school is responsible for that data and we work on its behalf (see “If you use Prepped
            through your school”).
          </li>
          <li>Tutor conversations are deleted automatically after {chatTage} days without a new message. You can delete them yourself at any time.</li>
          <li>
            If you don’t log in for 24 months, we send you an email; if you then don’t log in for 30 days, we delete your account (see “Account
            and login”).
          </li>
          <li>
            Under <Link href="/konto/daten">My account → Data &amp; privacy</Link> (“Mein Konto → Daten &amp; Privatsphäre”) you can download all
            your data and delete your account.
          </li>
        </ul>
      </section>

      <section className="stapel" id="verantwortlich">
        <Titel id="verantwortlich" />
        <p>
          <b>{b.name ?? fehlt}</b>
          {b.beschreibung ? ` (${b.beschreibung})` : ""}
          <br />
          {b.adresse ?? fehlt}
          <br />
          Email: <span className="mono">{b.email ?? fehlt}</span>
          {b.telefon && (
            <>
              <br />
              Phone: {b.telefon}
            </>
          )}
        </p>
        {b.dsb ? (
          <p>
            <b>Data protection officer:</b> {b.dsb}
          </p>
        ) : (
          <p className="leise klein">No data protection officer has been appointed. For any questions about data protection, write to the address above.</p>
        )}
      </section>

      <section className="stapel" id="schule">
        <Titel id="schule" />
        <p>
          <b>In lessons:</b> If a school uses Prepped in lessons – for example with classes and courses, worksheets and submissions, teacher
          announcements or accounts a teacher creates for their class –, <b>the school</b> or its school authority (Schulerhalter) is the
          controller for this data. The school’s legal basis is Art. 6(1)(e) GDPR in conjunction with school law (performing its statutory tasks).
          We then process this data only <b>on behalf of and on the instructions of the school</b> (Art. 28 GDPR). For this, we conclude a{" "}
          <b>data processing agreement</b> with the school; schools can request it at <span className="mono">{b.email ?? fehlt}</span>. The
          services under “Recipients and processors” are then sub-processors.
        </p>
        <p>
          For your rights (access, erasure …) regarding this data, the school is the first point of contact. You can also contact us, though – we
          forward your request to the school and help it answer.
        </p>
        <p>
          <b>Privately:</b> If you use Prepped for yourself – your own account, your own study groups, tutor, exercises –, we (see above) are the
          controller. The legal basis is then the contract of use (Art. 6(1)(b) GDPR), for AI features and statistics your consent (point (a)),
          for security and operation our legitimate interest (point (f)).
        </p>
      </section>

      <section className="stapel" id="daten">
        <Titel id="daten" />
        <p>
          Depending on what you do in Prepped, we process the following data. We release some features step by step; the information applies as
          soon as a feature is visible to you.
        </p>

        <Gruppe
          id="daten-konto"
          titel="Account and login"
          zeilen={[
            {
              daten:
                "Username, first and last name (if given), email address and whether it is confirmed, password (only as an Argon2 hash), role, permanent user number and short ID (e.g. P-4K7Q2M), time of registration and of the last login; which introductions, page tips and news you have already seen; your settings (e.g. colour of your profile picture, page builder simple/pro)",
              zweck: "logging in, using Prepped, teachers at your school and your groups can find you",
              grundlage: nutzungErst,
              dauer: (
                <>
                  until you delete the account or it is deleted. <b>Inactive accounts:</b> if you have not logged in for 24 months, you get an email;
                  if you then do not log in, we delete your account with all its data no earlier than 30 days after that email (as if you deleted it
                  yourself). Logging in once is enough to keep it. Exceptions: accounts with a running paid subscription, blocked accounts and
                  accounts <b>without an email address</b> (e.g. created by a teacher without an email) – without an address we cannot warn you, so we
                  do not delete them automatically; you, your teacher, your school or the admin can do that
                </>
              ),
            },
            {
              daten: "Warning about inactivity: when the email was queued and sent",
              zweck: "only delete if the warning was really sent, and do not email several times",
              grundlage: interesse,
              dauer: "until you log in again or the account is deleted",
            },
            {
              daten: "Previous usernames, if you change yours",
              zweck: "redirect old links to you, so that nobody takes over your old name straight away",
              grundlage: interesse,
              dauer: "90 days after the change",
            },
            {
              daten: "Login session: session cookie, IP address and browser identifier of the session (also for the list “Your devices”)",
              zweck: "staying logged in, detecting misuse, being able to log out other devices",
              grundlage: interesse,
              dauer: "until you log out; expires after 14 days without a visit, at the latest 60 days after logging in (admin: 7 days)",
            },
            {
              daten: "Login codes and links by email (code only as a hash), validity",
              zweck: "logging in without a password, confirming your email, resetting your password",
              grundlage: nutzung,
              dauer: "login code 10 minutes, password link 1 hour, confirmation link 24 hours, access link 7 days, then deleted",
            },
            {
              daten:
                "If you switch them on: two-factor key and backup codes (encrypted), passkeys (public key, name, device type, manufacturer ID of the authenticator; your fingerprint or face never leaves your device)",
              zweck: "logging in more securely",
              grundlage: nutzung,
              dauer: "until you switch them off or remove them, or delete your account",
            },
            {
              daten: "Failed login attempts (username, time) and a counter per IP address",
              zweck: "protection against password guessing",
              grundlage: interesse,
              dauer: "until the next successful login, at most 24 hours",
            },
            {
              daten:
                "Log of important events (e.g. login, change of password or role, invitations, changes by school admins) with time, username and shortened IP address",
              zweck: "security, troubleshooting, tracing who changed what",
              grundlage: interesse,
              dauer: "1 year",
            },
            {
              daten:
                "Emails that Prepped sends you (recipient, subject, content, time, whether delivered) and which reminders and notices you have unsubscribed from",
              zweck: "confirmation, login codes, invitations, reminders about exams and submissions, notices about your plan (can be unsubscribed under “My account”)",
              grundlage: nutzung,
              dauer: "emails 30 days, reminder sending 60 days, unsubscriptions until you change them",
            },
            {
              daten: "Invitations: email address of the invited person (if sent by email), role, class, validity",
              zweck: "sending the invitation link, seeing whether it was used",
              grundlage: nutzung,
              dauer: "until 30 days after the invitation expires",
            },
          ]}
        />

        <Gruppe
          id="daten-schulen"
          titel="Schools, classes and groups"
          zeilen={[
            {
              daten:
                "Your school (if you choose one), your role there (student, teacher, school admin), how your membership was confirmed (school email address, code, teacher or admin) and since when",
              zweck: "showing the right school, school admins can manage their members",
              grundlage: unterricht,
              dauer: "until you leave the school, it is deleted or you delete your account",
            },
            {
              daten:
                "Classes, courses and study groups: where you are a member, who manages the group, requests “Do you want to join my group?” (by username) and requests from a teacher to add you to their class. Teachers only find students at their own school and only add an existing account if you agree",
              zweck: "showing the right material, assignments, exams and group content",
              grundlage: unterricht,
              dauer: "until you leave the group, it is deleted or you delete your account; answered requests 30 days",
            },
            {
              daten: "Passing a group on to the next year group: link (only as a hash), who created it and who redeemed it",
              zweck: "copying a group’s topics (without members and files)",
              grundlage: nutzung,
              dauer: "valid for 60 days, then kept for 30 more days, then deleted",
            },
          ]}
        />

        <Gruppe
          id="daten-lernen"
          titel="Learning and practising"
          zeilen={[
            {
              daten: "Page views (which learning page was opened when)",
              zweck: "“Continue learning” on the home page; seeing which content is used",
              grundlage: interesse,
              dauer: "linked to you for 30 days, after that only without",
            },
            {
              daten:
                "Your own exercise sets, results in exam mode, in mock class tests (Probeschularbeiten) and in the mock Matura (Matura subject, tasks, your answers, points, grade, duration, saved progress until you hand it in), mistake log (tasks answered wrongly with your answer, type of mistake, how many hints you needed) and, for mistake training, when a mistake is due again (level, next date, how often right in a row, when last practised)",
              zweck: "practising, repeating mistakes in a targeted way and at the right intervals, “Your typical mistakes”",
              grundlage: nutzung,
              dauer: "until you delete them or your account",
            },
            {
              daten:
                "“Explain it back to me” (“Erklär's mir zurück”): topic and subject, your explanation in your own words (and your answer to the follow-up question), the AI’s feedback (what you got right, gaps, mistakes) and how much of the material you covered (0–100%)",
              zweck: "feedback on your explanation, showing your earlier attempts, your progress on the knowledge map",
              grundlage: nutzung + "; AI only with consent (point (a))",
              dauer: "your explanation and the feedback 6 months, then they are deleted. Only the percentage and the date remain, until you delete your account",
            },
            {
              daten: "“Solve step by step” (“Schritt für Schritt lösen”): the task and your working steps",
              zweck: "the AI checks each step or gives you a hint",
              grundlage: einwilligung,
              dauer: "not stored: the task and your working only stay on the open page in your browser. Only the question is counted for the daily limit (see “AI features”)",
            },
            {
              daten: "Knowledge map: your progress per topic (new, viewed, practised, mastered) and which topics come next",
              zweck: "showing what you already know and what you still need for a topic",
              grundlage: nutzung,
              dauer: "only calculated from page views, exercises, mistake log and “Explain it back to me”, not stored separately",
            },
            {
              daten: "Vocabulary and verb lists, your learning progress per word (how often right/wrong, when it is due again)",
              zweck: "vocabulary trainer with repetition at the right intervals",
              grundlage: nutzung,
              dauer: "until you delete the list or your account",
            },
            {
              daten: "Grade calculator: your grades per subject, weighting, target grade, grading scale",
              zweck: "working out where you stand and what you still need",
              grundlage: nutzung,
              dauer: "until you delete the entries or your account",
            },
            {
              daten: "Learning days: tasks solved per day, learning time and whether the daily goal was reached; your daily goal and study plans",
              zweck: "daily goal, streak, study plan up to the exam",
              grundlage: nutzung,
              dauer: "learning days 14 months, goal and plans until you delete them or your account",
            },
            {
              daten: "Texts from writing tasks with the AI’s correction (points, mistakes, improved version)",
              zweck: "feedback on your text; your teacher sees texts for their learning pages",
              grundlage: nutzung,
              dauer: "12 months, or until you delete your account",
            },
            {
              daten: "Which view of a learning page you chose (e.g. cheat sheet or chapter)",
              zweck: "showing the page the same way next time",
              grundlage: nutzung,
              dauer: "until you delete your account",
            },
            {
              daten: "Calendar subscription: secret link (if you create one), last retrieval",
              zweck: "exams and deadlines in your calendar",
              grundlage: nutzung,
              dauer: "until you switch off the subscription or delete your account",
            },
          ]}
        />

        <Gruppe
          id="daten-gemeinsam"
          titel="Learning together and invitations"
          zeilen={[
            {
              daten:
                "Profile picture made of ready-made building blocks (no photo) and mini profile: name, classes, school, shared groups; learning days of the last 30 days and streak only if you switch on “Show in my groups what I am learning”",
              zweck: "so that you recognise each other in groups",
              grundlage: nutzung,
              dauer: "until you change it or delete your account",
            },
            {
              daten: "“Who is learning what”: which topic you studied in the last 7 days (at most 3 topics), only if you switch it on",
              zweck: "showing in the group what you are working on",
              grundlage: nutzung + ", can be switched on and off under My account → Data & privacy, off at first",
              dauer: "only calculated from page views and exercises of the last 7 days, not stored separately",
            },
            {
              daten: "Challenges: your points, attempts and when you finished",
              zweck: "leaderboard in the group",
              grundlage: nutzung,
              dauer: "until the challenge, the group or your account is deleted",
            },
            {
              daten:
                "Inviting friends: your personal invitation link, who invited you, whether an invitation counts, check for misuse (same device, disposable address, the same address written differently), your rewards",
              zweck: "counting and rewarding invitations, preventing misuse",
              grundlage: nutzung + "; misuse check point (f)",
              dauer: "until you delete your account",
            },
            {
              daten:
                "Study rooms (“Learn together”, “Gemeinsam lernen”): room code, topic, mode, who started it, who knocked and who is in (others only see your first name), your answers, marks, suggestions and markings in the room, points and level",
              zweck: "learning together in groups of two to four on the same topic; invitations only by code, link or QR code",
              grundlage: nutzung + "; AI only with consent (point (a))",
              dauer:
                "a room is valid for 24 hours; the room and all answers are deleted 24 hours after that. Your “Head to head” result (topic, level, correct answers, points) is kept for at most 30 days to suggest your starting level",
            },
          ]}
        />

        <Gruppe
          id="daten-unterricht"
          titel="Lessons"
          zeilen={[
            {
              daten:
                "Submissions: ticked-off exercises (with time, “late”), questions and comments on them, uploaded photos/PDFs of your work",
              zweck: "overview for you and your teacher of who has done which exercises and where there are questions",
              grundlage: unterricht,
              dauer: "until the worksheet or the class is deleted, you are removed from the class or you delete your account",
            },
            {
              daten: "What you enter yourself: topic requests, questions to the teacher, uploaded notes (with course, status and feedback)",
              zweck: "requesting topics, asking questions, sending notes to the teacher",
              grundlage: unterricht,
              dauer: "until they are dealt with and deleted, or you delete your account",
            },
            {
              daten: "Announcements from teachers to their courses",
              zweck: "notices to the course (also by email if wanted)",
              grundlage: unterricht,
              dauer: "until the teacher deletes them or the course is deleted",
            },
            {
              daten: "Teachers: material (files, videos, links), learning pages, AI jobs for building pages and their costs",
              zweck: "creating learning material, keeping to the monthly AI budget",
              grundlage: unterricht,
              dauer: "material and pages until deleted; AI jobs 30 days, costs 13 months",
            },
            {
              daten: "Teachers: prerequisites between topics on the knowledge map (which topic needs which, set by hand or from an AI suggestion, who created them)",
              zweck: "drawing the knowledge map for everyone",
              grundlage: unterricht,
              dauer: "until they are deleted; if you delete your account, they stay without your name",
            },
          ]}
        />

        <Gruppe
          id="daten-hochladen"
          titel="Uploads, reports and feedback"
          zeilen={[
            {
              daten:
                "Material you upload to a group (photos, PDFs, Word, PowerPoint and GoodNotes files), the conversation with the AI about it, the result of the pre-check and the learning pages built from it",
              zweck:
                "building learning pages for your group from your material. Only the built learning page is shared – the other members do not see your original files (photos, PDFs …). Exception: material a teacher uploads for their own class",
              grundlage: nutzung + "; AI only with consent (point (a))",
              dauer:
                "learning pages and uploaded files until the group deletes them (if you leave or delete your account, they stay in the group without your name); conversation with the AI and pre-check 30 days after building",
            },
            {
              daten:
                "Material you upload just for yourself via “+ Upload” (chosen subject, optionally “What for?” and your own test or exam with a date), the conversation with the AI about it and the learning pages built from it. Who sees them: you, the teachers of your courses in that subject (they get a note in their inbox, with your name) and the admin. Nobody checks the pages beforehand",
              zweck:
                "building learning pages for you straight away from your material; only with your explicit consent can the admin release them for your class or for everyone (then the test you entered also applies to the class); the admin can delete them at any time",
              grundlage: nutzung + "; AI only with consent (point (a))",
              dauer:
                "until you or the admin delete them, at the latest with your account; pages released for your class or for everyone stay (without your name if you delete your account); conversation with the AI 30 days after building",
            },
            {
              daten:
                "Free images from the internet (in the page builder via “Search image” or when the AI builds a learning page): the search term, a copy of the image on our server and its source, title, author and licence as stated at the source. Before an image is added, an AI model checks it for inappropriate content",
              zweck: "adding images to learning pages and naming the author and licence correctly next to the image",
              grundlage: nutzung + "; details about authors: Art. 6(1)(f) GDPR (complying with licence terms)",
              dauer: "until the image or the learning page is deleted",
            },
            {
              daten:
                "Reports via “Report an error” (“Fehler melden”), “Report” on people, messages and groups, or by email: what was reported (page, person, message or group), reason, your description, decision and reasons. Reports are reviewed by the admin",
              zweck: "fixing errors, removing illegal or inappropriate content, stopping bullying and harassment (notice and action mechanism under Art. 16 and 17 Digital Services Act)",
              grundlage: "Art. 6(1)(c) GDPR in conjunction with Art. 16 and 17 DSA, otherwise point (f)",
              dauer: "12 months after the decision; if you delete your account, the report stays without your name",
            },
            {
              daten: "Whom you have blocked",
              zweck: "protecting you from this person",
              grundlage: nutzung,
              dauer: "until you lift the block or one of the two accounts is deleted",
            },
            {
              daten: "Feedback via the feedback button: text, page, device and browser, screen width, a screenshot if you want",
              zweck: "finding errors, improving Prepped, replying to you",
              grundlage: interesse,
              dauer: "12 months, or until you delete your account",
            },
            {
              daten:
                "Short, voluntary questions (e.g. “How was this exercise?”, 👍/👎 under tutor answers, once “Would you recommend Prepped?”): your answer, reasons you tapped, a short text if you want (only from age 14; younger users see no text field), where you were asked (place, page, e.g. which exercise), subject, role, school and time; also when we last asked you where, so that we do not ask too often. Nobody sees anything of the tutor conversation itself. A text also goes to the feedback inbox so that we can reply to you. Can be switched off under My account → Notifications, not passed on to third parties",
              zweck: "improving Prepped (which exercises, explanations and processes do not work well)",
              grundlage: interesse,
              dauer:
                "answers 24 months, the text 12 months; “when last asked” 13 months. If you delete your account, the text is deleted and the answer stays only without any link to you, for statistics",
            },
            {
              daten: "Contact form: name, email address, message",
              zweck: "answering your message",
              grundlage: "Art. 6(1)(b) or (f) GDPR",
              dauer: "12 months",
            },
            {
              daten: "Requests via the “For schools” form: school, town, name, role, email, message",
              zweck: "answering the request",
              grundlage: "Art. 6(1)(b) GDPR (pre-contractual request) or point (f)",
              dauer: "until the request is dealt with, at most 12 months",
            },
          ]}
        />

        <Gruppe
          id="daten-ki"
          titel="AI features"
          zeilen={[
            {
              daten:
                "Messages to the AI tutor and its answers (also “Oral exam practice” (“Mündlich prüfen”) and “Explain it to me” (“Erklär's mir”)), title of the conversation, note “with photo”; the photos themselves are not stored",
              zweck: "reading and continuing conversations later",
              grundlage: einwilligung,
              dauer: `${chatTage} days after the last message, or until you delete them`,
            },
            {
              daten: "Consent to the AI features (time, version)",
              zweck: "proving that you consented",
              grundlage: "Art. 6(1)(c) in conjunction with Art. 7(1) GDPR",
              dauer: "until withdrawal or deletion of the account",
            },
            {
              daten: "Number of AI questions per day with token usage and costs (without content)",
              zweck: "daily limit and monthly budget, keeping an eye on costs",
              grundlage: interesse,
              dauer: "linked to you for 30 days (costs 13 months), after that only without",
            },
            ...(podcastsAn
              ? [
                  {
                    daten: "Podcasts on topics: script, audio file, who created it",
                    zweck: "learning material to listen to, for everyone with access to the topic",
                    grundlage: nutzung,
                    dauer: "until a teacher deletes or regenerates the podcast",
                  },
                ]
              : []),
          ]}
        />

        <Gruppe
          id="daten-plan"
          titel="Plan and Plus"
          zeilen={[
            {
              daten: "Your plan (e.g. Free or Plus), since when and until when, where from (code, school, invitation), redeemed codes, Plus credit",
              zweck: "unlocking the features of your plan",
              grundlage: nutzung,
              dauer: "until you delete your account",
            },
            {
              daten:
                "Buying Plus (only if payment is enabled for you): status of your subscription (active, cancelled, payment due, ended), until when it is paid, whether it ends at the end of the term, who pays (you or your parents) and the email address of the paying person, the customer, subscription and checkout numbers at Stripe, when you agreed that Plus starts immediately and that your right of withdrawal therefore ends, when it was confirmed that the paying person is an adult, and when the confirmation was sent. We do not receive card details, billing address or bank details (see “Recipients”)",
              zweck: "unlocking and renewing Plus, managing and cancelling the subscription, proving your consents under the Austrian Distance and Off-Premises Contracts Act (FAGG)",
              grundlage: "Art. 6(1)(b) GDPR (purchase contract); proof of the consents point (f)",
              dauer: "ended subscription: 3 years after it ends (proof for questions and complaints), then deleted; if you delete your account, we delete everything immediately and end a running subscription; a checkout that was never completed 2 days, up to 30 days if the payment is still on its way (e.g. direct debit)",
            },
            {
              daten:
                "“Parents pay”: your parents’ email address, status of the request, the payment link (only as a hash, valid for 14 days) and, after the purchase, the link for managing the subscription (only as a hash)",
              zweck: "asking your parents to buy Plus for you; letting them manage and cancel it",
              grundlage: "Art. 6(1)(b) GDPR",
              dauer: "30 days after the link expires or after payment",
            },
            {
              daten: "Notifications from Stripe about payments (number and type of the notification, subscription number, whether processed)",
              zweck: "recording payments and cancellations reliably, detecting duplicate notifications",
              grundlage: "Art. 6(1)(b) GDPR",
              dauer: "90 days",
            },
          ]}
        />

        <Gruppe
          id="daten-betrieb"
          titel="Website and operation"
          zeilen={[
            {
              daten: "Visitor statistics: page, day, device type, previous website, random ID; no IP address, no name",
              zweck: "seeing which pages are used",
              grundlage: einwilligung + ", only if you agree in the cookie banner",
              dauer: "14 months",
            },
            {
              daten: (
                <>
                  <b>Usage analytics (PostHog)</b>, if set up: which pages you open, what you click on (which button or link, without the text on it, never what you type),
                  which website you come from, device type, browser and screen size, when signing up whether you reached and submitted the second
                  step, which features you use (e.g. tutor, exercises, flashcards), whether you finish a learning page or exercise or leave it halfway,
                  whether a search had results (only the number of words, never the search term), whether you share your invite link, roughly what your
                  AI requests cost, whether a link came from one of our emails or posts (“utm_…” tags in the address), and a random ID of your browser. In addition, session recordings: how the page was laid out and where was clicked and
                  scrolled; all texts and inputs made unreadable, images hidden, no content of requests. If you are logged in, an encrypted ID of
                  your account is added, from which neither your name, email address nor account number can be read, and your role (student,
                  teacher, admin). Everything runs through our own server, which removes your IP address and cookies, so PostHog does not learn your
                  IP address. Only the <b>country</b> you are in is determined by our own server from the IP address (using a country list on our
                  server, without asking any other service) and passed on – no city, no region; the IP address is neither stored nor passed on for
                  this. Never for students who have not confirmed that they are at least 14 (see “Children and young people”), never in demo accounts
                  and <b>never in school accounts</b>: accounts of teachers and school admins, of members of a school and of students in a class or
                  course (also if they joined themselves or the teacher created the account) – even if “Statistics” is allowed in the cookie banner
                </>
              ),
              zweck: "understanding how Prepped is used, where things go wrong and where newcomers get stuck, in order to improve it; no advertising, no selling",
              grundlage:
                einwilligung +
                " and § 165(3) TKG 2021 (Austrian Telecommunications Act), only if you allow “Statistics” in the cookie banner; can be withdrawn at any time via “Cookies” at the bottom of every page",
              dauer:
                "at PostHog 12 months, then deleted; if you delete your account, we also delete your data there, including events and recordings. The ID in your browser until you withdraw your consent",
            },
            {
              daten:
                "Error reports: type and text of the error, place in the program, page as a general pattern (e.g. “/profil/[name]”, without names, codes or parts after “?”), browser and device type, program version, your role and an encrypted ID of your account, from which neither your name nor your email address can be read; no IP address, no inputs, no session data. Also warnings and error messages from our server’s log, cleaned in the same way (without email addresses and parts after “?”)",
              zweck: "finding and fixing errors quickly",
              grundlage: interesse,
              dauer: "at the error service at most 90 days (see Recipients)",
            },
            {
              daten:
                "Performance data of our server at the error service, only for a random share of requests: duration of the server response and of database queries, page as a general pattern; without IP address and without inputs",
              zweck: "finding slow server requests",
              grundlage: interesse,
              dauer: "at the error service at most 90 days",
            },
            {
              daten:
                "From your browser at the error service: sessions (whether a visit ran without errors, program version, browser) and, for a random share of page views, loading times of the page and its parts, response time to clicks and layout shifts; with the same details as for error reports, without IP address and without inputs. Without this consent, your browser only sends error reports",
              zweck: "seeing how stable and fast Prepped runs for you",
              grundlage: einwilligung + " and § 165(3) TKG 2021, only if you allow “Statistics” in the cookie banner",
              dauer: "at the error service at most 90 days",
            },
            {
              daten:
                "Session recording, only for a small, random share of visits (usually only the time shortly before an error): how the page was laid out, where was clicked and scrolled. All texts and inputs are made unreadable, images, videos and embedded content are left out completely, content of requests is not recorded. Never for students who have not confirmed that they are at least 14",
              zweck: "seeing where errors happen and where newcomers get stuck",
              grundlage: einwilligung + ", only if you allow “Statistics” in the cookie banner",
              dauer: "at the error service at most 90 days",
            },
            {
              daten: "Speed measurements (page group, loading time), not linked to any person",
              zweck: "keeping Prepped fast",
              grundlage: interesse,
              dauer: "per-minute values 2 days, hourly values 60 days",
            },
            {
              daten: "Backups of all the data listed above",
              zweck: "restoring after an error or outage",
              grundlage: interesse,
              dauer:
                "on the server 14 days; encrypted copies on a second server up to 8 weeks; one copy at a further location not reachable from the internet up to 60 days. Deleted data therefore disappears from all backups after 60 days at the latest",
            },
            {
              daten: "Logs of the server programs (start-up, warnings, error messages; no passwords and no content of your learning material)",
              zweck: "operation and troubleshooting",
              grundlage: interesse,
              dauer: "at most 50 MB per service, after that the oldest entries are overwritten (usually after a few days to weeks)",
            },
          ]}
        />
      </section>

      <section className="stapel" id="sichtbar">
        <Titel id="sichtbar" />
        <ul>
          <li>
            <b>Only you:</b> your tutor conversations, exercise sets, results, mock class tests and mock Maturas, your mistake log, your
            explanations in “Explain it back to me”, your progress on the knowledge map, vocabulary progress, grade calculator, daily goal and study
            plans. Not even the admin.
          </li>
          <li>
            <b>Your groups</b> see your name, your profile picture, what you upload or share there, your results in challenges and, only if you
            switch it on, “Who is learning what”. Members of a shared group or class can open your mini profile. Anyone who invites you to a group
            by username first sees only your profile picture, first name and the first letter of your last name.
          </li>
          <li>
            <b>Whoever invited you</b> sees your first name, whether your sign-up is complete and on how many days you have learned. On the
            invitation page, invited people see the profile picture and first name of the person who invited them; for children under 14 not even
            the name.
          </li>
          <li>
            <b>Your teacher</b> sees, in their classes and courses, your name, your last login, your submissions, questions and comments on their
            worksheets, and notes you send to their course. Teachers only find students at their own school; you only join a class with your
            consent (or if the teacher created your account for the class).
          </li>
          <li>
            <b>School admins</b> of your school see your name, username, user number, email address, role and how your membership was confirmed.
          </li>
          <li>
            <b>The admin</b> sees usernames, login times, the number of page views and AI questions, topic requests, questions to the teacher,
            notes, reports (including on people, messages and groups), feedback, plan and invitations, for purchased Plus the status of the subscription (who pays, until when, without payment details), and whether parental consent has been given. To help with problems, the admin can
            briefly “see Prepped as you do” (view only, at most 30 minutes, logged); even then, the admin cannot see private data such as tutor
            conversations and exercises.
          </li>
          <li>
            <b>Public without login</b> are only school pages (without people) and the invitation page as described above.
          </li>
        </ul>
      </section>

      <section className="stapel" id="ki">
        <Titel id="ki">AI features{kiUsa ? " and transfer to the USA" : ""}</Titel>
        <p>
          The tutor and all other AI features are an artificial intelligence, not a person. The tutor is called “Mia” and is always labelled{" "}
          <b>“Mia · KI-Tutor”</b> (AI tutor) in the chat. If you write something that sounds like an emergency (e.g. thoughts of hurting yourself,
          violence or abuse), it does not answer with learning material but points you to help: <b>Rat auf Draht 147</b> (around the clock, free
          and anonymous) and <b>Telefonseelsorge 142</b>. No person reads along. When you write to the tutor, your message, the
          conversation so far, any photo you send and the matching learning material go to <b>{kiName}</b>. Your username and your name are not
          sent along.
        </p>
        <p>
          The tutor can also <b>look things up itself</b> if your question needs it (e.g. “How many exercises do I still have to do?” or “What do I
          always get wrong?”). Then this data also goes to the AI, without names: your <b>status on submissions</b> (titles of the worksheets,
          course, deadline, which exercises you have ticked off, bonus), entries from your <b>mistake log</b> (the most common types of mistakes and
          the newest open tasks with your answer and the correct solution) and, on learning pages, your <b>next exam dates</b>. What it looked up
          is shown in the chat as a line “✓ Looked up …” with a card; the cards are stored with the conversation. The tutor cannot tick things
          off itself: it can only suggest it, and it is only ticked off when you tap “Yes, tick off”. Titles of worksheets and course names are
          sent as the teacher wrote them; if they contain a name (e.g. “HÜ Mag. Huber”), that name is sent too.
        </p>
        {kiUsa ? (
          <p>
            Our contracting party is Anthropic Ireland, Limited (Dublin, Ireland); the requests are processed by Anthropic PBC in the{" "}
            <b>USA</b>. The transfer there is safeguarded by EU standard contractual clauses (Art. 46(2)(c) GDPR) in Anthropic’s data processing
            agreement; we do not rely on the EU-US Data Privacy Framework for it. Even so, US authorities may under certain circumstances access data, and you do not have the
            same legal remedies there as in the EU. That is why we only use the AI features with your <b>consent</b>, which you give before the
            first use and can withdraw at any time under “My account”. Without consent, everything else works as normal.
          </p>
        ) : (
          <p>Processing takes place in data centres in the EU.</p>
        )}
        <p>
          According to Anthropic, requests via the programming interface (API) are <b>not used to train</b> the AI and are deleted after 30 days
          at the latest; only in the case of breaches of the usage rules can they be kept longer. AI answers can be wrong.
        </p>
        <p>
          For students, the consent applies to all of the following features; without it they are blocked (including uploading material to
          groups, because the AI reads the files straight afterwards), and each one counts like a tutor question towards the daily limit.
          Exceptions for teachers are given under the relevant point:
        </p>
        <ul>
          <li>
            <b>Web search in the tutor:</b> for current topics, for facts the AI does not know for sure, or if you need sources, the tutor{" "}
            <b>searches the internet itself</b>. The AI (Anthropic, with a search provider) then searches using a short search term that it forms
            from your question, without your name. The search itself is carried out by a search provider on Anthropic’s behalf (according to
            Anthropic’s list of sub-processors currently Brave Search, Brave Software, Inc., USA); it only receives the search term, not your question
            and nothing about you. The sources are shown below the answer. There is a limit on searches per person per day. The
            admin can switch web search off or restrict it to certain websites.
          </li>
          <li>
            <b>“Explain it to me” and “Oral exam practice”</b> are conversations with the tutor like all others: what you explain goes to the AI.
          </li>
          <li>
            <b>“Explain it back to me”:</b> your explanation (and your answer to the follow-up question) goes to the AI together with the learning
            material of the topic, so that it can compare what you got right and what is missing. The explanation and the feedback are stored for
            6 months, after that only the percentage remains.
          </li>
          <li>
            <b>“Learn together”:</b> the AI creates the tasks of a study room once from the learning material of the topic – paid from the
            AI allowance of the person who starts the room, and only if they may use AI. Free answers in “Head to head” and the answers in the mock
            test (to double-check the marking) go to the AI without names, but only from people who may use AI; the others are marked without AI.
            With “Your turn”, the text of the chosen study page goes to the AI.
          </li>
          <li>
            <b>“Solve step by step”:</b> the task, your previous steps and the new step go to the AI, without names. For tasks from a
            learning page or an exercise set, the model answer also goes along, which you do not see. The AI checks the step or gives a hint. Prepped stores none of this.
          </li>
          {spracheAn && (
            <li id="spracheingabe">
              <b>Voice input in the tutor (🎙, “Oral exam practice” with voice):</b> Your browser only records when you tap the microphone (at
              most 90 seconds). The recording, that is your <b>voice</b>, goes to <b>ElevenLabs</b> (ElevenLabs Inc., USA, speech-to-text) to be
              transcribed, without your name or username. Only the text comes back. <b>Prepped does not store the recording</b> (it is only held in
              working memory during transcription); only the transcribed text is stored, when you send it, like a typed question in the
              conversation. According to ElevenLabs, it processes the recording only to deliver the text. The questions are read out to you by
              your device’s speech output (nothing goes to an outside service for this). The transfer to the USA is based on the EU standard
              contractual clauses or the EU-US Data Privacy Framework. You can type instead at any time.
            </li>
          )}
          <li>
            <b>“In your own words” exercises and open tasks in mock class tests and in the mock Matura:</b> your answer goes to the AI together with
            the question and the model answer so that it can assess it.
          </li>
          <li>
            <b>Your own exercise sets, mock class tests, mock Matura and vocabulary:</b> the learning material of the topic and, if you enter one,
            your wish (e.g. “more word problems”) go to the AI, otherwise no data from you. For “Targeted practice” (“Gezielt üben”), the “Mock
            class test from your mistakes” and mistake training (“Practise similar tasks”), the relevant tasks from your mistake log also go along
            (task, your answer, correct solution), without names. Repeating mistakes in mistake training itself works without AI.
          </li>
          <li>
            <b>Photo of your working:</b> the photo goes to the AI together with the task so that it can find the mistake. It is{" "}
            <b>not stored</b>, neither by Prepped nor permanently by the AI. Only photograph your exercise book, no people.
          </li>
          <li>
            <b>Writing tasks:</b> your text goes to the AI together with the task and the criteria. The text and the correction are stored so that
            your teacher can see them (12 months).
          </li>
          <li>
            <b>Uploading material and building learning pages</b> (in groups and in the page builder, “Make a learning page from this”): your
            files, their title and file name and the conversation with the AI go to the AI so that it can build learning pages from them, without
            your username. Before it builds, for uploads in groups a smaller AI model looks over them (<b>pre-check</b>, see “Automated
            decisions”). Please do not upload photos of people or other people’s names.
          </li>
          <li>
            <b>Knowledge map:</b> teachers can ask the AI to suggest prerequisites between topics. Only the titles and descriptions of the topics go
            to the AI, no data about students. Prepped calculates your progress on the map itself, without AI.
          </li>
          <li>
            <b>Free images:</b> when the AI looks for an image while building a page, it only suggests the search term. Before an image is added, a
            smaller AI model looks at it and checks it for inappropriate content. Prepped reads the author and licence from the source itself, not the
            AI.
          </li>
          <li>
            <b>Page building for teachers:</b> teachers send their material to the AI so that it can build learning pages from it, without
            usernames. If a teacher marks a file as “notes from class”, the AI transcribes it once (including handwriting) so that the tutor knows
            it. For teachers this is part of teaching ({unterricht}).
          </li>
          {transkriptAn && (
            <li id="elevenlabs">
              <b>Transcribing videos:</b> If a teacher uploads a video, the audio track (compressed, without picture) is sent to <b>ElevenLabs</b>{" "}
              (ElevenLabs Inc., USA, speech-to-text) and converted there into text with timestamps. In the process, the <b>voice</b> of the people
              in the video is transmitted, usually the teacher’s. Name, title and other data are not sent along. The transcript is stored in Prepped
              with the video (until the video is deleted); the teacher can view, correct and delete it. The AI uses it when building pages, and the
              tutor knows the videos that appear on your learning pages. Legal basis: {unterricht}. The transfer to the USA is based on the EU
              standard contractual clauses or the EU-US Data Privacy Framework.
            </li>
          )}
          {podcastsAn && (
            <li>
              <b>Podcasts and audio versions:</b> The AI writes a conversation from the learning material, or a text to be read aloud from a
              learning page, which is spoken with artificial voices from <b>ElevenLabs</b> (ElevenLabs Inc., USA). Only <b>this script text</b>{" "}
              goes to ElevenLabs: no name, no username, no answers from you.
            </li>
          )}
        </ul>
      </section>

      <section className="stapel" id="teams">
        <Titel id="teams" />
        <p>
          Teachers can include a worksheet from Prepped as a link in a <b>Teams assignment</b>. Prepped does not pass any data to Microsoft in
          doing so: Teams only contains the link with the number of the worksheet, and the title and instructions that the teacher sends
          themselves. Whoever opens the link comes to Prepped and logs in here; ticking off and uploading happen in Prepped, not in Teams. The use
          of Teams itself is covered by the privacy policy of the school or of Microsoft.
        </p>
      </section>

      <section className="stapel" id="google-apple">
        <Titel id="google-apple" />
        <p>
          Where we offer it, you can also log in or sign up with your <b>Google</b> or <b>Apple account</b> instead of a password or code. This is
          voluntary; Prepped works just the same without it. If you tap “Continue with Google” or “Continue with Apple”, you log in on Google’s or
          Apple’s page. The provider then sends us:
        </p>
        <ul>
          <li>an ID number of your Google or Apple account (so that we recognise you next time),</li>
          <li>your email address (with Apple, if you wish, a forwarding address from Apple),</li>
          <li>your first and last name, as far as you share it.</li>
        </ul>
        <p>
          We store this information with your Prepped account for as long as you use the connection. You can disconnect it at any time in your
          account under “Security”; we then delete the connection (your Prepped account remains). We do not store access keys (tokens) for your
          Google or Apple account. We receive <b>no</b> password, no contacts and no other data from your Google or Apple account and do not write
          anything to it. The legal basis is the performance of the contract of use (Art. 6(1)(b) GDPR) at your request. Because Google or Apple
          secures the login itself (for example with its own two-step verification), Prepped does not ask for an additional code.
        </p>
        <p>
          Google (Google Ireland Ltd., Gordon House, Barrow Street, Dublin 4, Ireland) and Apple (Apple Distribution International Ltd., Hollyhill
          Industrial Estate, Cork, Ireland) are themselves responsible for their login page. They see that you are logging in to Prepped and may
          also transfer data to the USA; both are certified under the EU-US Data Privacy Framework. The privacy policies of{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Google
          </a>{" "}
          or{" "}
          <a href="https://www.apple.com/legal/privacy/" target="_blank" rel="noopener noreferrer">
            Apple
          </a>{" "}
          apply.
        </p>
      </section>

      <section className="stapel" id="cookies">
        <Titel id="cookies" />
        <p>
          <b>Always</b> (technically necessary, without consent under § 165(3) TKG 2021):
        </p>
        <ul>
          <li>
            <span className="mono">prepped.session_token</span>: keeps you logged in (not readable by JavaScript, HTTPS only); expires after 14
            days without a visit, at the latest 60 days after logging in.
          </li>
          <li>
            During login, short-lived cookies for the second step (two-factor), passkeys and login with Google or Apple (protection against forged
            logins); they expire after a few minutes. If you tick “Trust this device” during the two-factor check, a cookie remembers this for 30
            days.
          </li>
          <li>
            <span className="mono">prepped_einlader</span>: only if you open an invitation link yourself without being logged in: remembers the
            code of the person who invited you so that your sign-up through this invitation works. Deleted when you sign up, otherwise after 1 day.
          </li>
          <li>
            <span className="mono">farbmodus</span>: light or dark, if you change it.
          </li>
          <li>
            <span className="mono">prepped_cookies</span>: your choice in the cookie banner, 12 months.
          </li>
          <li>
            <span className="mono">prepped_sprache</span>: your language (German or English), only if you choose it in the language hint or at the
            bottom of the page; public pages then open in that language. 1 year, no tracking.
          </li>
          <li>
            Only for the admin during “View as user” (at most 30 minutes): <span className="mono">prepped.admin_session</span> and{" "}
            <span className="mono">prepped_ansicht</span>.
          </li>
        </ul>
        <p>
          <b>Only if you tick it when logging in</b> (“Remember on this device”): <span className="mono">prepped_geraet</span>, “Welcome back”:
          remembers your username, first name and profile picture on this device so that the login page recognises you (180 days). It does not log
          anyone in. You can delete it with “Not you?” on the login page, with “Forget on this device” when logging out, or under My account →
          Security → Devices. If it is set, we also use it to detect misuse when inviting friends (same device).
        </p>
        <p>
          <b>Only with your consent</b> (cookie banner; change at any time via “Cookies” at the bottom of every page):
        </p>
        <ul>
          <li>
            <b>Statistics:</b> <span className="mono">prepped_besucher</span> (a random number, 12 months), see “Website and operation” above. The
            visitor statistics stay on our server. In addition, your browser then sends sessions and loading times to the error service, and for a
            small share of visits a session recording with texts and inputs made unreadable may go there (see “Website and operation”); whether a
            session is recorded is only remembered by your browser for the current session (sessionStorage,{" "}
            <span className="mono">prepped_replay</span>). For usage analytics (PostHog), your browser stores entries in
            localStorage that start with <span className="mono">ph_</span> (a random ID of your browser and the current session); PostHog does not
            set any cookies. If you withdraw your consent or state when signing up that you are under 14, these entries are deleted.
          </li>
          <li>
            <b>Faster loading:</b> A service worker stores fonts, formula files and parts of the program on your device. No data is sent to us. If
            you withdraw your consent, this storage is deleted.
          </li>
        </ul>
        <p>
          Also in your browser’s storage (localStorage/sessionStorage), only on your device and without it going to us: progress of the
          checklists for exams and learning pages, saved notes, size of the tutor window, the tutor conversation currently open, a question from
          the home page until the tutor sends it, and whether you have dismissed the “Prepped as an app” hint. <b>Simulations</b> (sliders and
          graphs to try things out) are calculated only in your browser; what you set there does not go to us and is not stored.
        </p>
        <p>
          <b>Prepped as an app:</b> Where it is enabled for you, a service worker stores the “You are offline” page and the learning pages you
          opened most recently (at most 30), together with their content and the necessary parts of the program, on your device, as you saw them,
          that is also with your name in the header. This lets you read them without a connection. Nothing is sent to us. This storage is deleted
          when you log out; so always log out if you use someone else’s device.
        </p>
        <p>
          <b>Protection against bots:</b> When logging in, signing up and in public forms, your browser briefly solves a computing task that our
          own server sets and checks, without a cookie, without third parties.
        </p>
        <p>
          <b>Videos from YouTube or Vimeo</b> are only loaded when you click “Play”. Only then do your IP address and browser data go to that
          provider (USA). <b>Links to other websites</b> open in a new window; their privacy policy applies there. If you share your invitation
          link via WhatsApp, WhatsApp opens with the link; only what you send there yourself is sent. <b>Read aloud</b> uses your device’s speech
          output (some browsers use online voices from their manufacturer for this). Fonts and formula display come from our own server, not from
          outside services.
        </p>
        <p>
          <b>Demo:</b> Anyone who starts under “Demo” gets a sample account with made-up names. After 2 hours, or when clicking “End demo”,
          everything is deleted.
        </p>
      </section>

      <section className="stapel" id="empfaenger">
        <Titel id="empfaenger" />
        <p>On our behalf and following our instructions (Art. 28 GDPR, with a data processing agreement):</p>
        <ul>
          <li>
            <b>Server (hosting):</b> {b.hosting ?? fehlt}
            {/oracle/i.test(b.hosting ?? "") &&
              ". The data is stored in this data centre in the EU. Oracle is a group based in the USA, so access from the USA (e.g. by US authorities or in a support case) cannot be completely ruled out. The EU standard contractual clauses in Oracle’s data processing agreement apply to this."}
          </li>
          <li>
            <b>AI features:</b> {kiName}
          </li>
          {podcastsAn && (
            <li>
              <b>Voices for podcasts and audio versions:</b> ElevenLabs Inc., USA; receives only the script text from the learning material
            </li>
          )}
          {spracheAn && (
            <li>
              <b>Voice input in the tutor:</b> ElevenLabs Inc., USA; receives only the recording when you tap the microphone; Prepped does not store
              it
            </li>
          )}
          {transkriptAn && (
            <li>
              <b>Transcription of videos:</b> ElevenLabs Inc., USA; receives the audio track of uploaded lesson videos (voice), nothing else
            </li>
          )}
          {!schule && (
            <li>
              <b>Email (mailbox {b.email ?? fehlt} and sending):</b> World4You Internet Services GmbH, Linz, Austria; receives the emails you write
              to us
              {mailHost !== null && /world4you/i.test(mailHost) ? (
                <>
                  , and the emails Prepped sends (mail server <span className="mono">{mailHost}</span>)
                </>
              ) : null}
            </li>
          )}
          {mailHost !== null && (schule || !/world4you/i.test(mailHost)) && (
            <li>
              <b>Sending emails:</b> via the mail server <span className="mono">{mailHost}</span> of our email provider
            </li>
          )}
          <li>
            <b>Error reports, performance data and session recording</b>: Sentry (Functional Software, Inc., USA) with storage in the EU
            (Frankfurt), as a processor. Sessions, loading times from the browser and recordings only with your “Statistics” consent. The data first goes to our own server and only from there onwards, so Sentry does not learn your IP address. Sentry
            only receives the details from “Website and operation”, no name, no email address and no inputs. For access from the USA, the EU
            standard contractual clauses or the EU-US Data Privacy Framework apply.
          </li>
          <li>
            <b>Usage analytics</b> (only with your “Statistics” consent, never under 14, never in school accounts): PostHog Inc., USA, as a processor. The data is stored in the
            EU (Frankfurt). It first goes to our own server and only from there onwards, without IP address and without cookies (only the country, see “Website and operation”; country data:{" "}
            <a href="https://db-ip.com">IP Geolocation by DB-IP</a>, CC BY 4.0). PostHog only
            receives the details from “Website and operation”, no name, no email address and no inputs. Access from the USA (for example by
            PostHog’s support) is possible; for this, the EU-US Data Privacy Framework or the EU standard contractual clauses apply (Art. 45 or
            Art. 46(2)(c) GDPR).
          </li>
          <li>
            <b>Availability monitoring:</b> Sentry (as above) checks every few minutes whether Prepped can be reached, and our server reports
            “running”, without any data from you.
          </li>
        </ul>
        <p id="stripe">
          <b>Payments (Stripe), only if payment for Plus is enabled:</b> If you (or your parents) buy Plus, the payment is handled by Stripe
          Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Ireland (“Stripe”). You enter your name, email address, billing address and
          payment details (e.g. card details) <b>directly with Stripe</b> on the payment page; Prepped does not receive the payment details. We
          only send Stripe an internal ID of your account (no name), the plan, whether you or your parents pay, and the email address of the
          paying person. From Stripe we receive the customer and subscription numbers, the status of the subscription and the end of the paid
          term. Cancelling, changing the payment method and viewing invoices is done in Stripe’s customer portal. Stripe is independently
          responsible for the payment processing itself (e.g. fraud checks, its obligations as a payment service provider); Stripe also processes
          data in the USA (Stripe, Inc.), safeguarded by the EU-US Data Privacy Framework or EU standard contractual clauses. Stripe’s{" "}
          <a href="https://stripe.com/at/privacy" target="_blank" rel="noopener noreferrer">
            privacy policy
          </a>{" "}
          applies.{" "}
          {stripeVerkaeufer ? (
            <>
              The seller of Plus is then <b>Stripe</b> (or the company Stripe names for this) as “merchant of record”: Stripe issues the invoice,
              takes care of VAT and is itself responsible for this data and for keeping it.
            </>
          ) : (
            <>
              Invoices and payment receipts are kept in our account with Stripe. As accounting records we must keep them for <b>7 years</b>{" "}
              (Art. 6(1)(c) GDPR in conjunction with § 132 BAO, Austrian Federal Fiscal Code), even if you delete your account. Prepped’s own
              database does not contain invoices.
            </>
          )}{" "}
          The legal basis for the payment is the purchase contract (Art. 6(1)(b) GDPR).
        </p>
        <p>
          <b>Free images:</b> When someone searches for an image in the page builder or the AI does so while building a page, <b>our server</b>{" "}
          queries Wikimedia Commons (Wikimedia Foundation, USA), NASA’s image library (USA) and Openverse (WordPress.org). These services only
          receive the search term, not your IP address and nothing about you. We copy a selected image to our server; anyone viewing the learning
          page loads it from there, not from the source. Only when you tap the link to the source or the licence do you open their page.
        </p>
        <p>
          <b>Sacré Coeur:</b> We also run the learning platform of the Sacré Coeur school (sacrecoeur.prepped.at) with its own database. So that
          users from there can also log in on prepped.at, our server asks there during login whether there is an account with the username or
          email address entered (only this name and your IP address, for protection against password guessing, are sent along, never your
          password), and redirects you there if so. Legal basis: {interesse}.
        </p>
        <p>
          Independently responsible, and only if you use them yourself: YouTube or Vimeo (when playing a video), linked websites, Microsoft (if
          you use Teams), Google or Apple (if you log in with them), WhatsApp (if you share through it), Stripe (if you buy Plus, see above). If you use Prepped through your school,
          the school receives the data it needs as controller (see “If you use Prepped through your school”). There are no other recipients; we
          do not sell data. Authorities only receive data if a law obliges us to do so, for example if there are indications of a criminal offence that
          threatens the life or safety of persons (Art. 18 Digital Services Act).
        </p>
      </section>

      <section className="stapel" id="pflicht">
        <Titel id="pflicht" />
        <p>
          For an account we need a username and an email address; without them, login is not possible. Everything else is voluntary: name,
          school, profile picture, AI features, photos, uploads, notes, statistics cookies, login with Google or Apple, buying Plus. Anyone who does not use
          them can still use Prepped. If you are under 14 and want to use the AI features, we need the email address of a parent.
        </p>
      </section>

      <section className="stapel" id="automatisch">
        <Titel id="automatisch" />
        <p>
          There are no decisions that affect you legally or in a similarly significant way and are made solely by a computer (Art. 22 GDPR), and
          no profiling for advertising purposes. When the AI assesses an exercise or mock class test, this is only a practice aid for you; grades
          and everything that counts in class are decided by teachers.
        </p>
        <p>There are two automatic checks, each with people behind them:</p>
        <ul>
          <li>
            <b>Pre-check of uploads in groups:</b> An AI model checks whether the files are school material, whether people can be recognised on
            them and whether anything is offensive or inappropriate. If something is clearly inappropriate, Prepped does not build a learning page
            from it and tells you why; if the AI is unsure, it goes ahead and a person (the admin) looks at it. You can request by email at any
            time that a person reviews the decision.
          </li>
          <li>
            <b>Misuse check when inviting friends:</b> If an invitation comes from the same device or from a disposable address, it only counts once
            the admin has checked it. This does not change anything about the account itself.
          </li>
        </ul>
      </section>

      <section className="stapel" id="sicherheit">
        <Titel id="sicherheit" />
        <p>
          Encrypted connections only (HTTPS), passwords only as an Argon2 hash, two-factor login and passkeys if you want, protection against
          password guessing, strict security headers, separate access rights in the database for private data (each person sees only their own),
          database not reachable from the internet, access keys and email contents stored encrypted, regular backups and updates. For especially
          important admin actions, Prepped asks for the second factor again; the session then remembers for 10 minutes that it was confirmed.
        </p>
      </section>

      <section className="stapel" id="rechte">
        <Titel id="rechte" />
        <ul>
          <li>
            <b>Access</b> to and a copy of your data (Art. 15 GDPR), fastest under <Link href="/konto/daten">My account</Link> → “Download my data”.
          </li>
          <li>
            <b>Rectification</b> (Art. 16): you can change a lot yourself under “My account”.
          </li>
          <li>
            <b>Erasure</b> (Art. 17): <Link href="/konto/daten">My account</Link> → “Delete account”; tutor conversations, exercises, vocabulary
            lists and grades also individually.
          </li>
          <li>
            <b>Restriction</b> of processing (Art. 18) and <b>data portability</b> (Art. 20): the download is a machine-readable JSON file.
          </li>
          <li>
            <b>Objection</b> (Art. 21) to processing based on legitimate interest.
          </li>
          <li>
            <b>Withdrawal</b> of your consent (Art. 7(3)): AI under <Link href="/konto/daten">My account</Link>, cookies via “Cookies” at the bottom
            of every page. Whatever happened until then remains lawful.
          </li>
        </ul>
        <p>
          For everything else, write to <span className="mono">{b.email ?? fehlt}</span>. We reply within one month (Art. 12(3) GDPR). If you
          think that we are not processing your data correctly, you can complain to the{" "}
          <b>Austrian Data Protection Authority (Österreichische Datenschutzbehörde)</b>: Barichgasse 40–42, 1030 Wien (Vienna), Austria,{" "}
          <span className="mono">dsb@dsb.gv.at</span>, www.dsb.gv.at.
        </p>
      </section>

      <section className="stapel" id="kinder">
        <Titel id="kinder" />
        <p>
          In Austria, you can consent to data processing yourself from the age of 14 (§ 4(4) DSG, Austrian Data Protection Act). That is why we ask
          when you sign up (or at the latest before you first use an AI feature, which includes uploading material) whether you are at least 14.
          We do not store a date of birth, only yes or no. Anyone younger can only use AI features with their parents’ consent. For newer AI
          features (“Explain it back to me”, “Solve step by step”, mock Matura, “Practise similar tasks” in mistake training) this also applies as
          long as you have not answered the question with “at least 14”.
        </p>
        <p>
          If you are younger, we send an email to a parent at your request. Only once “Agree” has been tapped there can you use the AI features – a
          tick by yourself is not enough. Learning pages, flashcards, groups and everything without AI work straight away. If you said “under 14”,
          you cannot change this to “at least 14” yourself; this needs your parents’ confirmation. For this, we store the <b>parent’s email
          address</b>, when the request was made and when consent was given or withdrawn (as proof, until your account is deleted) and the links in
          the email (only as a hash). Legal basis: Art. 6(1)(c) in conjunction with Art. 8 GDPR and § 4(4) DSG. Parents can withdraw their consent
          at any time via the <b>withdrawal link in the email</b> (or by email to the address above) – the AI features are then blocked again
          straight away. They exercise their rights for their child via the address above.
        </p>
        <p>
          <b>Statistics:</b> Usage analytics (PostHog) and session recording at the error service are switched off for under-14s, even if
          “Statistics” is allowed in the cookie banner and even with parental consent. This applies in your account as long as you have not
          answered “Yes, at least 14” (so also if you have not answered the question yet). If you choose “under 14” when signing up, measurement
          stops immediately and the ID in your browser is deleted. Without an account, we do not know your age: if you are under 14, please choose
          “Only necessary” in the cookie banner, or ask your parents first.
        </p>
        <p>
          <b>School accounts:</b> in accounts linked to a school (teachers, school admins, members of a school, students in a class or course),
          usage analytics (PostHog) and session recording at the error service are always off – regardless of age and of the cookie banner. The
          cookie banner says so next to “Statistics”.
        </p>
        <p>
          To protect children, we do not show a name for under-14s on the public invitation page, and we do not show anyone except the admin
          whether someone is under 14. Anyone can <b>report</b> people, messages and groups, and people can be <b>blocked</b>; reports are
          reviewed by the admin, and anyone whose content is removed is told why.
        </p>
      </section>

      <section className="stapel" id="aenderungen">
        <Titel id="aenderungen" />
        <p>
          If something significant changes, for example a service is added, we update this page. If the change affects the AI features, we ask
          you for your consent again before you next use the AI. If what happens under “Statistics” in the cookie banner changes, we ask you again
          there.
        </p>
        <p className="leise klein">
          See also: <Link href={l("/nutzungsbedingungen")}>Terms of use</Link> · <Link href={l("/impressum")}>Imprint</Link>
        </p>
      </section>
    </>
  );
}
