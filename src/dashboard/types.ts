export type Role = 'mca' | 'cashier' | 'pharmacist' | 'manager' | 'owner'

export type Permission =
  | 'sell'
  | 'sendToCashier'
  | 'takePayment'
  | 'printReceipt'
  | 'manageShift'
  | 'voidOrder'
  | 'refundOrder'
  | 'closeDay'
  | 'reopenDay'
  | 'returnOrder'

export type CheckoutMode = 'A' | 'B'

export type PaymentMethod = 'cash' | 'card' | 'momo' | 'telecel' | 'atmoney'

export type OrderStatus = 'awaiting_payment' | 'paid' | 'returned' | 'cancelled' | 'voided' | 'refunded'

export type Product = {
  id: string
  name: string
  generic: string
  strength: string
  form: string
  category: string
  barcode: string
  price: number
  stock: number
  expiry: string // ISO date
  batch: string
}

export type OrderItem = {
  productId: string
  name: string
  batch: string
  qty: number
  price: number
}

export type Order = {
  id: string
  number: string
  createdAt: string
  sellerId: string
  sellerName: string
  cashierId?: string
  cashierName?: string
  status: OrderStatus
  items: OrderItem[]
  total: number
  paymentMethod?: PaymentMethod
  tendered?: number
  change?: number
  lockedBy?: string
  lockExpiresAt?: string
  cancelReason?: string
  returnReason?: string
  voidReason?: string
  refundReason?: string
  shiftId?: string
}

export type Shift = {
  id: string
  userId: string
  userName: string
  openedAt: string
  closedAt?: string
  openingCash: number
  countedCash?: number
  expectedCash?: number
  difference?: number
  note?: string
  status: 'open' | 'closed' | 'flagged'
}

export type DayClose = {
  date: string
  closedAt: string
  closedBy: string
  countedCash: number
  expectedCash: number
  difference: number
  note?: string
  reopenedBy?: string
  reopenReason?: string
}

export type AppUser = {
  id: string
  name: string
  role: Role
  permissions: Permission[]
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  momo: 'MTN MoMo',
  telecel: 'Telecel Cash',
  atmoney: 'AT Money',
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: 'Awaiting payment',
  paid: 'Paid',
  returned: 'Returned',
  cancelled: 'Cancelled',
  voided: 'Voided',
  refunded: 'Refunded',
}