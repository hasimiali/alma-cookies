# Alma 2026 commerce and operations

The owner approved both customer and admin flows, dynamic parcel pricing, and WhatsApp enquiries to `6285183170436`. No payment gateway or customer checkout is introduced. WhatsApp opens a request for confirmation; it does not reserve stock or create a confirmed order.

## Source handling

The private `alma cookies 2026 FINAL new.xlsx` is an initial reference only. Never commit/upload the workbook, recipes, or HPP to the frontend repository. Public extraction uses `HARGA (FIX)` selling prices, `NETTO` row 32 target weights, and matching weights in `HARGA (TRY)`. Blank, zero, suspect prices and inconsistent weights are withheld. `KEMASAN PARCEL` defines outer-packaging selling prices; these are not inventory acquisition costs. Container codes are not cookie net weights. Source spellings are retained pending review. No stock or availability claims are inferred from the workbook.

## Customer

Choose jar or a fixed parcel structure, choose one cookie per slot, set quantity, review jar weights/prices and the outer packaging fee. Product subtotal excludes shipping. Saved configurations are browser-local and are repriced against the current catalog; unresolved selections cannot be sent. The WhatsApp message includes every slot, quantity, packaging and subtotal, and requests availability/shipping/payment confirmation. Public catalog is a deliberately allowlisted projection; no recipes or costs are sent.

## Operations

Admin maintains the public catalog, packaging links, recipes and draft/confirmed/dispatched/cancelled orders. Purchases/opening entries remain append-only. Production consumes real ingredient batches FIFO; packing consumes cookie grams plus physical packaging. All consumption must run atomically with sufficient-stock checks, a unique request ID, cost snapshots, and an audit entry. Quantities remain decimal strings; pcs are integral. Expired batches cannot be allocated automatically. Egg/packet ingredient units need explicit approved base-unit quantities; historical workbook prices are not physical stock.

Recorded production yield is in grams; labor/energy/other overhead is explicitly entered, not guessed. Packing snapshots the actual cost. Accepted orders snapshot current selling prices; dispatch must use matching packed stock and cannot be repeated. Revenue is not cash received, and a cost/margin summary is not an accounting profit report. Corrections/reversals and payments require additional explicit workflows rather than deleting history.

Never migrate the live database, seed physical inventory, or change the VPS as part of local development. Back up production before applying reviewed migrations. Frontend and backend are separate deployments even when the frontend is exported to its own repository.

## Current boundaries and local verification

Admin lists now offer search, result counts, 10/20/50 rows per page and previous/next navigation. Receipt, audit and operational history use protected server-side pagination across the complete ledger, independent of summary snapshots. Search is case-insensitive; operational history includes stored JSON fields, and dispatch searches also match the linked order. Catalog and master/inventory lists paginate their complete in-memory snapshot; picker options and stock calculations are never restricted to a displayed page. Search/page state is local to the mounted list rather than URL-persisted. No schema migration is needed for pagination; rebuild the backend for the new `/api/admin/lists/*` and `/api/admin/operations/history` endpoints.

Admin data grids use the shadcn/ui Table composition (MIT registry source, adapted to Alma CSS tokens) and TanStack Table v8 for column/header rendering and sorting state. Headers expose accessible sort directions. Local sorting runs before slicing pages; protected receipt/audit/operational endpoints sort the full matching database result with stable ID tie-breakers. Derived order status and linked-order report values are deliberately not sortable until their backend projections support it. Numeric cells align right; wide tables scroll inside a keyboard-focusable region. No shadcn theme/reset or generic brand styles are introduced. The TanStack adapter opts out of React Compiler memoization to avoid stale table state.

- Catalog editing uses a validated JSON editor rather than dedicated row forms. Recipes are entered manually; private Excel recipe import is not implemented.
- Packaging inventory items are selected explicitly for packing and parcel dispatch. No enforced jar-to-SKU mapping exists yet; admins must verify the physical choice.
- Orders without agreed shipping can be drafts but cannot be confirmed. There is no draft-edit workflow yet: cancel the draft and create the corrected record. Returns, reversals, stock adjustments, reservations and payment records are not implemented.
- Backdated consumption uses currently unconsumed lots received by the entered date and excludes lots expired today. This is not a reconstruction of historical balances or expiry eligibility.
- The bundled initial public catalog remains a fallback during backend failure. Confirm current prices and availability before accepting an enquiry.
- To run the PostgreSQL integration test, apply reviewed migrations only to an isolated local database whose name ends in `_test`, then run `npm test` from `be/` with `OPERATIONS_TEST_DATABASE_URL` explicitly set to that database. The test does not load `.env`; records remain for inspection. Coverage includes FIFO cost, insufficient-stock rollback, duplicate requests, concurrent consumption, dispatch, shipping confirmation, guard authorization, audit and the public catalog projection.
