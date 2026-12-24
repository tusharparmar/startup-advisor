# Startup Advisor

Web app that helps founders run their startup: management modules for the core areas of the business, stage-based checklists of what to take care of, and a goal tracker that ties them together.

**Status: not scaffolded yet.** Everything below is the agreed target. When reality diverges, update this file in the same change.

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
- PostgreSQL with Prisma
- Tailwind CSS and shadcn/ui
- Better Auth, with its organization plugin for workspaces, members and invitations
- Zod for validation
- Vitest (unit and integration), Playwright (end-to-end)
- npm, Node 22+

Next.js, Prisma and Better Auth change between major versions. Check the docs for the installed version rather than relying on memory.

## Commands

Create these scripts when scaffolding, and keep the names:

```bash
npm run dev          # start the dev server
npm run build        # production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest
npm run test:e2e     # Playwright
npm run db:migrate   # create and apply a dev migration
npm run db:seed      # load demo data
```

## Structure

```
prisma/                 schema, migrations, seed
src/app/(auth)/         sign in, sign up, accept invitation
src/app/w/[workspace]/  dashboard and one folder per module
src/modules/<module>/   one per area: goals, guidance, finance, fundraising, team, legal
  queries.ts            reads
  actions.ts            server actions (writes)
  schema.ts             Zod schemas
  logic.ts              pure calculations, no I/O
  components/
src/content/checklists/ checklist content, one typed file per stage
src/components/ui/      shadcn/ui components
src/lib/                db client, auth, permissions, money, dates
e2e/                    Playwright tests
```

Modules may import another module's `queries.ts` and `logic.ts`, not its actions or components. Shared code goes in `src/lib` or `src/components`.

## Rules

### Workspace isolation and permissions
This is the most important rule: one startup must never see another's data.
- Every table holding workspace data has a `workspaceId`, and every query filters on it, including lookups by id.
- Every query and server action starts with the shared permission helper in `src/lib`, which checks the session, membership and role. Never trust a workspace id or role sent by the client.
- Roles: **owner** (everything, including members and deletion), **admin** (edit all modules), **member** (edit goals and checklists; no access to finance, fundraising, salaries or the cap table unless granted).
- Enforce permissions on the server. Hiding a button is not enough.

### Data
- Money is stored as integer minor units plus a currency code, never as a float. Don't add amounts in different currencies.
- Equity and percentages use `Decimal`, never a float.
- Store timestamps in UTC. Store due and filing dates as date-only values so they don't shift by time zone.
- Change the schema only through Prisma migrations. Never edit a migration that has been merged.

### Calculations
- Net burn = average monthly cash out minus cash in, over the last 3 full months.
- Runway in months = cash balance / net burn. If net burn is zero or negative, show "not burning cash", not infinity or a negative number.
- With less than 3 full months of data, use what exists and label the result an estimate.
- Keep these in `logic.ts` with unit tests, and use the same function everywhere the number appears.

### Guidance content
- Checklist items have a stable `id`. Progress is stored against it, so never reuse or rename one.
- Each item says what to do, why it matters and which module it relates to.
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

## Build order

1. Scaffold, database, auth, workspaces and roles
2. Goals
3. Guidance checklists
4. Finance & runway
5. Fundraising, Team & hiring, Legal & compliance
6. Dashboard

Finish one step, with tests, before starting the next.
