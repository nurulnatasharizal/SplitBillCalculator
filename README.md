# Splitzy 🧾

> Split a Malaysian restaurant bill — service charge, SST, itemised shares and all — without the group-chat math.

[![CI](https://github.com/nurulnatasharizal/SplitBillCalculator/actions/workflows/ci.yml/badge.svg)](https://github.com/nurulnatasharizal/SplitBillCalculator/actions/workflows/ci.yml)

**Live demo:** _coming soon_ &nbsp;·&nbsp; Built with **React · TypeScript · Tailwind · Jest**

![Splitzy receipt](docs/receipt.png)

---

## Why I built it

Splitting a bill in Malaysia is genuinely annoying: there's a **10% service charge**, then **6% SST charged on top of that** (not on the subtotal alone), and everyone ordered something different. Splitzy does that awkward math for you and spits out a clean, shareable receipt.

## Features

- **Itemised split** — tap who ate each dish; shared plates split evenly between them.
- **Correct Malaysian tax order** — `subtotal → + service charge → + SST on (subtotal + service charge)`.
- **Per-venue charges** — toggle service charge / SST on or off, and set a custom service-charge rate (some places charge more than 10%).
- **"Who paid?" settle-up** — pick one person who fronted the bill and everyone sees what they owe them.
- **Penny-accurate** — each person's share always sums to the bill total, to the sen (no missing cents).
- **Shareable receipt image** — copy the receipt straight into WhatsApp/Telegram, or save it as a PNG.
- **Saves automatically** — your bill survives a refresh (localStorage).
- **Polished UX** — responsive, keyboard-accessible (labels, focus rings, ARIA), and respects `prefers-reduced-motion`.

## Screens

| Landing | Build the bill | The receipt |
| --- | --- | --- |
| ![Landing](docs/landing.png) | ![Crew step](docs/step-crew.png) | ![Receipt](docs/receipt.png) |

## The interesting engineering

The part I'm most proud of is the math:

- **All money logic is pure functions** in [`src/lib/calc.ts`](src/lib/calc.ts) — no React, no DOM — so it's trivial to unit-test.
- **Tax order-of-operations** is modelled explicitly (SST stacks on the service charge) and covered by tests so it can't silently regress.
- **Penny reconciliation** uses the *largest-remainder method*: per-person totals are computed in integer cents and the leftover sen are distributed so the parts always add up to the exact bill total.
- **20 tests** — Jest unit tests for the math + React Testing Library component tests for the UI.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Tailwind CSS v4 |
| Build | Vite |
| Animation | Motion |
| Testing | Jest, React Testing Library |
| CI | GitHub Actions (lint + test + build) |

## Run it locally

```bash
npm install      # install dependencies
npm run dev      # start the dev server (http://localhost:5173)
npm test         # run the test suite
npm run lint     # lint
npm run build    # production build
```

## What I learned

- Keeping business logic in **pure, framework-free functions** makes testing easy and keeps components simple — a separation I'll reach for again.
- Floating-point money is a trap; working in **integer cents** and reconciling rounding is the fix.
- Real **accessibility** (labels, focus states, reduced-motion) and **responsive** design are part of "done," not an afterthought.
- Wiring up **CI** so lint + tests run on every push.

---

_Built as a portfolio project. Feedback welcome!_
