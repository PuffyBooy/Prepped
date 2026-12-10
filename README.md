<p align="right"><sub><b>🇬🇧 English</b> · <a href="README.de.md">🇦🇹 Deutsch</a></sub></p>

<p align="center">
  <img src="docs/assets/banner.svg" alt="Prepped: learning platform for schools in Austria, with an AI tutor" width="100%">
</p>

<p align="center">
  <a href="https://prepped.at"><img src="https://img.shields.io/badge/Live-prepped.at-c6f432?style=for-the-badge&logo=googlechrome&logoColor=c6f432&labelColor=111111" alt="Live at prepped.at"></a>
  <a href="https://puffybooy.github.io/Prepped/"><img src="https://img.shields.io/badge/Try_the-click_demo-111111?style=for-the-badge&logo=githubpages&logoColor=c6f432" alt="Click demo"></a>
  <a href="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml"><img src="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
</p>

<p align="center"><b>Schularbeit on Friday? Sorted.</b><br>
Turn your own class material into a lesson page, flashcards and exercises, tick things off until you're ready,<br>
and get help from an AI tutor that knows your material and gives hints instead of answers.</p>

<p align="center">
  <img src="docs/screenshots/landing-hell.png" alt="Prepped start page: “Schularbeit am Freitag? Passt.” with a lesson page, a flashcard and a quick quiz" width="100%">
</p>

