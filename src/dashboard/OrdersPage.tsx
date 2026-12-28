import { useMemo, useState } from 'react'
import { Filter, Search } from 'lucide-react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { EmptyState } from '../components/EmptyState'
import { Input, SearchInput, Select } from '../components/Field'
import { Panel } from '../components/Panel'
import { useToast } from '../components/Toast'
import { cx } from '../lib/cx'
import { useStored } from '../lib/store'
import { money } from '../shared/format'
import { SEED_USERS, DEFAULT_USER_ID } from './seed'
import * as mockApi from './mockApi'
import type { DayClose, Order, OrderStatus } from './types'
import { PAYMENT_LABELS, STATUS_LABELS } from './types'

const TODAY = new Date().toISOString().slice(0, 10)

export function OrdersPage() {
  const toast = useToast()
  const [orders, setOrders] = useStored<Order[]>('raypos:pharmacy:orders', [])
  const [, setProducts] = useStored<any[]>('raypos:pharmacy:products', [])
  const [userId] = useStored('raypos:pharmacy:user', DEFAULT_USER_ID)
  const [dayClose, setDayClose] = useStored<DayClose | null>('raypos:pharmacy:dayClose', null)
  const user = SEED_USERS.find((u) => u.id === userId) ?? SEED_USERS[0]
  const canClose = user.permissions.includes('closeDay')
  const canReopen = user.permissions.includes('reopenDay')
  const canVoid = user.permissions.includes('voidOrder')
  const canRefund = user.permissions.includes('refundOrder')

  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | OrderStatus>('all')
  const [seller, setSeller] = useState('all')
  const [payment, setPayment] = useState('all')
  const [dateScope, setDateScope] = useState<'today' | 'all'>('today')
  const [selected, setSelected] = useState<Order | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [closeOpen, setCloseOpen] = useState(false)
  const [counted, setCounted] = useState('')
  const [note, setNote] = useState('')
  const [step, setStep] = useState<'count' | 'confirm'>('count')
  const [expected, setExpected] = useState(0)
  const [closing, setClosing] = useState(false)
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenReason, setReopenReason] = useState('')

  const sellers = useMemo(() => [...new Set(orders.map((o) => o.sellerName))], [orders])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return orders
      .filter((o) => {
        if (dateScope === 'today' && !o.createdAt.startsWith(TODAY)) return false
        if (status !== 'all' && o.status !== status) return false
        if (seller !== 'all' && o.sellerName !== seller) return false
        if (payment !== 'all' && o.paymentMethod !== payment) return false
        if (needle && !o.number.includes(needle) && !o.items.some((i) => i.name.toLowerCase().includes(needle))) return false
        return true
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [orders, q, status, seller, payment, dateScope])

  const awaitingCount = orders.filter((o) => o.status === 'awaiting_payment' && o.createdAt.startsWith(TODAY)).length

  const openDetail = (o: Order) => {
    setSelected(o)
    setDetailOpen(true)
  }

  const handleCancel = async (o: Order, reason: string) => {
    await mockApi.cancelOrder(o.id, reason)
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: 'cancelled', cancelReason: reason } : x)))
    setProducts((prev: any[]) => prev.map((p) => {
      const line = o.items.find((i) => i.productId === p.id)
      return line ? { ...p, stock: p.stock + line.qty } : p
    }))
    toast('Order cancelled.')
    setDetailOpen(false)
  }

  const handleVoid = async (o: Order, reason: string) => {
    if (!canVoid) return
    await mockApi.voidOrder(o.id, reason)
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: 'voided', voidReason: reason } : x)))
    setProducts((prev: any[]) => prev.map((p) => {
      const line = o.items.find((i) => i.productId === p.id)
      return line ? { ...p, stock: p.stock + line.qty } : p
    }))
    toast('Order voided.')
    setDetailOpen(false)
  }

  const handleRefund = async (o: Order, reason: string) => {
    if (!canRefund) return
    await mockApi.refundOrder(o.id, reason)
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: 'refunded', refundReason: reason } : x)))
    setProducts((prev: any[]) => prev.map((p) => {
      const line = o.items.find((i) => i.productId === p.id)
      return line ? { ...p, stock: p.stock + line.qty } : p
    }))
    toast('Order refunded.')
    setDetailOpen(false)
  }

  const startClose = () => {
    if (awaitingCount > 0) {
      toast(`Cannot close day: ${awaitingCount} order(s) awaiting payment.`)
      return
    }
    const exp = orders
      .filter((o) => o.status === 'paid' && o.createdAt.startsWith(TODAY) && o.paymentMethod === 'cash')
      .reduce((s, o) => s + (o.tendered ?? o.total), 0)
    // expected cash in drawer = cash received (simplified)
    setExpected(exp)
    setCounted('')
    setNote('')
    setStep('count')
    setCloseOpen(true)
  }

  const continueClose = () => {
    const c = Number(counted)
    if (isNaN(c) || counted.trim() === '') {
      toast('Enter counted cash.')
      return
    }
    setStep('confirm')
  }

  const confirmClose = async () => {
    const c = Number(counted)
    const diff = c - expected
    if (diff !== 0 && !note.trim()) {
      toast('A difference requires a note.')
      return
    }
    setClosing(true)
    await mockApi.closeDay({ countedCash: c, expectedCash: expected, note: note.trim() || undefined })
    setClosing(false)
    const close: DayClose = {
      date: TODAY,
      closedAt: new Date().toISOString(),
      closedBy: user.name,
      countedCash: c,
      expectedCash: expected,
      difference: diff,
      note: note.trim() || undefined,
    }
    setDayClose(close)
    setCloseOpen(false)
    toast('Day closed.')
  }

  const handleReopen = async () => {
    if (!reopenReason.trim()) {
      toast('Reason required.')
      return
    }
    await mockApi.reopenDay(reopenReason.trim())
    setDayClose((prev) => (prev ? { ...prev, reopenedBy: user.name, reopenReason: reopenReason.trim() } : null))
    // For demo, fully clear day close
    setDayClose(null)
    setReopenOpen(false)
    setReopenReason('')
    toast('Day reopened.')
  }

  const closed = !!dayClose && !dayClose.reopenedBy

  return (
    <div className="space-y-4">
      {closed && (
        <div className="rounded-card-sm border border-warning/40 bg-warning/10 px-4 py-3 text-[14px] text-warning">
          Day is closed (read-only). Only a manager or owner can reopen it.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] tracking-[-0.02em]">Orders</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setDateScope(dateScope === 'today' ? 'all' : 'today')}>
            {dateScope === 'today' ? 'Today' : 'All days'}
          </Button>
          {canClose && !closed && (
            <Button size="sm" onClick={startClose}>Close day</Button>
          )}
          {canReopen && closed && (
            <Button size="sm" variant="secondary" onClick={() => setReopenOpen(true)}>Reopen day</Button>
          )}
        </div>
      </div>

      <Panel className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput label="Search" icon={<Search className="size-4" aria-hidden />} value={q} onChange={(e) => setQ(e.target.value)} />
          <Select
            label="Status"
            options={[{ value: 'all', label: 'All statuses' }, ...Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }))]}
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
          />
          <Select
            label="Seller"
            options={[{ value: 'all', label: 'All sellers' }, ...sellers.map((s) => ({ value: s, label: s }))]}
            value={seller}
            onChange={(e) => setSeller(e.target.value)}
          />
          <Select
            label="Payment"
            options={[{ value: 'all', label: 'All payments' }, ...Object.entries(PAYMENT_LABELS).map(([v, l]) => ({ value: v, label: l }))]}
            value={payment}
            onChange={(e) => setPayment(e.target.value as any)}
          />
          <div className="flex items-end">
            <Button variant="ghost" size="sm" onClick={() => { setQ(''); setStatus('all'); setSeller('all'); setPayment('all') }}>
              <Filter className="size-4" /> Clear
            </Button>
          </div>
        </div>
      </Panel>

      <Panel className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-line text-[13px] text-muted">
                <th className="py-2 pl-4 pr-3 font-normal">Order</th>
                <th className="px-3 py-2 font-normal">Date</th>
                <th className="px-3 py-2 font-normal">Seller</th>
                <th className="px-3 py-2 font-normal">Cashier</th>
                <th className="px-3 py-2 font-normal">Payment</th>
                <th className="px-3 py-2 text-right font-normal">Total</th>
                <th className="px-3 py-2 font-normal">Status</th>
                <th className="py-2 pl-3 pr-4 font-normal"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-b border-line last:border-0 hover:bg-ink/[0.03]">
                  <td className="py-2 pl-4 pr-3 font-mono text-[13px]">#{o.number}</td>
                  <td className="px-3 py-2 text-ink-2">{new Date(o.createdAt).toLocaleString()}</td>
                  <td className="px-3 py-2 text-ink-2">{o.sellerName}</td>
                  <td className="px-3 py-2 text-ink-2">{o.cashierName ?? '—'}</td>
                  <td className="px-3 py-2 text-ink-2">{o.paymentMethod ? PAYMENT_LABELS[o.paymentMethod] : '—'}</td>
                  <td className="tabular px-3 py-2 text-right">{money(o.total)}</td>
                  <td className="px-3 py-2">
                    <span className={cx('text-[13px]', o.status === 'paid' ? 'text-success' : o.status === 'awaiting_payment' ? 'text-warning' : 'text-muted')}>
                      {STATUS_LABELS[o.status]}
                    </span>
                  </td>
                  <td className="py-2 pl-3 pr-4 text-right">
                    <Button size="sm" variant="ghost" onClick={() => openDetail(o)}>Details</Button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8">
                    <EmptyState title="No orders match" body="Try different filters." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} title={selected ? `Order #${selected.number}` : 'Order'} description={selected ? `${STATUS_LABELS[selected.status]} · ${selected.sellerName}` : undefined}>
        {selected && (
          <div className="space-y-4">
            <ul className="divide-y divide-line">
              {selected.items.map((it, i) => (
                <li key={i} className="flex items-center justify-between py-2 text-[14px]">
                  <span>{it.name} <span className="text-faint">×{it.qty} · {it.batch}</span></span>
                  <span className="tabular">{money(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line pt-2 text-[16px]">
              <span>Total</span>
              <span className="tabular">{money(selected.total)}</span>
            </div>
            {selected.cancelReason && <p className="text-[13px] text-muted">Reason: {selected.cancelReason}</p>}
            {selected.voidReason && <p className="text-[13px] text-muted">Void reason: {selected.voidReason}</p>}
            {selected.refundReason && <p className="text-[13px] text-muted">Refund reason: {selected.refundReason}</p>}
            <div className="flex flex-wrap gap-2 pt-2">
              {selected.status === 'awaiting_payment' && (
                <Button variant="danger" size="sm" onClick={() => {
                  const r = window.prompt('Cancellation reason')
                  if (r) handleCancel(selected, r)
                }}>
                  Cancel
                </Button>
              )}
              {selected.status === 'paid' && canVoid && (
                <Button variant="danger" size="sm" onClick={() => {
                  const r = window.prompt('Void reason')
                  if (r) handleVoid(selected, r)
                }}>
                  Void
                </Button>
              )}
              {selected.status === 'paid' && canRefund && (
                <Button variant="secondary" size="sm" onClick={() => {
                  const r = window.prompt('Refund reason')
                  if (r) handleRefund(selected, r)
                }}>
                  Refund
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={closeOpen} onClose={() => setCloseOpen(false)} title="Close day" description="Count your cash before seeing the expected amount.">
        <div className="space-y-4">
          {step === 'count' && (
            <>
              <Input label="Counted cash in drawer" prefix="GH₵" inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setCloseOpen(false)}>Cancel</Button>
                <Button onClick={continueClose}>Continue</Button>
              </div>
            </>
          )}
          {step === 'confirm' && (
            <>
              <div className="rounded-card-sm bg-panel-2 p-4 text-[14px]">
                <div className="flex justify-between"><span>Counted</span><span className="tabular">{money(Number(counted))}</span></div>
                <div className="flex justify-between"><span>Expected (cash)</span><span className="tabular">{money(expected)}</span></div>
                <div className="flex justify-between font-medium"><span>Difference</span><span className="tabular">{money(Number(counted) - expected)}</span></div>
              </div>
              {Number(counted) - expected !== 0 && (
                <Input label="Note for difference (required)" value={note} onChange={(e) => setNote(e.target.value)} />
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setStep('count')}>Back</Button>
                <Button onClick={confirmClose} loading={closing}>Close day</Button>
              </div>
            </>
          )}
        </div>
      </Dialog>

      <Dialog open={reopenOpen} onClose={() => setReopenOpen(false)} title="Reopen day" description="Manager or owner only. A reason is logged.">
        <div className="space-y-4">
          <Input label="Reason" value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setReopenOpen(false)}>Cancel</Button>
            <Button onClick={handleReopen}>Reopen day</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}