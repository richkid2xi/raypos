<div align="center">

# Ray<span style="color:#0f6cff">P</span>os — Dashboard Branch

**Pharmacy inventory and POS, in one calm system.**  
Built in Ghana for community pharmacies, clinics, and chemist shops.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Hono-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Status](https://img.shields.io/badge/Branch-dashboard-0f6cff?style=flat-square)
![Pricing](https://img.shields.io/badge/Pricing-Free-0f6cff?style=flat-square)

</div>

---

> [!IMPORTANT]
> **Do not merge this branch into `main`.**  
> The `dashboard` branch holds the React/Vite landing site and the RayPos workspace. The `main` branch holds the Python/Django backend. Do not merge `dashboard` and `landing-page` into each other.

---

## What's Inside

- **Marketing site** — hero with an interactive live pharmacy counter card, features, workflow, stats, and a CSV import preview
- **RayPos workspace** (`/dashboard`) — the real dashboard, with sign-in and a blue accent
  - **POS** — search or scan a medicine, build the cart, hold a sale, send to the cashier, take payment, and print a receipt
  - **Cashier queue** — locked waiting orders, payment audit for cash, Mobile Money, and card, plus return to sender
  - **Orders** — order history, notes, details drawer, void, refund, cancel, return, and end-of-day close
  - **Shell** — roles and permissions, shifts, held sales, notifications, keyboard shortcuts, and dark and light theme
  - **Placeholder views** — Dashboard, Inventory, Reports, Staff, and Settings show an "In progress" message
- **Demo workspace** (`/demo`) — the same workspace with sample data, demo controls, and no sign-in. It grows with the real workspace as new sections are added
- **Pricing page** — currently **Free**, with plan comparison, a branch estimator, a community program form, and FAQ (`/pricing`)
- **Blog, setup guide and changelog** — articles, a pharmacy setup guide with an opening-day checklist, and release notes
- **Design system showcase** — every token and reusable component at `/styleguide`

The workspace uses local demo data. Changes reset when you reload the page. It is not connected to the Django backend yet.

---

## Run Locally

### 1. What you need

- **Node.js** v18 or newer — check with `node -v`
- **npm** — comes with Node.js; check with `npm -v`
- **Git** — check with `git --version`

### 2. Get the `dashboard` branch

```bash
git clone -b dashboard https://github.com/richkid2xi/raypos.git raypos-dashboard
cd raypos-dashboard
```

Already inside the repo? Run `git checkout dashboard` instead.

### 3. Install packages

```bash
npm install
```

### 4. Start the dev server

```bash
npm run dev
```

Open **`http://localhost:5352`** in your browser. To open the workspace, go to **`http://localhost:5352/dashboard`**, or open the demo at **`http://localhost:5352/demo`**. Saving a file in `src/` reloads the page.

### 5. Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local Vite and Worker dev server on `http://localhost:5352` |
| `npm run typecheck` | Check TypeScript for errors without writing build files |
| `npm run build` | Build the client to `dist/client/` and the Worker to `dist/raypos_landing/` |
| `npm run preview` | Preview the production build locally |

---

## Demo Sign-In

The real workspace (`/dashboard`) asks you to sign in. The demo workspace (`/demo`) opens directly with sample data; pick a staff member in **Demo controls** there.

Sign in with one of these demo accounts:

| Email | Staff member | Role |
| --- | --- | --- |
| `adrian@raypos.example` | Adrian Vale | Owner |
| `selene@raypos.example` | Selene Marlowe | Pharmacy Manager |
| `idris@raypos.example` | Idris Calloway | Pharmacist |
| `nadia@raypos.example` | Nadia Voss | MCA |
| `theo@raypos.example` | Theo Lindqvist | Cashier |

The demo password for all accounts is `RayPosDemo1!`. This is a local demo only; it does not connect to a real login service.

### Sessions and Subdomains

- **Sign in** and **Get started** on the landing site go to the real dashboard.
- **Open the demo dashboard** goes to `/demo`.
- A signed-in user who opens the landing site is sent to the dashboard automatically. Sign out to return to the landing site.
- In production, landing links to the dashboard point to `https://app.raypos.com`. Hosts and cookie settings live in `src/lib/session.ts`. Local development keeps `/dashboard` and `/demo` on one origin.
- The session is stored in `localStorage` and in a cookie on `.raypos.com`, so both subdomains can read it. This is a simulated session; replace it when the Django auth API is ready.

---

## Pages and Routes

| Path | Page |
| --- | --- |
| `/` | Landing page |
| `/pricing` | Plans (Free), comparison table, branch estimator, community program, FAQ |
| `/blog`, `/blog/:slug` | Blog index and articles |
| `/changelog` | Product updates and email subscribe form |
| `/docs` | Pharmacy setup guide and opening-day checklist |
| `/dashboard` | Real RayPos workspace; asks for sign-in when you are signed out. `?mode=signup` opens account creation |
| `/demo` | Demo workspace with sample data and demo controls |
| `/dashboard/pos`, `/dashboard/cashier`, `/dashboard/orders` | Workspace with the matching view |
| `/dashboard/customers`, `/dashboard/meters`, `/dashboard/settings` | Workspace routes kept from the landing demo |
| `/terms`, `/privacy` | Legal pages |
| `/styleguide` | Colors, typography, and UI components |

### Workspace Shortcuts

| Key | Action |
| --- | --- |
| `Ctrl` or `⌘` + `K` | Focus the medicine search in POS or the search in Orders |
| `F2` | Focus the medicine search in POS |
| `?` | Show the keyboard shortcuts |
| `Esc` | Close the open dialog, menu, or drawer |

---

## Demo API Routes

`src/worker/index.ts` runs these demo endpoints on Hono with the Cloudflare Vite plugin. They are for the landing site. The workspace does not call them yet. Replace them with the Django API in production.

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
│   ├── lib/             # Router, session and subdomain helpers, SEO helper, API wrapper, theme, local store
│   ├── pages/           # Route-level pages; DashboardPage renders the workspace
│   ├── sections/        # Landing sections (Hero, Features, Workflow, etc.)
│   ├── shared/          # Formatting, sample series, validation helpers
│   ├── worker/          # Hono demo API Worker
│   ├── workspace/       # RayPos workspace
│   │   ├── App.tsx      # Screens, state, dialogs, icons, logo, theme sync
│   │   ├── domain.ts    # Workspace types and totals
│   │   ├── data.ts      # Adapter between mock data and the screens
│   │   ├── permissions.ts
│   │   ├── workspace-ui.tsx
│   │   ├── index.css    # Scoped dark and light tokens for the workspace
│   │   ├── AuthScreen.tsx
│   │   └── mock/        # Demo staff accounts and seed data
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
- **Landing brand colors or theme tokens:** open `src/styles.css`
- **Workspace colors or theme tokens:** open `src/workspace/index.css`
- **Workspace screens and dialogs:** open `src/workspace/App.tsx`
- **Demo staff and seed data:** open `src/workspace/mock/`
- **Logo or wordmark:** open `src/components/Logo.tsx`; swap images in `public/`
- **Every UI component:** open `http://localhost:5352/styleguide`

---

<div align="center">

Designed and developed by [Richard Elikem Amenorpe](https://elidex.vercel.app)

</div>
