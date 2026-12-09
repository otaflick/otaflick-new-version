# OTAFLICK

**Trade with confidence.** — Transaction-protection platform: Agree → Fund → Deliver → Approve → Release.

## Stack

| Area       | Tech                                                        |
| ---------- | ----------------------------------------------------------- |
| Frontend   | React 18 + Vite + Tailwind CSS v4 + React Router            |
| Backend    | Node.js (Express, ESM) — server-authoritative state machine |
| Database   | MongoDB (Mongoose)                                          |
| Payments   | `PaymentService` abstraction with a Mock provider           |
| Referrals  | Every user has a referral code; referrers earn a % of a referred user's first PRO subscription |

## Quick start

```bash
# 1. Install everything
npm run install:all

# 2. Start MongoDB (pick one)
mongod --dbpath /path/to/data          # local mongod
docker run -d -p 27017:27017 mongo:7   # docker
brew services start mongodb-community  # homebrew

# 3. Configure the server (defaults work out of the box)
cp server/.env.example server/.env

# 4. Run both apps
npm run dev
```

- Public site + web app: http://localhost:5173
- Admin dashboard: http://localhost:5174
- API: http://localhost:4000 (health: `/api/health`)
- Seeded admin: `admin@otaflick.com` / `Admin123!` (change in production!)

**Pricing & fees:** FREE accounts pay a 5% platform fee, PRO accounts 3% (capped
at ₦4,500 per transaction). PRO tiers: ₦1,000/1 month, ₦4,000/6 months,
₦7,000/12 months. Every user gets a referral code — the referrer earns 40% of a
referred user's first subscription payment, credited to their wallet. All values
are admin-configurable (Admin → Settings; referral stats under Admin → Referrals).

## Verify the engine works

```bash
cd server && npm test
```

Runs a full end-to-end smoke test against an in-memory MongoDB covering the
spec's success criteria (§92–96): complete transaction lifecycle, idempotent
webhooks, dispute + admin resolution, ledger/activity records, and
authorization checks.

## Architecture highlights (per spec §101 — "do not" list)

- **Frontend never controls state.** All transitions go through
  `server/src/services/StateMachine.js` with permission checks in routes.
- **Funding requires a verified provider webhook** (`/api/payments/webhook`,
  HMAC-signed, idempotent by event id — duplicates never double-fund).
- **Release only after provider payout confirmation** (`ReleaseService.js`).
- **Fees are configurable** — stored in the `Settings` collection, editable
  from the admin panel, never hard-coded.
- **Immutable ledger entries** (`LedgerEntry`) for every financial event.
- **Activity timeline + audit logs** record every important action, including
  privileged admin resolutions (reason required).
- **Payment provider abstraction** — swap `mock` for a real provider by
  implementing the same interface in `PaymentService.js`.
- **No wallet.** Money movement/custody is delegated to the payment provider
  layer; the platform owns transaction logic, terms, milestones, evidence,
  disputes and records.

## Key screens

| Route                      | Purpose                                            |
| -------------------------- | -------------------------------------------------- |
| `/`                        | Public homepage (hero, flow, pricing, trust)        |
| `/how-it-works`, `/pricing`, `/security`, `/faq` | Public pages |
| `/register`, `/login`      | Auth                                               |
| `/invite/:ref`             | Public invitation page (works without an account)  |
| `/app`                     | Dashboard (stats + recent transactions)            |
| `/app/transactions/new`    | 8-step create-transaction wizard                   |
| `/app/transactions/:ref`   | Transaction workspace (Overview / Agreement / Milestones / Messages / Activity / Dispute) |
| `/mock-pay/:reference`     | Simulated provider checkout (sandbox only)         |
| `/admin`                   | Admin: overview, transactions, disputes, settings, audit logs |

## Test flow (two browser windows)

1. Register as User A → **Create Transaction** (service, milestones).
2. Open the invitation link (shown on the transaction page) in another
   browser/profile → register as User B → **Accept**.
3. As A (buyer): **Fund Transaction** → you land on the sandbox checkout →
   **Simulate Successful Payment**.
4. As B (seller): **Submit Milestone**.
5. As A: **Approve** → **Release**. Watch the activity timeline and ledger.
6. To test disputes: repeat and hit **Open Dispute**, then resolve as the
   seeded admin at `/admin`.
