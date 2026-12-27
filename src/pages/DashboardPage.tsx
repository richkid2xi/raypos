import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, Gauge, Plus, RotateCcw, Search, Send, Trash2, Users } from 'lucide-react'

import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import type { BadgeTone } from '../components/Badge'
import { Button, ButtonLink } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { EmptyState } from '../components/EmptyState'
import { Input, SearchInput, Select } from '../components/Field'
import { ChartLegend, LineChart } from '../components/LineChart'
import { Logo } from '../components/Logo'
import { MeterBar } from '../components/MeterBar'
import { Notice } from '../components/Notice'
import { Panel } from '../components/Panel'
import { Segmented } from '../components/Segmented'
import { Skeleton } from '../components/Skeleton'
import { Stat } from '../components/Stat'
import { TabLinks } from '../components/TabLinks'
import { useToast } from '../components/Toast'
import { aggregations, customers as seedCustomers, dashboard as d, meters as seedMeters } from '../content'
import { useSeo } from '../lib/seo'
import type { Customer, CustomerStatus, Meter } from '../content'
import { api } from '../lib/api'
import { cx } from '../lib/cx'
import { Link, navigate, useLocation } from '../lib/router'
import { KEYS, useStored } from '../lib/store'
import { compact, count, money, money0, pct, unitPrice } from '../shared/format'
import type { Point } from '../shared/series'
import { validateCredits, validateMeter } from '../shared/validate'

/* ------------------------------------------------------------------ */
/* Shared state                                                        */
/* ------------------------------------------------------------------ */

function useMeters() {
  return useStored<Meter[]>(KEYS.meters, seedMeters)
}

function useCredits() {
  return useStored<Record<string, number>>(KEYS.credits, {})
}

const statusTone: Record<CustomerStatus, BadgeTone> = { active: 'success', trial: 'neutral', past_due: 'warning' }
const statusLabel: Record<CustomerStatus, string> = { active: 'Active', trial: 'Onboarding', past_due: 'Restock due' }

const margin = (c: Customer) => (c.mrr > 0 ? (c.mrr - c.cost) / c.mrr : null)

