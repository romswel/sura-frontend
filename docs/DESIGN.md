# Sura design system

The look: dark, grey and white. Quiet surfaces, thin lines, big confident headings, small mono
labels. Color only where it means something (status, template previews), plus one orange for the
moving dots behind the home hero (`src/site/DotField.tsx`). Dark is the default;
light and "match device" are one click away.

## Tokens (`src/styles/tokens.css`)

Never write a hex color outside `tokens.css` (template previews are the one exception: they use
the template's own palette). Use these:

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--bg` / `--bg-soft` | #0c0d0e / #101113 | #f4f4f1 / #efefeb | page, sidebars, inputs |
| `--surface` / `--surface-2` / `--raised` | #141517 / #191a1d / #202124 | #fff / #fafaf8 / #ecece8 | cards, card footers, popovers |
| `--line` / `--line-2` / `--line-3` | 7.5% / 13% / 22% white | 8% / 14% / 24% ink | borders, from faint to strong |
| `--text` / `--text-2` / `--text-3` | #ecece8 / #a2a4a5 / #6c6f71 | #111213 / #56595b / #8a8d8f | main, secondary, hints |
| `--primary` / `--on-primary` | near-white / near-black | near-black / near-white | the one main button |
| `--ok` `--warn` `--bad` `--info` (+ `-bg`) | muted green/amber/red/blue | darker versions | status only |
| `--dots` | #ee8a3c | #cf5f14 | the moving dots behind the home hero, nothing else |
| `--accent` (+ `-bg`, `-line`) | #f0a23b | #c7780f | portal only: active sidebar link, role chip, new counts, inquiry refs |
| `--blue` / `--on-blue` | #2f6fec | #2563eb | portal `.btn-accent` (Open inbox) and `.link-accent` |
| `--r-sm` `--r` `--r-lg` `--r-xl` | 8 / 12 / 18 / 26px | | radii |
| `--fast` `--mid` | 140ms / 240ms | | motion |

Font: Manrope (local file), mono labels use the system mono stack. Headings 600–650 weight with
tight letter-spacing. Body 15px, inputs 16px on phones (stops iOS zoom).

## Building blocks (`src/ui/`)

Always build new screens from these so everything matches:

- Buttons: `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.btn-sm`, `.btn-lg`,
  `.icon-btn`. One primary button per area.
- Forms: `Input`, `Password`, `TextArea`, `Select`, `Chips` (multi-pick + custom), `Field`,
  `SelectOrType` (dropdown with grey "Pick one" text; one choice such as "Other" turns the same
  box into a text field), `CheckGrid` (checkboxes in four even columns, two on phones, + custom).
  Errors show under the field (`error` prop gets the API's `field`).
- `Dialog` (native dialog, bottom sheet on phones) and `useFeedback()` → `toast()` and
  `confirm()`. Confirm before deleting, removing people, sending to a client, signing out.
- `Status` pill (all status words and colors live in `STATUS_LABEL`/`STATUS_TONE` in `bits.tsx`),
  `Avatar` (round; tone 0–7 + online dot; pass `id` + `photo` (avatarAt) to show a profile photo), `Empty`, `Spinner`, `Problem`, `Loaded` (loading → error →
  content), `Tabs`, `Segmented`, `Progress`, `Stars`, `PageHead`, `Back`, `CopyButton`.
- Layout classes: `.card .card-pad .card-head .card-body`, `.list .list-item`, `.table`,
  `.two-col`, `.form-grid` (`.span-2`), `.toolbar`, `.stack(-sm/-lg)`, `.row(-between)`.

## Page patterns

- **Public page:** `.wrap.page` → `.page-hero` (kicker, `display-sm` h1, `section-lead`) → sections
  with `SectionHead` (index "01 /", kicker, title) → a `.cta-band` near the end.
- **Portal page:** `.app-page` → `PageHead` (title, one-line explanation, actions) → `.toolbar`
  (search + `Segmented`) → content in `.card`s → `Empty` with a next step when there's nothing.
- **Detail page:** `Back` link → header with kicker + h1 + status row → `Tabs` → `.two-col`
  (main + sticky side card for the action).
- **Empty states** always say what will appear and offer the next action.
- **Phones:** portal gets a bottom tab bar and drawer; chat goes full screen; dialogs become
  sheets; tables scroll sideways inside `.table-wrap`, never the page.

## Template previews (`src/ui/TemplatePreview.tsx`, `src/styles/preview.css`)

Six layouts: `shop`, `menu`, `booking`, `service`, `portfolio`, `landing`. Each draws a full mini
site from the template's palette (`bg`, `surface`, `text`, `accent`) and font (`sans`, `serif`,
`mono`). Sizes use `calc(var(--u) * N)` where `--u` is one design pixel of a 1200px (desktop),
820px (tablet) or 390px (phone) frame. To add a layout: write a component in `TemplatePreview.tsx`,
add it to `LAYOUTS` and `LAYOUT_OPTIONS`, add its CSS with `--u` sizes, and add the value to the
`layout` check in the API (`admin.ts` `LAYOUTS`).

## Motion and access

Page blocks rise in (240ms), dialogs and toasts too; everything turns off with reduced motion.
Visible focus on everything, skip links, labels on every input, `aria-label` on icon buttons,
Escape closes dialogs and menus. Check new screens at 1440, 390 and 320 wide in both themes.

## Identity

The S mark (two stacked slabs) is in `src/ui/Brand.tsx` and `public/sura-mark.svg`. Wordmark is
lowercase "sura". Don't copy other brands' look or wording; take features, not style.
