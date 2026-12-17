# OrderHub — Security checklist

Reviewed against the OWASP Top 10 (2021). ✅ = done in code, ⬜ = to do at deployment.

## A01 Broken access control
- ✅ Every non-public route has `requireAuth` and, where needed, `requireRole` (`api/src/routes/index.ts`).
- ✅ Customers only see their own orders; another customer's order returns 404.
- ✅ Staff cannot change prices, delete products or manage staff (tested).
- ✅ Admins cannot deactivate or demote themselves.
- ✅ The UI hides actions by role, but the API is the enforcement point.

## A02 Cryptographic failures
- ✅ Passwords hashed with bcrypt (cost 12 in production).
- ✅ JWT signed with a secret of at least 32 characters, validated at startup.
- ✅ The token is stored in an `httpOnly`, `SameSite` cookie (`Secure` in production), never in localStorage.
- ⬜ Serve both apps over HTTPS only and set `COOKIE_SECURE=true`.

## A03 Injection
- ✅ All database access goes through Prisma (parameterised queries); the only raw SQL is the constant `SELECT 1` health probe.
- ✅ Every body, query and route parameter is validated with Zod; unknown fields are stripped.
- ✅ HTML emails escape user-provided values.
- ✅ React escapes output; no `dangerouslySetInnerHTML`.

## A04 Insecure design
- ✅ Prices, totals, VAT and delivery fees are computed on the server; the client only sends product ids and quantities.
- ✅ The payment amount comes from the database, and the webhook amount is checked against it.
- ✅ Stock decrements are atomic, so overselling is impossible (race tested).

## A05 Security misconfiguration
- ✅ `helmet` security headers; CORS allows only `CLIENT_URL` with credentials.
- ✅ JSON body limit of 100 kB; upload limit of 2 MB, image types only, checked by magic bytes as well as MIME type.
- ✅ Errors never leak stack traces; each carries a `requestId` for log lookup.
- ✅ Environment variables are validated at startup (the app refuses to boot with a weak config).

## A06 Vulnerable components
- ✅ `npm audit` runs in CI.
- ⬜ Turn on Dependabot or Renovate after the first push to GitHub.

## A07 Identification & authentication failures
- ✅ Login and signup are rate-limited (20 per 15 minutes per IP by default).
- ✅ Login errors are generic ("Invalid email or password").
- ✅ Deactivated users are rejected even if they hold a valid token.
- ✅ Password policy: at least 8 characters with a letter and a number.

## A08 Software & data integrity
- ✅ The Paystack webhook signature (HMAC-SHA512 over the raw body) is verified with `timingSafeEqual`.
- ✅ Webhook processing is idempotent.
- ✅ `package-lock.json` is committed and CI uses `npm ci`.

## A09 Logging & monitoring
- ✅ Structured logs (pino) with request ids; `authorization`, `cookie` and password fields are redacted.
- ✅ `/health` reports database status (503 when down).
- ⬜ Ship logs to a provider and alert on 5xx rates and failed payments.

## A10 SSRF
- ✅ The server only calls fixed hosts (Paystack, Cloudinary, Resend); no user-supplied URLs are fetched.

## Secrets
- ✅ `.env` files are gitignored; only `.env.example` files are committed.
- ✅ The frontend holds no secrets (only `VITE_API_URL`).
- ⬜ Rotate `JWT_SECRET` and use live Paystack keys only in the production environment's secret store.
