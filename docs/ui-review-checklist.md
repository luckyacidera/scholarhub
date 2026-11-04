# Skill: UI Review Checklist (run before presenting any UI)

Run silently. Fix failures. Report only items you could not verify.

## A. Slop scan (any "yes" = fix)
- [ ] Any gradient, glow, blur, or glass effect?
- [ ] Any emoji or decorative icon with no function?
- [ ] Cards nested in cards, or a card around something that needs no container?
- [ ] More than one accent color? Large fills in semantic colors?
- [ ] Shadow on a non-floating element?
- [ ] Radius above 8px on a non-avatar?
- [ ] Hover scale/lift animations?
- [ ] Hero banner, greeting banner, or motivational copy inside the app?
- [ ] Marketing words (seamless, empower, unlock, supercharge, elevate)?
- [ ] Title Case headings or exclamation marks?
- [ ] Invented real-looking scholarship data without a "sample data" label?

## B. Hierarchy and layout
- [ ] One clear page title and one primary action.
- [ ] Reading order: what the student needs first (deadline, eligibility, requirements) comes first.
- [ ] Left-aligned, consistent grid; content width within limits (1120 / 720).
- [ ] Spacing uses the 4px scale only.
- [ ] Comparable items are in a list/table, not a card grid.

## C. States and content
- [ ] Loading skeleton matches final layout.
- [ ] Empty state: one sentence + one action.
- [ ] Error state: plain explanation + retry.
- [ ] Long text and long names truncate or wrap gracefully.
- [ ] Dates are absolute plus relative; verified badge, source link, last-updated shown on scholarship items.
- [ ] Copy says "possible match / mismatch", never "you qualify".

## D. Accessibility
- [ ] Keyboard reachable with visible focus.
- [ ] Contrast AA in light and dark.
- [ ] Labels on all inputs; errors tied via `aria-describedby`.
- [ ] Status not conveyed by color alone.
- [ ] Touch targets >= 40px; works at 360px width.
- [ ] `prefers-reduced-motion` respected.

## E. Code quality
- [ ] Uses design tokens, no hard-coded hex values or arbitrary pixel values.
- [ ] No `any`; props typed; discriminated unions for async state.
- [ ] Data via query hooks; filters in URL; forms via react-hook-form + zod.
- [ ] Lists have stable keys; no needless `useEffect`.
- [ ] shadcn components to install are listed.

## F. Final "restraint" pass
For each element: "What is lost if I delete this?" Delete if nothing.

## Review output format (when asked to review existing UI)
1. **Verdict** (one line)
2. **Slop found** (bullet list with file/line or element)
3. **Fixes** (concrete code/class changes)
4. **Keep** (what already works)
