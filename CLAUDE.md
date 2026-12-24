# Startup Advisor

Web app that helps founders in India run their startup: management modules for the core areas of the business, stage-based checklists of what to take care of, and a goal tracker that ties them together.

**Status: v1 is built.** When the code and this file diverge, update this file in the same change.

## Product

Each startup has a private **workspace** with members. A user can belong to several workspaces.

| Area | v1 scope |
|---|---|
| Dashboard | Runway, goals at risk, upcoming deadlines, next checklist items |
| Goals | Objectives with measurable key results, owner, due date, status, progress history |
| Guidance | Curated checklists by stage: idea, MVP, launch, growth |
| Finance & runway | Cash balance, income and expenses, budget, burn rate, runway |
| Fundraising | Rounds, investor pipeline, basic cap table, data room checklist |
| Team & hiring | People, roles, hiring pipeline, onboarding |
| Legal & compliance | Incorporation, contracts, IP, tax and filing deadlines |

How the areas connect:
- A goal can link to a module, and a checklist item can be turned into a goal.
- Key results are updated manually or read from a module metric (e.g. runway months). Never store a second copy of a module metric.
- A workspace has one current stage. Changing stage never deletes checklist progress.

Out of scope for v1 unless asked: AI-generated advice, billing, bank or accounting integrations, native mobile apps.

## Stack

- Next.js (App Router), React, TypeScript in strict mode
- PostgreSQL with Prisma 7 (`@prisma/adapter-pg`, client generated into `src/generated/prisma`)
- Tailwind CSS with a small set of our own components in `src/components/ui` (not shadcn/ui)
- Better Auth, with its organization plugin for workspaces, members and invitations
- Email over SMTP (nodemailer); `MAIL_DIR` writes mail to files in development
- Deployed as a Docker image (`Dockerfile`), e.g. on Railway
- Zod for validation
- Vitest (unit and integration), Playwright (end-to-end)
- npm, Node 22+

Next.js, Prisma and Better Auth change between major versions. Check the docs for the installed version rather than relying on memory.

## Commands

See `README.md` for setup. Tests add rows to `TEST_DATABASE_URL`; they never reset it.

```bash
npm run dev          # start the dev server
npm run build        # production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest
npm run test:e2e     # Playwright
npm run db:migrate   # create and apply a dev migration
npm run db:deploy    # apply migrations (production)
npm run db:seed      # load demo data
```

## Structure

```
prisma/                 schema, migrations, seed
src/app/(auth)/         sign in, sign up, password reset, accept invitation
src/app/onboarding/     create a workspace
src/app/w/[workspace]/  dashboard and one folder per module
src/modules/<module>/   goals, guidance, finance, fundraising, team, legal, workspace
  queries.ts            reads
  actions.ts            server actions (writes)
  schema.ts             Zod schemas
  logic.ts              pure calculations, no I/O
src/content/            checklists (one file per stage) and data room list
src/components/         shared UI; `action-form.tsx` wraps every server-action form
src/lib/                db, auth, mail, permissions, workspace guard, money, dates, fields
test/, src/**/*.test.ts integration and unit tests
e2e/                    Playwright tests
```

Modules may import another module's `queries.ts` and `logic.ts`, not its actions. Shared code goes in `src/lib` or `src/components`.

## Rules

### Workspace isolation and permissions
This is the most important rule: one startup must never see another's data.
- Every table holding workspace data has a `workspaceId`, and every query filters on it, including lookups by id.
- Queries and pages start with `requireWorkspace` (`src/lib/workspace.ts`); server actions go through `runAction` (`src/lib/action.ts`). Never trust a workspace id or role sent by the client.
- Ids referenced from a form (owner, round, role) must be checked to belong to the same workspace.
- Finance figures are sensitive wherever they appear, including goal key results linked to a metric.
- Roles: **owner** (everything, including members and deletion), **admin** (edit all modules), **member** (edit goals and checklists; no access to finance, fundraising, salaries or the cap table unless an owner grants view access; team and legal are read only, without pay, emails or candidates).
- Enforce permissions on the server. Hiding a button is not enough.

### Data
- The default currency is INR, locked once amounts exist. "Today" is the date in Asia/Kolkata.
- Money is stored as integer minor units plus a currency code, never as a float. Don't add amounts in different currencies.
- Equity and percentages use `Decimal`, never a float.
- Store timestamps in UTC. Store due and filing dates as date-only values so they don't shift by time zone.
- Change the schema only through Prisma migrations. Never edit a migration that has been merged.

### Calculations
- Net burn = average monthly expenses minus income, over the last 3 full months. Money raised or borrowed (`funding`) adds to cash but is not part of burn.
- Cash balance = latest recorded bank balance plus entries after its date.
- Runway in months = cash balance / net burn. If net burn is zero or negative, show "not burning cash", not infinity or a negative number.
- With less than 3 full months of data, use what exists and label the result an estimate.
- Keep these in `logic.ts` with unit tests, and use the same function everywhere the number appears.

### Guidance content
- Checklist items have a stable `id`. Progress is stored against it, so never reuse or rename one.
- Each item says what to do, why it matters and which module it relates to.
- Don't add due dates, fees or thresholds to content without verifying them.
- Legal, tax and financial items are general information, not professional advice. Show that notice in the UI, note where rules vary by country, and never invent deadlines or legal requirements.

### Code
- Server components by default; use `"use client"` only for interactivity.
- Validate all input on the server with Zod.
- No `any`. Prefer clear names over comments.
- Every page needs loading, empty and error states. Empty states should tell the founder what to do first.
- UI must work on mobile and with a keyboard, with labelled form fields.
- Never commit secrets. Keep `.env.example` up to date, and don't log financial or personal data.

## Testing

- Unit test everything in `logic.ts`, including zero, negative and missing data.
- For each module, test that a user from another workspace, and a member without the right role, are refused.
- End-to-end tests cover: sign up and create a workspace, invite a member, create and update a goal, complete a checklist item.
- Before calling work done, run `npm run lint`, `npm run typecheck` and `npm test`.

## Not built yet

- Editing transactions, rounds (other than status), documents and deadlines (delete and re-add)
- File uploads (documents are links)
- AI advice, billing, bank or accounting integrations

@AGENTS.md
