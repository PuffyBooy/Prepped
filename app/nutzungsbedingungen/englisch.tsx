import Link from "next/link";
import { titelFuer } from "@/components/oeffentlich/RechtsRahmen";
import { link } from "@/lib/sprache";
import { IDS, TEXTE } from "./texte";

const Titel = titelFuer(IDS, TEXTE.en.inhalt);
const l = (pfad: string) => link("en", pfad);

/**
 * Englische Übersetzung der Nutzungsbedingungen (page.tsx). Nur zur Information – verbindlich ist die deutsche Fassung.
 * Ändert sich der deutsche Text, hier mitziehen (gleiche Abschnitte, gleiche Reihenfolge).
 */
export default function Englisch({ name, adresse, mail }: { name: string; adresse: string; mail: string }) {
  return (
    <>
      <section className="o-kurz-box" id="kurz">
        <h2>In short</h2>
        <ul>
          <li>Prepped is a learning aid. It does not replace lessons, and you are responsible for your own grades.</li>
          <li>The AI can make mistakes. Double-check important answers.</li>
          <li>
            Learning pages that you or other students upload and that the AI builds from them are not checked by anyone beforehand. You use them at
            your own risk.
          </li>
          <li>Only upload what you are allowed to share: no photos of other people, nothing offensive, nothing illegal.</li>
          <li>
            If you see something wrong or inappropriate, write to <span className="mono">{mail}</span>, use “Report an error” (“Fehler melden”) on
            learning pages or “Report” on people, messages and groups. You can block anyone who bothers you.
          </li>
          <li>You can delete your account at any time.</li>
        </ul>
      </section>

      <section className="stapel" id="geltung">
        <Titel id="geltung" />
        <p>
          These terms apply to the use of Prepped (prepped.at and the Prepped app) between you and the operator <b>{name}</b>, {adresse} (see{" "}
          <Link href={l("/impressum")}>Imprint</Link>). How we handle your data is explained in the <Link href={l("/datenschutz")}>privacy policy</Link>.
        </p>
        <p>
          If you use Prepped through your school, the school may have additional rules (for example its school rules). For schools with which we
          have a separate agreement, that agreement takes precedence.
        </p>
      </section>

      <section className="stapel" id="konto">
        <Titel id="konto" />
        <ul>
          <li>Give correct details when you sign up. An account is for exactly one person.</li>
          <li>
            Keep your password, your login codes and your backup codes secret. If you notice that someone else is using your account, change your
            password, log out all other devices under “My account → Security” (“Mein Konto → Sicherheit”) and write to us.
          </li>
          <li>
            If you are <b>under 14</b>, you can use Prepped, but you need your parents’ consent for the AI features (details in the{" "}
            <Link href={l("/datenschutz#kinder")}>privacy policy</Link>). Ticking a box yourself is not enough: we send your parents an email, and
            only their consent unlocks the AI. You can also only switch from “under 14” to “at least 14” with your parents’ confirmation. Your parents
            can withdraw their consent at any time via the link in that email. If you are a minor, it is best to talk to your parents about Prepped.
          </li>
          <li>Your username must not insult anyone, imitate another person or brand, or be advertising.</li>
        </ul>
      </section>

      <section className="stapel" id="leistung">
        <Titel id="leistung" />
        <p>
          Prepped offers learning pages, exercises, flashcards, AI features and tools for classes and study groups. The content is created by
          teachers, students and us, partly with the help of AI. We do our best to make sure everything is correct, but we cannot guarantee it.
          What counts is what is taught in class and what is in your teacher’s materials. We do not promise any particular learning success or
          particular grades.
        </p>
        <p>
          We keep developing Prepped. Features can change, be added or be removed; some are first available only to some users for testing. We
          do our best to keep Prepped available at all times, but we cannot promise this, for example during maintenance or outages. Keep your own
          copy of content that matters to you (for example with “Download my data”, “Meine Daten herunterladen”).
        </p>
      </section>

      <section className="stapel" id="ki">
        <Titel id="ki" />
        <ul>
          <li>
            The tutor, the marking of answers, mock class tests (Probeschularbeiten), podcasts and the building of learning pages use{" "}
            <b>artificial intelligence</b>. When you write to the tutor, you are writing to an AI (“Mia · KI-Tutor”), not to a person. In an emergency, the tutor points you to
            Rat auf Draht (147) and Telefonseelsorge (142) – it does not replace help from people. Exercises, mock class tests and
            podcasts generated by the AI are labelled as such.
          </li>
          <li>
            AI answers can be <b>wrong or incomplete</b>. They are a learning aid, not an assessment. Only teachers give grades.
          </li>
          <li>
            Use the AI to learn, not to cheat: for class tests (Schularbeiten), tests and homework, the rules of your school and your teacher apply.
          </li>
          <li>
            There are daily and monthly limits for the AI features. We may adjust them or switch off an AI feature temporarily, for example if
            costs become too high or there is a risk of misuse.
          </li>
          <li>
            <b>Learning pages you build yourself:</b> If you upload your material via “+ Upload” (“+ Hochladen”), the AI builds learning pages from it
            straight away – without a teacher or us checking them first. The same applies to learning pages other students have built this way. They
            may contain mistakes; you use them <b>at your own risk</b>. If you find a mistake, use “Report an error” (“Fehler melden”).
          </li>
          <li>
            <b>Sharing with your class:</b> From age 14 you can share learning pages you built yourself with your class at the push of a button,
            without a teacher or us checking them. You are responsible for what you share: no photos of people, no private data, nothing offensive,
            nothing others hold the rights to. You can stop sharing at any time. If a shared page is reported as inappropriate or for copyright, only
            you can see it again until we have looked at it; we can also withdraw or delete shared pages ourselves.
          </li>
          <li>Do not try to get the AI to produce illegal, dangerous or inappropriate content.</li>
        </ul>
      </section>

      <section className="stapel" id="inhalte">
        <Titel id="inhalte" />
        <p>
          “Your content” means everything you upload or write in Prepped: notes, photos, files, learning pages from the page builder, questions,
          comments, vocabulary lists and similar things.
        </p>
        <ul>
          <li>
            <b>It stays yours.</b> You only give us the right to store, process (including with AI) and display it as far as this is necessary for
            the feature you are using, for example so that your group or your teacher can see it or the AI can build a learning page from it. This
            right is free of charge and non-exclusive.
          </li>
          <li>
            If you share something in a <b>group</b> or class, its members may use it there, and it stays there even if you later leave or delete
            your account (then without your name). Group admins can edit or delete it. If a group is passed on to the next year group, the learning
            pages go with it.
          </li>
          <li>
            Only the <b>learning pages</b> the AI builds from your material are shared – the other members do not see your <b>original files</b>
            (photos, PDFs, scans). Exception: material a teacher uploads for their own class.
          </li>
          <li>
            If you build learning pages via “+ Upload” <b>just for yourself</b> (you pick a subject, not a group), at first only you, the teachers of
            your courses in that subject and we can see them. We may release them for your class or for everyone <b>only if you explicitly agree
            beforehand</b> (we ask you for this); they then stay even if you later delete your account – without your name. We may delete them at
            any time. If you enter a test or exam and the pages are released for your class with your consent, the exam date also applies to the
            whole class. Anything not released is deleted together with your account.
          </li>
          <li>
            Only upload what you are <b>allowed to share</b>: your own notes, your own photos of the board and your exercise book, your teacher’s
            worksheets for your group. Pages from textbooks or other people’s material only as far as copyright law allows it for teaching, and only
            in small parts. No photos in which other people can be recognised, and no other people’s names or data.
          </li>
          <li>
            Learning pages, exercises and materials from teachers and from us are protected by copyright. You may use them to learn, but you may not
            publish, sell or pass them on outside Prepped unless this is expressly allowed.
          </li>
        </ul>
      </section>

      <section className="stapel" id="regeln">
        <Titel id="regeln" />
        <p>In particular, the following is not allowed in Prepped:</p>
        <ul>
          <li>Illegal content, for example incitement to hatred, threats, depictions of violence or sexual acts, copyright infringements.</li>
          <li>Insulting, exposing, harassing or bullying others, including in usernames, group names and challenges.</li>
          <li>Uploading photos or data of other people without their permission.</li>
          <li>Advertising, spam, chain letters, links to harmful sites.</li>
          <li>
            Disrupting or attacking Prepped: exploiting security vulnerabilities, using other people’s accounts, scraping content automatically,
            getting around the AI limits.
          </li>
          <li>Cheating the invitation programme, for example with made-up accounts or disposable email addresses.</li>
        </ul>
        <p>
          If you find a security vulnerability, please write to us at <span className="mono">{mail}</span> instead of exploiting it. Thank you!
        </p>
      </section>

      <section className="stapel" id="melden">
        <Titel id="melden" />
        <p>
          <b>How to report something:</b> Write to us at any time at <span className="mono">{mail}</span>. This also works without an account.
          Where it is switched on, learning pages also have a “Report an error” (“Fehler melden”) button, and people, messages and groups have a
          “Report” button. You can also block people. Please tell us exactly where the content
          is (link), why you think it is illegal or inappropriate, and, except for reports of child sexual abuse material, your name and your email
          address.
        </p>
        <p>
          <b>What we do:</b> A person checks every report promptly, carefully and impartially. For uploads in groups, an automatic pre-check helps
          beforehand (see <Link href={l("/datenschutz#automatisch")}>privacy policy</Link>): clearly inappropriate uploads do not become learning
          pages in the first place, and a person looks at uncertain ones. If content is illegal or breaks these rules, we can remove it or hide
          it, restrict a feature for you or, for serious or repeated breaches, suspend your account temporarily or permanently. In doing so, we
          take into account how serious the breach is, whether it was intentional and how old you are; in minor cases you first get a warning.
        </p>
        <p>
          <b>Statement of reasons:</b> Whoever made a report is told our decision: in Prepped in the inbox, with reasons also by email, otherwise
          by reply to the email. If we remove or block something of yours, we tell you what we did, why, which rule we are relying on and
          whether an automatic check was involved (Art. 17 Digital Services Act).
        </p>
        <p>
          <b>Do not agree?</b> Write to us within 6 months at <span className="mono">{mail}</span>. A person other than the one who made the
          first decision will look at the matter again, where possible. Independently of this, you can go to court.
        </p>
      </section>

      <section className="stapel" id="kontakt">
        <Titel id="kontakt" />
        <p>
          Single point of contact for users and for authorities of the EU member states, the European Commission and the European Board for
          Digital Services (Art. 11 and 12 Digital Services Act): <span className="mono">{mail}</span>. You can write to us in <b>German</b> or{" "}
          <b>English</b>. You will reach people there, not a chatbot.
        </p>
      </section>

      <section className="stapel" id="plan">
        <Titel id="plan" />
        <p>
          The basic version of Prepped is free. Additional features (“Plus”) are currently only available through codes, through your school or
          as a reward for inviting others. You cannot pay in Prepped yet. Plus access applies for the stated period and then ends by itself; it
          costs you nothing and is not a subscription. Codes are personal, not transferable and cannot be exchanged for money. Which features
          belong to which plan is shown under <Link href={l("/preise")}>Pricing</Link>. If we ever introduce paid plans, separate terms will
          apply to them, which you agree to before buying.
        </p>
      </section>

      <section className="stapel" id="haftung">
        <Titel id="haftung" />
        <ul>
          <li>
            We are liable without limitation for damage we cause <b>intentionally or through gross negligence</b>.
          </li>
          <li>
            We are liable without limitation for <b>personal injury</b> (injury to life, body or health), even in the case of slight negligence.
            Liability under the Austrian Product Liability Act (Produkthaftungsgesetz) also remains unaffected.
          </li>
          <li>
            We are not liable for <b>other damage</b> that we cause only through <b>slight negligence</b> (e.g. lost learning progress). If you are a
            consumer, this is permitted under § 6(1) no. 9 of the Austrian Consumer Protection Act (Konsumentenschutzgesetz) because personal injury is
            excluded from it; it does not restrict any other mandatory consumer rights (such as warranty for a paid plan).
          </li>
          <li>
            <b>AI content</b> (tutor answers, AI-built learning pages, exercises, assessments and podcasts) is generated automatically and can contain
            mistakes. Double-check important information; what applies in lessons is what counts.
          </li>
          <li>
            For content uploaded by other users and for linked third-party sites, we are only responsible once we know about an infringement of the
            law; we then remove it without delay.
          </li>
        </ul>
      </section>

      <section className="stapel" id="ende">
        <Titel id="ende" />
        <p>
          You can delete your account at any time under <Link href="/konto/daten">My account → Data &amp; privacy</Link> (“Mein Konto → Daten
          &amp; Privatsphäre”). We can end your use of Prepped with 4 weeks’ notice (for example if we shut Prepped down) and will tell you by
          email so that you can download your data first. For serious or repeated breaches of these rules, we can suspend an account immediately
          (see “Reporting content and what we do”). Accounts of schools and teachers are also managed by school admins.
        </p>
      </section>

      <section className="stapel" id="aenderungen">
        <Titel id="aenderungen" />
        <p>
          When Prepped changes, we adapt these terms. We announce significant changes at least 4 weeks in advance by email or in Prepped. If you
          do not agree, you can delete your account before then. Changes that put you in a worse position only apply if you agree to them.
        </p>
      </section>

      <section className="stapel" id="recht">
        <Titel id="recht" />
        <p>
          Austrian law applies, excluding the conflict-of-laws rules of private international law and excluding the UN Convention on Contracts
          for the International Sale of Goods. If you are a consumer, you keep the protection of the mandatory provisions of the country in which
          you live, and you can sue and be sued where you live (§ 14 KSchG, Austrian Consumer Protection Act). If any provision is invalid, the
          others remain valid.
        </p>
        <p className="leise klein">
          See also: <Link href={l("/datenschutz")}>Privacy policy</Link> · <Link href={l("/impressum")}>Imprint</Link>
        </p>
      </section>
    </>
  );
}
