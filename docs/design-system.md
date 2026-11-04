# Skill: ScholarHub Design System (tokens + rules)

A minimal, modern, typographic system. Implement with Tailwind v4 `@theme` + CSS variables, shadcn/ui as the component base (restyled to these tokens).

## Principles
- Quiet UI, loud content. Chrome recedes; scholarship data leads.
- Trust signals (verified badge, official source, last updated) are first-class and always visible on listings.
- Light and dark themes from day one via CSS variables.

## Typography
- Font: **Geist** (or **Inter** as fallback), `font-feature-settings: "cv11", "ss01"` optional. Mono for dates/IDs: **Geist Mono**.
- Scale (px / line-height): 12/16 (caption), 13/20 (small), 14/22 (body default), 16/24 (lead), 20/28 (h3), 24/32 (h2), 32/40 (h1). Dashboard body is **14px**.
- Weights: 400 body, 500 labels/nav, 600 headings. Never 700+.
- Letter-spacing: `-0.01em` on h1/h2 only. Tabular numerals (`tabular-nums`) for dates and counts.
- Sentence case everywhere.

## Color tokens (CSS variables, HSL or OKLCH)
Neutrals (zinc/stone-like, very slightly cool):

```css
:root {
  --bg:            oklch(0.995 0 0);
  --surface:       oklch(1 0 0);
  --surface-muted: oklch(0.975 0.002 260);
  --border:        oklch(0.92 0.003 260);
  --border-strong: oklch(0.86 0.004 260);
  --text:          oklch(0.21 0.01 260);
  --text-muted:    oklch(0.48 0.01 260);
  --text-subtle:   oklch(0.62 0.008 260);

  --accent:        oklch(0.46 0.14 255);   /* deep ink blue; the ONLY brand color */
  --accent-hover:  oklch(0.40 0.14 255);
  --accent-fg:     oklch(0.99 0 0);
  --accent-subtle: oklch(0.96 0.02 255);

  --success: oklch(0.52 0.12 155);
  --warning: oklch(0.62 0.13 75);
  --danger:  oklch(0.54 0.18 25);
  --ring:    var(--accent);
}
.dark {
  --bg:            oklch(0.16 0.005 260);
  --surface:       oklch(0.19 0.006 260);
  --surface-muted: oklch(0.22 0.006 260);
  --border:        oklch(0.28 0.008 260);
  --border-strong: oklch(0.36 0.01 260);
  --text:          oklch(0.96 0.003 260);
  --text-muted:    oklch(0.72 0.008 260);
  --text-subtle:   oklch(0.58 0.008 260);
  --accent:        oklch(0.72 0.12 255);
  --accent-hover:  oklch(0.78 0.12 255);
  --accent-fg:     oklch(0.16 0.01 260);
  --accent-subtle: oklch(0.26 0.04 255);
}
```

Rules: semantic colors only for status text/dots/badges, never large fills. Contrast must meet WCAG AA (4.5:1 body, 3:1 UI). Do not introduce a second brand hue.

## Spacing, radius, elevation
- Spacing: 4px base; use 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: `--radius-sm: 4px` (badges), `--radius: 6px` (inputs, buttons), `--radius-lg: 8px` (panels, dialogs). Nothing above 8px except avatars.
- Elevation: none by default. Popover/dropdown: `0 4px 16px oklch(0 0 0 / 0.08)` + 1px border. Dialog: same, slightly larger. No other shadows.
- Borders: 1px `--border`. Dividers between list rows instead of separate cards.

## Layout
- App shell: top bar 48px (logo text, primary nav, search, avatar) OR 224px sidebar + 48px top bar. Pick one per app, not both.
- Content max width: 1120px for app pages, 720px for reading/forms. 24px page gutters (16px on mobile).
- 12-column grid; most pages are 1 or 2 columns. Prefer `main (flex-1) + aside (280px)`.
- Breakpoints: mobile-first; design for 360px upward. Tables collapse to stacked rows on mobile, not horizontal scroll where avoidable.

## Components (shadcn/ui, restyled)
- **Button:** height 32 (sm) / 36 (default) / 40 (lg). Primary = solid accent; secondary = 1px border, transparent; ghost = text. No gradients, no shadow.
- **Input/Select:** 36px high, 1px border, 6px radius, focus ring 2px `--ring` offset 1px.
- **Badge:** 20-22px high, 12px text, 4px radius, neutral background; semantic variants use tinted bg + colored text.
- **Table/list row:** 44-52px high, hover `--surface-muted`, divider `--border`, sortable headers with a small chevron.
- **Tabs:** underline style, accent underline on active.
- **Dialog:** only for destructive confirmation or short forms. Otherwise use a page or side sheet.
- **Toast:** only for async confirmation of actions not visible in the page (e.g., "Saved to your list"). Bottom-right, 4s.
- **Skeleton:** matches final row/block dimensions, no shimmer faster than 1.6s.

## Motion
- Durations 120ms (hover/press), 180ms (popover/sheet). Easing `cubic-bezier(0.2, 0, 0, 1)`.
- Animate only `opacity`, `transform`. Respect `prefers-reduced-motion: reduce`.

## Accessibility (non-negotiable)
- Visible focus on every interactive element. Keyboard operable. Semantic HTML first, ARIA second.
- Min target 40x40 on touch. Do not convey status by color alone (add text or icon).
- Labels for all inputs. Error text associated via `aria-describedby`. `lang`, landmarks, skip link.

## ScholarHub-specific UI primitives
- **VerifiedBadge:** small check icon + "Verified" text, neutral/success tint; tooltip shows "Checked against official source on {date}".
- **DeadlineLabel:** shows absolute date ("15 Mar 2027") plus relative text ("in 12 days"); turns warning color under 7 days, danger when passed.
- **SourceLink:** "Official source ↗" with domain shown; always opens in a new tab with `rel="noopener noreferrer"`.
- **LastUpdated:** muted caption, `Updated 3 Oct 2026`.
- **RequirementItem:** checkbox row with label, optional hint, persisted state.
- **MatchResult:** row with scholarship name, "Possible match" / "Possible mismatch" text, one-line reason, link to details.
