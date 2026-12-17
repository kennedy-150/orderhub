# OrderHub — Architecture

## System overview

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA<br/>(Vite, TanStack Query, Formik)"]
  end
  subgraph API["Express API (Node)"]
    MW["helmet · CORS · rate limit<br/>pino logs · auth · Zod validate"]
    R["Routes → Controllers → Services"]
  end
  DB[(PostgreSQL<br/>via Prisma)]
  PS["Paystack"]
  CL["Cloudinary<br/>(or local disk)"]
  EM["Resend<br/>(or console)"]

  SPA -- "JSON + httpOnly cookie" --> MW --> R
  R --> DB
  R -- "initialize / verify" --> PS
  PS -- "signed webhook" --> API
  SPA -- "redirect to checkout" --> PS
  R --> CL
  R --> EM
```

The repository is an npm-workspaces monorepo. `@orderhub/shared` holds everything both
sides must agree on: Zod schemas, types, money/VAT/delivery maths and cart logic. The
web validates forms with the same schemas the API enforces (through a small Formik ↔ Zod
adapter), so error messages and rules can never drift apart.

## Layers in the API

| Layer | Responsibility |
| --- | --- |
| `routes/` | URL → middleware chain (auth, role, validation) → controller |
| `middleware/` | `attachUser`/`requireAuth`/`requireRole`, `validate(schema)`, rate limit, upload limits, error handler |
| `controllers/` | HTTP only: read the validated input, call a service, shape `{ data, meta }` |
| `services/` | Business rules and Prisma access (orders, payments, products, reports, users) |
| `lib/` | Integrations and helpers: Paystack, storage, mailer, JWT, logger, `AppError` |

Every error leaves through one handler and has one shape:
`{ "error": { "code", "message", "details?", "requestId" } }`.

## Data model

```mermaid
erDiagram
  User ||--o{ Order : places
  Category ||--o{ Product : groups
  Order ||--|{ OrderItem : contains
  Product ||--o{ OrderItem : "ordered as"
  Order ||--o{ Payment : "paid by"

  User { string id PK; string email UK; string passwordHash; Role role; bool isActive }
  Category { string id PK; string name UK; string slug UK }
  Product { string id PK; string slug UK; int priceKobo; int stock; bool isActive; string imageUrl }
  Order { string id PK; string reference UK; OrderStatus status; int subtotalKobo; int vatKobo; int deliveryFeeKobo; int totalKobo }
  OrderItem { string id PK; string name; int unitPriceKobo; int qty }
  Payment { string id PK; string reference UK; PaymentStatus status; int amountKobo; json raw }
```

- **Money is always an integer number of kobo.** Totals = subtotal + 7.5% VAT + delivery fee by zone (Mainland ₦1,500, Island ₦2,000, Lekki–Ajah ₦2,500, Ikorodu–Epe ₦3,000; pickup free). Formatting to `₦4,500.00` happens only in the UI.
- Order items copy the product's name and unit price, so later price changes never rewrite history.
- Products are soft-deleted (`isActive = false`) so old orders still resolve.

## Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> PENDING: customer places order (stock reserved)
  PENDING --> PAID: webhook / verify confirms amount
  PENDING --> CANCELLED: customer or staff cancels (stock restored)
  PAID --> PREPARING
  PREPARING --> OUT_FOR_DELIVERY: email sent
  OUT_FOR_DELIVERY --> DELIVERED: email sent
  PAID --> CANCELLED
  PREPARING --> CANCELLED
```

### Concurrency

Placing an order runs in one database transaction. Each line decrements stock with a
conditional update (`UPDATE … SET stock = stock - qty WHERE id = ? AND stock >= qty`); if any
line affects zero rows the whole transaction rolls back and the API answers
`409 INSUFFICIENT_STOCK`. Two customers racing for the last item therefore cannot both win.
A test fires both requests at once and asserts exactly one success.

## Payment flow

```mermaid
sequenceDiagram
  actor C as Customer
  participant W as Web
  participant A as API
  participant P as Paystack
  C->>W: Pay ₦X
  W->>A: POST /orders (cart)
  A-->>W: order (PENDING)
  W->>A: POST /orders/:id/pay
  A->>P: transaction/initialize (amount from DB, not client)
  P-->>A: authorization_url
  W->>P: redirect
  C->>P: pays
  P-->>A: webhook charge.success (HMAC-SHA512 signed)
  A->>A: verify signature, check amount, mark PAID once
  P->>W: redirect to /payment/callback
  W->>A: POST /payments/verify (fallback if webhook is late)
  W->>A: poll GET /orders/:id until PAID
```

The webhook route reads the **raw body** (it is mounted before `express.json`) so the
signature is checked against the exact bytes Paystack signed. Marking a payment as
successful is a guarded `updateMany(where status = PENDING)`, which makes duplicate or
concurrent webhooks harmless. With no Paystack key, the same `processSuccessfulCharge`
path runs from the built-in test checkout.

## Web app

- Routing: React Router 7 data router. The admin area is lazy-loaded, so customers never
  download the dashboard or the charting library.
- Server state: TanStack Query (caching, polling of order status, optimistic status
  updates with rollback). Client state: the cart lives in a React context persisted to
  `localStorage` and validated on load.
- Auth: the JWT sits in an **httpOnly** cookie the JavaScript can't read; the UI asks
  `/auth/me` who is logged in. `ProtectedRoute` gates pages by role, and the API enforces
  the same rules again (the UI is never the security boundary).
- Accessibility: semantic landmarks, skip link, labelled controls, `aria-invalid` and
  `role="alert"` errors, focus-trapped dialogs, reduced-motion support, and a table
  alternative for the sales chart.

## Permissions matrix

| Action | Guest | Customer | Staff | Admin |
| --- | :-: | :-: | :-: | :-: |
| Browse products | ✓ | ✓ | ✓ | ✓ |
| Place / pay / cancel own pending order | | ✓ | | |
| View orders | | own only | all | all |
| Update order status | | | ✓ | ✓ |
| Create / edit products, stock, images | | | ✓ | ✓ |
| Change prices, delete products | | | | ✓ |
| View customers / reports | | | ✓ | ✓ |
| Manage staff accounts | | | | ✓ |

Asking for another customer's order returns **404** (not 403), so order ids can't be probed.
