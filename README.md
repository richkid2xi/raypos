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
> The `landing-page` branch is a standalone React/Vite marketing site with its own git history. The `main` branch holds the Python/Django backend.

---

## ✨ What's Inside

- **Marketing site** — hero with interactive live pharmacy counter card, features, workflow, stats, and CSV import preview
- **Interactive demo dashboard** — sample sales overview, customers, and usage meters (`/dashboard`)
- **Pricing page** — currently **Free**, with plan comparison, branch estimator, community program form, and FAQ (`/pricing`)
- **Blog, Setup Guide & Changelog** — articles, pharmacy setup guide with an opening-day checklist, and release notes
- **Dark & light mode** — automatic mint/deep-green **RayPos** branding across both themes
- **Design system showcase** — every token and reusable component live at `/styleguide`

---

## 🚀 Run Locally (Beginner Guide)

### 1. Prerequisites
Make sure you have these installed:
- **Node.js** (v18 or newer) — check with `node -v`
- **npm** (comes with Node.js) — check with `npm -v`
- **Git** — check with `git --version`

### 2. Clone the `landing-page` branch
```bash
git clone -b landing-page https://github.com/richkid2xi/raypos.git raypos-landing
cd raypos-landing
```
*(Already inside the repo? Just switch to the branch with `git checkout landing-page`.)*

### 3. Install dependencies
```bash
npm install
```
This downloads all required packages into `node_modules/` (ignored by git).

### 4. Start the local dev server
```bash
npm run dev
```
You should see a local URL in the terminal:
```
➜  Local:   http://localhost:5352/
```
Open **`http://localhost:5352`** in your browser to view the site. Changes you save in `src/` reload automatically.

### 5. Useful commands
| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the local Vite + Worker dev server at `http://localhost:5352` |
| `npm run typecheck` | Checks TypeScript for errors without emitting files |
| `npm run build` | Builds production assets to `dist/client/` and Worker to `dist/raypos_landing/` |
| `npm run preview` | Previews the production build locally |

---

## 🗺️ Pages & Routes

| Path | Description |
| --- | --- |
| `/` | Landing page |
| `/pricing` | Plans (Free), comparison table, branch estimator, community program, FAQ |
| `/blog`, `/blog/:slug` | Blog index and articles |
| `/changelog` | Product updates and email subscribe form |
| `/docs` | Pharmacy setup guide and interactive opening-day checklist |
| `/dashboard` | Interactive demo dashboard (`/customers`, `/meters`) |
| `/terms`, `/privacy` | Legal pages |
| `/styleguide` | Colors, typography, and UI component showcase |

---

## 🔌 Demo API Routes (`src/worker/index.ts`)

Local and edge demo endpoints powered by Hono + Cloudflare Vite plugin. They validate input and return mock responses (nothing is persisted). Replace them with the Django backend API in production.

| Method & Route | Purpose |
| --- | --- |
| `GET /api/health` | Health check (`{ ok: true }`) |
| `GET /api/metrics?range=30\|90` | Sample daily metrics for charts |
| `POST /api/events` | Validates and echoes a demo event |
| `POST /api/meters` | Validates and echoes a demo meter |
| `POST /api/subscribe` | Validates email signup form |
| `POST /api/signin` | Validates demo sign-in link form |

---

## 📁 Project Structure

```text
├── public/              # Brand marks, favicons, images, robots.txt, sitemap.xml
├── scripts/
│   └── postbuild.mjs    # Cleans hidden files and source maps from dist/
├── src/
│   ├── components/      # Reusable UI components & Logo (green "P" wordmark)
│   ├── lib/             # Router, SEO helper, API wrapper, theme, localStorage store
│   ├── pages/           # Route-level pages
│   ├── sections/        # Landing page sections (Hero, Features, Workflow, etc.)
│   ├── shared/          # Formatting, sample series, and validation helpers
│   ├── worker/          # Hono demo API Worker
│   ├── content.ts       # All copy, plans, blog posts, changelog, and image paths
│   └── styles.css       # Tailwind v4 design tokens (dark & light themes)
├── index.html           # Document shell and fonts
├── package.json         # Scripts and dependencies
├── tsconfig.json        # TypeScript configuration
├── vite.config.ts       # Vite + React + Tailwind + Cloudflare plugin config
├── wrangler.jsonc       # Cloudflare Worker configuration
└── deploy.json          # Deployment metadata
```

---

## 🛠️ Quick Customization Guide

- **Edit copy, plans, or images:** open `src/content.ts`
- **Adjust brand colors or theme tokens:** open `src/styles.css`
- **Change the wordmark or logo:** open `src/components/Logo.tsx` and swap images in `public/`
- **Preview every UI component:** visit `http://localhost:5352/styleguide`

---

<div align="center">

Designed and developed by [Richard Elikem Amenorpe](https://elidex.vercel.app)

</div>
