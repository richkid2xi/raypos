export const methods = ['Cash', 'MoMo', 'Card'] as const
export type Method = typeof methods[number]
export type Role = 'Owner' | 'Pharmacy Manager' | 'Pharmacist' | 'MCA' | 'Cashier'
export type StaffId = string
export type StaffMember = { id: StaffId; name: string; role: Role }
export type Medicine = { id: number; name: string; strength: string; form: string; pack: string; category: string; pom: boolean; price: number; stock: number; reorder: number; expiry: string; batch: string; barcode: string }
export type Line = { id: number; qty: number }
export const statuses = ['Paid', 'Voided', 'Refunded', 'Returned', 'Awaiting', 'Cancelled'] as const
export type Status = typeof statuses[number]
export type Order = { number: number; date: string; time: string; sender: StaffId; status: Status; lines: Line[]; method?: Method; paidBy?: StaffId; note?: string; lock?: StaffId; received?: number; reference?: string; baseline?: boolean; priorSale?: boolean; refund?: { by: StaffId; date: string; time: string }; returned?: { by: StaffId; date: string; time: string } }
export type Shift = { id: number; user: StaffId; date: string; opened: string; closed?: string; opening?: number; counted?: number }
export type Closing = { counted: number; expected: number; note: string; by: StaffId; time: string }
export const countOf = (lines: Line[]) => lines.reduce((sum, line) => sum + line.qty, 0)

export function dayTotals(orders: Order[], totalOf: (lines: Line[]) => number) {
  const paid = orders.filter(order => order.status === 'Paid')
  const refunded = orders.filter(order => order.status === 'Refunded')
  const byMethod = methods.map(method => ({
    method,
    total: paid.filter(order => order.method === method).reduce((sum, order) => sum + totalOf(order.lines), 0)
      - refunded.filter(order => order.method === method && order.priorSale).reduce((sum, order) => sum + totalOf(order.lines), 0),
  }))
  return {
    byMethod, net: byMethod.reduce((sum, row) => sum + row.total, 0),
    items: paid.reduce((sum, order) => sum + countOf(order.lines), 0),
    voids: orders.filter(order => order.status === 'Voided').length,
    refunds: refunded.reduce((sum, order) => sum + totalOf(order.lines), 0),
    refundCount: refunded.length,
  }
}
