import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  Copy,
  Download,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'

import { TODAY, priorMonthlyHistory, monthlyBreakdowns, staffName } from './data'
import { dayTotals, expenseCategories, type Batch, type Expense, type ExpenseCategory, type Medicine, type MonthBreakdown, type Order, type StaffId } from './domain'
import { AnimatedValue } from './workspace-ui'
import { DateField } from './DateField'
import { SelectMenu } from './ui'

type ReportTab = 'overview' | 'trends' | 'expenses' | 'expense-form'
type RangePreset = 'today' | 'week' | 'month' | 'last-month' | 'year'

const panel = 'rounded-xl border border-line bg-panel'
const btn =
  'inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'
const primary = `${btn} bg-primary text-accent-ink hover:bg-primary/90`
const outline = `${btn} border border-line bg-panel text-ink hover:bg-soft`
const field =
  'min-h-10 w-full min-w-0 rounded-lg border border-line bg-soft px-3 text-sm text-ink placeholder:text-muted transition-colors hover:bg-raise/60 focus:border-accent focus:outline-none'

const money = (value: number) => `${value < 0 ? '−' : ''}GH₵ ${Math.abs(value).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const money0 = (value: number) => `${value < 0 ? '−' : ''}GH₵ ${Math.round(Math.abs(value)).toLocaleString('en-GH')}`
const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
const parse = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
const addDays = (iso: string, days: number) => new Date(parse(iso) + days * 86_400_000).toISOString().slice(0, 10)
const usd = (value: number) => (value >= 1000 ? `${(value / 1000).toLocaleString('en-GH', { maximumFractionDigits: 1 })}k` : String(Math.round(value)))
function niceMax(max: number) {
  if (max <= 0) return 10
  const pow = 10 ** Math.floor(Math.log10(max))
  const n = max / pow
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return step * pow
}
function pct(a: number, b: number) {
  if (!b) return null
  return ((a - b) / Math.abs(b)) * 100
}
function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))
}
function shortMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)))
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

type MonthPoint = { month: string; revenue: number; orders: number; cogs: number; expenses: number; lastYear: number }
type Snapshot = {
  revenue: number
  orders: number | null
  cogs: number
  expenses: number
  lastYearRevenue?: number
  expenseCount: number
  paidOrders: Order[]
  label: string
}

/* ---------------- Charts ---------------- */

function ChartTip({ text, value }: { text: string; value: string }) {
  return (
    <div className="pointer-events-none absolute top-1 right-1 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs shadow-none">
      <p className="font-semibold text-ink">{text}</p>
      <p className="font-mono tabular-nums text-muted">{value}</p>
    </div>
  )
}

function RevenueTrendChart({ data, compare }: { data: MonthPoint[]; compare: boolean }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = 250
  const left = 58
  const right = 16
  const top = 18
  const bottom = 34
  const max = niceMax(Math.max(...data.map(d => Math.max(d.revenue, compare ? d.lastYear : 0)), 1))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max)
  const x = (i: number) => left + (i / Math.max(data.length - 1, 1)) * (W - left - right)
  const y = (v: number) => top + (1 - v / max) * (H - top - bottom)
  const line = (key: 'revenue' | 'lastYear') => data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d[key]).toFixed(1)}`).join(' ')
  const area = `${line('revenue')} L ${x(data.length - 1).toFixed(1)} ${y(0)} L ${x(0).toFixed(1)} ${y(0)} Z`
  const best = data.reduce((top, d, i) => (d.revenue > data[top].revenue ? i : top), 0)
  const active = hover !== null ? data[hover] : null

  return (
    <div className="relative">
      {active && <ChartTip text={`${monthLabel(active.month)} revenue`} value={money(active.revenue)}/>}
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-label="Monthly revenue trend with last year comparison">
        {ticks.map(tick => (
          <g key={tick}>
            <line x1={left} x2={W - right} y1={y(tick)} y2={y(tick)} stroke="var(--surface-line)" strokeWidth="1" strokeDasharray={tick === 0 ? undefined : '3 4'}/>
            <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">GH₵ {usd(tick)}</text>
          </g>
        ))}
        {data.map((d, i) => <text key={d.month} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--text-muted)">{shortMonth(d.month)}</text>)}
        {compare && <path d={line('lastYear')} fill="none" stroke="var(--status-amber)" strokeWidth="1.8" strokeDasharray="5 4" strokeLinecap="round" className="motion-safe:animate-draw" pathLength={1} style={{ strokeDasharray: compare ? '5 4' : undefined }}/>}
        <path d={area} fill="var(--brand)" opacity="0.12" className="motion-safe:animate-arrive"/>
        <path d={line('revenue')} fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" pathLength={1} className="motion-safe:animate-draw"/>
        {data.map((d, i) => (
          <g key={d.month}>
            <circle cx={x(i)} cy={y(d.revenue)} r={i === best ? 6 : 3.5} fill={i === best ? 'var(--brand)' : 'var(--surface-panel)'} stroke="var(--brand)" strokeWidth="2" className="motion-safe:animate-arrive"/>
            <rect x={x(i) - 14} y={top} width="28" height={H - top - bottom} fill="transparent" tabIndex={0} role="button" aria-label={`${monthLabel(d.month)} revenue ${money(d.revenue)}`} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}/>
          </g>
        ))}
        {data[best] && <text x={Math.min(W - 90, Math.max(left + 40, x(best)))} y={Math.max(top + 4, y(data[best].revenue) - 12)} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--brand)">Peak {money0(data[best].revenue)}</text>}
      </svg>
    </div>
  )
}

