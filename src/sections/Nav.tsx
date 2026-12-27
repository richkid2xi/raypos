import { useEffect, useState } from 'react'
import { ChevronRight, Menu } from 'lucide-react'

import { ButtonLink, buttonClass } from '../components/Button'
import { Container } from '../components/Container'
import { Dialog } from '../components/Dialog'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { brand, nav, navCta } from '../content'
import { cx } from '../lib/cx'
import { isCurrent, Link, useLocation } from '../lib/router'
import { SignInDialog } from './SignInDialog'

/** Height of the bar at rest. App.tsx pads <main> by this much. */
export const NAV_HEIGHT = 84

/*
  The bar is fixed. At the top of the page it is transparent and sits inside
  the hero like part of it. After a short scroll it pulls in to a floating
  frosted-glass capsule: narrower, shorter, pill-shaped, with a soft shadow.
  Everything animates through CSS transitions, so reduced-motion turns it
  into a plain state change.
*/
export function Nav() {
  const { path, hash } = useLocation()
  const [menu, setMenu] = useState(false)
  const [signIn, setSignIn] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    // React bails out when the boolean is unchanged, so this is cheap per scroll event.
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  // "Features" is a section of the home page; it is current only there with its hash.
  const current = (href: string) => (href.includes('#') ? path === '/' && hash === href.slice(href.indexOf('#')) : isCurrent(href, path))
  const atTop = path === '/' && !hash && !scrolled

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <Container>
        <div
          className={cx(
            'flex items-center justify-between gap-3 border transition-[max-width,margin,padding,height,border-radius,background-color,border-color,box-shadow,backdrop-filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
            scrolled
              ? 'mx-auto mt-3 h-[58px] max-w-[1080px] rounded-pill border-ink/10 bg-glass px-3 shadow-nav backdrop-blur-xl backdrop-saturate-150 sm:px-4'
              : 'mt-0 h-[84px] max-w-full rounded-none border-transparent bg-transparent px-0 backdrop-blur-0',
          )}
        >
          <div className="flex min-w-0 items-center gap-1 lg:gap-6">
            <Link href="/" aria-label={`${brand.name} home`} className="-m-2 shrink-0 rounded-control-sm p-2">
              <Logo wordmark className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" />
            </Link>
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex items-center gap-0.5 lg:gap-1">
                {nav.map((n) => {
                  const on = current(n.href) || (path === '/' && !hash && n.href === '/#features')
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        aria-current={current(n.href) ? 'page' : undefined}
                        className={cx(
                          'inline-flex h-9 items-center rounded-pill px-3 text-[14.5px] tracking-[-0.01em] transition-colors duration-200 lg:px-3.5',
                          on ? 'bg-ink/[0.07] text-ink' : 'text-muted hover:bg-ink/[0.05] hover:text-ink',
                        )}
                      >
                        {n.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setSignIn(true)}
              className="hidden h-10 rounded-pill px-3 text-[15px] font-medium text-ink transition-colors hover:bg-ink/[0.05] lg:block"
            >
              {navCta.signIn}
            </button>
            <span className="hidden lg:block">
              <ButtonLink
                href={navCta.startHref}
                size="lg"
                className={cx('pl-[20px] pr-[16px] text-[15px]', atTop && 'shadow-none')}
                icon={<ChevronRight className="size-4" aria-hidden />}
              >
                {navCta.start}
              </ButtonLink>
            </span>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
              className="grid size-10 shrink-0 place-items-center rounded-pill text-ink transition-colors hover:bg-ink/[0.06] active:bg-ink/[0.1] lg:hidden"
            >
              <Menu className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </Container>

      <Dialog open={menu} onClose={() => setMenu(false)} title={<Logo wordmark />} variant="drawer">
        <nav aria-label="Mobile">
          <ul className="space-y-1">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={() => setMenu(false)}
                  aria-current={current(n.href) ? 'page' : undefined}
                  className={cx('flex h-12 items-center rounded-control px-3 text-[18px]', current(n.href) ? 'bg-panel-3 text-ink' : 'text-ink-2 hover:bg-ink/[0.04]')}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto space-y-3 pt-8">
          <div className="flex items-center justify-between rounded-control border border-line px-4 py-2.5">
            <span className="text-[14px] text-ink-2">Appearance</span>
            <ThemeToggle />
          </div>
          <button
            type="button"
            className={buttonClass({ variant: 'secondary', block: true })}
            onClick={() => {
              setMenu(false)
              window.setTimeout(() => setSignIn(true), 320)
            }}
          >
            {navCta.signIn}
          </button>
          <ButtonLink href={navCta.startHref} block onClick={() => setMenu(false)}>
            {navCta.start}
          </ButtonLink>
        </div>
      </Dialog>
      <SignInDialog open={signIn} onClose={() => setSignIn(false)} />
    </header>
  )
}
