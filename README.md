# Tip Calculator


**Live demo:** https://mz128675-afk.github.io/js-tip-calculator/
A tip calculator that splits a restaurant bill between people — tip included.
Built with **HTML, CSS, Bootstrap 5 and vanilla JavaScript** (no frameworks, no build step).

![Tech](https://img.shields.io/badge/HTML-CSS-Bootstrap_5-JavaScript-blue)

## Features

- **Bill amount** in Rs, with live results as you type
- **Tip presets** — 5%, 10%, 15%, 20%, 25% one-tap buttons
- **Custom tip** — slider (0–50%) or type any value from 0% to 100%, kept in sync
- **Split between people** — stepper buttons or type 1–50 people
- **Clear breakdown** — tip amount, total to pay, tip per person, and a big
  "each person pays" figure with its bill + tip parts
- **Round-up option** — round each person's share up to the nearest Rs 10 and
  see how much extra is collected
- **Tip guide badge** — No tip / Small / Fair / Good / Great / Generous, based on the %
- **Copy summary** — one line you can paste into a chat, e.g.
  *"Rs 2,500.00 bill + 10% tip = Rs 2,750.00, split between 4 people — Rs 687.50 each."*
- **Saved splits** — save a split to a dated history (localStorage), delete
  entries one by one or clear the list; survives refresh
- **Validation** — empty, zero, negative, non-numeric or out-of-range input
  shows an inline error and clears the result instead of guessing
- **Responsive** layout (Bootstrap grid), keyboard-friendly controls,
  `prefers-reduced-motion` respected

## Example

The page opens with an example bill so you can see it working immediately:

| | |
|---|---|
| Bill | Rs 2,500.00 |
| Tip (10%) | Rs 250.00 |
| Total | Rs 2,750.00 |
| Split between | 4 people |
| **Each person pays** | **Rs 687.50** (Rs 625.00 bill + Rs 62.50 tip) |

With round-up on, each person pays Rs 690.00 and Rs 2,760.00 is collected
(Rs 10.00 extra).

## How to run

Open `index.html` in any browser — that's it. Bootstrap loads from a CDN, so
an internet connection is needed for the full styling; the calculator itself
works without it.

## Tests

The calculation logic lives in pure functions at the top of `script.js` and is
covered by a Node test file:

```bash
node test_tip.js
```

57 checks: default example maths, round-up (including the exact-share case),
paisa rounding, formatting, every tip-label boundary, all validation rules,
and corrupt-history handling.

## Project structure

```
index.html    Page markup (Bootstrap grid + custom classes)
style.css     Navy / teal / orange theme on top of Bootstrap
script.js     Pure tip logic + browser UI wiring
test_tip.js   Node logic tests
README.md     This file
```

---

Project #25 in my daily GitHub portfolio series — built by **Mirza Zubair**
(BSCS, GIMS Gujrat).