function VerticalBars({ data, ariaLabel }: { data: { label: string; value: number }[]; ariaLabel: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = 240
  const left = 58
  const right = 12
  const top = 20
  const bottom = 32
  const max = niceMax(Math.max(...data.map(d => d.value), 1))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max)
  const slot = (W - left - right) / Math.max(data.length, 1)
  const barW = Math.min(46, slot * 0.52)
  const y = (v: number) => top + (1 - v / max) * (H - top - bottom)
  const best = data.reduce((topIndex, d, i) => (d.value > data[topIndex].value ? i : topIndex), 0)
  const active = hover !== null ? data[hover] : null

  return (
    <div className="relative">
      {active && <ChartTip text={active.label} value={money(active.value)}/>}
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-label={ariaLabel}>
        {ticks.map(tick => (
          <g key={tick}>
            <line x1={left} x2={W - right} y1={y(tick)} y2={y(tick)} stroke="var(--surface-line)" strokeWidth="1" strokeDasharray={tick === 0 ? undefined : '3 4'}/>
            <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">GH₵ {usd(tick)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = left + slot * (i + 0.5)
          const h = Math.max(0, y(0) - y(d.value))
          const isBest = i === best && d.value > 0
          return (
            <g key={d.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} role="button" aria-label={`${d.label}: ${money(d.value)}`}>
              <rect x={cx - barW / 2} y={y(d.value)} width={barW} height={h} rx="3" fill="var(--brand)" opacity={isBest ? 1 : 0.38} className="motion-safe:animate-grow" style={{ transformBox: 'fill-box', transformOrigin: 'bottom', animationDelay: `${i * 45}ms` }}/>
              <rect x={cx - slot / 2} y={top} width={slot} height={H - top - bottom} fill="transparent"/>
              <text x={cx} y={H - 10} textAnchor="middle" fontSize="11" fontWeight={isBest ? 700 : 400} fill={isBest ? 'var(--text-ink)' : 'var(--text-muted)'}>{d.label}</text>
              {isBest && <text x={cx} y={Math.max(top - 4, y(d.value) - 6)} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--brand)">{money0(d.value)}</text>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function HorizontalBars({ data }: { data: { label: string; value: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const rowH = 38
  const top = 26
  const H = Math.max(160, top + data.length * rowH + 26)
  const left = 150
  const right = 20
  const max = niceMax(Math.max(...data.map(d => d.value), 1))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max)
  const x = (v: number) => left + (v / max) * (W - left - right)
  const best = data.reduce((topIndex, d, i) => (d.value > data[topIndex].value ? i : topIndex), 0)
  const active = hover !== null ? data[hover] : null

  if (data.length === 0) return <p className="mt-6 text-sm text-muted">No paid sales in this period yet.</p>

  return (
    <div className="relative">
      {active && <ChartTip text={active.label} value={money(active.value)}/>}
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" role="img" aria-label="Top products by revenue">
        {ticks.map(tick => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={top - 6} y2={H - 22} stroke="var(--surface-line)" strokeWidth="1" strokeDasharray={tick === 0 ? undefined : '3 4'}/>
            <text x={x(tick)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--text-muted)">GH₵ {usd(tick)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cy = top + i * rowH + rowH / 2
          const isBest = i === best
          const width = Math.max(2, x(d.value) - left)
          return (
            <g key={d.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} role="button" aria-label={`${d.label}: ${money(d.value)}`}>
              <text x={left - 10} y={cy + 4} textAnchor="end" fontSize="12" fontWeight={isBest ? 700 : 500} fill={isBest ? 'var(--text-ink)' : 'var(--text-muted)'}>{d.label.length > 18 ? `${d.label.slice(0, 17)}…` : d.label}</text>
              <rect x={left} y={cy - 9} width={width} height="18" rx="3" fill="var(--brand)" opacity={isBest ? 1 : 0.38} className="motion-safe:animate-arrive" style={{ animationDelay: `${i * 45}ms` }}/>
              <text x={left + width + 8} y={cy + 4} fontSize="11" fontWeight={isBest ? 700 : 500} fill="var(--text-ink)">{money0(d.value)}</text>
              <rect x={left} y={cy - rowH / 2} width={W - left - right} height={rowH} fill="transparent"/>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ---------------- Reports ---------------- */

export function ReportsView({
  orders,
  products,
  batches,
  expenses,
  setExpenses,
  currentUser,
  totalOf,
  notify,
}: {
  orders: Order[]
  products: Medicine[]
  batches: Batch[]
  expenses: Expense[]
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>
  currentUser: StaffId
  totalOf: (lines: { id: number; qty: number }[]) => number
  notify: (msg: string, options?: boolean | { error?: boolean; detail?: string; action?: { label: string; run: () => void }; duration?: number }) => void
}) {
  const [tab, setTab] = useState<ReportTab>('overview')
  const [preset, setPreset] = useState<RangePreset>('month')
  const [months, setMonths] = useState<6 | 12>(12)
  const [compareYear, setCompareYear] = useState(true)
  const [trendSort, setTrendSort] = useState<{ key: 'month' | 'revenue' | 'orders' | 'net'; dir: 'asc' | 'desc' }>({ key: 'month', dir: 'desc' })

  const [expCategory, setExpCategory] = useState<string>('')
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [expForm, setExpForm] = useState<{ category: ExpenseCategory; amount: string; spentOn: string; description: string }>({
    category: 'Utilities',
    amount: '',
    spentOn: TODAY,
    description: '',
  })

  const unitCost = useMemo(() => {
    const map = new Map<number, number>()
    for (const p of products) {
      const list = batches.filter(b => b.productId === p.id && b.costPrice > 0)
      const avg = list.length ? list.reduce((s, b) => s + b.costPrice, 0) / list.length : p.price * 0.62
      map.set(p.id, avg)
    }
    return map
  }, [products, batches])

  const cogsOf = (list: Order[]) => {
    let total = 0
    for (const o of list) {
      if (o.status !== 'Paid') continue
      for (const line of o.lines) total += (unitCost.get(line.id) ?? 0) * line.qty
    }
    return Math.round(total * 100) / 100
  }

  // Live December: computed from orders so the chart point always equals the KPI.
  const liveDecember = useMemo(() => {
    const dec = orders.filter(o => o.date.startsWith('2026-12'))
    const paid = dec.filter(o => o.status === 'Paid')
    const totals = dayTotals(dec, totalOf)
    return {
      month: '2026-12',
      revenue: Math.round(totals.net * 100) / 100,
      orders: paid.length,
      cogs: cogsOf(dec),
      expenses: expenses.filter(e => e.spentOn.startsWith('2026-12')).reduce((s, e) => s + e.amount, 0),
      lastYear: 50900,
    } as MonthPoint
  }, [orders, totalOf, expenses, unitCost])

  const series = useMemo<MonthPoint[]>(() => [...priorMonthlyHistory, liveDecember], [liveDecember])
  const monthsShown = series.slice(-months)

  function snapshotFor(presetKey: RangePreset): { current: Snapshot; prior: Snapshot | null; comparison: string } {
    if (presetKey === 'month' || presetKey === 'last-month') {
      const idx = presetKey === 'month' ? series.length - 1 : series.length - 2
      const point = series[idx]
      const prevPoint = idx > 0 ? series[idx - 1] : null
      const monthOrders = orders.filter(o => o.date.startsWith(point.month))
      const snapshot = (p: MonthPoint | null, monthOrdersList: Order[]): Snapshot | null => p ? {
        revenue: Math.round(p.revenue * 100) / 100,
        orders: p.orders,
        cogs: p.cogs,
        expenses: p.expenses,
        expenseCount: monthOrdersList.length ? expenses.filter(e => e.spentOn.startsWith(p.month)).length : 0,
        paidOrders: monthOrdersList.filter(o => o.status === 'Paid'),
        label: monthLabel(p.month),
      } : null
      return { current: snapshot(point, monthOrders)!, prior: snapshot(prevPoint, []), comparison: prevPoint ? `on ${monthLabel(prevPoint.month)}` : 'on last month' }
    }
    if (presetKey === 'year') {
      const allOrders = orders.filter(o => o.date.startsWith('2026-'))
      const total = series.reduce((acc, p) => ({ revenue: acc.revenue + p.revenue, orders: acc.orders + p.orders, cogs: acc.cogs + p.cogs, expenses: acc.expenses + p.expenses }), { revenue: 0, orders: 0, cogs: 0, expenses: 0 })
      const lastYear = series.reduce((s, p) => s + p.lastYear, 0)
      return {
        current: {
          revenue: Math.round(total.revenue * 100) / 100,
          orders: total.orders,
          cogs: Math.round(total.cogs * 100) / 100,
          expenses: total.expenses,
          expenseCount: expenses.length,
          paidOrders: allOrders.filter(o => o.status === 'Paid'),
          label: '2026',
        },
        prior: { revenue: lastYear, orders: null, cogs: 0, expenses: 0, expenseCount: 0, paidOrders: [], label: '2025' },
        comparison: 'on last year',
      }
    }
    let start = TODAY
    let end = TODAY
    let priorStart = addDays(TODAY, -1)
    let priorEnd = addDays(TODAY, -1)
    if (presetKey === 'week') {
      start = addDays(TODAY, -6)
      priorEnd = addDays(start, -1)
      priorStart = addDays(priorEnd, -6)
    }
    const inRange = (list: Order[], from: string, to: string) => list.filter(o => o.date >= from && o.date <= to)
    const build = (list: Order[], from: string, to: string): Snapshot => {
      const totals = dayTotals(list, totalOf)
      const paid = list.filter(o => o.status === 'Paid')
      return {
        revenue: Math.round(totals.net * 100) / 100,
        orders: paid.length,
        cogs: cogsOf(list),
        expenses: expenses.filter(e => e.spentOn >= from && e.spentOn <= to).reduce((s, e) => s + e.amount, 0),
        expenseCount: expenses.filter(e => e.spentOn >= from && e.spentOn <= to).length,
        paidOrders: paid,
        label: presetKey === 'today' ? 'today' : `${fmtDate(from)} – ${fmtDate(to)}`,
      }
    }
    const current = build(inRange(orders, start, end), start, end)
    const prior = build(inRange(orders, priorStart, priorEnd), priorStart, priorEnd)
    return { current, prior: prior.revenue > 0 || prior.expenses > 0 || prior.cogs > 0 ? prior : null, comparison: presetKey === 'today' ? `vs ${fmtDate(priorStart)}` : 'vs previous period' }
  }

  const { current, prior, comparison } = snapshotFor(preset)
  const revenue = current.revenue
  const orderCount = current.orders ?? 0
  const cogs = current.cogs
  const grossProfit = Math.round((revenue - cogs) * 100) / 100
  const grossMarginPct = revenue > 0 ? (grossProfit / revenue) * 100 : 0
  const expensesTotal = current.expenses
  const netProfit = Math.round((grossProfit - expensesTotal) * 100) / 100
  const avgSale = orderCount > 0 ? revenue / orderCount : 0
  const priorAvg = prior && prior.orders ? prior.revenue / prior.orders : null

  const changeOf = (now: number, before: number | null | undefined) => before === null || before === undefined ? null : pct(now, before)

  // Top category from paid orders in the selected period
  const paidOrders = current.paidOrders
  const useBreakdown = preset === 'month' || preset === 'last-month' || preset === 'year'
  const selectedBreakdown = useMemo<MonthBreakdown | null>(() => {
    if (preset === 'month') return monthlyBreakdowns['2026-12'] ?? null
    if (preset === 'last-month') return monthlyBreakdowns['2026-11'] ?? null
    if (preset === 'year') {
      const months = Object.values(monthlyBreakdowns).filter(b => b.month.startsWith('2026-'))
      if (months.length === 0) return null
      const agg = (pick: (m: MonthBreakdown) => { label: string; value: number }[]) => {
        const map = new Map<string, number>()
        for (const m of months) for (const r of pick(m)) map.set(r.label, (map.get(r.label) ?? 0) + r.value)
        return [...map.entries()].map(([label, value]) => ({ label, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value)
      }
      return {
        month: '2026',
        revenue: months.reduce((s, m) => s + m.revenue, 0),
        orders: months.reduce((s, m) => s + m.orders, 0),
        categories: agg(m => m.categories),
        products: agg(m => m.products).slice(0, 5),
        methods: agg(m => m.methods),
        weekdays: agg(m => m.weekdays),
      }
    }
    return null
  }, [preset])

  const categoryRevenue = useMemo(() => {
    if (useBreakdown && selectedBreakdown) return selectedBreakdown.categories.map(c => [c.label, c.value] as [string, number])
    const map = new Map<string, number>()
    for (const o of paidOrders) for (const line of o.lines) {
      const p = products.find(item => item.id === line.id)
      if (!p) continue
      map.set(p.category, (map.get(p.category) ?? 0) + p.price * line.qty)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [useBreakdown, selectedBreakdown, paidOrders, products])
  const topCategory = categoryRevenue[0]?.[0]

  const categoryBars = useMemo(() => categoryRevenue.map(([label, value]) => ({ label, value })), [categoryRevenue])

  const topProducts = useMemo(() => {
    if (useBreakdown && selectedBreakdown) return selectedBreakdown.products
    const map = new Map<number, { label: string; value: number }>()
    for (const o of paidOrders) for (const line of o.lines) {
      const p = products.find(item => item.id === line.id)
      if (!p) continue
      const entry = map.get(p.id) ?? { label: p.name, value: 0 }
      entry.value += p.price * line.qty
      map.set(p.id, entry)
    }
    return [...map.values()].sort((a, b) => b.value - a.value).slice(0, 5)
  }, [useBreakdown, selectedBreakdown, paidOrders, products])

  const weekdaySales = useMemo(() => {
    if (useBreakdown && selectedBreakdown) return selectedBreakdown.weekdays
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const totals = new Map<string, number>()
    for (const o of paidOrders) {
      const d = new Date(parse(o.date)).getUTCDay()
      const idx = (d + 6) % 7
      totals.set(days[idx], (totals.get(days[idx]) ?? 0) + totalOf(o.lines))
    }
    return days.map(day => ({ label: day, value: Math.round((totals.get(day) ?? 0) * 100) / 100 }))
  }, [useBreakdown, selectedBreakdown, paidOrders, totalOf])

  const methodBars = useMemo(() => {
    if (useBreakdown && selectedBreakdown) return selectedBreakdown.methods
    const totals = dayTotals(paidOrders, totalOf)
    return totals.byMethod.map(row => ({ label: row.method, value: Math.round(row.total * 100) / 100 }))
  }, [useBreakdown, selectedBreakdown, paidOrders, totalOf])

  const expensesByCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>()
    for (const e of expenses.filter(x => preset === 'year' ? x.spentOn.startsWith('2026-') : preset === 'month' || preset === 'last-month' ? x.spentOn.startsWith(preset === 'month' ? '2026-12' : '2026-11') : preset === 'week' ? x.spentOn >= addDays(TODAY, -6) && x.spentOn <= TODAY : x.spentOn === TODAY)) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [expenses, preset])

  const filteredExpenses = useMemo(
    () => expenses.filter(e => !expCategory || e.category === expCategory).sort((a, b) => b.spentOn.localeCompare(a.spentOn)),
    [expenses, expCategory],
  )

  const trendRows = useMemo(() => {
    const enriched = monthsShown.map((m, i) => {
      const gp = m.revenue - m.cogs
      const net = gp - m.expenses
      const margin = m.revenue ? (net / m.revenue) * 100 : 0
      const prev = i > 0 ? monthsShown[i - 1].revenue : null
      const mom = prev ? ((m.revenue - prev) / prev) * 100 : null
      return { ...m, gp, net, margin, mom, aov: m.orders ? m.revenue / m.orders : 0 }
    })
    return enriched.sort((a, b) => {
      const dir = trendSort.dir === 'asc' ? 1 : -1
      if (trendSort.key === 'month') return a.month.localeCompare(b.month) * dir
      return ((a[trendSort.key] as number) - (b[trendSort.key] as number)) * dir
    })
  }, [monthsShown, trendSort])

  const peakMonth = series.reduce((best, p) => (p.revenue > best.revenue ? p : best), series[0])
  const bestWeekday = weekdaySales.reduce((best, d) => (d.value > best.value ? d : best), weekdaySales[0])
  const totalPaid = methodBars.reduce((s, d) => s + d.value, 0)
  const bestMethod = methodBars.reduce((best, d) => (d.value > best.value ? d : best), methodBars[0])

  const copySummary = () => {
    const text = [
      `RayPos Reports Summary (${preset})`,
      `Revenue: ${money(revenue)}`,
      `Orders: ${orderCount}`,
      `Average sale: ${money(avgSale)}`,
      `Gross profit: ${money(grossProfit)} (${grossMarginPct.toFixed(1)}%)`,
      `Expenses: ${money(expensesTotal)}`,
      `Net profit: ${money(netProfit)}`,
    ].join('\n')
    navigator.clipboard?.writeText(text).catch(() => {})
    notify('Summary copied', { detail: 'The report summary is on your clipboard.' })
  }

  const openCreateExpense = () => {
    setEditingExpense(null)
    setExpForm({ category: 'Utilities', amount: '', spentOn: TODAY, description: '' })
    setTab('expense-form')
  }

  const openEditExpense = (e: Expense) => {
    setEditingExpense(e)
    setExpForm({ category: e.category, amount: String(e.amount), spentOn: e.spentOn, description: e.description })
    setTab('expense-form')
  }

  const submitExpense = (e: FormEvent) => {
    e.preventDefault()
    const amount = Number(expForm.amount)
    if (!Number.isFinite(amount) || amount <= 0) return
    if (editingExpense) {
      setExpenses(prev => prev.map(x => (x.id === editingExpense.id ? { ...x, category: expForm.category, amount, spentOn: expForm.spentOn, description: expForm.description.trim() } : x)))
      notify('Expense updated')
    } else {
      const nextId = Math.max(0, ...expenses.map(x => x.id)) + 1
      setExpenses(prev => [{ id: nextId, category: expForm.category, amount, spentOn: expForm.spentOn, description: expForm.description.trim(), recordedBy: currentUser }, ...prev])
      notify('Expense recorded')
    }
    setTab('expenses')
  }

  const deleteExpense = (id: number) => {
    const removed = expenses.find(x => x.id === id)
    setExpenses(prev => prev.filter(x => x.id !== id))
    notify('Expense deleted', { detail: removed ? `${removed.category} · ${money(removed.amount)}` : undefined, action: removed ? { label: 'Undo', run: () => { setExpenses(prev => [removed, ...prev]); notify('Expense restored') } } : undefined })
  }

  const exportTrends = () => {
    downloadCsv('raypos-trends.csv', [
      ['Month', 'Revenue', 'Orders', 'Avg Sale', 'Gross Profit', 'Expenses', 'Net Profit'],
      ...trendRows.map(r => [r.month, r.revenue.toFixed(2), String(r.orders), r.aov.toFixed(2), r.gp.toFixed(2), r.expenses.toFixed(2), r.net.toFixed(2)]),
    ])
    notify('Trends exported', { detail: 'CSV saved to your downloads.' })
  }

  const exportExpenses = () => {
    downloadCsv('raypos-expenses.csv', [
      ['Date', 'Category', 'Description', 'Amount (GHS)', 'Recorded By'],
      ...filteredExpenses.map(e => [e.spentOn, e.category, e.description, e.amount.toFixed(2), staffName(e.recordedBy)]),
    ])
    notify('Expenses exported', { detail: 'CSV saved to your downloads.' })
  }

  const revenueChange = changeOf(revenue, prior?.lastYearRevenue ?? prior?.revenue)
  const ordersChange = prior && prior.orders !== null ? changeOf(orderCount, prior.orders) : null
  const avgChange = changeOf(avgSale, priorAvg)
  const profitChange = prior ? changeOf(netProfit, (prior.revenue - prior.cogs) - prior.expenses) : null
  const changeText = (value: number | null, isPercent = true) => {
    if (value === null) return { text: 'No comparison', up: false, neutral: true }
    const up = value > 0
    const neutral = Math.abs(value) < 0.05
    return { text: neutral ? 'No change' : `${up ? '+' : '−'}${Math.abs(value).toFixed(1)}${isPercent ? '%' : ''}`, up, neutral }
  }
  const revChange = changeText(revenueChange ?? (prior ? changeOf(revenue, prior.revenue) : null))
  const ordChange = changeText(ordersChange)
  const avgChangeView = changeText(avgChange)
  const netChange = changeText(profitChange)

  const cards = [
    {
      label: 'Revenue',
      value: revenue,
      format: money,
      change: revChange,
      sentence: prior
        ? `Revenue is ${revChange.neutral || revenueChange === null && prior.revenue === revenue ? 'level' : (revenueChange ?? (revenue - prior.revenue) / (prior.revenue || 1) * 100) >= 0 ? 'up' : 'down'} ${revChange.text.replace(/^[+−]/, '')} ${comparison}${topCategory ? `, mainly from ${topCategory.toLowerCase()}` : ''}.`
        : `${orderCount} paid ${orderCount === 1 ? 'order' : 'orders'} recorded in this period.`,
    },
    {
      label: 'Orders',
      value: orderCount,
      format: (n: number) => Math.round(n).toLocaleString('en-GH'),
      change: ordChange,
      sentence: prior && prior.orders !== null
        ? `${orderCount} paid ${orderCount === 1 ? 'order' : 'orders'}, ${ordChange.text.replace(/^[+−]/, '')} ${comparison}.`
        : `${orderCount} paid ${orderCount === 1 ? 'order' : 'orders'} in this period.`,
    },
    {
      label: 'Average sale',
      value: avgSale,
      format: money,
      change: avgChangeView,
      sentence: orderCount > 0
        ? `Each paid sale averages ${money(avgSale)}${avgChange !== null ? `, ${avgChange >= 0 ? 'up' : 'down'} ${Math.abs(avgChange).toFixed(1)}% ${comparison}` : ''}.`
        : 'No paid sales in this period yet.',
    },
    {
      label: 'Net profit',
      value: netProfit,
      format: money,
      change: netChange,
      sentence: netProfit >= 0
        ? `Net profit keeps ${revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : '0.0'}% of revenue after ${money(cogs)} cost of goods and ${money(expensesTotal)} expenses.`
        : `Costs and expenses exceed revenue by ${money(Math.abs(netProfit))} in ${current.label}.`,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-panel p-1">
          {([
            ['overview', 'Overview'],
            ['trends', 'Trends'],
            ['expenses', 'Expenses'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-8 rounded-md px-3.5 text-xs font-medium transition-colors ${
                tab === key || (tab === 'expense-form' && key === 'expenses')
                  ? 'bg-primary text-white'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={outline} onClick={copySummary}>
              <Copy className="size-3.5" aria-hidden /> Copy summary
            </button>
            <button type="button" className={outline} onClick={() => window.print()}>
              <Printer className="size-3.5" aria-hidden /> Print
            </button>
            <div className="inline-flex flex-wrap rounded-lg border border-line bg-panel p-1">
              {([
                ['today', 'Today'],
                ['week', 'Week'],
                ['month', 'Month'],
                ['last-month', 'Last month'],
                ['year', 'Year'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    preset === key ? 'bg-primary text-accent-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'trends' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-line bg-panel p-1">
              {([6, 12] as const).map(n => (
                <button key={n} type="button" onClick={() => setMonths(n)} className={`min-h-8 rounded-md px-3 text-xs font-medium ${months === n ? 'bg-primary text-white' : 'text-muted hover:text-ink'}`}>
                  {n} months
                </button>
              ))}
            </div>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-panel px-3 text-xs font-medium text-ink">
              <input type="checkbox" checked={compareYear} onChange={e => setCompareYear(e.target.checked)} />
              Compare last year
            </label>
            <button type="button" className={outline} onClick={exportTrends}>
              <Download className="size-3.5" aria-hidden /> Export CSV
            </button>
          </div>
        )}

        {tab === 'expenses' && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={outline} onClick={exportExpenses}>
              <Download className="size-3.5" aria-hidden /> Export CSV
            </button>
            <button type="button" className={primary} onClick={openCreateExpense}>
              <Plus className="size-4" aria-hidden /> Record expense
            </button>
          </div>
        )}

        {tab === 'expense-form' && (
          <button type="button" className={outline} onClick={() => setTab('expenses')}>
            <ArrowLeft className="size-3.5" aria-hidden /> Back to expenses
          </button>
        )}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          {expensesTotal === 0 && (
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-caution/30 bg-caution-soft px-4 py-2.5 text-xs text-caution">
              <Receipt className="size-4 shrink-0" aria-hidden />
              <span className="flex-1"><strong>No expenses recorded for this period.</strong> Net profit equals gross profit until costs are added.</span>
              <button type="button" onClick={openCreateExpense} className="font-medium underline underline-offset-4 hover:opacity-80">Record expense</button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {cards.map(card => (
              <article key={card.label} className={`${panel} min-w-0 p-4`}>
                <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">{card.label}</p>
                <AnimatedValue value={card.value} format={card.format} className="mt-2 block font-display text-[24px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums"/>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium ${card.change.neutral ? 'bg-soft text-muted' : card.change.up ? 'bg-positive-soft text-positive' : 'bg-negative-soft text-negative'}`}>
                    {!card.change.neutral && (card.change.up ? <TrendingUp className="size-3" aria-hidden /> : <TrendingDown className="size-3" aria-hidden />)}
                    {card.change.text}
                  </span>
                  {prior && <span className="text-muted">{comparison}</span>}
                </div>
                <p className="mt-2 text-xs leading-5 text-muted">{card.sentence}</p>
              </article>
            ))}
          </div>

          {/* Cost breakdown from revenue to net profit */}
          <section className={`${panel} p-5`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold">From revenue to net profit</h2>
                <p className="mt-0.5 text-xs text-muted">Every cost step for {current.label}.</p>
              </div>
              <span className="rounded-md bg-soft px-2 py-1 font-mono text-xs text-muted">Per GH₵100 of revenue</span>
            </div>
            <div key={preset} className="mt-4 space-y-3">
              {[
                { label: 'Revenue (paid sales)', value: revenue, pct: 100, tone: 'bg-primary' },
                { label: 'Cost of goods sold', value: cogs, pct: revenue > 0 ? (cogs / revenue) * 100 : 0, tone: 'bg-caution' },
                { label: 'Gross profit', value: grossProfit, pct: revenue > 0 ? (grossProfit / revenue) * 100 : 0, tone: 'bg-positive' },
                { label: 'Operating expenses', value: expensesTotal, pct: revenue > 0 ? (expensesTotal / revenue) * 100 : 0, tone: 'bg-caution' },
                { label: 'Net profit', value: netProfit, pct: revenue > 0 ? Math.max(0, (netProfit / revenue) * 100) : 0, tone: netProfit >= 0 ? 'bg-positive' : 'bg-negative' },
              ].map(row => (
                <div key={row.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[190px_minmax(0,1fr)_120px]">
                  <span className={`text-sm ${row.label === 'Net profit' ? 'font-semibold text-ink' : 'text-muted'}`}>{row.label}</span>
                  <div className="order-3 h-2.5 overflow-hidden rounded-md bg-soft sm:order-2">
                    <div className={`h-full rounded-md ${row.tone} origin-left transition-[width] duration-500 ease-out`} style={{ width: `${Math.min(100, Math.max(0, row.pct))}%`, animation: 'grow-bar-x 520ms cubic-bezier(0,0,0.2,1) both', transformOrigin: 'left' }}/>
                  </div>
                  <span className="text-right font-mono text-sm font-semibold text-ink tabular-nums sm:order-3"><AnimatedValue value={row.value} format={money}/></span>
                </div>
              ))}
            </div>
            {expensesByCategory.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-faintline pt-3 text-xs text-muted">
                <span className="font-medium text-ink">Expenses:</span>
                {expensesByCategory.map(([cat, amt]) => <span key={cat} className="rounded-md bg-soft px-2 py-1">{cat} <strong className="font-medium text-ink tabular-nums">{money0(amt)}</strong></span>)}
              </div>
            )}
            <p className="mt-3 text-xs leading-5 text-muted">
              {revenue > 0
                ? `Each GH₵100 of revenue leaves GH₵${(grossMarginPct).toFixed(2)} as gross profit and GH₵${((netProfit / revenue) * 100).toFixed(2)} as net profit.`
                : 'No paid sales in this period, so there is no revenue to divide across costs.'}
            </p>
          </section>

          <div className="grid gap-3 lg:grid-cols-2">
            <section className={`${panel} min-w-0 p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-semibold">Revenue trend</h2>
                  <p className="mt-0.5 text-xs text-muted">{months}-month revenue with last-year comparison.</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary"/> Revenue</span>
                  {compareYear && <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-caution"/> Last year</span>}
                </div>
              </div>
              <RevenueTrendChart data={monthsShown} compare={compareYear}/>
              <p className="mt-2 text-xs leading-5 text-muted">
                {peakMonth.month === liveDecember.month ? 'December' : monthLabel(peakMonth.month)} is the highest month at {money0(peakMonth.revenue)}; December is {money0(liveDecember.revenue)}{liveDecember.revenue >= liveDecember.lastYear ? ', up ' : ', down '}{Math.abs(((liveDecember.revenue - liveDecember.lastYear) / liveDecember.lastYear) * 100).toFixed(1)}% on last year.
              </p>
            </section>

            <section className={`${panel} min-w-0 p-5`}>
              <div>
                <h2 className="font-display text-sm font-semibold">Sales by weekday</h2>
                <p className="mt-0.5 text-xs text-muted">Paid sales grouped by day of week for {current.label}.</p>
              </div>
              <VerticalBars data={weekdaySales} ariaLabel="Sales by weekday"/>
              <p className="mt-2 text-xs leading-5 text-muted">
                {bestWeekday.value > 0 ? `${bestWeekday.label} is the strongest day at ${money(bestWeekday.value)}, about ${revenue > 0 ? ((bestWeekday.value / revenue) * 100).toFixed(0) : 0}% of period sales.` : 'No paid sales recorded in this period yet.'}
              </p>
            </section>

            <section className={`${panel} min-w-0 p-5`}>
              <div>
                <h2 className="font-display text-sm font-semibold">Top products</h2>
                <p className="mt-0.5 text-xs text-muted">Best-selling medicines by paid revenue for {current.label}.</p>
              </div>
              <HorizontalBars data={topProducts}/>
              <p className="mt-2 text-xs leading-5 text-muted">
                {topProducts.length > 0 ? `${topProducts[0].label} leads with ${money(topProducts[0].value)}${revenue > 0 ? ` (${((topProducts[0].value / revenue) * 100).toFixed(0)}% of revenue)` : ''}.` : 'No paid sales in this period yet.'}
              </p>
            </section>

            <section className={`${panel} min-w-0 p-5`}>
              <div>
                <h2 className="font-display text-sm font-semibold">Top categories</h2>
                <p className="mt-0.5 text-xs text-muted">Paid revenue by category for {current.label}.</p>
              </div>
              <HorizontalBars data={categoryBars.slice(0, 6)}/>
              <p className="mt-2 text-xs leading-5 text-muted">
                {categoryBars.length > 0 ? `${categoryBars[0].label} is the largest category at ${money(categoryBars[0].value)}${revenue > 0 ? ` (${((categoryBars[0].value / revenue) * 100).toFixed(0)}% of revenue)` : ''}.` : 'No paid sales in this period yet.'}
              </p>
            </section>

            <section className={`${panel} min-w-0 p-5`}>
              <div>
                <h2 className="font-display text-sm font-semibold">Payment methods</h2>
                <p className="mt-0.5 text-xs text-muted">Net paid collection by method for {current.label}.</p>
              </div>
              <VerticalBars data={methodBars} ariaLabel="Net sales by payment method"/>
              <p className="mt-2 text-xs leading-5 text-muted">
                {totalPaid > 0 ? `${bestMethod.label} takes the largest share at ${money(bestMethod.value)} (${((bestMethod.value / totalPaid) * 100).toFixed(1)}% of paid sales).` : 'No payments collected in this period yet.'}
              </p>
            </section>
          </div>
        </div>
      )}

      {tab === 'trends' && (
        <div className="space-y-4">
          <section className={`${panel} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold">{months}-month shape</h2>
                <p className="text-xs text-muted">Revenue, expenses and net profit{compareYear ? ' with last year' : ''}. December matches the live report.</p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary"/> Revenue</span>
                {compareYear && <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-raise"/> Last year</span>}
              </div>
            </div>
            <div className="mt-5 flex h-56 items-end gap-2 overflow-x-auto">
              {monthsShown.map((m, i) => {
                const max = niceMax(Math.max(...monthsShown.map(x => Math.max(x.revenue, compareYear ? x.lastYear : 0)), 1))
                return (
                  <div key={m.month} className="flex min-w-[38px] flex-1 flex-col items-center gap-2">
                    <div className="flex h-40 w-full items-end justify-center gap-1">
                      {compareYear && <div className="w-2.5 rounded-t bg-raise motion-safe:animate-grow" style={{ height: `${(m.lastYear / max) * 100}%`, animationDelay: `${i * 30}ms` }} title={`Last year: ${money0(m.lastYear)}`}/>}
                      <div className="w-4 rounded-t bg-primary motion-safe:animate-grow" style={{ height: `${(m.revenue / max) * 100}%`, animationDelay: `${i * 30}ms` }} title={`Revenue: ${money0(m.revenue)}`}/>
                    </div>
                    <span className="text-[11px] text-muted">{monthLabel(m.month)}</span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className={`${panel} overflow-hidden`}>
            <div className="border-b border-faintline px-5 py-4">
              <h2 className="font-display text-sm font-semibold">Month by month</h2>
              <p className="text-xs text-muted">Click a column heading to sort.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="rp-thead border-b border-line text-xs">
                  <tr>
                    {([['month', 'Month'], ['revenue', 'Revenue'], ['orders', 'Orders']] as const).map(([key, label]) => (
                      <th key={key} className="px-4 py-2.5 font-medium">
                        <button type="button" onClick={() => setTrendSort(s => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' }))} className="inline-flex items-center gap-1 hover:text-ink">
                          {label} <ArrowUpDown className="size-3" aria-hidden />
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-2.5 text-right font-medium">Avg sale</th>
                    <th className="px-4 py-2.5 text-right font-medium">Gross profit</th>
                    <th className="px-4 py-2.5 text-right font-medium">Expenses</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      <button type="button" onClick={() => setTrendSort(s => ({ key: 'net', dir: s.key === 'net' && s.dir === 'desc' ? 'asc' : 'desc' }))} className="inline-flex items-center gap-1 hover:text-ink">
                        Net profit <ArrowUpDown className="size-3" aria-hidden />
                      </button>
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">Margin</th>
                    <th className="px-4 py-2.5 text-right font-medium">MoM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-faintline">
                  {trendRows.map(r => (
                    <tr key={r.month} className="animate-arrive hover:bg-hover">
                      <td className="px-4 py-3 font-medium text-ink">{monthLabel(r.month)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{money0(r.revenue)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-muted">{r.orders}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-muted">{money(r.aov)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{money0(r.gp)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-caution">{money0(r.expenses)}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-positive">{money0(r.net)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-muted">{r.margin.toFixed(1)}%</td>
                      <td className={`px-4 py-3 text-right font-mono tabular-nums ${r.mom === null ? 'text-muted' : r.mom >= 0 ? 'text-positive' : 'text-negative'}`}>
                        {r.mom === null ? '—' : `${r.mom >= 0 ? '+' : ''}${r.mom.toFixed(1)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className="rounded-xl bg-primary p-5 text-accent-ink">
              <div className="text-xs font-medium tracking-wider text-white/85 uppercase">Total expenses · period</div>
              <div className="mt-2 font-display text-3xl font-semibold tabular-nums"><AnimatedValue value={expensesTotal} format={money}/></div>
              <div className="mt-1 text-xs text-white/85">{expenses.length} entries recorded</div>
            </div>
            <div className={`${panel} p-5`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold">By category</h2>
                <SelectMenu
                  label="Filter expense category"
                  value={expCategory}
                  options={[{ value: '', label: 'All categories' }, ...expenseCategories.map(c => ({ value: c, label: c }))]}
                  onChange={setExpCategory}
                  className="w-[190px]"
                />
              </div>
              <div className="space-y-2.5">
                {expensesByCategory.map(([cat, amt]) => (
                  <div key={cat} className="flex items-center gap-3 text-xs">
                    <span className="w-24 font-medium text-ink">{cat}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-md bg-soft">
                      <div className="h-full rounded-md bg-primary transition-[width] duration-500" style={{ width: `${expensesTotal ? (amt / expensesTotal) * 100 : 0}%` }}/>
                    </div>
                    <span className="w-24 text-right font-mono font-medium tabular-nums">{money(amt)}</span>
                  </div>
                ))}
                {expensesByCategory.length === 0 && (
                  <div className="flex items-center gap-2 text-xs text-muted"><BarChart3 className="size-4" aria-hidden /> No expenses in this period.</div>
                )}
              </div>
            </div>
          </div>

          <section className={`${panel} overflow-hidden`}>
            <div className="border-b border-faintline px-5 py-4">
              <h2 className="font-display text-sm font-semibold">Expense records</h2>
              <p className="text-xs text-muted">Every operating cost entered for this pharmacy.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="rp-thead border-b border-line text-xs">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 font-medium">Category</th>
                    <th className="px-3 py-2.5 font-medium">Description</th>
                    <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Recorded by</th>
                    <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                    <th className="px-5 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-faintline">
                  {filteredExpenses.map(exp => (
                    <tr key={exp.id} className="animate-arrive hover:bg-hover">
                      <td className="px-5 py-3 text-muted">{fmtDate(exp.spentOn)}</td>
                      <td className="px-3 py-3"><span className="rounded-md bg-tint px-2 py-0.5 text-[11px] font-medium text-accent">{exp.category}</span></td>
                      <td className="px-3 py-3 text-ink">{exp.description || '—'}</td>
                      <td className="hidden px-3 py-3 text-xs text-muted sm:table-cell">{staffName(exp.recordedBy)}</td>
                      <td className="px-3 py-3 text-right font-mono font-medium tabular-nums">{money(exp.amount)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <button type="button" aria-label="Edit expense" className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink" onClick={() => openEditExpense(exp)}><Pencil className="size-3.5" aria-hidden /></button>
                          <button type="button" aria-label="Delete expense" className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-negative-soft hover:text-negative" onClick={() => deleteExpense(exp.id)}><Trash2 className="size-3.5" aria-hidden /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredExpenses.length === 0 && (
                    <tr><td colSpan={6} className="px-5 py-10 text-center text-xs text-muted">No expense records match.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'expense-form' && (
        <section className={`${panel} max-w-xl p-5 sm:p-6`}>
          <h2 className="font-display text-base font-semibold">{editingExpense ? 'Edit expense' : 'Record an expense'}</h2>
          <p className="mt-1 text-xs text-muted">Expenses count toward the reporting period of the date you enter.</p>
          <form onSubmit={submitExpense} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="block text-xs font-medium text-muted">Category</span>
                <SelectMenu label="Expense category" value={expForm.category} options={expenseCategories.map(c => ({ value: c, label: c }))} onChange={value => setExpForm(f => ({ ...f, category: value as ExpenseCategory }))}/>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-muted">Amount (GH₵)</span>
                <input type="number" step="0.01" min="0.01" required className={`${field} font-mono`} placeholder="0.00" value={expForm.amount} onChange={e => setExpForm(f => ({ ...f, amount: e.target.value }))} />
              </label>
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-muted">Date incurred</span>
              <DateField label="Expense date" value={expForm.spentOn} onChange={value => setExpForm(f => ({ ...f, spentOn: value }))}/>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted">Description (optional)</span>
              <input className={field} placeholder="e.g. December ECG electricity bill" value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={outline} onClick={() => setTab('expenses')}>Cancel</button>
              <button type="submit" className={primary}>{editingExpense ? 'Save changes' : 'Record expense'}</button>
            </div>
          </form>
        </section>
      )}
    </div>
  )
}
