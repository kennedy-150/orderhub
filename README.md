# OrderHub

A full-stack online ordering platform for a Lagos groceries & essentials store.
Customers browse the catalogue, build a cart, check out and pay with **Paystack**;
staff fulfil orders and manage stock from a dashboard; admins also manage prices and staff accounts.

| Layer | Stack |
| --- | --- |
| Web | React 19, TypeScript, Vite 7, Tailwind CSS v4, shadcn/ui, TanStack Query, React Router 7, **Formik** (validated by the shared Zod schemas), Recharts, Sonner |
| API | Node 22+, Express 5, TypeScript, Prisma 6, PostgreSQL, JWT (httpOnly cookie), Zod, Pino, Swagger UI |
| Shared | `@orderhub/shared` — types, Zod schemas, money/VAT/delivery maths, cart logic (used by both sides) |
| Payments | Paystack (initialize → redirect → verify + signed webhook), with a built-in **test checkout** when no key is set |
| Tests | Vitest everywhere; Supertest against a real Postgres for the API; Testing Library for the web |

```
orderhub/
├─ packages/shared/   # @orderhub/shared — schemas, types, pure business logic (+ tests)
├─ api/               # @orderhub/api — Express + Prisma (+ integration tests)
├─ web/               # @orderhub/web — React SPA (+ component tests)
├─ docs/              # architecture, security checklist, team agreement
├─ docker-compose.yml # Postgres (and optionally the API) for local use
└─ .github/workflows/ci.yml
```

## Quick start

Requirements: **Node 20.19+ (22 or 24 recommended)** and npm 10+. Docker is optional.

```bash
npm install

# 1. Environment files (never commit the real ones)
cp api/.env.example api/.env     # then set JWT_SECRET (see the comment in the file)
cp web/.env.example web/.env

# 2. A database — pick ONE:
npm run db:embedded              # no Docker: real Postgres in api/.pgdata (leave this terminal open)
# or
docker compose up -d             # Docker: Postgres 17 on port 5432

# 3. In another terminal: create tables and load demo data
npm run db:setup

# 4. Run API (http://localhost:3000) and web (http://localhost:5173)
npm run dev
```

API docs (Swagger UI): <http://localhost:3000/docs> · health check: <http://localhost:3000/health>

> **npm 11 note:** install scripts must be approved. The root `package.json` already allows Prisma,
> esbuild and embedded-postgres (`allowScripts`). If a fresh install complains, run
> `npm install-scripts approve <package>` for those packages.

### Demo accounts

All seeded accounts use the password **`Password123`**.

| Role | Email | Can |
| --- | --- | --- |
| Admin | `admin@orderhub.ng` | everything, incl. prices, deleting products, staff accounts |
| Staff | `staff1@orderhub.ng`, `staff2@orderhub.ng` | orders, stock, product details (not prices), customers |
| Customer | `customer1@orderhub.ng` … `customer10@orderhub.ng` | shop, pay, track own orders |

`npm run db:setup` clears and re-seeds: 6 categories, 44 products and 25 orders over the last two weeks.

## Payments

`PAYMENT_MODE` in `api/.env`:

- `auto` (default) — Paystack if `PAYSTACK_SECRET_KEY` is set, otherwise the test checkout.
- `mock` — always the built-in test checkout at `/payment/mock`: choose **Pay** or **Decline**. No network calls.
- `paystack` — always Paystack.

To switch on Paystack: put your **`sk_test_…`** key in `PAYSTACK_SECRET_KEY`, and in the Paystack dashboard set the webhook URL to
`<API_URL>/webhooks/paystack` (use a tunnel such as `ngrok http 3000` locally). Test card: `4084 0840 8408 4081`, any future expiry, CVV `408`, PIN `0000`, OTP `123456`.

Either way an order is only marked **PAID** by the server, after the webhook signature (HMAC-SHA512) or a server-side verify call confirms the amount. Processing is idempotent, so duplicate webhooks never double-count.

## Optional services (fallbacks built in)

| Feature | Set in `api/.env` | Without keys |
| --- | --- | --- |
| Product images on Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | stored in `api/uploads/`, served at `/uploads` |
| Emails (order confirmation, dispatch) via Resend | `RESEND_API_KEY`, `EMAIL_FROM` | printed to the API console |

On startup the API logs which mode each one uses: `payments=mock uploads=local email=console`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API (tsx watch) + web (Vite) together |
| `npm test` | shared, API and web test suites |
| `npm run typecheck` / `npm run lint` | TypeScript in all workspaces / ESLint |
| `npm run build` | API bundle (`api/dist`) + web bundle (`web/dist`) |
| `npm run db:embedded` | local Postgres without Docker (port 5432) |
| `npm run db:setup` | apply migrations + seed |
| `npm run db:studio -w @orderhub/api` | Prisma Studio |

### Tests

- **Shared (63):** money/VAT, delivery fees, cart maths, every Zod schema, phone validation.
- **API (52):** auth and roles, product CRUD and permissions, ordering (including the race for the last item in stock and transaction rollback), payments (webhook signature, idempotent concurrent webhooks, amount mismatch, mock and verify), reports, users and uploads. They run against real PostgreSQL: an embedded instance is started automatically (first run takes a minute or two), or set `TEST_DATABASE_URL` (`docker compose --profile test up -d` → `postgresql://orderhub:orderhub@localhost:5433/orderhub_test`).
- **Web (40):** Formik forms with the shared schemas (checkout, login, product), cart state and persistence, catalogue loading/empty/error states and debounced search, admin orders table and filters, protected routes, API client.

## Deployment (not done — notes for later)

- **API**: `api/Dockerfile` (build from the repo root: `docker build -f api/Dockerfile .`) runs `prisma migrate deploy` then starts. Works on Render/Railway/Fly. Set every variable from `api/.env.example`; in production with the web on another domain use `COOKIE_SECURE=true` and `COOKIE_SAMESITE=none`.
- **Web**: static build in `web/dist` with `VITE_API_URL` set. `web/vercel.json` (Vercel) and `web/public/_redirects` (Netlify) handle SPA routing.
- **Database**: any managed Postgres (Neon, Supabase, Render).

See [docs/architecture.md](docs/architecture.md), [docs/security-checklist.md](docs/security-checklist.md) and [docs/team-agreement.md](docs/team-agreement.md).
