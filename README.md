# Startup Advisor

Helps founders in India run their startup: a dashboard, goal tracker, stage-based checklists, and finance, fundraising, team and legal modules. Each startup has a private workspace with owner, admin and member roles.

## Run it locally

Needs Node 22+ and PostgreSQL. Create two databases, one for the app and one for tests.

```bash
cp .env.example .env
```

Edit `.env`: set the database URLs and `BETTER_AUTH_SECRET`.

```bash
npm install
```

```bash
npm run db:migrate
```

```bash
npm run db:seed
```

```bash
npm run dev
```

The seed command prints a demo login. With `MAIL_DIR=.mail`, emails (sign-up confirmation, invitations, password reset) are written to that folder instead of being sent; open the newest file and follow its link.

## Checks

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run test:e2e
```

`npm test` and `npm run test:e2e` add test rows to the database in `TEST_DATABASE_URL`, so point it at a database you don't care about. The end-to-end tests also need Chromium (`npx playwright install chromium`).

## Deploy on Railway

1. Create a project from this repository. Railway builds it with the `Dockerfile`.
2. Add a PostgreSQL service.
3. Set these variables on the app service:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `BETTER_AUTH_SECRET` | output of `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | the app's public `https://` address |
| `SMTP_URL` | from your email provider |
| `EMAIL_FROM` | a sender address your provider has verified |

Do **not** set `MAIL_DIR` in production. Without working email, nobody can confirm their account.

Some hosts and plans block outgoing SMTP ports. If emails don't arrive, check that first.

Database migrations run automatically each time the app starts.
