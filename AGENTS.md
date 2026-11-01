# Alma Cookies — Agent Directives

## Scope and Source of Truth

These instructions apply to the entire repository. Read `lastcrumb.com-design.md` before making design or frontend changes. It contains the agreed Alma-specific visual direction; its historical filename does not mean the website should copy Last Crumb.

## Brand and Design

- Build a premium, warm, editorial cookie storefront—not a generic bakery template or a Last Crumb replica.
- Preserve Alma's original script wordmark, recognizable products and packaging, and personal hospitality.
- Use warm charcoal and ivory as the dominant palette, with small antique-gold accents. Avoid dominant yellow surfaces, gold gradients, heavy ornament, and competing script fonts.
- Let real product photography provide visual richness. Prioritize Alma's jars, cookies, and hampers rather than unrelated stock products.
- Use strong typography, generous space, restrained square controls, and clear shopping actions.
- Keep prices, quantities or net weights, availability, and delivery information easy to find.
- Never fabricate reviews, certifications, ingredients, sales figures, scarcity, or business claims. Clearly identify development placeholders and do not present them as verified production content.

## Dynamic Experience

- The website must feel responsive and dynamic, not merely static.
- Use CSS transitions for simple feedback and Motion for React for purposeful reveals, galleries, and panel transitions.
- Prioritize responsive product imagery, a gifting reveal, and smooth shopping interactions. Hero video is optional and depends on suitable real footage.
- Do not use scroll hijacking, autoplay sound, constant decorative movement, or custom cursors that impair usability.
- Respect reduced-motion preferences and provide still-image fallbacks for decorative video.
- Do not hide essential content or shopping actions behind hover, animation, or video playback.
- Preserve native scrolling and avoid unnecessary animation or 3D dependencies.

## Agreed Technical Direction

- Next.js with App Router and TypeScript.
- Tailwind CSS with CSS variables for shared design tokens.
- Motion for React plus CSS transitions for animation.
- Radix UI primitives where accessible interactive components are needed; style them to Alma rather than adopting generic component styling.
- Prefer server-rendered components; use client components only where interaction requires them.
- Start with typed local product data. Add a CMS only when editing requirements justify it.
- Catalog and WhatsApp enquiries are confirmed. Send accurate selections to +62 851-8317-0436; opening WhatsApp never confirms an order. Admin records accepted orders separately. Parcel price is the sum of chosen jars plus one outer-packaging selling price per parcel.
- Do not add a database, Redis, a separate API service, payment integration, or commerce platform without a demonstrated requirement and user approval.
- If WhatsApp ordering is confirmed, preserve selected items and quantities and generate an accurate message. Opening WhatsApp is not an order confirmation; distinguish product subtotals from shipping and final totals.

## Hosting and Deployment

- Target the user's VPS with its existing Nginx reverse proxy. Do not assume Vercel hosting or introduce a competing proxy such as Caddy.
- Run frontend and backend directly with Node.js, using the user's separately managed PostgreSQL. Docker is not part of the deployment direction. Keep environment configuration within `fe/` and `be/`, not the repository root.
- Bind frontend and backend ports to localhost behind Nginx; do not publicly expose them by default. Verify available ports before choosing them.
- Support restart policies, health checks, and a persistent writable Next.js image cache.
- Preserve the existing HTTPS setup. Use Let's Encrypt/Certbot only if certificates are not already managed another way.
- Forward the original host and protocol through Nginx. Cache versioned static assets appropriately; do not blanket-cache HTML or personalized responses.
- Do not alter live VPS services, proxy configurations, domains, or certificates without explicit authorization. Keep secrets out of source control.

## Accessibility, Performance, and Testing

- Build mobile-first with usable touch targets, readable text, keyboard navigation, and visible focus indicators.
- Dialogs and sheets need accessible names, appropriate focus handling, Escape dismissal, and focus restoration.
- Check text and essential control contrast in their actual rendered context. Do not rely on color alone for errors or selection.
- Serve responsive compressed imagery, reserve media dimensions, and lazy-load below-the-fold assets. Avoid heavy autoplay media on constrained connections.
- Keep content usable if animation fails and verify reduced-motion behavior.
- Use Playwright for important browser flows and Vitest for pure order calculations and message generation when those features exist.
- Run relevant available checks before committing. Report checks that fail or cannot run; never imply unrun checks passed.

## Git — Commit Every Change

The user requires every intentional project change to be committed to Git.

- At the beginning of work, inspect Git status and existing repository instructions.
- Commit every completed logical change, including documentation, configuration, tests, and assets intended for source control. Do not leave your own completed changes uncommitted at the end of a task.
- Use small, coherent commits with descriptive messages, such as `docs: define Alma design and development directives` or `feat: add product quick view`.
- Stage specific files or reviewed hunks. Inspect the staged diff before committing; do not blindly stage unrelated work.
- Never include credentials, private environment files, dependency directories, build output, or caches. Maintain appropriate ignore rules as tooling is introduced.
- Do not commit unrelated pre-existing user changes without explicit authorization. If changes overlap and cannot be separated safely, ask the user rather than discarding or silently bundling them.
- Never reset, overwrite, or discard user work. Do not amend commits, rewrite history, or force-push unless explicitly requested.
- Local commits do not authorize remote pushes. Push only when the user requests it.
- If Git identity, hooks, checks, or another issue blocks a commit, report the blocker. Do not silently skip the commit or invent an author identity.
- Finish by reporting the changes, validation results, and resulting commit hash or hashes, plus any remaining uncommitted work.

## Scope Discipline

- Keep implementations consistent with existing repository structure and naming.
- Ask about missing business decisions rather than inventing product or operational details.
- Do not add new services or substantial features beyond the requested scope.
- Update documentation when implementation decisions change, and commit those updates as part of the relevant logical change.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
