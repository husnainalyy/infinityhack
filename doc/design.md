# ShifaCare AI — Design context

Read this before any UI, layout, or styling work. The product palette already lives in `app/globals.css`. Extend those tokens. Do not invent a second theme.

The Sondero HTML reference is a rhythm study only: a long editorial page, a display serif, one dark band, and a typed verb in the hero. It is not the visual system. Forest green, cream, terracotta, glass panels, and icon mosaics do not belong in this product.

## Product

**What this is:** ShifaCare AI, the receptionist for ShifaCare Family Clinic in Islamabad.

**Who it is for:** Patients who book, reschedule, and cancel in conversation, and the reception desk that keeps the book.

**Core action:** Open the patient desk or the reception desk. Signing in is the path into either one.

**What the interface must keep true:**

- Chat and phone share one appointment record.
- The assistant proposes. The server writes the visit, and only after the patient confirms.
- A proposal expires after 15 minutes.
- Visits are 30 minutes. The clinic is closed Saturday and Sunday.
- The demo clock is Tuesday, 15 December 2026, 09:00, Asia/Karachi.
- The opening book is the three seeded visits. Hira Siddiqui has none.

Use those facts. Do not invent metrics, testimonials, logos, or patient counts.

## Layout rhythm

Pages should change structure as the reader moves down. A repeating stack of equal cards is a failed layout.

1. **Masthead.** Wordmark, three text links, Sign in, and the patient desk. One row that wraps. No centered logo, no pill badge.
2. **Split hero.** Display headline and the action on the left. One appointment slip on the right, built from the seeded book. The slip is a `Card`, not a floating glass panel.
3. **Fact rule.** Four bordered cells in a single hairline grid: place, timezone, visit length, closed days. This is a ledger, not a feature row.
4. **Doctor book.** A table of the three doctors and the visit already on their book. Stack the same records on small screens. Do not turn them into icon cards.
5. **Dark band.** A confirmation script on the left, three rules on the right, separated by a vertical rule. This is the only full-bleed dark surface.
6. **Two desks.** An unequal split: patient copy on a white surface, reception copy on the teal surface. Different jobs, different widths.
7. **Footer.** Clinic name, place, and the same three destinations. No link farm, no banner photograph.

Section titles are left aligned. Body copy stays near 65 characters. Spacing steps are 16, 24, 40, and 64 pixels. One max width: `max-w-6xl`, shared with the rest of the app.

## Typography

- **Display:** Fraunces, weights 500 and 600, via `--font-fraunces` and the `font-display` utility. Use it for page headlines and the large rule numerals only.
- **UI and body:** Source Sans 3, already `--font-sans`. Dashboards, forms, tables, and buttons stay in Source Sans.

Do not load Inter, Roboto, or a second serif. Do not set landing buttons in tracked uppercase; `buttonVariants` already defines the control.

## Color and surfaces

One accent: teal `#0f6e78` (`--primary`). Ink is navy `#0f2744` (`--foreground`). The page ground is `#f3f6f8` (`--background`). Cards are white. The quiet fill is `#e7eef2` (`--secondary`). The mint wash `#e5f4f4` (`--accent`) is for booked badges and hover fills, not for large decorations.

| Surface | Token | Use |
| --- | --- | --- |
| Ground | `bg-background` | Page |
| Sheet | `bg-card` with `border-border` | Slip, table, patient desk |
| Quiet | `bg-secondary` | Secondary buttons, neutral badges |
| Ink band | `bg-foreground text-background` | Confirmation section only |
| Accent band | `bg-primary text-primary-foreground` | Reception desk only |

Contrast rules:

- Body text on navy or teal is `text-background` or `text-primary-foreground`. Teal on navy fails contrast. Do not use `text-primary` or `text-muted-foreground` on the dark band.
- Muted text stays on light surfaces and at `text-sm` or larger.
- Destructive red is for cancelled and error states, not for decoration.

No purple, violet, indigo, neon, or pastel gradients. No cream and terracotta. No photographic hero. No glow shadows. `Card` may keep its existing `shadow-sm`.

## Components

Start from `components/ui` and the patterns in `components/layout`. Add a className for a local exception. Change the shared component only when every screen should change.

| Need | Use |
| --- | --- |
| Actions | `buttonVariants` on links, `Button` for submits |
| Appointment slip | `Card`, `CardHeader`, `CardContent` |
| Booked / pending / cancelled | `Badge` tones already in `components/ui/badge.tsx` |
| Fields | `Input` |
| Page titles inside the app | `PageHeader` |
| Empty product data | `EmptyState` |

Do not add icon mosaics, status dots, or decorative Lucide rows to explain a feature. An icon is allowed when it is the control itself.

## Motion

- The hero verb may cycle through `book.`, `reschedule.`, and `cancel.` every 2.4 seconds, on its own display line. Nothing else on that line, so a longer word does not open a gap in the sentence.
- When `prefers-reduced-motion: reduce` is set, the verb stays on `book`. A visually hidden sentence still lists all three.
- Hover and focus change color only. No translate, scale, bounce, or shadow glow.
- Do not animate sections on scroll.

## Copy

Write the clinic, the doctor, the day, and the rule.

Allowed shape: "Thursday 17 December, 11:00–11:30 is free. Nothing is booked until you confirm."

Reject vague product language: "transform your workflow", "next-gen", "seamless", "supercharge", "unlock", "AI-powered platform", and "the future of care".

The display headline for the landing page is: "One receptionist for chat and the phone."

## Landing map

Implemented in `components/landing/landing-view.tsx` and `components/landing/word-cycle.tsx`. `app/page.tsx` only renders that view.

- Header links: `#doctors`, `#confirm`, `#desks`, `/login`, `/dashboard`.
- Slip and doctor table read `DOCTORS`, `DEMO_APPOINTMENTS`, and `DEMO_USERS`. If the seed changes, the page changes with it.
- Reception action goes to `/reception`. Patient action goes to `/dashboard`.

## Audit before finishing UI work

Check these on the changed screen and on any route that shares the component:

- The next section does not repeat the previous section's grid.
- Text on teal and on navy is light. Teal is not used as text on navy.
- At a narrow width, tables become stacked records, buttons stay tappable, and nothing overflows horizontally.
- Empty, pending, and booked states use the existing badge tones and `EmptyState` where the product has no rows yet.
- Reduced motion leaves the cycled word on its first value.
