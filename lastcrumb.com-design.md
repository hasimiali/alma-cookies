---
version: alpha
name: Alma Cookies
description: A warm, premium cookie shop with dark editorial compositions, recognizable Alma branding, and purposeful product-focused motion. Inspired by Last Crumb, not a replica.
colors:
  background: "#171310"
  surface: "#241D18"
  ivory: "#F5F0E7"
  espresso: "#261D17"
  accent: "#B69A60"
  on-dark: "#F5F0E7"
  on-light: "#261D17"
  muted-on-dark: "#BDB1A5"
  muted-on-light: "#6C5B4D"
  border-on-dark: "#786858"
  border-on-light: "#8C7B68"
  error-on-dark: "#FFB4A9"
  error-on-light: "#A12622"
typography:
  display-family: Neue Montreal, Arial, sans-serif
  body-family: Neue Montreal, Arial, sans-serif
  logo: Original Alma script wordmark asset; do not recreate with a font
  display:
    fontSize: "clamp(44px, 7vw, 104px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  heading:
    fontSize: "clamp(32px, 4.5vw, 64px)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  subheading:
    fontSize: "clamp(24px, 2.5vw, 36px)"
    fontWeight: 500
    lineHeight: 1.2
  body:
    fontSize: "clamp(16px, 1.2vw, 18px)"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
    textTransform: uppercase
  storefront-navigation:
    desktop-fontSize: 16px
    fontWeight: 700
    letterSpacing: "0.025em"
    textTransform: uppercase
    responsive: Use the menu panel at widths up to 1100px to keep labels readable without overlap.
  small:
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  subtle: 4px
spacing:
  base: 8px
  mobile-gutter: 20px
  desktop-gutter: "clamp(32px, 5vw, 80px)"
  section: "clamp(56px, 8vw, 128px)"
layout:
  content-max-width: 1440px
  mobile-product-columns: 1
  tablet-product-columns: 2
  desktop-product-columns: 3
motion:
  feedback: 160ms
  transition: 280ms
  reveal: 600ms
  easing: "cubic-bezier(0.22, 1, 0.36, 1)"
  reveal-distance: 20px
  hover-image-scale: 1.035
components:
  button-primary-dark-section:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.espresso}"
    border: "1px solid {colors.ivory}"
    minHeight: 48px
    padding: "14px 24px"
    rounded: "{rounded.none}"
  button-primary-light-section:
    backgroundColor: "{colors.espresso}"
    textColor: "{colors.ivory}"
    border: "1px solid {colors.espresso}"
    minHeight: 48px
    padding: "14px 24px"
    rounded: "{rounded.none}"
  button-secondary:
    backgroundColor: transparent
    textColor: inherit
    border: "1px solid currentColor"
    minHeight: 48px
    padding: "14px 24px"
    rounded: "{rounded.none}"
  product-card:
    backgroundColor: transparent
    textColor: inherit
    rounded: "{rounded.none}"
    imageAspectRatio: "4 / 5"
    shadow: none
  input:
    backgroundColor: transparent
    textColor: inherit
    border: "1px solid context-appropriate border token"
    minHeight: 48px
    padding: "12px 16px"
    rounded: "{rounded.none}"
---

# Alma Cookies — Design Direction

## 1. Concept

**Dark editorial design, warm Alma identity, and tactile product-focused motion.**

The website should feel indulgent, confident, and contemporary without losing the personal hospitality visible in Alma's existing brand. Take inspiration from Last Crumb's photography-led layouts, oversized typography, and restraint—not its exact branding, red accent, copy, or compositions.

The desired reaction from existing customers: **“Clearly Alma, but more refined.”**

This is an Alma-specific direction informed by the supplied Instagram screenshot and design discussion. It is not a verified extraction of Last Crumb's current implementation. The filename is retained for continuity.

## 2. Preserve Identity, Change Presentation

### Keep

- The original Alma script wordmark.
- Recognizable jars, labels, gift boxes, and packaging.
- Real people, the shop, and the personal relationships behind the business.
- Gifting, celebrations, and sharing as important themes.
- A restrained connection to the existing gold/yellow palette.

### Change

- Replace dominant yellow backgrounds with warm charcoal and ivory.
- Replace gold gradients, glow, and heavy ornament with small flat antique-gold details.
- Replace busy promotional collages with one clear focal point per composition.
- Remove competing decorative script fonts; let the logo provide that character.
- Give seasonal campaigns their own sections instead of making the whole site permanently Eid-themed.

