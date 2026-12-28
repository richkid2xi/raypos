import type { AppUser, CheckoutMode, Permission, Product, Role } from './types'

export const ROLE_DEFAULTS: Record<Role, Permission[]> = {
  mca: ['sell', 'sendToCashier'],
  pharmacist: ['sell', 'sendToCashier'],
  cashier: ['takePayment', 'printReceipt', 'manageShift'],
  manager: ['sell', 'sendToCashier', 'takePayment', 'printReceipt', 'manageShift', 'voidOrder', 'refundOrder', 'closeDay', 'reopenDay', 'returnOrder'],
  owner: ['sell', 'sendToCashier', 'takePayment', 'printReceipt', 'manageShift', 'voidOrder', 'refundOrder', 'closeDay', 'reopenDay', 'returnOrder'],
}

export const SEED_USERS: AppUser[] = [
  { id: 'u_ama', name: 'Ama Mensah', role: 'cashier', permissions: [...ROLE_DEFAULTS.cashier] },
  { id: 'u_kwame', name: 'Kwame Boateng', role: 'mca', permissions: [...ROLE_DEFAULTS.mca] },
  { id: 'u_abena', name: 'Abena Owusu', role: 'pharmacist', permissions: [...ROLE_DEFAULTS.pharmacist, 'takePayment'] },
  { id: 'u_kofi', name: 'Kofi Asante', role: 'manager', permissions: [...ROLE_DEFAULTS.manager] },
  { id: 'u_owner', name: 'Owner', role: 'owner', permissions: [...ROLE_DEFAULTS.owner] },
]

export const SEED_PRODUCTS: Product[] = [
  { id: 'p_para', name: 'Paracetamol 500mg', generic: 'Paracetamol', strength: '500 mg', form: 'Tablet', category: 'Analgesic', barcode: '6031000000001', price: 4.0, stock: 248, expiry: '2028-02-28', batch: 'B2-093' },
  { id: 'p_amox', name: 'Amoxicillin 500mg', generic: 'Amoxicillin', strength: '500 mg', form: 'Capsule', category: 'Antibiotic', barcode: '6031000000002', price: 6.5, stock: 4, expiry: '2027-08-31', batch: 'A4-118' },
  { id: 'p_salb', name: 'Salbutamol nebule', generic: 'Salbutamol', strength: '2.5 mg', form: 'Nebule', category: 'Respiratory', barcode: '6031000000003', price: 11.0, stock: 6, expiry: '2026-03-15', batch: 'S9-204' },
  { id: 'p_ins', name: 'Insulin 100 IU', generic: 'Insulin human', strength: '100 IU', form: 'Vial', category: 'Diabetic', barcode: '6031000000004', price: 412.0, stock: 2, expiry: '2027-03-15', batch: 'I1-077' },
  { id: 'p_art', name: 'Artemether 20mg', generic: 'Artemether', strength: '20 mg', form: 'Tablet', category: 'Antimalarial', barcode: '6031000000005', price: 8.5, stock: 90, expiry: '2027-11-30', batch: 'M3-012' },
  { id: 'p_omep', name: 'Omeprazole 20mg', generic: 'Omeprazole', strength: '20 mg', form: 'Capsule', category: 'GI', barcode: '6031000000006', price: 5.0, stock: 60, expiry: '2028-06-30', batch: 'O2-044' },
  { id: 'p_cetr', name: 'Cetirizine 10mg', generic: 'Cetirizine', strength: '10 mg', form: 'Tablet', category: 'Antihistamine', barcode: '6031000000007', price: 3.5, stock: 120, expiry: '2028-01-31', batch: 'C1-009' },
  { id: 'p_vitc', name: 'Vitamin C 1000mg', generic: 'Ascorbic acid', strength: '1000 mg', form: 'Tablet', category: 'Supplement', barcode: '6031000000008', price: 2.0, stock: 200, expiry: '2029-05-31', batch: 'V4-031' },
  { id: 'p_metf', name: 'Metformin 500mg', generic: 'Metformin', strength: '500 mg', form: 'Tablet', category: 'Diabetic', barcode: '6031000000009', price: 4.5, stock: 0, expiry: '2027-09-30', batch: 'M9-022' },
  { id: 'p_azit', name: 'Azithromycin 500mg', generic: 'Azithromycin', strength: '500 mg', form: 'Tablet', category: 'Antibiotic', barcode: '6031000000010', price: 12.0, stock: 18, expiry: '2026-01-01', batch: 'Z1-001' },
]

export const DEFAULT_CHECKOUT_MODE: CheckoutMode = 'A'
export const DEFAULT_USER_ID = 'u_ama'