**Prepped** is a learning platform for students and teachers in Austria, built around the way school actually works here: *Schularbeit*, *Test*, *Matura*. It runs at **[prepped.at](https://prepped.at)** for everyone, and as a separate installation for individual schools, for example **sacrecoeur.prepped.at** for Sacré Coeur Vienna, where it all started.

<sub>The interface is in German, since the platform is built for Austrian schools.</sub>

## 💡 What makes Prepped different

| | |
|---|---|
| 📸 **Your material, not a textbook** | Students and teachers upload what was really done in class (photos of notes, PDFs, Word, PowerPoint, GoodNotes, videos, or plain text). Prepped turns it into a lesson page, flashcards, exercises and a mock test. |
| 🧑‍🏫 **A tutor that won't do your homework** | The AI tutor knows the topic and the exact section that is open. It gives hints before solutions, checks a photo of your handwritten working, quizzes you orally, lets you explain it back ("Erklär's Mia"), checks Latin translations and links teacher videos at the right timestamp. |
| 🛠️ **An agentic tutor, not just a chat** | The tutor can use tools: check how many homework examples are still open, read your *Fehlerheft* (mistake log), build practice sets, flashcards and summaries, look up your next exam, draw graphs with sliders, and search the web within a daily limit. It only ticks things off after you confirm. |
| ✅ **"Am I ready?" as the main question** | Every exam gets a checklist and a study plan up to the day. The start page shows what's next, how many days are left and what to practise. Ticking something off is a small, satisfying moment, on purpose. |
| 🇦🇹 **Made for Austrian schools** | Schularbeit, LBVO grading scale and grade calculator, SRDP notation in maths, Matura tracks (AHS and BHS maths, German, English, Latin, oral Matura) and a school search built on official data from Statistik Austria and the BEV address register. |
| 🔒 **Privacy by default** | No external fonts, scripts or CDNs. AI is only used after consent, under-14s need a parent's consent, social features start switched off, tutor chats are visible only to their owner. Login with a one-time email code or a passkey. |

## 📷 A look inside

<table>
<tr>
<td width="50%"><img src="docs/screenshots/heute-hell.png" alt="Student start page “Heute” with a countdown to the next exam, the tutor box and what to do next"></td>
<td width="50%"><img src="docs/screenshots/tutor.png" alt="AI tutor explaining the area under x² step by step with formulas"></td>
</tr>
<tr>
<td align="center"><sub><b>Today:</b> next exam, ask the tutor, what's next, keep learning, practise</sub></td>
<td align="center"><sub><b>AI tutor:</b> step by step, with real maths formatting</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/lernseite.png" alt="Lesson page on integral calculus with formulas and a checklist"></td>
<td width="50%"><img src="docs/screenshots/uebung-oder-pruefung.png" alt="Practice page with a solved exercise and a cheat sheet on the side"></td>
</tr>
<tr>
<td align="center"><sub><b>Lesson page</b> with the topic checklist</sub></td>
<td align="center"><sub><b>Practice</b> with new numbers every time and instant feedback</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/lehrkraft-baukasten.png" alt="Page builder for teachers with block palette, page and AI actions"></td>
<td width="50%"><img src="docs/screenshots/heute-dunkel.png" alt="Student start page in dark mode"></td>
</tr>
<tr>
<td align="center"><sub><b>Page builder</b> for teachers, with AI suggestions</sub></td>
<td align="center"><sub><b>Dark mode</b></sub></td>
</tr>
</table>

<p align="center">
  <img src="docs/screenshots/handy-heute.png" alt="Start page on a phone" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/handy-tutor.png" alt="AI tutor on a phone" width="260">
  <br><sub>On the phone, installable as an app</sub>
</p>

## ✨ Features

<table>
<tr>
<td width="33%" valign="top">

### 🎓 For students
- **Today** page with the next exam, open tasks and suggestions
- Exams with checklist, study plan and calendar subscription, plus your own private exams
- Lesson pages, flashcards with a Leitner box, exercises with random numbers, timed mock tests with an estimated grade
- Own practice sets, exam mode, *Fehlerheft*, Matura training
- AI tutor (see above), saved chats only you can see
- Latin translation trainer, maths in KaTeX, the SRDP formula sheet
- Podcast and audio versions of pages
- Quick search (`Ctrl+K`), guided tour, light and dark mode, installable on the phone

</td>
<td width="33%" valign="top">

### 🧑‍🏫 For teachers
- Classes and courses with class codes, invite links and a student preview
- Worksheets with deadline, pass threshold in %, bonus examples and CSV export
- Submissions, feedback and writing tasks with AI marking
- **Baukasten:** upload material or paste text, the AI suggests pages, improve a whole page with one click, add flashcards, exercises and audio right away
- Media library with video transcripts and timestamps
- Read in the exam schedule, course announcements, email reminders
- Monthly AI budget per teacher

</td>
<td width="33%" valign="top">

### 🏫 For schools and admins
- Own installation per school with its own database, branding and registration rules
- Admin centre: subjects, classes, courses, people, exams, inbox, plans and codes, AI settings, legal texts
- Feature switches with a tester group, so new things can be tried before everyone gets them
- Monitoring with alerts, Sentry, audit log, security status, monthly report
- Zero-downtime updates with rollback, nightly backups with point-in-time recovery, staging system with anonymised data

</td>
</tr>
</table>

**Being tested right now** (switched on for the tester group first): study groups where students upload material and the AI builds a whole study pack, challenges and leaderboards for those who opt in, sharing with parallel classes, a shared exam calendar, the vocabulary and verb trainer, mock *Schularbeit*, a grade calculator, daily goals and invite links.

All features in detail (German): [docs/funktionen.md](docs/funktionen.md)

## 🧱 Tech stack

| Area | Used |
|---|---|
| Web app | [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript 5 |
| Runtime | Node.js 22+ |
| Database | PostgreSQL 17 with [Drizzle ORM](https://orm.drizzle.team), 60+ SQL migrations in `drizzle/` |
| Auth | [Better Auth](https://www.better-auth.com): one-time email code, password (argon2id), passkeys, optional two-factor login |
| AI | Anthropic SDK (Claude) with tool use, web search and the Batch API for cheaper background jobs; optional ElevenLabs for audio, transcripts and voice input |
| Editor | [Puck](https://puckeditor.com) page builder and Tiptap, about 38 block types |
| Maths | KaTeX, self-hosted (no CDN) |
| Monitoring | Sentry (only if configured, tunnelled through the app) |
| Web server | Caddy 2 with Let's Encrypt, a shared entrance with on-demand TLS for several installations |
| Deployment | Docker Compose: app, worker, PostgreSQL, zero-downtime switch; image built on the server or ready-made on GitHub (ghcr) |
| Testing | 120+ Playwright browser tests incl. a visual layout check, GitHub Actions, Dependabot |

Why it is built this way (German): [docs/entwicklung.md](docs/entwicklung.md#warum-es-so-gebaut-ist)

## 🚀 Quick start (local development)

You need Node.js 22+, Docker and Git.

```bash
git clone https://github.com/PuffyBooy/Prepped.git
cd Prepped && npm install
docker compose -f docker-compose.dev.yml up -d   # development database
```

Create `.env.local`:

```
DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen
BETTER_AUTH_SECRET=any-long-random-string-for-local-use-1234567890
BETTER_AUTH_URL=http://localhost:3000
```

Create the tables and an admin, then start (the scripts don't read `.env.local` themselves):

```bash
DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen npm run db:migrate
DATABASE_URL=postgres://sacrelernen:devpass@localhost:5432/sacrelernen ADMIN_BENUTZERNAME=admin ADMIN_PASSWORT=admin12345 npm run admin:erstellen
npm run dev
```

Open <http://localhost:3000>. The AI key and email settings are entered in the admin panel (*Admin → Einstellungen*).

| Command | Purpose |
|---|---|
| `npm run typecheck` | Type-check |
| `npm run lint` | Lint |
| `npm run build` | Production build |
| `npm run db:generate` | New migration after changing `lib/db/schema.ts` |

## 🖥️ Running it on a server

Prepped runs on any Linux server with Docker (Ubuntu 22.04/24.04 or Oracle Linux). It needs a domain and HTTPS; 1 CPU and 1–2 GB of RAM are enough.

```bash
git clone -b main https://github.com/PuffyBooy/Prepped.git ~/Prepped && cd ~/Prepped
sudo bash scripts/install.sh       # Docker, firewall, .env
bash scripts/deploy.sh             # build (or fetch the image from GitHub) and start
bash scripts/create-admin.sh       # create the admin account
```

- **Updates:** an auto-updater checks the branch every 2 minutes, waits for green tests on GitHub (and, if set up, for the image built there), and a small Caddy switch only routes traffic to the new version once it responds. The old one stays for rollback.
- **Workers:** PDFs, videos, transcripts and AI page building run in a separate container from the same image, so the site stays fast during big uploads.
- **Backups:** nightly plus point-in-time recovery (WAL archive), optionally encrypted with restic to a second server.
- **Staging:** `scripts/testsystem.sh` starts an isolated copy with anonymised data at `test.<domain>`.
- **Hardening:** automatic security updates and fail2ban via `scripts/haerten.sh`.
- **Several installations** on one server (for example prepped.at and a school), each with its own containers, database and backups.

Full step-by-step guide (German): [docs/betrieb.md](docs/betrieb.md) · Image from GitHub: [docs/server-image-von-github.md](docs/server-image-von-github.md) · Two installations: [docs/server-zwei-installationen.md](docs/server-zwei-installationen.md)

## 🔒 Privacy and security

Prepped collects as little data as possible and keeps it on its own server in the EU.

- No external fonts, scripts or CDNs; strict security headers with a nonce-based Content Security Policy
- AI requests only after consent; parents' consent for under-14s; tutor chats visible only to their owner, deleted after a set time
- Social features ("who is learning what", leaderboards) are off until you switch them on
- Passwords hashed with argon2id, API keys and email content encrypted in the database, secrets only in `.env`
- Row-level security on personal tables, server-side checks of every input and upload, rate limits, bot protection without third-party services, name filter
- "Download my data" and "Delete account" built in

Which services receive which data (Anthropic for AI, optionally ElevenLabs, Sentry, Google/Apple login) is listed in the privacy policy. Technical details (German): [docs/sicherheit.md](docs/sicherheit.md). Found a vulnerability? See [SECURITY.md](SECURITY.md).

## 🧪 Tests

`tests/e2e/` contains more than 120 Playwright browser tests. Mock servers stand in for the AI, ElevenLabs and email, so no keys are needed.

```bash
npm install --no-save playwright && npx playwright install chromium
TEST_DATABASE_URL=postgres://sl:sl@localhost:5432/sl_test tests/e2e/lauf.sh --frisch
```

> [!WARNING]
> `--frisch` resets the test database and `uploads/` and **deletes everything in them**. Only use it with a dedicated test database.

On GitHub, every pull request runs type-checking, lint (zero warnings), `npm audit` and the browser tests affected by the change, in up to 4 parallel parts against PostgreSQL 17. Pushes to `main` (and the label `alle-tests`) run the full suite.

## 📁 Project structure

```
├── app/            pages and server routes (Next.js App Router)
├── components/     UI building blocks (navigation, tutor, page blocks, wow moments)
├── lib/            logic: database, auth, content, AI and tutor tools, jobs, security
├── drizzle/        database migrations (SQL)
├── inhalte/        optional HTML topics (empty here), one folder per subject and topic
├── public/         static files: fonts, KaTeX, icons, formula sheet, service worker
├── demo/           click demo for GitHub Pages (no server needed)
├── weiche/         Caddy switch for zero-downtime updates
├── eingang/        shared entrance for several installations
├── scripts/        install, deploy, backup, hardening, staging, tools
├── tests/e2e/      Playwright tests and mock servers
└── docs/           documentation (German)
```

## 📚 Documentation

The detailed documentation is in German.

| File | Contents |
|---|---|
| [README.de.md](README.de.md) | this README in German, with every operational detail |
| [docs/funktionen.md](docs/funktionen.md) | all features, admin panel, page builder, practice, scheduling |
| [docs/betrieb.md](docs/betrieb.md) | server setup, auto-update, staging, daily operation, backup and restore |
| [docs/sicherheit.md](docs/sicherheit.md) | privacy, security headers, rate limits, hardening |
| [docs/entwicklung.md](docs/entwicklung.md) | architecture, database tables, local development, tests, click demo |
| [docs/email.md](docs/email.md) | email setup |
| [NEUES-THEMA.md](NEUES-THEMA.md) | adding a new topic as HTML pages |

## ⚖️ Legal

- **Operator:** prepped.at is run by a private person in Vienna, Austria. Imprint, privacy policy and terms of use are on the website: [Impressum](https://prepped.at/impressum) · [Datenschutz](https://prepped.at/datenschutz) · [Nutzungsbedingungen](https://prepped.at/nutzungsbedingungen). This repository contains the code, not the binding legal texts.
- **Not official:** Prepped is an independent project. It is not affiliated with or endorsed by the Austrian Ministry of Education, the SRDP/Matura authority or any school, unless a school runs its own installation.
- **Third-party data:** school names and locations come from Statistik Austria (“Schulen in Österreich”), addresses from the Austrian address register (BEV), both under CC BY 4.0. The SRDP formula sheet belongs to its owners.
- **Contributing:** see [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

All rights reserved. The source code is public so it can be viewed, but it may not be used, copied, modified or distributed without my written permission. Third-party libraries, fonts, data and learning material keep their own licences. Details: [LICENSE](LICENSE).

---

<p align="center"><sub>Built by <a href="https://github.com/PuffyBooy">Alexander Höbe</a> in Vienna · Be prepped. · Formerly known as <code>SacreLernen</code></sub></p>