Do not redesign packaging as a prerequisite for the website. Existing yellow and gold labels can supply recognizable color inside otherwise restrained product photographs.

## 3. Color and Contrast

Use warm near-black `#171310` for the hero, navigation, selected storytelling sections, and footer. Use ivory `#F5F0E7` for product browsing and practical information. Espresso `#261D17` is the primary foreground on light backgrounds.

Antique gold `#B69A60` is a small accent for rules, brand marks, and occasional emphasis—not a default background or small-text color. Existing bright yellow can remain visible on actual packaging; do not spread it across the interface. Do not adopt Last Crumb's red CTA treatment.

Primary buttons are ivory on dark sections and espresso on light sections. Color should support hierarchy rather than make every action look promotional.

Validate actual rendered text combinations against WCAG AA: 4.5:1 for normal text and 3:1 for large text. Essential control boundaries and focus indicators need 3:1 contrast against adjacent colors. Do not assume decorative gold or a border token passes in every context, particularly over photography. Use solid backing or an image scrim where necessary.

Errors must combine readable text with an icon or other non-color cue. Error colors are separate from the brand accent.

## 4. Typography

Use a clean, confident grotesk for headlines, navigation, product information, and body copy. Neue Montreal is a proposed option, subject to webfont licensing and available weights; Arial is a functional fallback, not an equivalent brand treatment. Use a properly licensed alternative if necessary.

Headlines are oversized, medium-weight, tightly tracked, and short. Use responsive sizes rather than fixed desktop typography on phones. Avoid forced line breaks that cause overflow in smaller viewports.

Keep the original script logo as an asset. An ivory or espresso single-color version should be used only if an approved brand asset exists or the brand approves the adaptation. Never substitute a generic script font.

Use uppercase explicitly for short utility labels; weight and letter spacing alone do not change capitalization. Body copy remains comfortably readable and sentence case. No additional decorative script is needed.

## 5. Photography and Art Direction

The owner requested a dedicated `/panduan-foto` production guide, accessed from a restrained lower-right link. This is a separate page, not the removed overlay/toggle. It uses existing website stock photos as explicitly identified examples and shares the configurator's jar illustration for interactive mockups. Include camera/lighting, per-section shot lists, jar/cookie layer requirements, fixed parcel slot mapping, master/export specifications, and a handoff checklist. Do not add reference badges back to the storefront. Hide the link during modal dialogs and on the guide page itself.

Owner-requested presentation update: remove all visible “Foto referensi” and “Design preview” banners/badges, including the hero disclosure. This supersedes earlier instructions below to display reference labels. Keep stock provenance in documentation, use descriptive alt text without branding stock products as Alma, and retain concept/availability information where business details are unconfirmed.

**Photography supplies the richness; the interface stays quiet.**

- Photograph actual Alma cookies, jars, and hampers rather than generic oversized soft cookies.
- Use warm directional lighting and consistent color grading.
- Compose jars against charcoal, warm ivory, or restrained physical surfaces.
- Show cookie texture, browned edges, and ingredients where relevant to the actual product.
- Include broken-cookie close-ups only when they represent the real texture accurately.
- Photograph gift packaging both closed and open, with contents clearly visible.
- Keep catalog angles, crops, and lighting consistent for easy comparison.
- Include a well-composed real shop or team photograph to retain human warmth.
- Leave intentional negative space when an image will carry a headline.

Do not invent products, packaging, ingredients, certifications, or baking claims. Obtain appropriate permission for customer imagery. Avoid placing important text inside image files.

## 6. Homepage Structure

### A. Statement Hero — Dark

Each hero slide has distinct editorial copy and CTA: collection / “Kebaikan kecil. Untuk dibagikan.”, detail / “Jeda sejenak. Nikmati momennya.”, and gifting / “Sebuah perhatian. Banyak makna.” Images slide horizontally with navigation direction and copy makes a restrained coordinated entrance. Keep controls stationary, do not autoplay, and remove sliding for reduced-motion users.

Original Alma wordmark, restrained navigation, a short headline, and one strong product composition. Keep a clear collection CTA visible without waiting for animation.

