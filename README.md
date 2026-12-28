<div align="center">

# Ray<span style="color:#0f6cff">P</span>os — Landing Page

**Pharmacy inventory and POS, in one calm system.**  
Built in Ghana for community pharmacies, clinics, and chemist shops.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Hono-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Status](https://img.shields.io/badge/Branch-landing--page-0f6cff?style=flat-square)
![Pricing](https://img.shields.io/badge/Pricing-Free-0f6cff?style=flat-square)

</div>

---

> [!IMPORTANT]
> **Do not merge this branch into `main`.**  
> The `landing-page` branch is a standalone React/Vite marketing site with its own history. The `main` branch holds the Python/Django backend. The `dashboard` branch holds the full RayPos workspace.

---

## What's Inside

- **Marketing site** — hero with an interactive live pharmacy counter card, features, workflow, stats, and a CSV import preview
- **Demo dashboard** — sample overview, branches, and stock counters (`/dashboard`)
- **Pricing page** — currently **Free**, with plan comparison, a branch estimator, a community program form, and FAQ (`/pricing`)
- **Blog, setup guide and changelog** — articles, a pharmacy setup guide with an opening-day checklist, and release notes
- **Dark and light mode** — one calm blue brand across both themes
- **Design system showcase** — every token and reusable component at `/styleguide`

---

## Run Locally

### 1. What you need

- **Node.js** v18 or newer — check with `node -v`
- **npm** — comes with Node.js; check with `npm -v`
- **Git** — check with `git --version`

### 2. Get the `landing-page` branch

```bash
git clone -b landing-page https://github.com/richkid2xi/raypos.git raypos-landing
cd raypos-landing
```

Already inside the repo? Run `git checkout landing-page` instead.

### 3. Install packages

```bash
npm install
```

### 4. Start the dev server

```bash
npm run dev
```

Open **`http://localhost:5352`** in your browser. Saving a file in `src/` reloads the page.

### 5. Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local Vite and Worker dev server on `http://localhost:5352` |
| `npm run typecheck` | Check TypeScript for errors without writing build files |
| `npm run build` | Build the client to `dist/client/` and the Worker to `dist/raypos_landing/` |
| `npm run preview` | Preview the production build locally |

---

## Pages and Routes

| Path | Page |
| --- | --- |
| `/` | Landing page |
| `/pricing` | Plans (Free), comparison table, branch estimator, community program, FAQ |
| `/blog`, `/blog/:slug` | Blog index and articles |
| `/changelog` | Product updates and email subscribe form |
| `/docs` | Pharmacy setup guide and opening-day checklist |
| `/dashboard` | Demo dashboard overview |
| `/dashboard/customers` | Demo branches view |
| `/dashboard/meters` | Demo stock counters view |
| `/terms`, `/privacy` | Legal pages |
| `/styleguide` | Colors, typography, and UI components |

---

## Demo API Routes

`src/worker/index.ts` runs these demo endpoints on Hono with the Cloudflare Vite plugin. They check input and return mock data. Nothing is saved. Replace them with the Django API in production.

| Method and route | Purpose |
| --- | --- |
| `GET /api/health` | Health check (`{ ok: true }`) |
| `GET /api/metrics?range=30\|90` | Sample daily metrics for charts |
| `POST /api/events` | Check and echo a demo event |
| `POST /api/meters` | Check and echo a demo meter |
| `POST /api/subscribe` | Check an email signup |
| `POST /api/signin` | Check a demo sign-in form |

---

## Project Structure

```text
├── public/              # Brand marks, favicons, images, robots.txt, sitemap.xml
├── scripts/
│   └── postbuild.mjs    # Cleans hidden files and source maps from dist/
├── src/
│   ├── components/      # Reusable UI components and the Logo
│   ├── lib/             # Router, SEO helper, API wrapper, theme, local store
│   ├── pages/           # Route-level pages, including the demo dashboard
│   ├── sections/        # Landing sections (Hero, Features, Workflow, etc.)
│   ├── shared/          # Formatting, sample series, validation helpers
│   ├── worker/          # Hono demo API Worker
│   ├── content.ts       # Copy, plans, blog posts, changelog, image paths
│   └── styles.css       # Tailwind v4 tokens for dark and light themes
├── index.html           # Document shell and fonts
├── package.json         # Scripts and dependencies
├── tsconfig.json        # TypeScript configuration
├── vite.config.ts       # Vite, React, Tailwind, and Cloudflare plugin config
├── wrangler.jsonc       # Cloudflare Worker configuration
└── deploy.json          # Deployment metadata
```

---

## Customize

- **Copy, plans, or images:** open `src/content.ts`
- **Brand colors or theme tokens:** open `src/styles.css`
- **Logo or wordmark:** open `src/components/Logo.tsx`; swap images in `public/`
- **Every UI component:** open `http://localhost:5352/styleguide`

---

<div align="center">

Designed and developed by [Richard Elikem Amenorpe](https://elidex.vercel.app)

</div>
