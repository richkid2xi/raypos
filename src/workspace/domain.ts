export const methods = ['Cash', 'MoMo', 'Card'] as const
export type Method = typeof methods[number]
export type Role = 'Owner' | 'Pharmacy Manager' | 'Pharmacist' | 'MCA' | 'Cashier'
export type StaffId = string
export type StaffActivity = { id: number; date: string; time: string; action: string; detail?: string }
export type StaffMember = {
  id: StaffId
  name: string
  role: Role
  phone: string
  pin: string
  active: boolean
  canTakePayment: boolean
  lastActive: string
  activity?: StaffActivity[]
}
export type Medicine = { id: number; name: string; strength: string; form: string; pack: string; category: string; pom: boolean; price: number; stock: number; reorder: number; expiry: string; batch: string; barcode: string }
export type Batch = { id: number; productId: number; batchNumber: string; expiration: string; quantity: number; costPrice: number; receivedAt: string; supplier?: string; quarantined?: boolean }
export type SupplierInvoice = { id: number; invoiceNumber: string; supplier: string; date: string; total: number; itemsCount: number; status: 'Received' | 'Pending' | 'Partial'; note?: string }
export const expenseCategories = ['Rent', 'Salaries', 'Utilities', 'Supplies', 'Transport', 'Maintenance', 'Other'] as const
export type ExpenseCategory = typeof expenseCategories[number]
export type Expense = { id: number; category: ExpenseCategory; amount: number; spentOn: string; description: string; recordedBy: StaffId }
export type Line = { id: number; qty: number }
export const statuses = ['Paid', 'Voided', 'Refunded', 'Returned', 'Awaiting', 'Cancelled'] as const
export type Status = typeof statuses[number]
export type Order = { number: number; date: string; time: string; sender: StaffId; status: Status; lines: Line[]; method?: Method; paidBy?: StaffId; note?: string; lock?: StaffId; received?: number; reference?: string; baseline?: boolean; priorSale?: boolean; refund?: { by: StaffId; date: string; time: string }; returned?: { by: StaffId; date: string; time: string } }
export type Shift = { id: number; user: StaffId; date: string; opened: string; closed?: string; opening?: number; counted?: number }
export type Closing = { counted: number; expected: number; note: string; by: StaffId; time: string }

export type PermissionKey = 'pos' | 'takePayment' | 'voidOrder' | 'refundOrder' | 'manageDay' | 'inventoryView' | 'inventoryWrite' | 'reports' | 'staff' | 'settings'
export type RolePermissions = Record<Role, Record<PermissionKey, boolean>>
export type AppSettings = {
  pharmacyName: string
  phone: string
  address: string
  logoText: string
  receiptHeader: string
  receiptFooter: string
  dedicatedCashier: boolean
  paymentMethods: Record<Method, boolean>
  shiftsEnabled: boolean
  openingCashRequired: boolean
  overnightWarning: boolean
  lowStockDefault: number
  expiryWarningDays: number
  appearance: 'light' | 'dark' | 'system'
  rolePermissions: RolePermissions
}

export type MonthBreakdown = {
  month: string
  revenue: number
  orders: number
  categories: { label: string; value: number }[]
  products: { label: string; value: number }[]
  methods: { label: string; value: number }[]
  weekdays: { label: string; value: number }[]
}

export const countOf = (lines: Line[]) => lines.reduce((sum, line) => sum + line.qty, 0)

/**
 * Shared net sales calculation used by BOTH Orders and Reports.
 * Refunded orders are already excluded from `paid`, so they are NOT subtracted again.
 */
export function dayTotals(orders: Order[], totalOf: (lines: Line[]) => number) {
  const paid = orders.filter(order => order.status === 'Paid')
  const refunded = orders.filter(order => order.status === 'Refunded')
  const byMethod = methods.map(method => ({
    method,
    total: paid.filter(order => order.method === method).reduce((sum, order) => sum + totalOf(order.lines), 0),
  }))
  return {
    byMethod,
    net: paid.reduce((sum, order) => sum + totalOf(order.lines), 0),
    items: paid.reduce((sum, order) => sum + countOf(order.lines), 0),
    voids: orders.filter(order => order.status === 'Voided').length,
    refunds: refunded.reduce((sum, order) => sum + totalOf(order.lines), 0),
    refundCount: refunded.length,
  }
}
