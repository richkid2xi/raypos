# RayPos Landing Page

Marketing site and interactive product preview for **RayPos** — pharmacy inventory and POS, built in Ghana for community pharmacies, clinics, and chemist shops.

> **Branch note:** This `landing-page` branch is a standalone React/Vite site and has its own git history separate from `main` (the Python/Django backend). **Do not merge or open a pull request from `landing-page` into `main`.**

## Stack

- React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion, Lucide Icons
- Hono + Cloudflare Vite plugin (`src/worker/index.ts`) for local/edge demo `/api/*` endpoints

## Pages (`src/pages/`, routed in `src/App.tsx`)

| Path | What it is |
| --- | --- |
| `/` | Landing page (`Home.tsx` stacks `src/sections/*`) |
| `/pricing` | Plans, billing period toggle, calculator, comparison, startup program form, FAQ |
| `/blog`, `/blog/:slug` | Blog index and article pages |
| `/changelog` | Product releases and email subscribe form |
| `/docs` | Quickstart guide and interactive API console |
| `/dashboard`, `/dashboard/customers`, `/dashboard/meters` | Interactive demo dashboard |
| `/terms`, `/privacy` | Legal pages |
| `/styleguide` | Design tokens and UI component showcase |
| anything else | 404 page |

## Demo Worker API (`src/worker/index.ts`)

These routes validate input using `src/shared/validate.ts` and return mock responses (nothing is persisted server-side). Replace them with the Django backend API when wiring up production.

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Health check (`{ ok: true }`) |
| `GET /api/metrics?range=30\|90` | Deterministic demo metrics from `src/shared/series.ts` |
| `POST /api/events` | Validates and echoes a demo event (`202`) |
| `POST /api/meters` | Validates and echoes a demo meter (`201`) |
| `POST /api/subscribe`, `POST /api/signin` | Validates email and returns `{ ok: true }` (`201`) |

## Run locally

```powershell
npm install
npm run typecheck
npm run build      # dist/client (assets) + dist/raypos_landing/index.js (Worker)
npm run dev        # http://localhost:5352 (Vite + Worker)
```

## Key files

- `src/content.ts` — copy, brand details, navigation, plans, changelog, and image paths
- `src/styles.css` — theme tokens, colors, spacing, and motion
- `src/lib/store.ts` — `localStorage` keys (`raypos:*`)
- `src/components/` — reusable UI components (previewed at `/styleguide`)
- `public/` — favicons, brand marks, `images/`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `llms.txt`
- `scripts/postbuild.mjs` — strips hidden files and source maps from `dist/` after build
- `wrangler.jsonc` & `deploy.json` — Cloudflare Worker config (kept because `/api/*` routes in `src/worker/index.ts` power the interactive demo forms and dashboard)