The current preview uses an edge-to-edge photographic hero rather than a split layout. Ivory copy and an outlined collection CTA sit on a dark scrim at the left; overlaid navigation becomes solid charcoal on scroll. A manual three-slide gallery covers jars, cookie texture, and gifting, with progress buttons at the lower left and count/arrow controls at the lower right. Support touch swipes without interfering with vertical scrolling; do not auto-rotate. Mobile uses a portrait crop with copy lower in the frame. Keep the stock-reference disclosure visible until actual Alma imagery is available. This adopts the supplied reference's visual hierarchy, not its seasonal styling or product claims.

A possible headline direction is **“Kebaikan kecil, untuk dibagikan.”** This is draft copy, not an approved slogan. Use Indonesian-first copy if confirmed appropriate for Alma's audience.

Use a short product video when suitable footage exists, with a strong poster image. Otherwise, use a well-composed still and a subtle opening reveal. Do not force poor video into the design.

### B. Signature Collection — Ivory

Show actual jars or boxes with name, price, net weight or quantity, and a clear shopping action. Product browsing comes before long brand storytelling. Label unavailable or preorder products honestly.

### C. Gifting — Dark

Feature a real hamper, its contents, and concise gifting information. Seasonal Eid collections belong here when available. Use a short photographic reveal rather than requiring a complex 3D animation.

### D. Why Alma / Our Story — Warm and Human

Combine factual product distinctions with a real shop or team photograph. Preserve the sense of a personal business rather than anonymous luxury. Publish only substantiated claims.

### E. Customer Confidence

Use genuine reviews and permitted customer photos when available. If none are available, omit the section rather than manufacture testimonials, ratings, or order counts.

### F. Ordering, Delivery, and Footer

Explain availability, lead times, delivery coverage, storage, and allergens using confirmed business information. Include contact details, Instagram, and applicable policies. Keep this information easy to reach, not hidden behind an animation.

## 7. Dynamic Experience

### Custom selection prototype

The owner confirmed one cookie type per jar, fixed admin-defined jar slots per parcel, and local saved recipes only for now. The catalog is unavailable, so the configurator uses explicitly labeled example jar/cookie/parcel fixtures and interactive SVG simulations, not fabricated Alma products. Changing the jar updates its shape; selecting a cookie changes contents; parcel slots are independently selectable without allowing customers to change the fixed jar types or count. Preserve each package's session draft, require every slot before saving, and allow reopening/deleting browser-local recipes. No checkout, WhatsApp flow, backend, or admin repository is implemented at this stage.

Motion should reveal the product, respond to intent, and improve shopping. It should not exist merely to demonstrate animation.

### Hero

- Optional short loop: opening a jar, arranging cookies, or showing product texture.
- Muted, inline playback with no autoplay audio or essential information available only in video.
- Strong poster fallback when playback fails or is disabled.
- Provide a pause control for automatically moving content that runs beyond five seconds alongside other content.
- For reduced motion, show the poster instead of autoplaying decorative video.
- Do not download heavy video on constrained connections when a still will suffice.

### Product Cards

- On supported desktop hover, gently scale the image and transition to an alternate product photo.
- On touch and keyboard, provide explicit photo controls or access the same imagery in product details; do not require hover.
- Keep names, prices, availability, and actions visible without interaction.
- Never shift surrounding layout during image transitions.

### Product Quick View

- An optional quick-view panel shows imagery, real variants, price, quantity, and ordering action.
- Retain a normal product link; quick view must not be the only route to product details.
- If modal, label the dialog, move focus inside, contain focus, support Escape, and restore focus to its trigger on close.

### Gifting Reveal

- Reveal two or three actual photographs of packaging and contents in a brief sequence as the section enters view.
- Keep scrolling native. No scroll locking or extended pinned sequence.
- On small screens and reduced motion, use a straightforward static composition or gallery.

### Shopping Feedback

- Selecting an available variant updates the correct photo, price, and availability.
- Quantity changes update the order summary immediately.
- Preserve selections when a panel closes and reopens.
- Announce important cart/status changes accessibly without moving focus unexpectedly.
- Use a WhatsApp order handoff with selected products and quantities if that is Alma's confirmed sales flow. Do not present an unimplemented payment checkout as functional.
- Offer mixed boxes or custom hampers only if the business actually supports them.

### Navigation and Reveals

- Navigation may become more compact on scroll while remaining readable and usable.
- Section entrances use small shifts and fades, run once, and never delay access to content.
- Buttons respond with restrained color, underline, or arrow transitions.
- Avoid constant floating objects, rotating cookies, custom cursors, flashy effects, and autoplay carousels.

## 8. Motion and Performance Rules

