import { useState } from 'react'
import { Plus, Search, Trash2, AlertTriangle } from 'lucide-react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { EmptyState } from '../components/EmptyState'
import { Input, SearchInput } from '../components/Field'
import { Panel } from '../components/Panel'
import { useToast } from '../components/Toast'
import { cx } from '../lib/cx'
import { useStored } from '../lib/store'
import { money } from '../shared/format'
import { SEED_PRODUCTS, SEED_USERS, DEFAULT_USER_ID, DEFAULT_CHECKOUT_MODE } from './seed'
import * as mockApi from './mockApi'
import type { OrderItem, Product } from './types'
import { PAYMENT_LABELS } from './types'

type CartLine = { product: Product; qty: number }

export function PosPage() {
  const toast = useToast()
  const [products, setProducts] = useStored('raypos:pharmacy:products', SEED_PRODUCTS)
  const [, setOrders] = useStored<any[]>('raypos:pharmacy:orders', [])
  const [userId] = useStored('raypos:pharmacy:user', DEFAULT_USER_ID)
  const [checkoutMode] = useStored('raypos:pharmacy:checkoutMode', DEFAULT_CHECKOUT_MODE)
  const user = SEED_USERS.find((u) => u.id === userId) ?? SEED_USERS[0]
  const canSell = user.permissions.includes('sell')
  const canTakePayment = user.permissions.includes('takePayment')
  const directCheckout = checkoutMode === 'B' || canTakePayment

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Product[]>(products.slice(0, 20))
  const [searching, setSearching] = useState(false)
  const [cart, setCart] = useState<CartLine[]>([])
  const [paying, setPaying] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [method, setMethod] = useState<'cash' | 'card' | 'momo' | 'telecel' | 'atmoney'>('cash')
  const [tendered, setTendered] = useState('')
  const [sending, setSending] = useState(false)

  const runSearch = async (q: string) => {
    setQuery(q)
    setSearching(true)
    const r = await mockApi.searchProducts(products, q)
    setResults(r)
    setSearching(false)
  }

  const add = (p: Product) => {
    if (p.stock <= 0) {
      toast('This item is out of stock.')
      return
    }
    const expired = new Date(p.expiry) < new Date()
    if (expired) {
      toast('Cannot sell expired stock.')
      return
    }
    setCart((c) => {
      const existing = c.find((l) => l.product.id === p.id)
      if (existing) {
        if (existing.qty + 1 > p.stock) {
          toast('Not enough stock.')
          return c
        }
        return c.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l))
      }
      return [...c, { product: p, qty: 1 }]
    })
  }

  const removeLine = (id: string) => setCart((c) => c.filter((l) => l.product.id !== id))
  const setQty = (id: string, qty: number) => {
    setCart((c) =>
      c.map((l) => {
        if (l.product.id !== id) return l
        const q = Math.max(1, Math.min(qty, l.product.stock))
        return { ...l, qty: q }
      }),
    )
  }

  const total = cart.reduce((s, l) => s + l.product.price * l.qty, 0)

  const buildItems = (): OrderItem[] =>
    cart.map((l) => ({ productId: l.product.id, name: l.product.name, batch: l.product.batch, qty: l.qty, price: l.product.price }))

  const deductStock = () => {
    setProducts((prev) =>
      prev.map((p) => {
        const line = cart.find((l) => l.product.id === p.id)
        return line ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p
      }),
    )
  }

  const handleSend = async () => {
    if (!canSell) {
      toast('You do not have permission to sell.')
      return
    }
    if (cart.length === 0) return
    setSending(true)
    const res = await mockApi.createOrder({ sellerId: user.id, sellerName: user.name, items: buildItems(), total })
    setSending(false)
    if (res.ok && res.data) {
      setOrders((o: any[]) => [res.data, ...o])
      deductStock()
      setCart([])
      toast('Order sent to cashier.')
    } else {
      toast(res.message || 'Could not send order.')
    }
  }

  const handlePay = async () => {
    if (cart.length === 0) return
    const t = method === 'cash' ? Number(tendered) : total
    if (method === 'cash' && (isNaN(t) || t < total)) {
      toast('Tendered amount is less than total.')
      return
    }
    setPaying(true)
    const created = await mockApi.createOrder({ sellerId: user.id, sellerName: user.name, items: buildItems(), total })
    if (!created.ok || !created.data) {
      setPaying(false)
      toast('Could not create order.')
      return
    }
    const pay = await mockApi.payOrder({ orderId: created.data.id, method, tendered: t, idempotencyKey: created.data.id })
    setPaying(false)
    if (pay.ok) {
      const updated = { ...created.data, status: 'paid', cashierId: user.id, cashierName: user.name, paymentMethod: method, tendered: t, change: Math.max(0, t - total) }
      setOrders((o: any[]) => [updated, ...o])
      deductStock()
      setCart([])
      setPayOpen(false)
      setTendered('')
      toast(`Payment received. Change ${money(Math.max(0, t - total))}.`)
    } else {
      toast('Payment failed.')
    }
  }

  if (!canSell) {
    return (
      <Panel className="p-6">
        <EmptyState title="No sell permission" body="Your account cannot add items to a cart." />
      </Panel>
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <Panel className="p-4">
          <SearchInput
            label="Search products"
            icon={<Search className="size-4" aria-hidden />}
            value={query}
            onChange={(e) => runSearch(e.target.value)}
            placeholder="Name, generic, barcode, category"
            autoFocus
          />
          {searching && <p className="mt-2 text-[13px] text-muted">Searching…</p>}
        </Panel>

        <Panel className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-line text-[13px] text-muted">
                  <th className="py-2 pl-4 pr-3 font-normal">Product</th>
                  <th className="px-3 py-2 font-normal">Strength</th>
                  <th className="px-3 py-2 font-normal">Form</th>
                  <th className="px-3 py-2 font-normal">Category</th>
                  <th className="px-3 py-2 text-right font-normal">Price</th>
                  <th className="px-3 py-2 text-right font-normal">Stock</th>
                  <th className="px-3 py-2 font-normal">Expiry</th>
                  <th className="py-2 pl-3 pr-4 font-normal"></th>
                </tr>
              </thead>
              <tbody>
                {results.map((p) => {
                  const expired = new Date(p.expiry) < new Date()
                  return (
                    <tr key={p.id} className="border-b border-line last:border-0 hover:bg-ink/[0.03]">
                      <td className="py-2 pl-4 pr-3">
                        <span className="block text-ink">{p.name}</span>
                        <span className="block text-[12px] text-faint">{p.generic}</span>
                      </td>
                      <td className="px-3 py-2 text-ink-2">{p.strength}</td>
                      <td className="px-3 py-2 text-ink-2">{p.form}</td>
                      <td className="px-3 py-2 text-ink-2">{p.category}</td>
                      <td className="tabular px-3 py-2 text-right">{money(p.price)}</td>
                      <td className="tabular px-3 py-2 text-right">
                        <span className={cx(p.stock <= 5 ? 'text-warning' : 'text-ink-2')}>{p.stock}</span>
                      </td>
                      <td className="px-3 py-2">
                        {expired ? (
                          <span className="inline-flex items-center gap-1 text-danger"><AlertTriangle className="size-3.5" /> Expired</span>
                        ) : (
                          <span className="text-ink-2">{p.expiry}</span>
                        )}
                      </td>
                      <td className="py-2 pl-3 pr-4 text-right">
                        <Button size="sm" variant="secondary" iconLeft={<Plus className="size-3.5" />} onClick={() => add(p)} disabled={p.stock <= 0 || expired}>
                          Add
                        </Button>
                      </td>
                    </tr>
                  )
                })}
                {results.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8">
                      <EmptyState title="No products match" body="Try a different search." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel className="flex h-fit flex-col p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px]">Cart</h2>
          <span className="text-[13px] text-muted">{cart.length} lines</span>
        </div>
        {cart.length === 0 ? (
          <EmptyState title="Cart is empty" body="Add products from the list." className="py-8" />
        ) : (
          <ul className="space-y-3">
            {cart.map((l) => (
              <li key={l.product.id} className="rounded-card-sm border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] text-ink">{l.product.name}</span>
                    <span className="block text-[12px] text-faint">{money(l.product.price)} each</span>
                  </span>
                  <button type="button" onClick={() => removeLine(l.product.id)} className="text-muted hover:text-danger" aria-label="Remove">
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setQty(l.product.id, l.qty - 1)} className="grid size-7 place-items-center rounded-control-sm border border-line text-muted hover:text-ink">−</button>
                    <span className="tabular w-8 text-center">{l.qty}</span>
                    <button type="button" onClick={() => setQty(l.product.id, l.qty + 1)} className="grid size-7 place-items-center rounded-control-sm border border-line text-muted hover:text-ink">+</button>
                  </div>
                  <span className="tabular text-[14px]">{money(l.product.price * l.qty)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 border-t border-line pt-3">
          <div className="flex items-center justify-between text-[16px]">
            <span>Total</span>
            <span className="tabular">{money(total)}</span>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {directCheckout ? (
              <Button onClick={() => setPayOpen(true)} disabled={cart.length === 0} loading={paying}>
                Checkout
              </Button>
            ) : (
              <Button onClick={handleSend} disabled={cart.length === 0} loading={sending}>
                Send to cashier
              </Button>
            )}
            <Button variant="ghost" onClick={() => setCart([])} disabled={cart.length === 0}>
              Clear cart
            </Button>
          </div>
          {!directCheckout && (
            <p className="mt-2 text-[12px] text-faint">
              Mode A: cart is sent to the cashier queue.
            </p>
          )}
        </div>
      </Panel>

      <Dialog open={payOpen} onClose={() => setPayOpen(false)} title="Take payment" description={`Total ${money(total)}`}>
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
    </div>
  )
}