# Alma Cookies

## Repository layout

- `fe/`: Next.js storefront, browser-local configurator, photography guide, and frontend tests.
- `be/`: NestJS/PostgreSQL/Prisma private operational API.
- `desktop/`: Offline Windows cashier and owner operations, with a separate local SQLite database. See [desktop setup](docs/desktop.md).
- `docs/`: operational architecture and setup documentation.
- `deploy/`: existing Nginx integration examples; no live services are changed.

Frontend commands below run from `fe/` (`cd fe` first). Backend commands run from `be/`. Both applications run directly with Node.js; PostgreSQL is provisioned separately by the owner. Environment templates live only in `fe/` and `be/`. Source, public asset, and test paths in the storefront notes below are relative to `fe/`.

## Commerce and operations — current revision

The 2026 shopping builder now uses 14 cookies, 116 valid selling-price/net-weight combinations and 33 fixed parcel definitions. Parcel pricing sums selected jars plus one outer-packaging fee per parcel. Browser-local selections generate detailed WhatsApp enquiries to the owner-confirmed +62 851-8317-0436; opening WhatsApp does not confirm orders or reserve stock.

Admin now includes catalog publication, versioned recipes, FIFO production, packing, manual orders and dispatch cost summaries. Consumption reduces inventory balances; fully consumed receipt batches no longer trigger expiry alerts. The operations migration is required before using this revision. Review migrations and back up the target database before deployment. Local work does not authorize changes to the business database or VPS.

Read [`docs/commerce-flow.md`](docs/commerce-flow.md) for current rules, verification and limitations. The phase-1 and prototype notes below describe the earlier foundation; where they differ, the commerce document and this section take precedence. The old SVG example configurator is retained only for photo-guide mockups. Prices and WhatsApp logic now have frontend unit tests; real ledger behavior has opt-in isolated PostgreSQL integration coverage.

## Earlier foundation and preview notes

The admin workspace opens with a summary dashboard and responsive sidebar. Separate pages cover inventory search/filtering, receipts/opening stock with a pre-save review, materials/packaging, suppliers, units, and audit. Summary cards use real registered-item counts, zero incoming balances, recent activity, and recorded batch expiry dates—not simulated sales/profit. Expiry information is not a statement of remaining physical stock. Rebuild and restart the backend to load the new `/api/admin/dashboard` endpoint; no new database migration is needed for this UI revision.

`/admin` provides private login/logout, base units, suppliers, materials/packaging, purchase receipts, opening stock, batches/expiry, and audit history. Backend authorization protects every data request; no public registration or production seed credentials exist. Read [`docs/admin-foundation.md`](docs/admin-foundation.md) for setup, private admin provisioning, security, API, tests, and current limitations. Recipes, production, packing, parcels, orders, and profit reports are not yet implemented. Customer configurator data remains browser-local.

## Photography production guide

The lower-right “Panduan foto” link opens `/panduan-foto`, a dedicated Indonesian shooting guide with current website photo examples, credits, hero composition mockup, interactive jar/parcel SVG mockups shared with the configurator, camera/lighting recommendations, shot lists, compositing options, file naming, delivery specifications, and approval checklist. Examples are explicitly identified on the guide, without reintroducing stock badges on the storefront. The link hides while dialogs are open and on the guide itself. The guide does not save or modify customer recipes. Final assets/catalog still require Alma approval and frontend asset integration.

## Custom jar and parcel configurator

`/#racik` provides a local-only interactive prototype. One cookie type is allowed per jar. Parcel jar types/counts are fixed by typed fixtures in `src/lib/configurator.ts`; shoppers choose the cookie for each slot, not the parcel structure. Backend integration is being developed in `be/` within this repository; customer ordering and payments remain deferred.

All configurator options are explicitly named examples, with SVG simulation rather than claims about real Alma packaging or recipes. No price, weight, or availability is invented. Replace fixtures with verified catalog data and provide consistent jar/contents assets for photographic rendering later.

Complete recipes can be saved, reopened, and deleted in this browser (maximum 10). Storage failures are reported; saves are not orders/reservations and do not sync across devices. Switching packages keeps each package's draft for the current session; only explicitly saved complete recipes persist after reload. Catalog changes invalidate incompatible saved recipes. Run `npm run test:unit` for recipe validation and `npm run test:e2e` for browser flows.

Hero slides pair each photo with its own headline, eyebrow, and destination (collection, close-up study, gifting). Manual next/previous, indicators, and swipes use directional horizontal transitions; reduced-motion users get instant image changes. There is no autoplay.

Visible “Foto referensi” badges and “Design preview” banners have been removed at the owner's request. Photos remain third-party stock assets, not verified Alma products; source credits and shooting guidance remain in `public/references/SOURCES.md` and `src/lib/photo-references.ts`. Collection concepts and unavailable business details remain identified; removing display labels does not make this a verified production catalog.

A responsive Indonesian-first design preview built with Next.js App Router, TypeScript, Tailwind CSS, Motion, and Radix UI. Read `AGENTS.md` and `lastcrumb.com-design.md` for project directives and visual direction.

