# Skill: Anti-Slop UI

**Purpose:** Prevent the generic, templated look that LLMs default to. Apply to every screen, component, and piece of copy.

## 1. What "AI slop" looks like (banned)

**Visual**
- Purple/indigo/blue-to-pink gradients, gradient text, gradient buttons
- Glassmorphism / frosted blur panels, glow effects, blurred color orbs behind content
- Drop shadows on everything; heavy `shadow-xl` cards
- Cards nested inside cards; every section wrapped in a rounded bordered box
- Emoji as icons or decoration (🎓 📚 ✨ 🚀); mixed icon libraries
- Oversized rounded corners (`rounded-3xl`) on everything; pill buttons everywhere
- Colored left-border "callout" cards; rainbow badge sets
- Stock-looking illustration, abstract blobs, 3D shapes
- Hover effects that scale/lift every card (`hover:scale-105`)
- Centered hero + subtitle + two buttons + three icon feature cards + CTA banner

**Layout**
- Everything centered; no clear left-aligned reading edge
- Equal-weight grids of identical cards with no hierarchy
- Giant empty padding with tiny content
- Dashboards made of 4 colorful stat tiles with icons and no real information

**Copy**
- "Welcome back, {name}! 👋", "Supercharge", "Unlock", "Seamless", "Empower", "Elevate", "Revolutionize", "Your journey starts here"
- Exclamation marks in UI text
- Title Case On Every Heading
- Lorem ipsum or invented data presented as real

**Interaction**
- Spinners for everything (use skeletons shaped like the content)
- Toasts for things that should be inline
- Modals for things that should be pages or inline expansion
- Animations longer than 200ms, bouncy springs, entrance animations on every element

## 2. What to do instead (required)

1. **Hierarchy through typography, not boxes.** Size, weight, and color of text create structure. Use whitespace and 1px dividers before reaching for a card.
2. **One accent color**, used only for primary actions, links, focus rings, and active states. Everything else is neutral.
3. **Borders over shadows.** 1px low-contrast borders. Shadow only on floating layers (popover, dropdown, dialog), and subtle.
4. **Tight, consistent spacing scale** (4px base). Dense but breathable. Lists and tables over card grids when content is comparable.
5. **Left-aligned, readable measure.** Max ~65-72ch for prose. Content aligns to a clear grid.
6. **Real content shapes.** Design the empty, loading, error, and long-text states, not just the happy path.
7. **Purposeful motion only:** 120-180ms opacity/translate for state changes, respecting `prefers-reduced-motion`. No decorative animation.
8. **Specific, plain copy.** Say what it is and what happens next. Sentence case. Numbers and dates are concrete ("Deadline: 15 Mar 2027", not "Closing soon").
9. **Icons:** one set (lucide-react), 16px or 20px, 1.5px stroke, only where they aid scanning. Text labels win over icon-only.
10. **Restraint test:** for each element ask "what does the user lose if this is deleted?" If nothing, delete it.

## 3. Rules for common patterns

| Pattern | Do | Don't |
|---|---|---|
| Dashboard | Single-column or 2-column sections: "Upcoming deadlines" list first, then saved items, then announcements. Dense rows. | Four colorful stat tiles, greeting banner |
| Listing (directory) | Table-like rows or a compact list with provider, deadline, verified status, last updated | Grid of identical image cards |
| Filters | Left rail or top bar with plain selects/checkbox groups; show active filters as removable chips | Floating pill filter clouds with emojis |
| Status | Small text badge, neutral + one semantic color (success/warn/danger) used sparingly | Multi-color badge per category |
| Empty state | One sentence, one action, no illustration | Big illustration + motivational text |
| Forms | Labels above fields, helper text below, inline validation on blur, clear error text | Placeholder-as-label, floating labels |
| Eligibility checker | One question per step OR a single compact form; progress as "3 of 8" text + thin bar | Gamified, confetti, emoji reactions |
| Results | Ranked rows with "Possible match" / "Possible mismatch" and the reason, plus official link | "You're eligible! 🎉" |
| Buttons | One primary per view; secondary = outline; tertiary = text | Multiple filled colorful buttons competing |
| Navigation | Slim top bar or narrow sidebar, text labels, active state = weight + accent | Big icon-only rail, mega gradient header |

## 4. Self-check before output
Scan your own output for: gradient classes (`bg-gradient-*`, `from-*`, `to-*`), `backdrop-blur`, `shadow-lg/xl/2xl`, `rounded-2xl/3xl`, emoji characters, `hover:scale`, `animate-pulse` on non-skeletons, exclamation marks in copy, nested `Card` components. Remove or justify each.
