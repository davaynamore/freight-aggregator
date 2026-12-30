# freight-aggregator

A trip profitability dashboard for a small van, fed from the Trans.eu freight exchange.
Vanilla JS, no build step, no dependencies. See `README.md` for architecture.

## How work is done here

The user works with the exchange and the dashboard **through the agent**: they ask and
instruct in chat, the agent collects loads, rebuilds the data and explains the result.
Talk to the user in Russian. Code, comments and commit messages are in English.

## Commands

```bash
node tools/update.mjs               # collect the exchange list, build, note the day
node tools/update.mjs --no-collect  # rebuild from the newest saved list
node tools/serve.mjs --lan          # open the dashboard from a tablet on the same network
npm test
```

## Rules

- **No automated access to Trans.eu** (no `tools/collect-market.js`, no `tools/update.mjs`
  without `--no-collect`, no driving the site with a browser tool) until the user confirms a
  written consent from Trans.eu. Platform regulations of 01.05.2026, chapter VI, point 2.7,
  require it for bots, scripts and third-party software. Rebuilding from saved files is fine.
- **Nothing is sent to a shipper or an exchange without the user's explicit yes** to the
  exact text and recipient. An offer on a load may bind the user.
- Shipper messages start from `docs/shipper-template.md`. Never ask for what the listing
  already states. Do not ask for the value of the goods by default.
- The saved Trans.eu search and how to recreate it: `docs/trans-eu-filter.md`. When asked
  for the filter instructions, answer from that file.
- Liability for a late delivery or a breakdown, and the protections against it (insurance,
  assistance): `docs/delay-and-breakdown.md`. Answer from that file and repeat its
  evidence marks; what it lists as not verified stays not verified.
- Prices of the Claude subscription and in-cab internet (Starlink or a Polish operator) and why
  the model carries 89 + 100 zł a month: `docs/cab-tools-costs.md`. Same rule: repeat its marks.
- The decision report (bilingual RU/PL page, also kept as a Claude artifact) lives in
  `docs/report/index.html`. When the artifact is updated, copy the same file here in the same
  change; the numbers in it come from `npm run model`.
- **Read `docs/journal.md` first** when returning to the project: it holds the current state,
  the decisions, the open items and a dated history. Keep it current in the same change as the
  step it records (a letter sent, a reply received, a decision made or reversed, a figure
  changed). Sections 2-4 are rewritten, section 7 only grows. Record facts and file
  references; write "not recorded" instead of guessing.
- The body is standard: no refrigeration and no tail lift.
- Never invent data. A missing price stays missing; a missing loading length keeps that
  load from sharing the van. Weight and length are not proof that loads fit: say so.
- The van dimensions in `docs/shipper-template.md` come from catalogues until the user
  measures the van.
- This repository is public. `stats/` is never committed. Session tokens, request headers,
  names and contacts of people or companies are not written to any file.
- Commit and push only when the user asks.