The expanded homepage includes a full-width photographic hero, brand strip, collection grid, selectable featured collection, interactive “Inside the jar” study, serving ritual, gifting, photographic sharing moment, brand note, horizontal journal, FAQs, and closing footer. The hero uses a manual three-photo gallery (jar, texture, gifting), with keyboard-accessible controls, touch swiping, a slide status, and reduced-motion support—no automatic rotation. Its overlaid navigation becomes solid charcoal on scroll; product-page navigation stays solid. The ritual is a serving concept, not a manufacturing claim. Journal cards use labeled reference photos—not scraped Instagram posts, testimonials, or invented staff stories. Native horizontal scrolling, arrow controls, and reduced-motion support keep exploration accessible without scroll hijacking.

## Run locally

Requires Node.js 22 LTS and npm.

```sh
cd fe
npm ci
npm run dev
```

Open http://localhost:3000. To use another port: `npm run dev -- --port 3100`.

## Checks

```sh
npm run lint
npm run typecheck
npm run format:check
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts a development server on localhost port 3100. Tests cover desktop and mobile filtering, product routes, saved-list persistence, dialogs, FAQ, reduced-motion use, and mobile navigation. There is no financial calculation or WhatsApp generation logic yet, so no unit-test suite for those features is installed.

At initial setup, `npm audit --omit=dev` reports zero production advisories. The full audit reports 16 moderate development-tool advisories tracing to transitive `minimatch` dependencies in the ESLint ecosystem. A nonbreaking `npm audit fix` does not resolve them; do not use the suggested forced ESLint downgrade, which would break the current lint setup. Recheck upstream fixes when updating dependencies.

## Preview content and launch blockers

**This is not a live commerce site.** All three collection records are explicitly labeled concepts, not verified products. Main visuals now use locally hosted Pexels reference photos with Next.js responsive image optimization, not Alma product photography or final packaging. Every image is labeled as a reference. The plain text brand treatment is temporary—not a recreation of the original script logo. Proposed brand copy is awaiting approval. No prices, ingredients, reviews, certifications, shipping promises, payment, or WhatsApp number have been invented.

Photography guidance is documentation-only: source IDs, credits, and license notes are in `public/references/SOURCES.md`; shooting briefs are in `src/lib/photo-references.ts`. There are no floating guide controls. Jar collections show jars containing cookies, gifting shows a cookie box, detail controls select distinct photographs, and all journal cards have contextual reference photos. The first journal story is a generic serving moment, not an invented Alma staff story. Stock recipes and seasonal decorations are not Alma product claims. Real closed/open Alma packaging photography is still required.

The interactive “Pilihan saya” feature is a local inspiration list, not a cart. It stores collection slugs in browser local storage, with no backend submission. Orders are deliberately not enabled. The only external contact destination is the Instagram account supplied by the user.

Before launch:

- Supply approved logo assets and real product/packaging/team photography.
- Replace concept records in `src/lib/collections.ts` with verified products and stock references with approved Alma photographs.
- Confirm names, prices, weights, variants, ingredients, allergens, availability, storage, and delivery details.
- Approve brand copy and confirm website language.
- Confirm the ordering/payment flow before implementing a real cart or WhatsApp handoff.
- Choose and license final fonts; the preview uses system Arial and Georgia and downloads no third-party fonts.
- Add appropriate business policies and legal/contact information.
- Remove the visible preview notices and change the noindex metadata only when production content is approved.

## VPS deployment

Run frontend and backend directly with Node.js under a process supervisor of your choice, using your separately managed PostgreSQL. No Docker or root environment file is required. Configure private `be/.env` and `fe/.env.local` using their respective templates; see [`docs/admin-foundation.md`](docs/admin-foundation.md) for migrations and private admin provisioning. Check port availability first and keep both applications bound to localhost.

```sh
# Backend, from be/ after configuring its private .env:
npm ci
npm run db:generate
npm run db:migrate
npm run build
npm start

# Frontend, in a separate terminal from fe/ after configuring .env.local:
npm ci
npm run build
npm start -- --hostname 127.0.0.1 --port 3000
```

Use a non-root service account, configure restarts and health monitoring, and keep `fe/.next/cache` writable and preserved between releases where possible. Frontend `/api/health` checks frontend availability; backend `/api/health` also checks the database. Back up PostgreSQL before migrations. Never use a production database for test suites.

Review `deploy/nginx.conf.example` and integrate its proxy locations into your existing domain/TLS configuration. The example domain is a placeholder and the HTTP example is not production HTTPS configuration. Keep your current certificate management; do not replace it blindly. Test configuration with `nginx -t` before an authorized reload. Do not expose the app port publicly or introduce blanket HTML caching.

For upgrades, build a new release, apply reviewed migrations, and restart applications using your chosen supervisor. Retain the prior release for application rollback; database migrations need a separate recovery plan. No live deployment, PostgreSQL service changes, Nginx modification, certificate issuance, or remote Git push is performed by this setup.
