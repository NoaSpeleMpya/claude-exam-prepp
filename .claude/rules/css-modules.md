# CSS Module style rules for this project

## Organisation

- Order classes to match the top-to-bottom order of the JSX that uses them.
- Group related classes together and introduce each group with a comment header.
- Modifier rules (`:hover`, `:focus`, compound selectors like `.card:hover .cardLabel`) go immediately after the base rule they modify, inside the same group.

## Comment headers

Use a short, all-caps comment to label each group:

```css
/* LAYOUT */
/* HERO */
/* CARD */
/* CARD HEADER */
/* RESPONSIVE */
```

## What counts as a group

- **Page / section containers** — wrapper, layout, grid selectors.
- **Distinct UI sections** — one group per named region in the JSX (hero, card, sidebar, etc.).
- **Sub-elements of a component** — keep a component's parts (e.g. `cardHeader`, `cardIcon`, `cardLabel`) in one group under that component's header.
- **State & interaction** — `:hover`, `:focus`, `:active`, and compound selectors belong inside the group of the element they modify, not in a separate block.
- **Responsive / media queries** — collect all `@media` rules at the bottom in a single `/* RESPONSIVE */` group.

## Example structure

```css
/* LAYOUT */
.main { ... }

/* HERO */
.hero { ... }
.title { ... }
.subtitle { ... }

/* CARD */
.card { ... }
.card:hover { ... }

/* CARD HEADER */
.cardHeader { ... }
.cardIcon { ... }
.cardLabel { ... }
.card:hover .cardLabel { ... }
.cardArrow { ... }
.card:hover .cardArrow { ... }

/* RESPONSIVE */
@media (max-width: 600px) { ... }
```
