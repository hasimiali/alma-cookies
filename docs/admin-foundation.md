# Admin foundation — phase 1

## Implemented scope

### Admin workspace

All seven previously native dropdowns now use Alma-styled Radix controls (shadcn-style Select and Popover + Command composition), shared in `fe/src/components/ui/dropdown.tsx`. Item and supplier pickers support search; items also match SKU. Short lists support keyboard selection/typeahead, selected indicators, Escape dismissal, and focus restoration. Form names, required selection checks, and reset behavior are preserved. Radix may render an invisible native select for its form bridge; no native dropdown is presented to the user. Searchable controls open and focus their picker when a required empty selection blocks submission. Reduced-motion preferences disable dropdown animation.

`/admin` now opens an operational summary with registered material/packaging counts, zero incoming-balance items, suppliers, latest receipts, and recent audit activity. A fixed desktop sidebar and accessible mobile drawer link to `/admin/persediaan`, `/admin/penerimaan`, `/admin/bahan`, `/admin/supplier`, `/admin/satuan`, and `/admin/audit`. Navigation preserves the shell/session state and supports direct links and refresh.

The protected `GET /api/admin/dashboard` endpoint counts all recorded batches with expiry dates before today or within the next 30 UTC calendar days (inclusive), and returns up to eight earliest dated batches for attention. These are incoming records, not remaining physical stock or a food-safety determination. Missing dashboard data is identified as unavailable, never displayed as zero. Rebuild/restart the backend after pulling this change; no database migration is required.

Inventory supports local name/SKU search and type/zero-balance filters, plus mobile stock cards. Master entities have separate pages. Stock entry shows the selected base unit, requires a supplier only for purchases, and opens a review dialog before saving. Keep the form/request ID on a failed submission and inspect history before retrying. This review is not an order confirmation. Session expiry removes private content; load failures offer retry. Dashboard and layout browser tests use clearly isolated HTTP fixtures, never production records.

For browser validation without conflicting with an existing dev server, Playwright uses `.next-e2e/`; `NEXT_DIST_DIR=.next-check` can isolate a build check. Both directories are ignored. Set `PLAYWRIGHT_BASE_URL` only when intentionally testing an already-running frontend; otherwise the default test server remains localhost:3100. Do not provide real admin credentials to automated stock-writing tests against a business database.

One repository, independent npm packages: `fe/` (Next.js storefront and `/admin`) and `be/` (NestJS API, Prisma, PostgreSQL). Customer saved selections remain browser-local and are not orders. No public registration, payments, checkout, or customer order endpoint exists.

Admin supports **creating and listing** base units, suppliers, raw materials, and packaging; receiving purchases; entering opening stock; and viewing the latest 100 stock/audit entries. Editing, deactivation, reversal/correction, outgoing stock, expiry alerts, pagination, import, and user management are not implemented. Check carefully before recording real data. This is an initial operational foundation, not a finished ERP.

Raw materials use grams (`g`); packaging uses whole pieces (`pcs`). Create these units in Master with dimensions MASS and COUNT respectively. Kilogram conversion is manual for now. Each stock entry is one item/batch, with positive quantity, entire batch cost in IDR, reference, transaction date, optional expiry, and a supplier for purchases only. Opening entries require a count-sheet reference, not a purchase supplier. Different batches may share an invoice reference.

Quantities and money cross the API as decimal **strings**, persist as PostgreSQL numeric values, and aggregate in PostgreSQL, not JavaScript floating point. Stock and its audit entry commit together. Unique `requestId` prevents duplicate retries with the same ID (409, not silent success). On a timeout/error, inspect history before retrying or leaving the form: navigation/reload creates a new request ID. No update/delete API exists for ledger or audit rows. This is application-level append-only behavior, not protection against a database owner modifying records.

The current balance is incoming stock only, because consumption is not implemented. `incomingCost` is cumulative incoming cost, **not** spending cash flow, inventory valuation, COGS, or profit. No accounting valuation method is finalized. Recipes → production for stock/orders → packing → fixed parcel definitions → WhatsApp/web order requests → profit reporting remain future phases. Historical cost snapshots and allocations will be needed before financial reporting.

## Local setup

Requires Node.js 22 and PostgreSQL (tested with PostgreSQL 18). Use a dedicated database and database account; never use a production database for tests.

1. In `be/`, run `npm ci`, copy `.env.example` to private `.env`, and configure `DATABASE_URL` and `APP_ORIGIN`.
2. Run `npm run db:generate`, `npm run db:migrate`, and `npm run build`.
3. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` privately in the process environment. Use a unique password of at least 16 characters. Run `npm run admin:create`, then clear both variables. Do not place credentials in command arguments, scripts, Git, or shared logs. Provisioning refuses duplicate emails and never overwrites an account.
4. Run `npm start` in `be/`. Development alternative: `npm run dev` builds once and watches compiled output; rerun `npm run build` after TypeScript changes.
5. In `fe/`, run `npm ci`, copy `.env.example` to `.env.local`, then `npm run dev`.
6. Open `/admin` using the exact frontend origin configured as `APP_ORIGIN`. For port 3100 use `http://127.0.0.1:3100` consistently, not `localhost` in one place and `127.0.0.1` in another.

