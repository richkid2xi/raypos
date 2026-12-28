// Workspace adapter: replace these fixture imports and lookups when connecting a backend.
import { medicines, staff } from './mock/data'
import { dayTotals, type Line, type Order, type StaffId } from './domain'

export { TODAY, defaultStaffId, categories, medicines, staff, sampleOrders, sampleShifts, sampleClosings } from './mock/data'
export const staffName = (id: StaffId) => staff.find(person => person.id === id)?.name ?? 'Unknown staff'
const catalog = new Map(medicines.map(medicine => [medicine.id, medicine]))
export const medicineById = (id: number) => catalog.get(id)!
export const totalOf = (lines: Line[]) => lines.reduce((sum, line) => sum + medicineById(line.id).price * line.qty, 0)
export const getTotals = (orders: Order[]) => dayTotals(orders, totalOf)
