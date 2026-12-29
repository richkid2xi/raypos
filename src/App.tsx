import { lazy, Suspense, useEffect, useRef } from 'react'
import type { ComponentType, ReactNode } from 'react'

import { ToastProvider } from './components/Toast'
import { match, scrollToHash, useLocation } from './lib/router'
import { appHref, hasSession, hosts, isAppHost, isLandingHost } from './lib/session'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Footer } from './sections/Footer'
import { Nav, NAV_HEIGHT } from './sections/Nav'

// Inner pages load on demand so the landing page ships alone.
const page = <K extends string>(load: () => Promise<Record<K, ComponentType<any>>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })))
const PricingPage = page(() => import('./pages/PricingPage'), 'PricingPage')
const DocsPage = page(() => import('./pages/DocsPage'), 'DocsPage')
const ChangelogPage = page(() => import('./pages/ChangelogPage'), 'ChangelogPage')
const DashboardPage = page(() => import('./pages/DashboardPage'), 'DashboardPage')
const StyleGuide = page(() => import('./pages/StyleGuide'), 'StyleGuide')
const BlogPage = page(() => import('./pages/BlogPage'), 'BlogPage')
const BlogPostPage = page(() => import('./pages/BlogPage'), 'BlogPostPage')
const LegalPage = page(() => import('./pages/LegalPage'), 'LegalPage')

/*
  The route table: a path pattern, a page title and the page. Add a page by
  adding a line here and a link in `nav` or `footer` (src/content.ts).
  `chrome: false` pages (the dashboard) draw their own header.
  Each page sets its own <title> and meta tags through useSeo().
*/
type Route = { path: string; render: (params: Record<string, string>) => ReactNode; chrome?: boolean }

const routes: Route[] = [
  { path: '/', render: () => <Home /> },
  { path: '/pricing', render: () => <PricingPage /> },
  { path: '/blog', render: () => <BlogPage /> },
  { path: '/blog/:slug', render: (p) => <BlogPostPage slug={p.slug} /> },
  { path: '/terms', render: () => <LegalPage page="terms" /> },
  { path: '/privacy', render: () => <LegalPage page="privacy" /> },
  { path: '/docs', render: () => <DocsPage /> },
  { path: '/changelog', render: () => <ChangelogPage /> },
  { path: '/dashboard', render: () => <DashboardPage />, chrome: false },
  { path: '/dashboard/pos', render: () => <DashboardPage />, chrome: false },
  { path: '/dashboard/cashier', render: () => <DashboardPage />, chrome: false },
  { path: '/dashboard/orders', render: () => <DashboardPage />, chrome: false },
  { path: '/dashboard/customers', render: () => <DashboardPage />, chrome: false },
  { path: '/dashboard/meters', render: () => <DashboardPage />, chrome: false },
  { path: '/dashboard/settings', render: () => <DashboardPage />, chrome: false },
  { path: '/demo', render: () => <DashboardPage />, chrome: false },
  { path: '/styleguide', render: () => <StyleGuide /> },
]

function resolve(path: string) {
  for (const r of routes) {
    const params = match(r.path, path)
    if (params) return { route: r, params }
  }
  return null
}

export function App() {
  const { path, hash, search } = useLocation()
  const appHost = isAppHost()
  const hit = resolve(path) ?? (appHost && path === '/' ? { route: { path: '/', render: () => <DashboardPage />, chrome: false }, params: {} } : null)
  const main = useRef<HTMLElement>(null)
  // The last path we handled; null until the first render. Comparing paths
  // (not a 'first run' flag) keeps StrictMode's double effect from stealing focus.
  const lastPath = useRef<string | null>(null)
  const chrome = hit?.route.chrome !== false

  // The workspace lives on the app subdomain in production. On this origin it
  // lives under /dashboard and /demo. Signed-in users skip the landing page.
  const isWorkspacePath = (value: string) => value === '/demo' || value.startsWith('/demo/') || value.startsWith('/dashboard') || (appHost && value === '/')
  const onWorkspaceRoute = path === '/demo' || path.startsWith('/demo/') || path.startsWith('/dashboard')
  const moveToApp = isLandingHost() && onWorkspaceRoute
  const skipLanding = !appHost && !onWorkspaceRoute && path !== '/styleguide' && hasSession()
  const redirectTo = moveToApp ? `https://${hosts.app}${path}${search}${hash}` : skipLanding ? appHref('/dashboard') : null
  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo)
  }, [redirectTo])

  // On navigation: jump to the hash target (after a lazy page mounts) or the
  // top, and move focus to <main> so screen readers announce the new page.
  useEffect(() => {
    const isFirst = lastPath.current === null
    const pathChanged = !isFirst && lastPath.current !== path
    const inDashboard = isWorkspacePath(path) && isWorkspacePath(lastPath.current ?? '')
    lastPath.current = path
    let raf = 0
    let tries = 0
    const run = () => {
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
      if (hash && !target && tries++ < 120) {
        raf = requestAnimationFrame(run)
        return
      }
      if (!inDashboard || hash) scrollToHash(hash, !isFirst)
      if (pathChanged && !hash && !inDashboard) main.current?.focus({ preventScroll: true })
    }
    raf = requestAnimationFrame(run)
    return () => cancelAnimationFrame(raf)
  }, [path, hash])

  if (redirectTo) return null

  return (
    <ToastProvider>
      <a
        href="#main"
        className="sr-only rounded-control-sm bg-paper px-4 py-2.5 text-[14px] font-medium text-on-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90]"
      >
        Skip to content
      </a>
      {chrome && <Nav />}
      <main id="main" ref={main} tabIndex={-1} className="outline-none" style={chrome ? { paddingTop: NAV_HEIGHT } : undefined}>
        <Suspense fallback={<div className="min-h-screen" />}>{hit ? hit.route.render(hit.params) : <NotFound />}</Suspense>
      </main>
      {chrome && <Footer />}
    </ToastProvider>
  )
}
