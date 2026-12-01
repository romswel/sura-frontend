---
name: sura-design
description: Sura's look and UI rules (dark/grey/white tokens, components, page patterns, template previews, phone behavior). Use before building or changing any screen, component, style or template layout in sura-frontend.
---

# Sura design

Full reference: `sura-frontend/docs/DESIGN.md`. This is the checklist.

## The feel

Dark, grey and white. Calm and plain, not flashy. Big tight headings, small mono kickers
("01 / TEMPLATES"), thin borders, soft depth, one white (or black, in light mode) primary
button per area. Color appears only for status and inside template previews.

## Before you write CSS

1. Is there a component in `src/ui/` or a class in `ui.css` that does it? Use it.
2. Colors only from `tokens.css` variables. Radii `--r-*`, motion `--fast`/`--mid`.
3. New component styles go in the CSS file for that area (`site.css` public, `app.css` portal,
   `chat.css`, `preview.css`).

## Every new screen must have

- A `PageHead` (or `.page-hero` on public pages) with one plain sentence under the title.
- Loading (`Loaded`/`Spinner`), error with retry (`Problem`), and an `Empty` state with a next step.
- Works at 320, 390, 768, 1440 wide. No sideways page scroll (tables live in `.table-wrap`).
- Both themes. Check light mode; it's where low-contrast borders show up.
- Keyboard: every action reachable, visible focus, `aria-label` on icon-only buttons.
- Confirm before anything destructive (`useFeedback().confirm`).

## Patterns to copy

- Public page: see `src/site/Services.tsx`.
- Portal list page with filters: `src/app/Inquiries.tsx` (`InquiryList`).
- Detail page with tabs: `src/app/Project.tsx`.
- Form in a dialog: `NewProject` in `src/app/Projects.tsx`.
- Side-by-side editor with live preview: `src/app/TemplatesAdmin.tsx`.

## Template previews

Drawn from `{ layout, palette, font, name }`. Six layouts. Sizes always
`calc(var(--u) * N)` in `preview.css`. Use `interactive` only on detail/full previews; cards and
thumbnails stay non-interactive (no real buttons inside links). The parent of a preview needs a
width (container queries give it zero intrinsic width).

## Don't

- Don't copy another product's signature look or wording.
- Don't add stock photos or AI images. Don't add decorative gradients behind text.
- Don't make text smaller than 12px for anything people need to read.
- Don't add a new color for one screen. If something really needs one, add a token for both
  themes and note it in `DESIGN.md`.