function Card({ title, action, children, className }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Panel className={cx('p-5 sm:p-6', className)}>
      <div className="mb-5 flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-[16px] text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

type Metrics = { points: Point[]; totals: { revenue: number; cost: number; margin: number } }

function Overview() {
  const [range, setRange] = useStored<'30' | '90'>(KEYS.range, '30')
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; data?: Metrics }>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [meters] = useMeters()
  const [usage] = useStored<Record<string, number>>(KEYS.usage, {})
  const top = [...seedCustomers].sort((a, b) => b.mrr - a.mrr).slice(0, 5)
  const paying = seedCustomers.filter((c) => c.mrr > 0 && c.status !== 'trial').length

  useEffect(() => {
    // Ignore a stale response instead of aborting it, so switching range
    // quickly never leaves a cancelled request behind.
    let current = true
    setState((s) => ({ status: 'loading', data: s.data }))
    api<Metrics>(`/api/metrics?range=${range}`).then((res) => {
      if (current) setState(res.ok && res.data ? { status: 'ready', data: res.data } : { status: 'error' })
    })
    return () => {
      current = false
    }
  }, [range, attempt])

  const t = state.data?.totals
  const loading = state.status === 'loading' && !state.data

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] tracking-[-0.02em]">{d.overview.title}</h1>
        <Segmented label="Date range" options={d.overview.ranges as { value: '30' | '90'; label: string }[]} value={range} onChange={setRange} />
      </div>

      {state.status === 'error' ? (
        <Notice
          tone="error"
          className="mt-6"
          action={
            <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
              {d.overview.retry}
            </Button>
          }
        >
          {d.overview.error}
        </Notice>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-1.5 lg:grid-cols-4" aria-busy={state.status === 'loading'}>
        {[
          { label: d.overview.kpis.revenue, value: t && money0(t.revenue) },
          { label: d.overview.kpis.cost, value: t && money0(t.cost) },
          { label: d.overview.kpis.margin, value: t && pct(t.margin) },
          { label: d.overview.kpis.customers, value: count(paying) },
        ].map((k) => (
          <Panel key={k.label} variant="inset" className="p-5">
            {k.value ? <Stat label={k.label} value={k.value} size="sm" /> : <KpiSkeleton label={k.label} />}
          </Panel>
        ))}
      </div>

      <div className="mt-1.5 grid gap-1.5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card
          title={d.overview.chartTitle}
          action={
            <ChartLegend
              items={[
                { label: 'Sales' },
                { label: 'Stock cost', dashed: true },
              ]}
            />
          }
        >
          {loading || !state.data ? (
            <Skeleton className="h-[280px] w-full" />
          ) : (
            <LineChart points={state.data.points} height={280} label={`Daily sales revenue and stock cost, last ${range} days`} className={cx(state.status === 'loading' && 'opacity-50')} />
          )}
        </Card>

        <Card
          title={d.overview.metersTitle}
          action={
            <Link href="/dashboard/meters" className="inline-flex min-h-10 items-center gap-1 text-[14px] text-muted hover:text-ink">
              {d.overview.metersLink}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          }
        >
          {meters.length === 0 ? (
            <EmptyState title={d.meters.empty} body={d.meters.emptyBody} className="py-8" />
          ) : (
            <ul className="space-y-5">
              {meters.slice(0, 5).map((m) => {
                const u = m.usage + (usage[m.id] ?? 0)
                return (
                  <li key={m.id}>
                    <div className="mb-2 flex items-baseline justify-between gap-3 text-[14px]">
                      <span className="min-w-0 truncate">
                        {m.name} <span className="font-mono text-[12px] text-faint">{m.event}</span>
                      </span>
                      <span className="tabular shrink-0 text-muted">
                        {compact(u)} / {compact(m.alertAt)}
                      </span>
                    </div>
                    <MeterBar value={u} max={m.alertAt} label={`${m.name} usage`} />
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card
        className="mt-1.5"
        title={d.overview.topTitle}
        action={
          <Link href="/dashboard/customers" className="inline-flex min-h-10 items-center gap-1 text-[14px] text-muted hover:text-ink">
            {d.overview.topLink}
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <CustomerTable rows={top} compactTable />
      </Card>
    </>
  )
}

function KpiSkeleton({ label }: { label: string }) {
  return (
    <div>
      <div className="text-[13px] text-muted">{label}</div>
      <Skeleton className="mt-3 h-6 w-28" />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

type SortKey = 'mrr' | 'usage' | 'margin'

function CustomerTable({ rows, compactTable, sort, onSort }: { rows: Customer[]; compactTable?: boolean; sort?: { key: SortKey; dir: 'asc' | 'desc' }; onSort?: (k: SortKey) => void }) {
  const head = (key: SortKey, label: string) => {
    if (!onSort || !sort) return label
    const on = sort.key === key
    const Icon = on && sort.dir === 'asc' ? ArrowUp : ArrowDown
    return (
      <button type="button" onClick={() => onSort(key)} className={cx('-mx-2 inline-flex h-10 items-center gap-1 rounded-control-sm px-2 hover:text-ink', on && 'text-ink')}>
        {label}
        <Icon className={cx('size-3.5', !on && 'opacity-0')} aria-hidden />
      </button>
    )
  }
  const ariaSort = (key: SortKey) => (sort?.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined)
  return (
    <div className="relative -mx-5 overflow-x-auto sm:-mx-6" role="region" aria-label="Branches table" tabIndex={0}>
      <table className="w-full min-w-[720px] text-left text-[14px]">
        <thead>
          <tr className="border-b border-line text-[13px] text-muted">
            <th scope="col" className="py-2 pl-5 pr-3 font-normal sm:pl-6">
              {d.customers.columns.name}
            </th>
            <th scope="col" className="px-3 py-2 font-normal">
              {d.customers.columns.plan}
            </th>
            <th scope="col" className="px-3 py-2 font-normal">
              {d.customers.columns.status}
            </th>
            <th scope="col" aria-sort={ariaSort('usage')} className="px-3 py-2 text-right font-normal">
              {head('usage', d.customers.columns.usage)}
            </th>
            <th scope="col" aria-sort={ariaSort('mrr')} className="px-3 py-2 text-right font-normal">
              {head('mrr', d.customers.columns.mrr)}
            </th>
            <th scope="col" aria-sort={ariaSort('margin')} className="py-2 pl-3 pr-5 text-right font-normal sm:pr-6">
              {head('margin', d.customers.columns.margin)}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const m = margin(c)
            return (
              <tr key={c.id} className="group border-b border-line last:border-0 hover:bg-ink/[0.03]">
                <td className="py-3 pl-5 pr-3 sm:pl-6">
                  <Link href={`/dashboard/customers?c=${c.id}`} className="flex min-h-10 items-center gap-3 rounded-control-sm">
                    <Avatar name={c.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">{c.name}</span>
                      {!compactTable && <span className="block truncate text-[13px] text-faint">{c.email}</span>}
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-3 text-ink-2">{c.plan}</td>
                <td className="px-3 py-3">
                  <Badge tone={statusTone[c.status]} dot>
                    {statusLabel[c.status]}
                  </Badge>
                </td>
                <td className="tabular px-3 py-3 text-right text-ink-2">{compact(c.usage)}</td>
                <td className="tabular px-3 py-3 text-right">{money(c.mrr)}</td>
                <td className="tabular py-3 pl-3 pr-5 text-right text-ink-2 sm:pr-6">{m === null ? '–' : pct(m)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function invoicesFor(c: Customer) {
  return ['2026-11-01', '2026-10-01', '2026-09-01'].map((date, i) => ({
    id: `in_${c.id.slice(4, 8)}${String(11 - i).padStart(2, '0')}`,
    date,
    amount: c.mrr * (1 - i * 0.06),
    status: i === 0 && c.status === 'past_due' ? 'Past due' : c.mrr === 0 ? 'Draft' : 'Paid',
  }))
}

function CustomerDrawer({ customer, onClose }: { customer: Customer | null; onClose: () => void }) {
  const [credits, setCredits] = useCredits()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [granting, setGranting] = useState(false)
  const toast = useToast()
  // Keep the last customer around while the drawer animates out.
  const [shown, setShown] = useState<Customer | null>(customer)
  useEffect(() => {
    if (customer) setShown(customer)
    setAmount('')
    setError(null)
  }, [customer])
  const c = customer ?? shown
  const balance = c ? c.credits + (credits[c.id] ?? 0) : 0

  const grant = (e: FormEvent) => {
    e.preventDefault()
    if (!c) return
    const err = validateCredits(amount)
    setError(err)
    if (err) return
    setGranting(true)
    window.setTimeout(() => {
      setCredits((m) => ({ ...m, [c.id]: (m[c.id] ?? 0) + Number(amount) }))
      setGranting(false)
      toast(d.customers.grantDone(money(Number(amount)), c.name))
      setAmount('')
    }, 450)
  }

  return (
    <Dialog open={!!customer} onClose={onClose} variant="drawer" title={c?.name ?? ''} description={c?.email}>
      {c && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge tone={statusTone[c.status]} dot>
              {statusLabel[c.status]}
            </Badge>
            <Badge tone="outline">{c.plan}</Badge>
            <Badge tone="outline">{c.country}</Badge>
          </div>
          <dl className="grid grid-cols-2 gap-1.5">
            {[
              [d.customers.detail.mrr, money(c.mrr)],
              [d.customers.detail.cost, money(c.cost)],
              [d.customers.detail.margin, margin(c) === null ? '–' : pct(margin(c)!)],
              [d.customers.detail.credits, money(balance)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-card-sm bg-panel-2 p-4">
                <dt className="text-[13px] text-muted">{k}</dt>
                <dd className="tabular mt-1.5 text-[20px] tracking-[-0.01em]">{v}</dd>
              </div>
            ))}
          </dl>

          <form onSubmit={grant} noValidate className="rounded-card-sm border border-line p-4">
            <h3 className="text-[15px]">{d.customers.grant}</h3>
            <div className="mt-3 flex items-start gap-2">
              <Input label={d.customers.grantLabel} prefix="GH₵" inputMode="decimal" placeholder="500" value={amount} onChange={(e) => setAmount(e.target.value)} error={error} className="flex-1" />
              <Button type="submit" variant="secondary" loading={granting} className="mt-[26px]">
                Grant
              </Button>
            </div>
          </form>

          <div>
            <h3 className="text-[15px]">{d.customers.detail.invoices}</h3>
            <ul className="mt-2 divide-y divide-line">
              {invoicesFor(c).map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span>
                    <span className="block font-mono text-[13px] text-ink-2">{inv.id}</span>
                    <span className="text-[13px] text-faint">{inv.date}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Badge tone={inv.status === 'Paid' ? 'success' : inv.status === 'Past due' ? 'warning' : 'neutral'}>{inv.status}</Badge>
                    <span className="tabular w-[92px] text-right">{money(inv.amount)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[13px] text-faint">
            {d.customers.detail.since} {c.since}
          </p>
        </div>
      )}
    </Dialog>
  )
}

function Customers() {
  const { search } = useLocation()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | CustomerStatus>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'mrr', dir: 'desc' })
  const openId = new URLSearchParams(search).get('c')
  const open = seedCustomers.find((c) => c.id === openId) ?? null

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = seedCustomers.filter((c) => (status === 'all' || c.status === status) && (!needle || c.name.toLowerCase().includes(needle) || c.email.includes(needle) || c.id.includes(needle)))
    const val = (c: Customer) => (sort.key === 'margin' ? (margin(c) ?? -1) : c[sort.key])
    return list.sort((a, b) => (sort.dir === 'asc' ? val(a) - val(b) : val(b) - val(a)))
  }, [q, status, sort])

  const onSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }))
  const clear = () => {
    setQ('')
    setStatus('all')
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] tracking-[-0.02em]">
          {d.customers.title} <span className="tabular text-muted">{rows.length}</span>
        </h1>
      </div>
      <Panel className="mt-6 p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput label={d.customers.search} icon={<Search className="size-4" aria-hidden />} value={q} onChange={(e) => setQ(e.target.value)} className="sm:w-[320px]" />
          <Segmented label="Status" options={d.customers.filters as { value: 'all' | CustomerStatus; label: string }[]} value={status} onChange={setStatus} size="sm" className="max-w-full overflow-x-auto" />
        </div>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users className="size-5" aria-hidden />}
            title={d.customers.empty}
            body={d.customers.emptyBody}
            action={
              <Button variant="secondary" onClick={clear}>
                {d.customers.clear}
              </Button>
            }
          />
        ) : (
          <CustomerTable rows={rows} sort={sort} onSort={onSort} />
        )}
      </Panel>
      <CustomerDrawer customer={open} onClose={() => navigate('/dashboard/customers', { replace: true })} />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Meters                                                              */
/* ------------------------------------------------------------------ */

const emptyMeter = { event: '', name: '', aggregation: 'sum', unitPrice: '', unit: '' }

function NewMeterDialog({ open, onClose, taken, onCreate }: { open: boolean; onClose: () => void; taken: string[]; onCreate: (m: Meter) => void }) {
  const [form, setForm] = useState(emptyMeter)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle')
  useEffect(() => {
    if (open) {
      setForm(emptyMeter)
      setErrors({})
      setState('idle')
    }
  }, [open])
  const set = (k: keyof typeof emptyMeter) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs = validateMeter(form, taken)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setState('loading')
    const res = await api<Meter & { errors?: Record<string, string> }>('/api/meters', { body: { ...form, unitPrice: Number(form.unitPrice), taken } })
    if (res.ok && res.data) {
      const usage = 0
      onCreate({ ...res.data, usage, alertAt: 1_000 })
      onClose()
    } else if (res.status === 422) {
      setErrors(res.data?.errors ?? {})
      setState('idle')
    } else setState('failed')
  }

  return (
    <Dialog open={open} onClose={onClose} title={d.meters.createTitle} description={d.meters.createDesc}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input label={d.meters.fields.event} mono placeholder="stock.dispensed" hint={d.meters.eventHint} value={form.event} onChange={set('event')} error={errors.event} spellCheck={false} autoCapitalize="off" data-autofocus />
        <Input label={d.meters.fields.name} placeholder="Dispensed units" value={form.name} onChange={set('name')} error={errors.name} />
        <Select label={d.meters.fields.aggregation} options={aggregations} value={form.aggregation} onChange={set('aggregation')} error={errors.aggregation} />
        <div className="grid grid-cols-2 gap-3">
          <Input label={d.meters.fields.unitPrice} prefix="GH₵" inputMode="decimal" placeholder="25" value={form.unitPrice} onChange={set('unitPrice')} error={errors.unitPrice} />
          <Input label={d.meters.fields.unit} placeholder="pack" value={form.unit} onChange={set('unit')} error={errors.unit} autoCapitalize="off" />
        </div>
        {state === 'failed' && <Notice tone="error">Could not reach the server. Your counter was not created.</Notice>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            {d.meters.cancel}
          </Button>
          <Button type="submit" loading={state === 'loading'}>
            {d.meters.submit}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function Meters() {
  const [meters, setMeters] = useMeters()
  const [usage, setUsage] = useStored<Record<string, number>>(KEYS.usage, {})
  const [creating, setCreating] = useState(false)
  const [removing, setRemoving] = useState<Meter | null>(null)
  const [sending, setSending] = useState<string | null>(null)
  const toast = useToast()

  const test = async (m: Meter) => {
    setSending(m.id)
    const value = m.aggregation === 'count' || m.aggregation === 'unique' ? 1 : Math.round(10 + Math.random() * 60)
    const res = await api('/api/events', { body: { event: m.event, customer: 'cus_adom', value } })
    setSending(null)
    if (res.ok) {
      setUsage((u) => ({ ...u, [m.id]: (u[m.id] ?? 0) + value }))
      toast(d.meters.tested(m.event))
    } else toast(`The event was rejected (${res.status || 'network error'}).`)
  }

  const reset = () => {
    setMeters(seedMeters)
    setUsage({})
    toast('Demo data restored.')
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] tracking-[-0.02em]">{d.meters.title}</h1>
          <p className="mt-1 text-[15px] text-muted">{d.meters.lead}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" iconLeft={<RotateCcw className="size-4" aria-hidden />} onClick={reset}>
            {d.meters.reset}
          </Button>
          <Button iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)}>
            {d.meters.create}
          </Button>
        </div>
      </div>

      {meters.length === 0 ? (
        <Panel className="mt-6">
          <EmptyState
            icon={<Gauge className="size-5" aria-hidden />}
            title={d.meters.empty}
            body={d.meters.emptyBody}
            action={
              <Button iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => setCreating(true)}>
                {d.meters.create}
              </Button>
            }
          />
        </Panel>
      ) : (
        <ul className="mt-6 grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
          {meters.map((m) => {
            const u = m.usage + (usage[m.id] ?? 0)
            return (
              <li key={m.id}>
                <Panel className="flex h-full flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[17px]">{m.name}</h2>
                      <p className="mt-0.5 truncate font-mono text-[13px] text-faint">{m.event}</p>
                    </div>
                    <Badge tone="outline">{m.aggregation}</Badge>
                  </div>
                  <p className="tabular mt-6 text-[28px] tracking-[-0.02em]">{compact(u)}</p>
                  <p className="text-[13px] text-muted">
                    {unitPrice(m.unitPrice, m.unit)} <span className="text-faint">est. value</span> {money(u * m.unitPrice)}
                  </p>
                  <div className="mt-5">
                    <MeterBar value={u} max={m.alertAt} label={`${m.name} usage against alert`} />
                    <p className="tabular mt-2 text-[12px] text-faint">
                      {d.meters.alert} {compact(m.alertAt)}
                    </p>
                  </div>
                  <div className="mt-auto flex gap-2 pt-6">
                    <Button size="sm" variant="secondary" iconLeft={<Send className="size-3.5" aria-hidden />} loading={sending === m.id} onClick={() => test(m)}>
                      {d.meters.test}
                    </Button>
                    <Button size="sm" variant="ghost" iconLeft={<Trash2 className="size-3.5" aria-hidden />} onClick={() => setRemoving(m)} aria-label={`${d.meters.remove} ${m.event}`}>
                      {d.meters.remove}
                    </Button>
                  </div>
                </Panel>
              </li>
            )
          })}
        </ul>
      )}

      <NewMeterDialog
        open={creating}
        onClose={() => setCreating(false)}
        taken={meters.map((m) => m.event)}
        onCreate={(m) => {
          setMeters((ms) => [...ms, m])
          toast(d.meters.created(m.event))
        }}
      />
      <Dialog open={!!removing} onClose={() => setRemoving(null)} title={d.meters.removeTitle} description={removing ? d.meters.removeBody(removing.event) : undefined}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRemoving(null)} data-autofocus>
            {d.meters.cancel}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (!removing) return
              setMeters((ms) => ms.filter((x) => x.id !== removing.id))
              toast(`Counter ${removing.event} deleted.`)
              setRemoving(null)
            }}
          >
            {d.meters.removeConfirm}
          </Button>
        </div>
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

export function DashboardPage() {
  const { path } = useLocation()
  useSeo({
    title: path === '/dashboard/customers' ? 'Branches demo' : path === '/dashboard/meters' ? 'Stock counters demo' : 'Overview demo',
    description: 'Interactive RayPos demo dashboard with sample pharmacy data.',
    path,
  })
  const view = path === '/dashboard/customers' ? <Customers /> : path === '/dashboard/meters' ? <Meters /> : <Overview />
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1920px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-[clamp(28px,3.2vw,60px)]">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" aria-label="RayPos home" className="-m-2 rounded-control-sm p-2">
              <Logo />
            </Link>
            <span className="text-line-strong" aria-hidden>
              /
            </span>
            <span className="truncate text-[15px]">{d.workspace}</span>
            <span className="hidden sm:block">
              <Badge tone="warning">{d.env}</Badge>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden sm:block">
              <ButtonLink href="/" variant="ghost" size="sm" iconLeft={<ArrowLeft className="size-4" aria-hidden />}>
                Back to site
              </ButtonLink>
            </span>
            <Avatar name="Ama Mensah" size="sm" />
          </div>
        </div>
        <div className="mx-auto max-w-[1920px] px-3 pb-2 sm:px-4 lg:px-[clamp(20px,2.7vw,52px)]">
          <TabLinks items={d.tabs} label="Dashboard" />
        </div>
      </header>
      <div className="mx-auto max-w-[1920px] px-5 py-8 sm:px-6 lg:px-[clamp(28px,3.2vw,60px)]">{view}</div>
    </div>
  )
}
