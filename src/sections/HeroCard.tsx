import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Banknote } from 'lucide-react'

import { ChartLegend, LineChart } from '../components/LineChart'
import { BrandName, LogoMark } from '../components/Logo'
import { heroCard as c } from '../content'
import type { HeroFeature } from '../content'
import { cx } from '../lib/cx'
import { useReducedMotion } from '../lib/useReducedMotion'
import { money, money0 } from '../shared/format'
import { series } from '../shared/series'

/*
  The product card in the hero: a live view of one pharmacy's day. Sales and
  receipts tick as if the counter were busy; picking a feature in the list
  beside it spotlights the part of the card that feature drives.
*/

// Scale the demo series so the last day adds up to today's sales.
function heroSeries() {
  const pts = series(60)
  const k = c.sales / pts[pts.length - 1].revenue
  return pts.map((p) => ({ ...p, revenue: p.revenue * k, cost: p.cost * k }))
}

const toneText: Record<string, string> = {
  ok: 'text-success',
  warn: 'text-warning',
  low: 'text-danger',
}

function Zone({ on, dim, children, className }: { on: boolean; dim: boolean; children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        'rounded-[12px] transition-[opacity,background-color,box-shadow] duration-300',
        dim && 'opacity-35',
        on && 'bg-ink/[0.045] shadow-[0_0_0_1px_var(--color-line-strong)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function HeroCard({ feature }: { feature: HeroFeature | null }) {
  const reduce = useReducedMotion()
  const points = useMemo(heroSeries, [])
  const [ticks, setTicks] = useState({ sales: 0, receipts: 0, n: 0, total: c.receipt.total })

  useEffect(() => {
    const t = window.setInterval(
      () => {
        if (document.hidden) return
        setTicks((s) => ({
          sales: s.sales + 45 + Math.round(Math.random() * 380),
          receipts: s.receipts + 1 + Math.round(Math.random() * 2),
          n: s.n + 1,
          total: 120 + Math.round(Math.random() * 2200),
        }))
      },
      reduce ? 4000 : 1600,
    )
    return () => window.clearInterval(t)
  }, [reduce])

  const sales = c.sales + ticks.sales
  const receipts = c.receipts + ticks.receipts
  const receiptNo = String(Number(c.receipt.no) + ticks.n).padStart(5, '0')
  const drawer = c.drawer + ticks.sales

  const dim = (z: HeroFeature[]) => feature !== null && !z.includes(feature)
  const on = (z: HeroFeature[]) => feature !== null && z.includes(feature)

  return (
    <div className="rounded-card bg-panel p-1.5 shadow-float ring-1 ring-ink/[0.06]">
      <div className="flex h-[clamp(40px,4.3cqw,44px)] items-center justify-between gap-2 px-[clamp(18px,3.1cqw,32px)] pt-1 text-[15px]">
        <span className="inline-flex shrink-0 items-center gap-2 text-ink">
          <LogoMark className="size-[18px]" />
          <span className="font-medium">
            <BrandName />
          </span>
        </span>
        <span className="hidden min-w-0 truncate text-right text-[13px] text-muted sm:block">
          <AnimatePresence mode="wait" initial={false}>
            {feature === 'checkout' && ticks.n > 0 ? (
              <motion.span key="checkout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2 font-mono">
                <span className="round size-1.5 rounded-full bg-success animate-pulse-dot" aria-hidden />
                <span key={ticks.n} className="inline-block animate-tick-in">
                  receipt #{receiptNo} printed
                </span>
              </motion.span>
            ) : (
              <motion.span key="meta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {c.store.meta}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>

      <div className="grid gap-1.5 md:grid-cols-[minmax(0,358fr)_minmax(0,538fr)]">
        {/* Counter panel */}
        <div className="rounded-card-sm bg-panel-2 px-[clamp(18px,2.54cqw,26px)] pb-2 pt-[clamp(16px,2.15cqw,22px)]">
          <div className="flex items-center gap-3 pb-[22px]">
            <span className="round grid size-9 shrink-0 place-items-center rounded-full bg-accent" aria-hidden>
              <svg viewBox="0 0 20 20" className="size-4 text-accent-ink" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M10 4v12M4 10h12" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="truncate text-[clamp(16px,1.76cqw,18px)] leading-6 tracking-[-0.01em] text-ink">{c.store.name}</div>
              <div className="truncate text-[13px] text-faint">Counter 1 · Cashier: Ana</div>
            </div>
          </div>

          <Zone on={on(['checkout', 'reports'])} dim={dim(['checkout', 'reports'])} className="-mx-2 px-2">
            <div className="grid grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)] border-y border-line py-[18px]">
              <div className="border-r border-line pr-4">
                <div className="text-[13px] text-muted">{c.salesLabel}</div>
                <div className="tabular mt-2 text-[clamp(22px,2.73cqw,28px)] leading-[1.15] tracking-[-0.02em]">{money(sales)}</div>
              </div>
              <div className="pl-[clamp(14px,2.2cqw,24px)]">
                <div className="text-[13px] text-muted">{c.receiptsLabel}</div>
                <div className="tabular mt-2 text-[clamp(22px,2.73cqw,28px)] leading-[1.15] tracking-[-0.02em]">
                  <span key={receipts} className="inline-block animate-tick-in">
                    {receipts}
                  </span>
                </div>
              </div>
            </div>
          </Zone>

          <Zone on={on(['stock', 'expiry', 'reorder'])} dim={dim(['stock', 'expiry', 'reorder'])} className="-mx-2 px-2">
            <dl className="border-b border-line py-2">
              {c.stock.map((item) => {
                const quiet = (feature === 'expiry' && item.tone !== 'warn') || (feature === 'reorder' && item.qty > 4)
                return (
                  <div
                    key={item.name}
                    className={cx(
                      'grid h-[clamp(48px,5.6cqw,58px)] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-[13px] transition-opacity duration-300',
                      quiet && 'opacity-40',
                    )}
                  >
                    <dt className="min-w-0">
                      <span className="block truncate text-[clamp(12.5px,1.38cqw,14px)] text-ink-2">{item.name}</span>
                      <span className="block truncate font-mono text-[clamp(10.5px,1.15cqw,11.5px)] text-faint">{item.detail}</span>
                    </dt>
                    <dd className="text-right whitespace-nowrap">
                      <span className="tabular block text-[13px] text-ink-2">
                        {item.qty} <span className="text-[11px] text-faint">left</span>
                      </span>
                      <span className={cx('block text-[11.5px] font-medium', toneText[item.tone])}>{item.status}</span>
                    </dd>
                  </div>
                )
              })}
            </dl>
          </Zone>

          <Zone on={on(['checkout', 'reorder'])} dim={dim(['checkout', 'reorder'])} className="-mx-2 px-2">
            <div className="flex h-[clamp(46px,5.4cqw,56px)] items-center justify-between gap-3 border-b border-line text-[14px]">
              <span className="inline-flex min-w-0 items-center gap-2.5 text-ink">
                <Banknote className="size-4 shrink-0 text-ink-2" aria-hidden />
                <span className="truncate">{c.receipt.label}</span>
                <span className="tabular font-mono text-[12px] text-faint">#{receiptNo}</span>
              </span>
              <span className="text-muted">{c.receipt.pay}</span>
            </div>
            <div className="flex h-[clamp(50px,5.6cqw,58px)] items-center justify-between gap-3 text-[clamp(15px,1.7cqw,17px)]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={feature === 'reorder' ? 'po' : 'drawer'}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="text-ink"
                >
                  {feature === 'reorder' ? 'Draft purchase order' : c.drawerLabel}
                </motion.span>
              </AnimatePresence>
              {feature === 'reorder' ? (
                <span className="tabular text-[clamp(17px,2.05cqw,21px)] tracking-[-0.02em]">{money0(18_420)}</span>
              ) : (
                <span className="tabular text-[clamp(17px,2.05cqw,21px)] tracking-[-0.02em]">{money(drawer)}</span>
              )}
            </div>
          </Zone>
        </div>

        {/* Reports panel */}
        <Zone on={on(['reports', 'expiry'])} dim={dim(['reports', 'expiry'])} className="!rounded-card-sm">
          <div className="flex h-full flex-col rounded-card-sm bg-panel-2 px-[clamp(18px,2.54cqw,26px)] pb-[clamp(18px,2.54cqw,26px)] pt-[clamp(20px,2.93cqw,30px)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[13px] text-muted">{c.stockValueLabel}</div>
                <div className="tabular mt-2 text-[clamp(22px,2.73cqw,28px)] leading-[1.15] tracking-[-0.02em]">{money0(c.stockValue)}</div>
              </div>
              <div className="text-right">
                <div className="text-[13px] text-muted">{c.expiryLabel}</div>
                <div className="tabular mt-2 text-[clamp(22px,2.73cqw,28px)] leading-[1.15] tracking-[-0.02em] text-warning">{money0(c.expiry)}</div>
              </div>
            </div>
            <LineChart
              points={points}
              compact
              height={210}
              label="Daily sales and cost of goods for Green Cross Pharmacy, last 60 days"
              className="mt-auto pt-6"
              revenueLabel={c.legendSales}
              costLabel={c.legendCost}
            />
            <ChartLegend
              className="mt-8"
              items={[
                { label: c.legendSales, value: c.legendSalesValue },
                { label: c.legendCost, value: c.legendCostValue, dashed: true },
              ]}
            />
            <span className="sr-only">{c.legendNote}</span>
          </div>
        </Zone>
      </div>
    </div>
  )
}
