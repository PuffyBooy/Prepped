# Contributing · Mitmachen

**English:** Thanks for your interest in Prepped! The code is public so it can be viewed, but it is **not open source**
(see [LICENSE](LICENSE)). That means:

- **Pull requests** from outside are not merged without prior agreement. If you have an idea for a change, open an
  issue first and describe it.
- **Bug reports and ideas** are welcome as GitHub issues. If you use prepped.at, the feedback button in the app is
  usually quicker.
- **Security problems** never go into public issues: see [SECURITY.md](SECURITY.md).
- **Schools** that want their own installation: <https://prepped.at/fuer-schulen>.

**Deutsch:** Danke für dein Interesse an Prepped! Der Code ist zum Anschauen öffentlich, aber **nicht Open Source**
(siehe [LICENSE](LICENSE)). Das heißt:

- **Pull Requests** von außen werden ohne vorherige Absprache nicht übernommen. Wenn du eine Idee hast, mach zuerst ein
  Issue auf und beschreib sie.
- **Fehler und Ideen** gerne als GitHub-Issue. Wenn du prepped.at nutzt, geht es über den Feedback-Knopf in der App
  meist schneller.
- **Sicherheitslücken** nie in öffentlichen Issues: siehe [SECURITY.md](SECURITY.md).
- **Schulen**, die eine eigene Installation wollen: <https://prepped.at/fuer-schulen>.

## For the project itself · Für das Projekt selbst

How development works here (German): [docs/entwicklung.md](docs/entwicklung.md). In short: TypeScript, `npm run
typecheck` and `npm run lint` must pass without warnings, new behaviour gets a Playwright test in `tests/e2e/`, database
changes go through a migration (`npm run db:generate`), and every pull request runs the checks on GitHub before it can be
merged.
