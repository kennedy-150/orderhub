# OrderHub — Team agreement

## Working rhythm
- Short daily check-in: what I did, what I'll do, what's blocking me.
- Work is tracked as issues; each one has a clear "done when…" line.
- Blockers are raised within half a day, not at the deadline.

## Git workflow
- `main` is always deployable. Work happens on short-lived branches: `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- Commit messages follow Conventional Commits (`feat: add delivery zones`).
- Every change goes through a pull request with at least one approving review.
- CI (lint, typecheck, tests, build) must be green before merging. Squash-merge to keep history readable.

## Definition of done
- [ ] Meets the acceptance criteria of the issue.
- [ ] Inputs validated with the shared Zod schemas; the API enforces permissions.
- [ ] Unit/integration tests added or updated; `npm test` passes.
- [ ] Loading, empty and error states handled in the UI; usable by keyboard and screen reader.
- [ ] No secrets committed; new env variables documented in `.env.example`.
- [ ] Docs updated if behaviour or setup changed.

## Code conventions
- TypeScript strict mode; no `any` (lint error).
- Money is integer kobo everywhere; format only at the edge with `formatNaira`.
- Shared rules (schemas, totals, cart maths) live in `@orderhub/shared`, never duplicated.
- API responses: `{ data, meta? }` on success, `{ error: { code, message, details?, requestId } }` on failure.
- Components stay small; data fetching goes through the hooks in `web/src/hooks/queries.ts`.

## Code review
- Review within one working day. Be kind and specific; suggest, don't command.
- Look for correctness, security (authorisation, validation), tests and readability, in that order.

## Communication
- Decisions that affect others are written down (in the PR or `docs/`).
- Disagreements are settled by trying the simplest option that meets the requirement; if still stuck, the tech lead decides and we move on.
