import type { Closing, Medicine, Method, Order, Shift, StaffId, StaffMember, Status } from '../domain'

export const TODAY = '2026-12-28'
export const PRIOR_DAY = '2026-12-27'
export const OPENING_CASH = 200
export const defaultStaffId = 'nadia'
export const staff: StaffMember[] = [
  { id: 'adrian', name: 'Adrian Vale', role: 'Owner' },
  { id: 'selene', name: 'Selene Marlowe', role: 'Pharmacy Manager' },
  { id: 'idris', name: 'Idris Calloway', role: 'Pharmacist' },
  { id: 'nadia', name: 'Nadia Voss', role: 'MCA' },
  { id: 'theo', name: 'Theo Lindqvist', role: 'Cashier' },
]

export const categories = ['Pain relief', 'Antibiotics', 'Antimalarial', 'Allergy', 'Digestive care', 'Diabetes', 'Heart health', 'Cold & cough', 'Vitamins'] as const
type Category = typeof categories[number]
const rows: [string, string, string, string, Category, boolean, number, number, number, string][] = [
  ['Paracetamol', '500 mg', 'Tablet', '10 / strip', 'Pain relief', false, 5, 240, 50, '2028-03-31'],
  ['Amoxicillin', '500 mg', 'Capsule', '10 / strip', 'Antibiotics', true, 18, 86, 30, '2027-11-30'],
  ['Artemether/Lumefantrine', '20/120 mg', 'Tablet', '24 / box', 'Antimalarial', false, 35, 42, 20, '2028-01-31'],
  ['Ibuprofen', '400 mg', 'Tablet', '10 / strip', 'Pain relief', false, 8, 130, 40, '2027-08-31'],
  ['Cetirizine', '10 mg', 'Tablet', '10 / strip', 'Allergy', false, 7, 12, 25, '2027-06-30'],
  ['ORS', '5 g', 'Powder', '1 / sachet', 'Digestive care', false, 2.5, 300, 100, '2028-05-31'],
  ['Metformin', '500 mg', 'Tablet', '10 / strip', 'Diabetes', true, 12, 64, 30, '2027-09-30'],
  ['Amlodipine', '5 mg', 'Tablet', '10 / strip', 'Heart health', true, 14, 0, 20, '2027-12-31'],
  ['Omeprazole', '20 mg', 'Capsule', '14 / box', 'Digestive care', false, 15, 55, 20, '2027-02-28'],
  ['Cough syrup', '100 mL', 'Syrup', '1 / bottle', 'Cold & cough', false, 22, 18, 10, '2026-11-30'],
  ['Vitamin C', '100 mg', 'Tablet', '10 / strip', 'Vitamins', false, 6, 200, 50, '2028-02-29'],
  ['Ciprofloxacin', '500 mg', 'Tablet', '10 / strip', 'Antibiotics', true, 24, 38, 15, '2027-10-31'],
]
export const medicines: Medicine[] = rows.map(([name, strength, form, pack, category, pom, price, stock, reorder, expiry], i) => ({
  id: i + 1, name, strength, form, pack, category, pom, price, stock, reorder, expiry, batch: `RP-${2601 + i}`, barcode: `603000000${String(i + 1).padStart(4, '0')}`,
}))
const order = (number: number, time: string, sender: StaffId, status: Status, lines: [number, number][], method?: Method, extra?: Partial<Order>): Order => ({
  number, date: TODAY, time, sender, status, lines: lines.map(([id, qty]) => ({ id, qty })), method, paidBy: method ? 'theo' : undefined, baseline: true, ...extra,
})
export const sampleOrders = [
  order(1041, '08:14', 'nadia', 'Paid', [[1, 4]], 'Cash'),
  order(1042, '08:36', 'idris', 'Paid', [[3, 1], [1, 1]], 'MoMo'),
  order(1043, '09:05', 'nadia', 'Paid', [[2, 2]], 'Card'),
  order(1044, '09:18', 'nadia', 'Voided', [[4, 1]], undefined, { note: 'Duplicate sale' }),
  order(1045, '09:44', 'idris', 'Paid', [[3, 1], [5, 1]], 'Cash'),
  order(1046, '10:02', 'idris', 'Refunded', [[9, 1]], 'MoMo', { note: 'Refund for a previous-day sale', priorSale: true, refund: { by: 'selene', date: TODAY, time: '10:02' } }),
  order(1047, '10:12', 'nadia', 'Returned', [[12, 1]], undefined, { note: 'Please review the selected item.' }),
  order(1048, '10:26', 'nadia', 'Awaiting', [[3, 1], [1, 1]]),
  order(1049, '10:31', 'idris', 'Awaiting', [[5, 2]], undefined, { lock: 'theo' }),
  order(1050, '10:39', 'nadia', 'Cancelled', [[1, 1]], undefined, { note: 'Customer did not proceed' }),
  order(1040, '15:20', 'idris', 'Paid', [[9, 1]], 'MoMo', { date: PRIOR_DAY }),
]
export const sampleShifts: Shift[] = [
  { id: 1, user: 'theo', date: TODAY, opened: '08:00', opening: OPENING_CASH },
  { id: 2, user: 'nadia', date: TODAY, opened: '08:00' },
  { id: 3, user: 'idris', date: PRIOR_DAY, opened: '18:30' },
]
export const sampleClosings: Record<string, Closing> = {
  [PRIOR_DAY]: { counted: OPENING_CASH, expected: OPENING_CASH, note: '', by: 'selene', time: '18:00' },
}
