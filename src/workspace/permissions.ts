import type { Role } from './domain'

type Permissions = { sell: boolean; payment: boolean; manageDay: boolean; void: boolean; refund: boolean }
export const permissions: Record<Role, Permissions> = {
  MCA: { sell: true, payment: false, manageDay: false, void: false, refund: false },
  Pharmacist: { sell: true, payment: false, manageDay: false, void: false, refund: false },
  Cashier: { sell: false, payment: true, manageDay: false, void: false, refund: false },
  'Pharmacy Manager': { sell: true, payment: true, manageDay: true, void: true, refund: true },
  Owner: { sell: true, payment: true, manageDay: true, void: true, refund: true },
}
export const canTakePayment = (role: Role, dedicated: boolean, grants: { MCA: boolean; Pharmacist: boolean }) =>
  permissions[role].payment || (permissions[role].sell && (!dedicated || (role === 'MCA' || role === 'Pharmacist') && grants[role]))
