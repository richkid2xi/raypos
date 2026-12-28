import { useState } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { EmptyState } from '../components/EmptyState'
import { Input } from '../components/Field'
import { Panel } from '../components/Panel'
import { useToast } from '../components/Toast'
import { useStored } from '../lib/store'
import { money } from '../shared/format'
import { SEED_USERS, DEFAULT_USER_ID } from './seed'
import * as mockApi from './mockApi'
import type { Order } from './types'
import { PAYMENT_LABELS } from './types'

export function CashierPage() {
  const toast = useToast()
  const [orders, setOrders] = useStored<Order[]>('raypos:pharmacy:orders', [])
  const [, setProducts] = useStored<any[]>('raypos:pharmacy:products', [])
  const [userId] = useStored('raypos:pharmacy:user', DEFAULT_USER_ID)
  const user = SEED_USERS.find((u) => u.id === userId) ?? SEED_USERS[0]
  const canTakePayment = user.permissions.includes('takePayment')

  const [selected, setSelected] = useState<Order | null>(null)
  const [payOpen, setPayOpen] = useState(false)
  const [method, setMethod] = useState<'cash' | 'card' | 'momo' | 'telecel' | 'atmoney'>('cash')
  const [tendered, setTendered] = useState('')
  const [paying, setPaying] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [returnReason, setReturnReason] = useState('')

  const queue = orders.filter((o) => o.status === 'awaiting_payment').sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  const openOrder = async (o: Order) => {
    if (!canTakePayment) {
      toast('You do not have permission to take payment.')
      return
    }
    if (o.lockedBy && o.lockedBy !== user.id) {
      toast('This order is locked by another cashier.')
      return
    }
    await mockApi.lockOrder(o.id, user.id)
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, lockedBy: user.id } : x)))
    setSelected({ ...o, lockedBy: user.id })
    setPayOpen(true)
  }

  const handlePay = async () => {
    if (!selected) return
    const total = selected.total
    const t = method === 'cash' ? Number(tendered) : total
    if (method === 'cash' && (isNaN(t) || t < total)) {
      toast('Tendered amount is less than total.')
      return
    }
    setPaying(true)
    const res = await mockApi.payOrder({ orderId: selected.id, method, tendered: t, idempotencyKey: selected.id })
    setPaying(false)
    if (res.ok) {
      const change = Math.max(0, t - total)
      setOrders((prev) =>
        prev.map((x) =>
          x.id === selected.id
            ? { ...x, status: 'paid', cashierId: user.id, cashierName: user.name, paymentMethod: method, tendered: t, change, lockedBy: undefined }
            : x,
        ),
      )
      setPayOpen(false)
      setSelected(null)
      setTendered('')
      toast(`Payment received. Change ${money(change)}.`)
    } else {
      toast('Payment failed.')
    }
  }

  const handleReturn = async () => {
    if (!selected || !returnReason.trim()) {
      toast('Reason required.')
      return
    }
    await mockApi.returnOrder(selected.id, returnReason.trim())
    setOrders((prev) =>
      prev.map((x) => (x.id === selected.id ? { ...x, status: 'cancelled', cancelReason: `Returned to seller: ${returnReason.trim()}`, lockedBy: undefined } : x)),
    )
    // restore stock
    setProducts((prev: any[]) =>
      prev.map((p) => {
        const line = selected.items.find((i) => i.productId === p.id)
        return line ? { ...p, stock: p.stock + line.qty } : p
      }),
    )
    setReturnOpen(false)
    setReturnReason('')
    setSelected(null)
    toast('Order returned to sender.')
  }

  if (!canTakePayment) {
    return (
      <Panel className="p-6">
        <EmptyState title="No payment permission" body="Your account cannot take payments." />
      </Panel>
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
      <Panel className="p-0">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-[16px]">Cashier queue</h2>
          <p className="text-[13px] text-muted">{queue.length} awaiting payment</p>
        </div>
        {queue.length === 0 ? (
          <EmptyState title="Queue is empty" body="Orders sent from POS appear here." className="py-10" />
        ) : (
          <ul className="divide-y divide-line">
            {queue.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] text-ink">#{o.number}</span>
                    <span className="text-[13px] text-muted">{o.sellerName}</span>
                  </div>
                  <div className="text-[12px] text-faint">
                    {new Date(o.createdAt).toLocaleTimeString()} · {o.items.length} items · {money(o.total)}
                  </div>
                  {o.lockedBy && o.lockedBy !== user.id && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[12px] text-warning">
                      <Lock className="size-3" /> Locked
                    </div>
                  )}
                </div>
                <Button size="sm" onClick={() => openOrder(o)} disabled={!!o.lockedBy && o.lockedBy !== user.id}>
                  Open
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="p-4">
        <h2 className="text-[16px]">Order details</h2>
        {!selected ? (
          <EmptyState title="Select an order" body="Open an order from the queue to take payment." className="py-10" />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[15px]">#{selected.number}</span>
              <span className="text-[13px] text-muted">{selected.sellerName}</span>
            </div>
            <ul className="divide-y divide-line">
              {selected.items.map((it, i) => (
                <li key={i} className="flex items-center justify-between py-2 text-[14px]">
                  <span className="min-w-0 truncate">{it.name} <span className="text-faint">×{it.qty}</span></span>
                  <span className="tabular">{money(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line pt-2 text-[16px]">
              <span>Total</span>
              <span className="tabular">{money(selected.total)}</span>
            </div>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => setPayOpen(true)}>Take payment</Button>
              <Button variant="secondary" onClick={() => setReturnOpen(true)}>Return to sender</Button>
            </div>
          </div>
        )}
      </Panel>

      <Dialog open={payOpen} onClose={() => setPayOpen(false)} title={selected ? `Payment for #${selected.number}` : 'Payment'} description={selected ? `Total ${money(selected.total)}` : undefined}>
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] text-muted">Payment method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as any)}
              className="h-11 w-full rounded-control border border-line bg-panel px-3 text-[14px] text-ink"
            >
              {(Object.keys(PAYMENT_LABELS) as (keyof typeof PAYMENT_LABELS)[]).map((m) => (
                <option key={m} value={m}>{PAYMENT_LABELS[m]}</option>
              ))}
            </select>
          </div>
          {method === 'cash' && (
            <Input label="Amount tendered" prefix="GH₵" inputMode="decimal" value={tendered} onChange={(e) => setTendered(e.target.value)} />
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button onClick={handlePay} loading={paying}>Confirm payment</Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={returnOpen} onClose={() => setReturnOpen(false)} title="Return to sender" description="The order goes back to the seller with a reason.">
        <div className="space-y-4">
          <Input label="Reason" value={returnReason} onChange={(e) => setReturnReason(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setReturnOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleReturn}>Return order</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}