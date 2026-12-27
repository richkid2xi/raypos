# Usage billing

A near-black, monochrome marketing site and demo app for a usage-based
billing product for AI companies ("Meterly"). The landing page opens on a
two-tone headline and a live product card set in grainy satin photography:
token counters tick as events stream in, the chart reads any day on hover or
with the arrow keys, and picking a feature from the list beside it spotlights
the part of the card that feature drives. Below sit features, numbers, an
integration snippet, plans and a call to action. Around it: a working
dashboard (revenue, usage meters, customers), pricing with a bill estimator,
a docs quickstart with a live API console, a changelog, a 404 and a live
[style guide](/styleguide).

## Pages (`src/pages`, routed in `src/App.tsx`)

| Path | What it is |
|---|---|
| `/` | Landing page (`Home.tsx` stacks `src/sections/*`) |
| `/dashboard` | Overview: revenue, cost and margin from `/api/metrics` (30/90 days, saved), chart, usage meters against alert thresholds, top customers |
| `/dashboard/customers` | Search, status filter, sortable table; `?c=<id>` opens a customer drawer with invoices and a grant-credits form (saved) |
| `/dashboard/meters` | Meter cards; create (validated by the Worker), send a test event, delete with confirm, reset demo data. Saved in localStorage |
| `/pricing` | Plans with monthly/yearly (saved), bill estimator (`#calculator`), comparison (`#compare`), startup program form (`#startups`), FAQ (`#faq`) |
| `/docs` | Quickstart: five steps with TypeScript/Python/cURL code (choice saved), scroll-spy, and a console (`#try`) that posts to `/api/events` |
| `/changelog` | Releases with tag filter, older releases on demand, email subscribe |
| `/styleguide` | Tokens and every component in every state |
| anything else | 404 |

The nav's "Sign in" opens a one-time-link dialog (posts to `/api/signin`);
nothing signs anyone in. "Get started" goes to the docs.

## Worker routes (`src/worker/index.ts`)

All validate with the same rules as the forms (`src/shared/validate.ts`) and
store nothing; wire them to your metering backend and email provider.

| Route | Good input | Bad input |
|---|---|---|
| `GET /api/health` | 200 `{ ok: true }` | |
| `GET /api/metrics?range=30\|90` | 200 daily points and totals | 400 |
| `POST /api/events` `{ event, customer, value }` | 202 accepted event | 400 bad JSON, 422 field errors |
| `POST /api/meters` | 201 meter | 400, 422 (also when the event already has a meter) |
| `POST /api/subscribe`, `POST /api/signin` `{ email }` | 201 | 400, 422 |
| any other `/api/*` | | 404 JSON |

Demo metrics come from `src/shared/series.ts` (deterministic); replace
`series()` with queries over your own events.

## Run it

```sh
bun install
bun run dev        # http://localhost:5352 (Vite + the Worker in workerd)
bun run typecheck
bun run build      # dist/client (assets) + dist/usage_billing/index.js (Worker)
```

## Edit it

- `src/content.ts` holds every string, plan, customer, meter, docs step and
  changelog entry. Start there.
- **Photography**: every image goes through the `images` map in
  `src/content.ts` (files in `public/images/`, generated placeholders). Swap
  in your own photos there.
- `src/styles.css` holds the tokens (`@theme`): colours, radii, shadows,
  motion. The palette is greys only; `muted` (#8f8f8f) is the grey second
  line of every heading and `faint` (#7a7a7a) the smallest label grey, both
  AA on the page background.
- `src/components/` is the design system (Button, Input/Select/SearchInput,
  Segmented, TabLinks, Badge, Panel, Stat, LineChart, MeterBar, CodeBlock,
  Dialog, Accordion, Notice, Toast, EmptyState, Skeleton, Slider and more),
  all shown on `/styleguide`.
- localStorage keys are listed in `src/lib/store.ts`.
- Fonts: Geist and Geist Mono from Google Fonts (`index.html`).
- The logo lives in `src/components/Logo.tsx` and `public/raypos-mark-*.png`.
  There are two variants: mint for dark pages and deep green for light pages.
  Favicons and `public/og-image.png` use the same mark.
