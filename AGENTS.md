# Ticketzy backend: guide for AI agents

API for a ticketing platform. Organizers publish events, buyers hold seats, pay (simulated) and get QR tickets, admins approve and refund.

Stack: NestJS monorepo, code-first GraphQL (Apollo), Mongoose and MongoDB, JWT, a `ws` gateway, Jest, npm. Needs Node 22+.

## Commands

```bash
npm run start:dev          # API (start:dev:batch for the batch app)
npm run build
npm test
npx tsc -p apps/ticketzy-api/tsconfig.app.json --noEmit
npx tsc -p apps/ticketzy-batch/tsconfig.app.json --noEmit
```

- `npm run lint` uses `--fix` and rewrites files.
- `npm run ai:check` makes real, billable AI calls.
- `seed:demo`, `reset:demo` and `migrate:*` write to the database. Never run them against a real one without the owner. See `RUN_IN_PRODUCTION.md`.

## Layout

- `apps/ticketzy-api/src/components/<name>`: modules (resolver, service, tests)
- `apps/ticketzy-api/src/libs`: DTOs, enums, schemas and shared rules
- `apps/ticketzy-batch`: scheduled jobs

## Working rules

- Keep changes small and follow the existing resolver, service and module pattern.
- Do not commit, and do not add dependencies, without asking.
- Never read `.env` or print secrets. `.env.example` has the variable names.
- Add tests when behavior changes. Tests, both `tsc` checks and the build must pass before you report.
- If `docs/ai/` exists (local notes, not in git), read `DECISIONS.md` before changing a rule and log new decisions there.

## Code rules

- User-facing errors come from the `Message` enum. `formatGraphQLError` is the only place that shapes what a client sees.
- Protect operations with `@Roles(...)` and `RolesGuard`. Organizer writes also use `ActiveOrganizerGuard`.
- Admin changes write an audit entry with field names only, never values.
- List queries take `page` and `limit` through `PageField` and `LimitField`.
- A new `Member` field must be classified in `member.privacy.spec.ts`.
- A new environment variable needs a parser in `libs/env.validation.ts`, a test and an entry in `RUN_IN_PRODUCTION.md`.
- Never log tokens, passwords, prompts or response bodies.

## Domain rules

- **Roles:** set only by the server. Only a `USER` with a verified email can buy. Organizers need admin approval. The first admin comes from `npm run seed`.
- **Stock:** seats and tickets change through one conditional `findOneAndUpdate`. There are no transactions.
- **Public events:** approved and not past their end time, decided by the clock and not by the batch job.
- **Money:** KRW only. `PAYMENT_MODE=simulated` is the only working mode.
- **Payouts:** due 3 days after the event ends. The status is computed, never stored.
- **Refunds:** whole orders, using the policy saved on the order. Non-refundable events need the buyer's confirmation at checkout.
- **Account deletion:** soft delete. The email can be reused after 30 days.
- **Password change:** raises `tokenVersion`, which ends older sessions.
- **AI:** off unless `AI_ENABLED=true`. It only advises, admins decide.
