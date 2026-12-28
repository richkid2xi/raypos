import type { Order, OrderItem, PaymentMethod, Product } from './types'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function searchProducts(products: Product[], query: string): Promise<Product[]> {
  await delay(120)
  const q = query.trim().toLowerCase()
  if (!q) return products.slice(0, 20)
  return products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.generic.toLowerCase().includes(q) ||
      p.barcode.includes(q) ||
      p.category.toLowerCase().includes(q),
  )
}

export async function createOrder(payload: { sellerId: string; sellerName: string; items: OrderItem[]; total: number; shiftId?: string }): Promise<{ ok: boolean; data?: Order; message?: string }> {
  await delay(250)
  const now = new Date()
  const order: Order = {
    id: `ord_${now.getTime()}`,
    number: String(1000 + Math.floor(Math.random() * 9000)),
    createdAt: now.toISOString(),
    sellerId: payload.sellerId,
    sellerName: payload.sellerName,
    status: 'awaiting_payment',
    items: payload.items,
    total: payload.total,
    shiftId: payload.shiftId,
  }
  return { ok: true, data: order }
}

export async function lockOrder(_orderId: string, _cashierId: string): Promise<{ ok: boolean; locked: boolean }> {
  await delay(80)
  return { ok: true, locked: true }
}

export async function payOrder(payload: { orderId: string; method: PaymentMethod; tendered: number; idempotencyKey: string }): Promise<{ ok: boolean; data?: { change: number }; message?: string }> {
  await delay(300)
  // Simulate network: always ok in mock.
  return { ok: true, data: { change: Math.max(0, payload.tendered - 0) } }
}

export async function cancelOrder(_orderId: string, _reason: string): Promise<{ ok: boolean }> {
  await delay(150)
  return { ok: true }
}

export async function returnOrder(_orderId: string, _reason: string): Promise<{ ok: boolean }> {
  await delay(150)
  return { ok: true }
}

export async function voidOrder(_orderId: string, _reason: string): Promise<{ ok: boolean }> {
  await delay(150)
  return { ok: true }
}

export async function refundOrder(_orderId: string, _reason: string): Promise<{ ok: boolean }> {
  await delay(150)
  return { ok: true }
}

export async function closeDay(_payload: { countedCash: number; expectedCash: number; note?: string }): Promise<{ ok: boolean }> {
  await delay(400)
  return { ok: true }
}

export async function reopenDay(_reason: string): Promise<{ ok: boolean }> {
  await delay(200)
  return { ok: true }
}