No production admin is seeded. Test users and inventory are only created in the isolated test database, not in application fixtures or migrations.

## Security and API contract

All `/api/admin` inventory/audit routes and session introspection/logout validate a server-side session and active admin on **every request**. The page shell/login form is public, but contains no private data. Passwords use per-password salted scrypt; random 256-bit session tokens are stored only as SHA-256 hashes. Sessions expire after eight hours. Logout revokes the current session. Cookies are HttpOnly, SameSite=Strict, scoped to `/api/admin`, and Secure in production. Production startup requires an HTTPS origin.

Every mutation, including login, requires an exact matching Origin header. CORS is not enabled. Protected responses are no-store. Login has a 10-attempt/15-minute limiter; behind the fixed frontend proxy it intentionally shares a bucket across admins. The limiter is process-local and resets after restart. Do not enable proxy trust or forward user-supplied IP headers blindly. Production edge rate limiting, monitoring, backup/restore testing, credential rotation/recovery, and a least-privilege database account remain deployment responsibilities. No password reset interface or MFA exists yet. To revoke all sessions or disable a compromised account, an authorized operator must manage the database privately.

Frontend `/api/admin/*` forwards to the fixed server-only `BACKEND_URL`; no secrets are exposed through NEXT_PUBLIC variables. Backend errors return validation/conflict messages rather than stack traces. Payload objects reject unexpected fields. Unknown item/supplier references fail before any partial stock/audit commit.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/admin/auth/login` | email/password → session cookie |
| GET | `/api/admin/auth/me` | current admin email |
| POST | `/api/admin/auth/logout` | revoke session, clear cookie |
| GET | `/api/admin/inventory` | units, suppliers, items/balances, latest 100 entries |
| POST | `/api/admin/units` | code, name, dimension |
| POST | `/api/admin/suppliers` | name, optional contact |
| POST | `/api/admin/items` | sku, name, MATERIAL/PACKAGING kind, unitId |
| POST | `/api/admin/stock` | requestId, itemId, RECEIPT/OPENING kind, quantity, totalCost, batch, occurredAt, reference; optional supplierId, expiresAt, note |
| GET | `/api/admin/audit` | latest 100 activities |

Dates use `YYYY-MM-DD`; UUID references are validated. Successful POST responses use 201; validation 400; session failures 401; origin mismatch 403; duplicate/foreign-key conflict 409; throttling 429. `/api/health` on the backend checks PostgreSQL availability; frontend `/api/health` checks only frontend health.

## Direct Node.js deployment

The owner provisions PostgreSQL separately. There is no Docker configuration or root environment file. Set the database connection and exact public HTTPS `APP_ORIGIN` in private `be/.env`. Set the internal `BACKEND_URL` in private `fe/.env.local`. Do not expose database credentials through frontend environment variables.

Install each package with `npm ci`. In `be/`, run `npm run db:generate`, back up the database, run `npm run db:migrate`, then `npm run build` and `npm start`. Provision an admin using `npm run admin:create` with privately supplied environment variables as described above. In `fe/`, run `npm run build`, then `npm start -- --hostname 127.0.0.1 --port 3000`. Choose verified available ports; the backend defaults to localhost:4000. Set `NODE_ENV=production` for the backend process in your supervisor configuration so secure cookies and HTTPS origin validation are enabled.

Use a non-root service account and a process supervisor with restart policies. Monitor both health endpoints and preserve a writable frontend image cache at `fe/.next/cache` across releases where possible. Keep the API reachable only locally and retain existing VPS Nginx and certificate management. Database backups, account permissions, and restore testing belong to the separately managed PostgreSQL setup. No live services are changed by these instructions. Retain prior application releases for rollback; migrations are not automatically reversed.

## Tests

- Backend: `npm run build`, `npm test`, `npm audit`.
- Integration: migrate an **isolated** PostgreSQL database, run API on localhost:4000 with origin `http://127.0.0.1:3100`, and execute `npx tsx --test tests/api.integration.ts` with `DATABASE_URL` and `ALLOW_TEST_DATABASE=yes`. This creates persistent test-only records in that isolated database.
- Frontend: lint, build, formatting, unit suite, and `npm run test:e2e -- --workers=2` from `fe/`.
- For authenticated browser coverage, set `BACKEND_URL`, `TEST_ADMIN_EMAIL`, and `TEST_ADMIN_PASSWORD` privately to an isolated test admin. Base `g` unit must exist. Authenticated tests skip explicitly if credentials are absent; public denial tests still run. Keep the API running unchanged through the browser suite to avoid resetting the limiter mid-test.
- Existing storefront reduced-motion hydration, LCP image, and smooth-scroll warnings remain known issues outside this phase; a passing browser suite does not mean those warnings have been fixed.

Dependency overrides pin patched multer 2.x and deepmerge-ts 8.x because the installed Nest/Prisma dependency ranges otherwise resolve high-severity advisories. Prisma generate, migration, API startup, and tests are checked with those overrides; revisit/remove when upstream ranges include patched releases.
