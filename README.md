<p align="right"><sub><b>🇬🇧 English</b> · <a href="README.de.md">🇦🇹 Deutsch</a></sub></p>

<p align="center">
  <img src="docs/assets/banner.svg" alt="Prepped: self-hosted learning platform for schools, with an AI tutor" width="100%">
</p>

<p align="center">
  <a href="https://prepped.at"><img src="https://img.shields.io/badge/Live-prepped.at-ff7a59?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live at prepped.at"></a>
  <a href="https://puffybooy.github.io/Prepped/"><img src="https://img.shields.io/badge/Try_the-click_demo-0f1b33?style=for-the-badge&logo=githubpages&logoColor=white" alt="Click demo"></a>
  <a href="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml"><img src="https://github.com/PuffyBooy/Prepped/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
</p>

**Prepped** is a learning platform that a school runs on its own server. Study material, flashcards, practice tests and exam planning live in one place, and an **AI tutor** answers questions about exactly the lesson a student is looking at. Teachers manage classes, hand out worksheets and build interactive study pages in the browser, with AI if they want.

It started as a project for my own school (Sacré Coeur Vienna) and now runs at **[prepped.at](https://prepped.at)**. The [roadmap](docs/plan-mega.md) turns it into one platform for many schools.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/dashboard.jpg" alt="Student dashboard with upcoming exams and subjects"></td>
<td width="50%"><img src="docs/screenshots/lesson.jpg" alt="Interactive lesson page with a practice exercise and the AI tutor button"></td>
</tr>
<tr>
<td align="center"><sub>Dashboard: upcoming exams and subjects at a glance</sub></td>
<td align="center"><sub>Lesson page with randomised practice and the AI tutor</sub></td>
</tr>
</table>

<sub>The interface is in German, since the platform is built for Austrian schools.</sub>

## ✨ Highlights

<table>
<tr>
<td width="33%" valign="top">

### 🎓 For students
- Exam overview with checklist and a study plan up to exam day
- Lessons, spaced-repetition flashcards, randomised exercises and timed mock tests with an estimated grade
- AI tutor for your own material: snap a photo of your notes, practise out loud, or ask "explain it to me"
- Latin translation trainer, maths with KaTeX and the official formula sheet
- Quick search (`Ctrl+K`), guided tour, installable as a phone app

</td>
<td width="33%" valign="top">

### 🧑‍🏫 For teachers
- Classes and courses with class codes, invite links and student accounts
- Worksheets with deadlines, pass thresholds in % and optional bonus tasks, CSV export
- Page builder: upload PDFs, photos, Word, PowerPoint, GoodNotes or videos and assemble pages from blocks
- AI page generation from your own material, with a monthly budget per teacher
- Import the exam schedule, email reminders, course announcements

</td>
<td width="33%" valign="top">

### 🛠️ For admins
- Admin panel for subjects, classes, courses, people, exams, inbox and settings
- Health and backup status, self-test, monitoring with alerts, audit log, monthly email report
- Zero-downtime updates, rollback to the previous version and a staging system with anonymised data

</td>
</tr>
</table>

All features in detail (German): [docs/funktionen.md](docs/funktionen.md)

## 🧱 Tech stack

| Area | Used |
|---|---|
| Web app | [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript 5 |
| Runtime | Node.js 22+ |
| Database | PostgreSQL 17 with [Drizzle ORM](https://orm.drizzle.team), SQL migrations in `drizzle/` |
| Auth | [Better Auth](https://www.better-auth.com), argon2id password hashes, optional two-factor login |
| AI | Anthropic SDK (Claude); optional ElevenLabs for podcasts, transcripts and voice input |
| Semantic search | `@huggingface/transformers` with a small on-server model (off by default) |
| Maths | KaTeX, self-hosted (no CDN) |
| Web server | Caddy 2 with Let's Encrypt, or an existing nginx |
| Deployment | Docker Compose: app, worker, PostgreSQL, zero-downtime switch, Caddy |
| Testing | 50+ Playwright browser tests, GitHub Actions, Dependabot |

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
git clone -b main https://github.com/PuffyBooy/Prepped.git ~/SacreLernen && cd ~/SacreLernen
sudo bash scripts/install.sh       # Docker, firewall, .env
bash scripts/deploy.sh             # build and start
bash scripts/create-admin.sh       # create the admin account
```

- **Updates:** an auto-updater pulls `main` every 2 minutes. A small Caddy switch only routes traffic to the new version once it responds, and keeps the old one for rollback.
- **Workers:** page rendering and background jobs (PDFs, videos, transcripts, AI page building) run in separate containers from the same image, so the site stays fast during big uploads.
- **Backups:** nightly plus point-in-time recovery (WAL archive), optionally encrypted with restic to a second server.
- **Staging:** `scripts/testsystem.sh` starts an isolated copy with anonymised data at `test.<domain>`.
- **Hardening:** automatic security updates and fail2ban via `scripts/haerten.sh`.
- **Multiple installations** on one server, each with its own containers, database and backups, behind a shared Caddy entrance with on-demand TLS.

Full step-by-step guide (German): [docs/betrieb.md](docs/betrieb.md) · Two installations: [docs/server-zwei-installationen.md](docs/server-zwei-installationen.md)

## 🔒 Privacy and security

Prepped is designed to collect as little data as possible and keep it on the school's own server.

- No external fonts, scripts or CDNs; strict security headers with a nonce-based Content Security Policy
- AI requests are only sent after consent; tutor chats are visible only to their owner, with a configurable retention period
- Secrets only in `.env`; passwords hashed with argon2id, API keys and email content encrypted in the database
- Row-level security on personal tables, server-side validation of every input and upload, rate limits, bot protection without third-party services
- "Download my data" and "Delete account" built in; privacy policy and imprint maintained in the admin panel

Details (German): [docs/sicherheit.md](docs/sicherheit.md)

## 🧪 Tests

`tests/e2e/` contains more than 50 Playwright browser tests. Mock servers stand in for the AI, ElevenLabs and email, so no keys are needed.

```bash
npm install --no-save playwright && npx playwright install chromium
TEST_DATABASE_URL=postgres://sl:sl@localhost:5432/sl_test tests/e2e/lauf.sh --frisch
```

> [!WARNING]
> `--frisch` resets the test database and `uploads/` and **deletes everything in them**. Only use it with a dedicated test database.

On GitHub, every pull request and push to `main` runs type-checking, lint (zero warnings), `npm audit` and the full browser test suite against PostgreSQL 17.

## 📁 Project structure

```
├── app/            pages and server routes (Next.js App Router)
├── components/     UI building blocks (header, tutor, navigation, page blocks)
├── lib/            logic: database, auth, content, AI, jobs, security
├── drizzle/        database migrations (SQL)
├── inhalte/        learning content as HTML, one folder per subject and topic
├── public/         static files: fonts, KaTeX, icons, formula sheet, service worker
├── demo/           click demo for GitHub Pages (no server needed)
├── weiche/         Caddy switch for zero-downtime updates
├── eingang/        shared entrance for several installations
├── scripts/        install, deploy, backup, hardening, staging, tools
├── tests/e2e/      Playwright tests and mock servers
└── docs/           documentation and plans (German)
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
| [docs/plan-mega.md](docs/plan-mega.md) | roadmap: Prepped for every school |

## 📄 License

All rights reserved. The source code is public so it can be viewed, but it may not be used, copied, modified or distributed without my written permission. Third-party libraries, fonts and learning material keep their own licences. Details: [LICENSE](LICENSE).


---

<p align="center"><sub>Built by <a href="https://github.com/PuffyBooy">Alexander Höbe</a> in Vienna · Formerly known as <code>SacreLernen</code></sub></p>