- Use approximately 160ms for immediate feedback, 280ms for panel/image transitions, and 600ms for editorial reveals.
- Prefer opacity and transform animations; avoid animating layout properties.
- Keep reveal movement around 20px and hover scaling around 1.035.
- Honor `prefers-reduced-motion`: remove decorative transforms, parallax, staged reveals, and autoplay video; keep essential state feedback immediate.
- Content must remain visible and usable if JavaScript or animation initialization fails.
- Serve responsive, compressed imagery and reserve image dimensions to prevent layout shifts.
- Prioritize the hero poster; lazy-load below-the-fold imagery and defer nonessential media.
- Avoid large animation or 3D dependencies for effects achievable with CSS and lightweight browser APIs.
- Confirm smooth behavior on mid-range phones, not just desktop previews.

## 9. Layout and Components

Use full-bleed photography with an aligned, constrained content grid. Alternate dark editorial sections and light shopping sections to create rhythm. Depth comes from lighting and composition, not floating cards and heavy shadows.

Core controls have square corners. Small rounding is acceptable only where functionally useful. Product cards are image-led and mostly unboxed. Use clear spacing and typography before adding borders.

Define hover, focus-visible, active, selected, disabled, loading, success, and error states for relevant controls. Focus indicators must be visible on both themes. Loading and disabled states must not be conveyed by reduced opacity alone.

Inputs need persistent labels, clear instructions, and text errors. Do not rely on placeholders as labels. Secondary buttons have an actual visible border, not just an implied outline.

## 10. Responsive Behavior

- Use approximately 20px mobile gutters, increasing fluidly on larger screens.
- Reduce section spacing toward 56px on small screens rather than retaining desktop-scale gaps.
- Start with one product column on narrow phones, two on tablets, and three on desktop. Add a second phone column only if product names, prices, and controls remain comfortable.
- Keep the hero flexible in height; do not force a full viewport that buries shopping on phones.
- Preserve the CTA and readable text when cropping hero media.
- Use at least 44px touch targets, with 48px as the default control height.
- Mobile navigation needs an explicit toggle, accessible name, expanded state, and predictable focus behavior.
- Panels become comfortably usable full-width dialogs or sheets on small screens, with visible close controls and scrollable content.
- Verify layouts at narrow widths, landscape orientation, and 200% zoom.

## 11. First-Version Priorities

1. Strong hero photography with an optional lightweight video loop.
2. Responsive product cards with alternate images and real product details.
3. A short gifting reveal using actual packaging photographs.
4. A smooth order panel and accurate ordering handoff based on the confirmed sales flow.
5. Restrained navigation, button feedback, and section entrances.

Defer custom 3D, elaborate scroll choreography, and unsupported product customization. The website should feel dynamic because it responds thoughtfully—not because everything moves.

## 12. Assets and Business Details to Confirm

### Expanded Editorial Homepage

The implemented preview expands the original sequence with a brand strip, selectable featured collection, interactive close-up study, serving ritual, photographic sharing moment, and horizontal editorial journal. These create a more varied, exploratory rhythm inspired by Last Crumb without copying its sections or making unsupported production claims. Hero entry motion, a sticky navigation bar, controlled product transitions, and a small scroll-linked headline supply movement; reduced-motion users retain the same content and controls without decorative travel.

Until Alma assets are supplied, main product, close-up, and lifestyle compositions use clearly labeled Pexels photo references—not Alma's products, recipes, packaging, or staff. Match subjects to context: jar headings show cookies in jars, gifting shows a cookie gift box, and detail selectors change photographs rather than zooming one unrelated photo. Journal cards use contextual reference photography with generic editorial titles, never invented staff identities. No decorative star/asterisk symbols or floating photography-guide controls are used. Shooting briefs remain documentation-only; sources and license notes are in `public/references/SOURCES.md`. Community reviews and actual behind-the-scenes photography remain deferred until authentic content and permissions exist. No automatic carousel, continuous marquee, checkout, or video footage is fabricated.

### Launch Dependencies

- Approved logo files and any approved monochrome versions.
- Licensed fonts and the available webfont weights.
- Product names, prices, sizes, variants, and availability.
- Original product, packaging, shop, and team photography; optional video footage.
- Ordering method, WhatsApp contact if applicable, payment process, and delivery coverage.
- Lead times, storage guidance, ingredient/allergen information, and substantiated certifications.
- Supported gifting options and seasonal collections.
- Permission for reviews and customer imagery.

These are dependencies to verify before launch, not permission to invent missing information.
