import type {
  AppSettings,
  Batch,
  Closing,
  Expense,
  ExpenseCategory,
  Medicine,
  Method,
  MonthBreakdown,
  Order,
  Role,
  Shift,
  StaffActivity,
  StaffId,
  StaffMember,
  Status,
  SupplierInvoice,
} from '../domain'

export const TODAY = '2026-12-31'
export const PRIOR_DAY = '2026-12-30'
export const OPENING_CASH = 200
// Owner by default so every page (including Staff & Settings) is immediately accessible in the demo
export const defaultStaffId = 'adrian'

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const pad = (n: number, size = 2) => String(n).padStart(size, '0')
const addDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
const monthName = (year: number, month: number) =>
  new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)))

/* Deterministic PRNG so the seed is the same on every load. */
function rng(seed: number) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), t | 1)
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T,>(list: T[], random: () => number) => list[Math.floor(random() * list.length)]

/* ---------------- Staff (16 people, 24-month audit trails) ---------------- */

type StaffSeed = Omit<StaffMember, 'activity'>
const staffSeed: StaffSeed[] = [
  { id: 'adrian', name: 'Adrian Vale', role: 'Owner', phone: '024 410 1001', pin: '1234', active: true, canTakePayment: true, lastActive: 'Online' },
  { id: 'selene', name: 'Selene Marlowe', role: 'Pharmacy Manager', phone: '024 410 1002', pin: '2345', active: true, canTakePayment: true, lastActive: '8 min ago' },
  { id: 'grace', name: 'Grace Adjei', role: 'Pharmacy Manager', phone: '020 884 1170', pin: '1122', active: true, canTakePayment: true, lastActive: '1 hr ago' },
  { id: 'idris', name: 'Idris Calloway', role: 'Pharmacist', phone: '024 410 1003', pin: '3456', active: true, canTakePayment: false, lastActive: '25 min ago' },
  { id: 'kwame', name: 'Kwame Osei', role: 'Pharmacist', phone: '024 301 7788', pin: '2233', active: true, canTakePayment: false, lastActive: '1 hr ago' },
  { id: 'abena', name: 'Abena Nyarko', role: 'Pharmacist', phone: '020 774 2190', pin: '3344', active: true, canTakePayment: false, lastActive: '2 hr ago' },
  { id: 'kofi', name: 'Kofi Asare', role: 'Pharmacist', phone: '055 908 4417', pin: '4455', active: true, canTakePayment: true, lastActive: 'Yesterday' },
  { id: 'nadia', name: 'Nadia Voss', role: 'MCA', phone: '020 551 8821', pin: '4567', active: true, canTakePayment: false, lastActive: '3 min ago' },
  { id: 'yaa', name: 'Yaa Mensah', role: 'MCA', phone: '024 655 9082', pin: '5566', active: true, canTakePayment: false, lastActive: '15 min ago' },
  { id: 'kojo', name: 'Kojo Amponsah', role: 'MCA', phone: '027 220 6671', pin: '6677', active: true, canTakePayment: false, lastActive: '1 hr ago' },
  { id: 'esi', name: 'Esi Tetteh', role: 'MCA', phone: '055 771 2093', pin: '8899', active: true, canTakePayment: false, lastActive: '2 hr ago' },
  { id: 'ama', name: 'Ama Boateng', role: 'MCA', phone: '027 891 3310', pin: '6789', active: false, canTakePayment: false, lastActive: '14 days ago' },
  { id: 'theo', name: 'Theo Lindqvist', role: 'Cashier', phone: '055 219 4402', pin: '5678', active: true, canTakePayment: true, lastActive: 'Online' },
  { id: 'mensah', name: 'Mensah Ofori', role: 'Cashier', phone: '024 118 5520', pin: '7788', active: true, canTakePayment: true, lastActive: 'Online' },
  { id: 'akosua', name: 'Akosua Frimpong', role: 'Cashier', phone: '020 445 1198', pin: '9900', active: true, canTakePayment: true, lastActive: '4 min ago' },
  { id: 'nana', name: 'Nana Yeboah', role: 'Cashier', phone: '027 660 3345', pin: '1212', active: true, canTakePayment: true, lastActive: 'Yesterday' },
]

const activityByRole: Record<Role, [string, string][]> = {
  Owner: [
    ['Updated selling price', 'Reviewed monthly price list with supplier invoices'],
    ['Approved refund', 'Refund approved after stock check'],
    ['Recorded expense', 'Operating cost added to the ledger'],
    ['Changed role permissions', 'Role matrix reviewed for counter staff'],
    ['Closed trading day', 'End-of-day cash count balanced'],
    ['Received batch', 'Supplier delivery checked into inventory'],
  ],
  'Pharmacy Manager': [
    ['Opened shift', 'Counter opened with float counted'],
    ['Closed shift', 'Drawer handed over to next shift'],
    ['Received batch', 'Delivery confirmed against invoice'],
    ['Approved refund', 'Refund checked against dispensing record'],
    ['Closed trading day', 'Trading day summary signed off'],
    ['Recorded expense', 'Utility and supplies cost logged'],
  ],
  Pharmacist: [
    ['Dispensed order', 'Prescription checked and released'],
    ['Received batch', 'Cold-chain and shelf stock checked in'],
    ['Updated batch expiry', 'Near-expiry batch flagged for FEFO'],
    ['Wrote off batch', 'Expired stock removed from shelf'],
    ['Held sale', 'Customer asked to return for balance payment'],
    ['Signed in', 'New counter session on shared terminal'],
  ],
  MCA: [
    ['Signed in', 'Counter session opened on shared terminal'],
    ['Sent order to cashier', 'Awaiting sale placed in payment queue'],
    ['Held sale', 'Cart saved while customer stepped away'],
    ['Opened shift', 'Morning counter opened'],
    ['Resumed held sale', 'Saved cart loaded on POS'],
    ['Signed out', 'Counter session ended'],
  ],
  Cashier: [
    ['Took payment', 'Cash and mobile money collected'],
    ['Opened shift', 'Till opened with float counted'],
    ['Closed shift', 'Till counted and handed over'],
    ['Balanced till', 'Cash count matched expected total'],
    ['Printed receipt', 'Duplicate receipt issued to customer'],
    ['Signed in', 'Cashier session opened on shared terminal'],
  ],
}

function buildActivity(index: number, role: Role): StaffActivity[] {
  const random = rng(3100 + index * 97)
  const templates = activityByRole[role]
  const count = 14 + Math.floor(random() * 5)
  const entries: StaffActivity[] = []
  for (let k = 0; k < count; k++) {
    const monthsBack = Math.floor(random() * 24)
    const day = 1 + Math.floor(random() * 27)
    const date = new Date(Date.UTC(2026, 11 - monthsBack, day)).toISOString().slice(0, 10)
    const minutes = 8 * 60 + Math.floor(random() * 12 * 60)
    const template = templates[(k + index) % templates.length]
    entries.push({ id: index * 100 + k + 1, date, time: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`, action: template[0], detail: template[1] })
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
}

export const staff: StaffMember[] = staffSeed.map((member, index) => ({ ...member, activity: buildActivity(index, member.role) }))

export const defaultSettings: AppSettings = {
  pharmacyName: 'RayPos Pharmacy',
  phone: '+233 30 000 0000',
  address: 'East Legon · Accra',
  logoText: 'RP',
  receiptHeader: 'Licensed Community Pharmacy · FDA Ghana',
  receiptFooter: 'Thank you for trusting us with your health. Keep medicines out of reach of children.',
  dedicatedCashier: true,
  paymentMethods: { Cash: true, MoMo: true, Card: true },
  shiftsEnabled: true,
  openingCashRequired: true,
  overnightWarning: true,
  lowStockDefault: 20,
  expiryWarningDays: 90,
  appearance: 'light',
  rolePermissions: {
    Owner: { pos: true, takePayment: true, voidOrder: true, refundOrder: true, manageDay: true, inventoryView: true, inventoryWrite: true, reports: true, staff: true, settings: true },
    'Pharmacy Manager': { pos: true, takePayment: true, voidOrder: true, refundOrder: true, manageDay: true, inventoryView: true, inventoryWrite: true, reports: true, staff: true, settings: true },
    Pharmacist: { pos: true, takePayment: false, voidOrder: false, refundOrder: false, manageDay: false, inventoryView: true, inventoryWrite: true, reports: false, staff: false, settings: false },
    MCA: { pos: true, takePayment: false, voidOrder: false, refundOrder: false, manageDay: false, inventoryView: false, inventoryWrite: false, reports: false, staff: false, settings: false },
    Cashier: { pos: false, takePayment: true, voidOrder: false, refundOrder: false, manageDay: false, inventoryView: false, inventoryWrite: false, reports: false, staff: false, settings: false },
  },
}

/* ---------------- Inventory (190 SKUs across 7 categories) ---------------- */

export const categories = ['Analgesics', 'Antibiotics', 'Antimalarials', 'Pediatrics', 'Chronic care', 'OTC', 'Consumables'] as const
type Category = typeof categories[number]

type CatalogSpec = { name: string; category: Category; form: string; strengths: string[]; pack: string; price: number; pom?: boolean }
const catalogSpecs: CatalogSpec[] = [
  // Analgesics
  { name: 'Paracetamol', category: 'Analgesics', form: 'Tablet', strengths: ['500 mg', '250 mg'], pack: '10 / strip', price: 5 },
  { name: 'Ibuprofen', category: 'Analgesics', form: 'Tablet', strengths: ['200 mg', '400 mg', '600 mg'], pack: '10 / strip', price: 7 },
  { name: 'Diclofenac', category: 'Analgesics', form: 'Tablet', strengths: ['50 mg', '75 mg SR'], pack: '10 / strip', price: 9 },
  { name: 'Aspirin', category: 'Analgesics', form: 'Tablet', strengths: ['75 mg', '300 mg'], pack: '10 / strip', price: 4 },
  { name: 'Tramadol', category: 'Analgesics', form: 'Capsule', strengths: ['50 mg', '100 mg'], pack: '10 / strip', price: 20, pom: true },
  { name: 'Mefenamic Acid', category: 'Analgesics', form: 'Capsule', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 12 },
  { name: 'Naproxen', category: 'Analgesics', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 15 },
  { name: 'Piroxicam', category: 'Analgesics', form: 'Capsule', strengths: ['10 mg', '20 mg'], pack: '10 / strip', price: 10 },
  { name: 'Paracetamol + Caffeine', category: 'Analgesics', form: 'Tablet', strengths: ['500 mg + 30 mg'], pack: '10 / strip', price: 7 },
  { name: 'Diclofenac Gel', category: 'Analgesics', form: 'Gel', strengths: ['1%', '2%'], pack: '30 g tube', price: 22 },
  { name: 'Paracetamol Syrup', category: 'Analgesics', form: 'Syrup', strengths: ['120 mg/5 mL', '250 mg/5 mL'], pack: '60 mL bottle', price: 12 },
  { name: 'Paracetamol Suppository', category: 'Analgesics', form: 'Suppository', strengths: ['125 mg', '250 mg'], pack: '10 / pack', price: 18 },
  { name: 'Ibuprofen Gel', category: 'Analgesics', form: 'Gel', strengths: ['5%'], pack: '30 g tube', price: 20 },
  // Antibiotics
  { name: 'Amoxicillin', category: 'Antibiotics', form: 'Capsule', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 14, pom: true },
  { name: 'Amoxicillin Suspension', category: 'Antibiotics', form: 'Suspension', strengths: ['125 mg/5 mL', '250 mg/5 mL'], pack: '60 mL bottle', price: 16, pom: true },
  { name: 'Amoxicillin + Clavulanate', category: 'Antibiotics', form: 'Tablet', strengths: ['250/125 mg', '500/125 mg', '875/125 mg'], pack: '10 / strip', price: 28, pom: true },
  { name: 'Azithromycin', category: 'Antibiotics', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '6 / pack', price: 32, pom: true },
  { name: 'Ciprofloxacin', category: 'Antibiotics', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 20, pom: true },
  { name: 'Metronidazole', category: 'Antibiotics', form: 'Tablet', strengths: ['200 mg', '400 mg'], pack: '10 / strip', price: 6, pom: true },
  { name: 'Doxycycline', category: 'Antibiotics', form: 'Capsule', strengths: ['100 mg'], pack: '10 / strip', price: 12, pom: true },
  { name: 'Erythromycin', category: 'Antibiotics', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 15, pom: true },
  { name: 'Cefuroxime', category: 'Antibiotics', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 38, pom: true },
  { name: 'Clarithromycin', category: 'Antibiotics', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 42, pom: true },
  { name: 'Cotrimoxazole', category: 'Antibiotics', form: 'Tablet', strengths: ['480 mg'], pack: '10 / strip', price: 6 },
  { name: 'Clindamycin', category: 'Antibiotics', form: 'Capsule', strengths: ['150 mg', '300 mg'], pack: '10 / strip', price: 45, pom: true },
  { name: 'Cephalexin', category: 'Antibiotics', form: 'Capsule', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 18, pom: true },
  { name: 'Ampicillin', category: 'Antibiotics', form: 'Capsule', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 12, pom: true },
  { name: 'Benzylpenicillin Injection', category: 'Antibiotics', form: 'Injection', strengths: ['1 MU', '5 MU'], pack: '1 vial', price: 25, pom: true },
  { name: 'Erythromycin Suspension', category: 'Antibiotics', form: 'Suspension', strengths: ['125 mg/5 mL', '250 mg/5 mL'], pack: '60 mL bottle', price: 18, pom: true },
  { name: 'Cefixime Suspension', category: 'Antibiotics', form: 'Suspension', strengths: ['100 mg/5 mL'], pack: '50 mL bottle', price: 28, pom: true },
  // Antimalarials
  { name: 'Artemether/Lumefantrine', category: 'Antimalarials', form: 'Tablet', strengths: ['20/120 mg', '80/480 mg'], pack: '24 / box', price: 35 },
  { name: 'Artesunate', category: 'Antimalarials', form: 'Tablet', strengths: ['50 mg', '100 mg', '200 mg'], pack: '12 / pack', price: 22 },
  { name: 'Artesunate Injection', category: 'Antimalarials', form: 'Injection', strengths: ['60 mg vial'], pack: '1 vial', price: 65, pom: true },
  { name: 'Dihydroartemisinin/Piperaquine', category: 'Antimalarials', form: 'Tablet', strengths: ['40/320 mg'], pack: '9 / pack', price: 38 },
  { name: 'Sulfadoxine/Pyrimethamine', category: 'Antimalarials', form: 'Tablet', strengths: ['500/25 mg'], pack: '10 / strip', price: 8 },
  { name: 'Quinine', category: 'Antimalarials', form: 'Tablet', strengths: ['300 mg'], pack: '10 / strip', price: 10 },
  { name: 'Primaquine', category: 'Antimalarials', form: 'Tablet', strengths: ['7.5 mg', '15 mg'], pack: '10 / strip', price: 12 },
  { name: 'Artemether Injection', category: 'Antimalarials', form: 'Injection', strengths: ['80 mg'], pack: '1 ampoule', price: 48, pom: true },
  { name: 'Artesunate + Amodiaquine', category: 'Antimalarials', form: 'Tablet', strengths: ['100/270 mg', '200/540 mg'], pack: '6 / pack', price: 30 },
  { name: 'Proguanil', category: 'Antimalarials', form: 'Tablet', strengths: ['100 mg'], pack: '10 / strip', price: 9 },
  // Pediatrics
  { name: 'ORS', category: 'Pediatrics', form: 'Powder', strengths: ['5 g', '20.5 g'], pack: '1 sachet', price: 2.5 },
  { name: 'Zinc Sulfate', category: 'Pediatrics', form: 'Tablet', strengths: ['20 mg'], pack: '10 / strip', price: 5 },
  { name: 'Paracetamol Paediatric Drops', category: 'Pediatrics', form: 'Drops', strengths: ['100 mg/mL'], pack: '15 mL bottle', price: 14 },
  { name: 'Ibuprofen Paediatric Suspension', category: 'Pediatrics', form: 'Suspension', strengths: ['100 mg/5 mL'], pack: '60 mL bottle', price: 15 },
  { name: 'Multivitamin Drops', category: 'Pediatrics', form: 'Drops', strengths: ['30 mL'], pack: '30 mL bottle', price: 18 },
  { name: 'Vitamin A', category: 'Pediatrics', form: 'Capsule', strengths: ['100,000 IU', '200,000 IU'], pack: '10 / strip', price: 6 },
  { name: 'Albendazole', category: 'Pediatrics', form: 'Tablet', strengths: ['200 mg', '400 mg'], pack: '10 / strip', price: 8 },
  { name: 'Cetirizine Paediatric Syrup', category: 'Pediatrics', form: 'Syrup', strengths: ['5 mg/5 mL'], pack: '60 mL bottle', price: 12 },
  { name: 'Salbutamol Syrup', category: 'Pediatrics', form: 'Syrup', strengths: ['2 mg/5 mL'], pack: '100 mL bottle', price: 14 },
  { name: 'Gripe Water', category: 'Pediatrics', form: 'Liquid', strengths: ['120 mL', '200 mL'], pack: '1 bottle', price: 16 },
  { name: 'Vitamin D3 Paediatric Drops', category: 'Pediatrics', form: 'Drops', strengths: ['400 IU'], pack: '15 mL bottle', price: 20 },
  { name: 'Paediatric Cough Syrup', category: 'Pediatrics', form: 'Syrup', strengths: ['100 mL'], pack: '1 bottle', price: 18 },
  { name: 'Zinc Sulfate Syrup', category: 'Pediatrics', form: 'Syrup', strengths: ['20 mg/5 mL'], pack: '60 mL bottle', price: 11 },
  { name: 'Paediatric Multivitamin Syrup', category: 'Pediatrics', form: 'Syrup', strengths: ['100 mL'], pack: '1 bottle', price: 15 },
  { name: 'Calamine Lotion', category: 'Pediatrics', form: 'Lotion', strengths: ['100 mL', '200 mL'], pack: '1 bottle', price: 12 },
  // Chronic care
  { name: 'Metformin', category: 'Chronic care', form: 'Tablet', strengths: ['500 mg', '850 mg', '1000 mg'], pack: '10 / strip', price: 10, pom: true },
  { name: 'Glibenclamide', category: 'Chronic care', form: 'Tablet', strengths: ['2.5 mg', '5 mg'], pack: '10 / strip', price: 8, pom: true },
  { name: 'Gliclazide', category: 'Chronic care', form: 'Tablet', strengths: ['40 mg', '80 mg'], pack: '10 / strip', price: 14, pom: true },
  { name: 'Amlodipine', category: 'Chronic care', form: 'Tablet', strengths: ['2.5 mg', '5 mg', '10 mg'], pack: '10 / strip', price: 12, pom: true },
  { name: 'Losartan', category: 'Chronic care', form: 'Tablet', strengths: ['25 mg', '50 mg', '100 mg'], pack: '10 / strip', price: 16, pom: true },
  { name: 'Losartan + Hydrochlorothiazide', category: 'Chronic care', form: 'Tablet', strengths: ['50/12.5 mg', '100/25 mg'], pack: '10 / strip', price: 20, pom: true },
  { name: 'Hydrochlorothiazide', category: 'Chronic care', form: 'Tablet', strengths: ['12.5 mg', '25 mg'], pack: '10 / strip', price: 8, pom: true },
  { name: 'Atenolol', category: 'Chronic care', form: 'Tablet', strengths: ['25 mg', '50 mg', '100 mg'], pack: '10 / strip', price: 9, pom: true },
  { name: 'Bisoprolol', category: 'Chronic care', form: 'Tablet', strengths: ['2.5 mg', '5 mg', '10 mg'], pack: '10 / strip', price: 15, pom: true },
  { name: 'Simvastatin', category: 'Chronic care', form: 'Tablet', strengths: ['10 mg', '20 mg', '40 mg'], pack: '10 / strip', price: 18, pom: true },
  { name: 'Atorvastatin', category: 'Chronic care', form: 'Tablet', strengths: ['10 mg', '20 mg', '40 mg'], pack: '10 / strip', price: 22, pom: true },
  { name: 'Methyldopa', category: 'Chronic care', form: 'Tablet', strengths: ['250 mg', '500 mg'], pack: '10 / strip', price: 11, pom: true },
  { name: 'Enalapril', category: 'Chronic care', form: 'Tablet', strengths: ['5 mg', '10 mg', '20 mg'], pack: '10 / strip', price: 12, pom: true },
  { name: 'Pioglitazone', category: 'Chronic care', form: 'Tablet', strengths: ['15 mg', '30 mg'], pack: '10 / strip', price: 24, pom: true },
  { name: 'Valsartan', category: 'Chronic care', form: 'Tablet', strengths: ['80 mg', '160 mg'], pack: '10 / strip', price: 18, pom: true },
  { name: 'Nifedipine Retard', category: 'Chronic care', form: 'Tablet', strengths: ['10 mg', '20 mg'], pack: '10 / strip', price: 13, pom: true },
  { name: 'Carvedilol', category: 'Chronic care', form: 'Tablet', strengths: ['6.25 mg', '12.5 mg', '25 mg'], pack: '10 / strip', price: 17, pom: true },
  // OTC
  { name: 'Vitamin C', category: 'OTC', form: 'Tablet', strengths: ['100 mg', '250 mg', '500 mg'], pack: '10 / strip', price: 5 },
  { name: 'Multivitamin', category: 'OTC', form: 'Tablet', strengths: ['Adult', 'Senior'], pack: '30 / bottle', price: 15 },
  { name: 'Folic Acid', category: 'OTC', form: 'Tablet', strengths: ['5 mg'], pack: '10 / strip', price: 4 },
  { name: 'Ferrous Sulfate', category: 'OTC', form: 'Tablet', strengths: ['200 mg'], pack: '10 / strip', price: 6 },
  { name: 'Cetirizine', category: 'OTC', form: 'Tablet', strengths: ['10 mg'], pack: '10 / strip', price: 7 },
  { name: 'Loratadine', category: 'OTC', form: 'Tablet', strengths: ['10 mg'], pack: '10 / strip', price: 8 },
  { name: 'Chlorpheniramine', category: 'OTC', form: 'Tablet', strengths: ['4 mg'], pack: '10 / strip', price: 4 },
  { name: 'Omeprazole', category: 'OTC', form: 'Capsule', strengths: ['20 mg', '40 mg'], pack: '14 / box', price: 14 },
  { name: 'Esomeprazole', category: 'OTC', form: 'Tablet', strengths: ['20 mg', '40 mg'], pack: '14 / box', price: 18 },
  { name: 'Antacid Suspension', category: 'OTC', form: 'Suspension', strengths: ['100 mL', '200 mL'], pack: '1 bottle', price: 12 },
  { name: 'Loperamide', category: 'OTC', form: 'Capsule', strengths: ['2 mg'], pack: '10 / strip', price: 6 },
  { name: 'Dextromethorphan Syrup', category: 'OTC', form: 'Syrup', strengths: ['15 mg/5 mL'], pack: '100 mL bottle', price: 13 },
  { name: 'Multivitamin Syrup', category: 'OTC', form: 'Syrup', strengths: ['200 mL'], pack: '1 bottle', price: 16 },
  { name: 'Calcium + Vitamin D', category: 'OTC', form: 'Tablet', strengths: ['500 mg + 400 IU'], pack: '30 / bottle', price: 12 },
  { name: 'Iron + Folic Acid', category: 'OTC', form: 'Tablet', strengths: ['200 mg + 5 mg'], pack: '30 / bottle', price: 7 },
  { name: 'Zinc', category: 'OTC', form: 'Tablet', strengths: ['10 mg', '20 mg'], pack: '10 / strip', price: 5 },
  { name: 'Vitamin B Complex', category: 'OTC', form: 'Tablet', strengths: ['B1/B6/B12'], pack: '30 / bottle', price: 12 },
  { name: 'Vitamin B12', category: 'OTC', form: 'Tablet', strengths: ['1000 mcg'], pack: '10 / strip', price: 14 },
  { name: 'Omega 3', category: 'OTC', form: 'Capsule', strengths: ['1000 mg'], pack: '30 / bottle', price: 24 },
  { name: 'Magnesium', category: 'OTC', form: 'Tablet', strengths: ['250 mg'], pack: '10 / strip', price: 11 },
  { name: 'Paracetamol Cold & Flu', category: 'OTC', form: 'Tablet', strengths: ['500 mg + 30 mg + 4 mg'], pack: '10 / strip', price: 9 },
  { name: 'Salbutamol Inhaler', category: 'OTC', form: 'Inhaler', strengths: ['100 mcg/dose'], pack: '200 doses', price: 32, pom: true },
  // Consumables
  { name: 'Syringe', category: 'Consumables', form: 'Consumable', strengths: ['5 mL', '10 mL', '20 mL'], pack: '10 / pack', price: 8 },
  { name: 'Needle', category: 'Consumables', form: 'Consumable', strengths: ['21G', '23G', '25G'], pack: '100 / box', price: 22 },
  { name: 'Insulin Syringe', category: 'Consumables', form: 'Consumable', strengths: ['1 mL'], pack: '10 / pack', price: 12 },
  { name: 'Cotton Wool', category: 'Consumables', form: 'Consumable', strengths: ['100 g', '500 g'], pack: '1 roll', price: 10 },
  { name: 'Methylated Spirit', category: 'Consumables', form: 'Consumable', strengths: ['200 mL', '500 mL'], pack: '1 bottle', price: 14 },
  { name: 'Adhesive Plaster', category: 'Consumables', form: 'Consumable', strengths: ['20 strips'], pack: '20 / box', price: 8 },
  { name: 'Face Mask', category: 'Consumables', form: 'Consumable', strengths: ['50 pcs'], pack: '50 / box', price: 18 },
  { name: 'Examination Gloves', category: 'Consumables', form: 'Consumable', strengths: ['100 pcs'], pack: '100 / box', price: 25 },
  { name: 'Alcohol Swabs', category: 'Consumables', form: 'Consumable', strengths: ['100 pcs'], pack: '100 / box', price: 16 },
  { name: 'Gauze Roll', category: 'Consumables', form: 'Consumable', strengths: ['5 cm', '10 cm'], pack: '1 roll', price: 12 },
  { name: 'Bandage Roll', category: 'Consumables', form: 'Consumable', strengths: ['4 in', '6 in'], pack: '1 roll', price: 7 },
  { name: 'IV Giving Set', category: 'Consumables', form: 'Consumable', strengths: ['1 set'], pack: '1 / pack', price: 15 },
  { name: 'Blood Lancets', category: 'Consumables', form: 'Consumable', strengths: ['100 pcs'], pack: '100 / box', price: 14 },
  { name: 'Urine Collection Bag', category: 'Consumables', form: 'Consumable', strengths: ['1 bag'], pack: '1 / pack', price: 9 },
  { name: 'Tongue Depressor', category: 'Consumables', form: 'Consumable', strengths: ['100 pcs'], pack: '100 / box', price: 6 },
  { name: 'Specimen Container', category: 'Consumables', form: 'Consumable', strengths: ['100 mL'], pack: '1 / pack', price: 5 },
  { name: 'Surgical Tape', category: 'Consumables', form: 'Consumable', strengths: ['1 in', '2 in'], pack: '1 roll', price: 9 },
  { name: 'Hand Sanitizer', category: 'Consumables', form: 'Consumable', strengths: ['500 mL'], pack: '1 bottle', price: 22 },
  { name: 'Digital Thermometer', category: 'Consumables', form: 'Device', strengths: ['Standard'], pack: '1 unit', price: 45 },
]

const productRandom = rng(20261231)
let medicineId = 0
export const medicines: Medicine[] = []
for (const spec of catalogSpecs) {
  spec.strengths.forEach((strength, index) => {
    medicineId += 1
    const factor = 1 + index * 0.3 + (productRandom() - 0.5) * 0.08
    const price = Math.max(1, round2(spec.price * factor))
    const reorder = spec.category === 'Consumables' ? 30 : price > 30 ? 15 : 20 + (medicineId % 3) * 5
    medicines.push({
      id: medicineId,
      name: spec.name,
      strength,
      form: spec.form,
      pack: spec.pack,
      category: spec.category,
      pom: Boolean(spec.pom),
      price,
      stock: 0,
      reorder,
      expiry: '2028-12-31',
      batch: '',
      barcode: `603${String(1000000000 + medicineId * 7919 + 137).slice(-10)}`,
    })
  })
}

const suppliers = ['Ernest Chemists', 'Tobinco Pharma', 'Kinapharma', 'Entrance Pharma', 'M&G Pharmaceuticals', 'Danafco Pharmaceuticals', 'Pharmanova', 'Sunu Pharmaceuticals']
const expiryPool = ['2027-04-30', '2027-06-30', '2027-09-30', '2027-12-31', '2028-03-31', '2028-06-30', '2028-09-30', '2028-12-31', '2029-03-31', '2029-06-30']

export const sampleBatches: Batch[] = []
let batchId = 0
function addBatch(productId: number, expiration: string, quantity: number, costPrice: number, receivedAt: string, supplier: string, quarantined = false) {
  batchId += 1
  sampleBatches.push({
    id: batchId,
    productId,
    batchNumber: `RP-${2600 + batchId}`,
    expiration,
    quantity,
    costPrice,
    receivedAt,
    supplier,
    ...(quarantined ? { quarantined: true } : {}),
  })
}
const batchRandom = rng(99173)
for (const m of medicines) {
  const idx = m.id
  const cost = round2(m.price * (0.55 + batchRandom() * 0.14))
  const supplier = suppliers[idx % suppliers.length]
  const out = idx % 23 === 0
  const near = idx % 17 === 3
  const low = idx % 13 === 5
  let hasExpired = false
  if (idx % 11 === 4 || (out && idx % 29 !== 7)) {
    hasExpired = true
    addBatch(idx, addDays(TODAY, -Math.floor(20 + batchRandom() * 400)), 6 + Math.floor(batchRandom() * 30), round2(cost * 0.95), addDays(TODAY, -620 - Math.floor(batchRandom() * 160)), suppliers[(idx + 2) % suppliers.length])
  }
  if (idx % 29 === 7) {
    addBatch(idx, addDays(TODAY, 120 + Math.floor(batchRandom() * 320)), 8 + Math.floor(batchRandom() * 24), round2(cost * 1.02), addDays(TODAY, -40 - Math.floor(batchRandom() * 30)), suppliers[(idx + 1) % suppliers.length], true)
  }
  if (!out) {
    if (near) {
      addBatch(idx, addDays(TODAY, 10 + Math.floor(batchRandom() * 70)), 12 + Math.floor(batchRandom() * 44), cost, addDays(TODAY, -55 - Math.floor(batchRandom() * 80)), supplier)
      addBatch(idx, addDays(TODAY, 220 + Math.floor(batchRandom() * 220)), 30 + Math.floor(batchRandom() * 90), round2(cost * 1.03), addDays(TODAY, -20 - Math.floor(batchRandom() * 40)), suppliers[(idx + 3) % suppliers.length])
    } else {
      const count = 2 + (idx % 3)
      for (let k = 0; k < count; k++) {
        const expiration = expiryPool[(idx + k * 2 + Math.floor(batchRandom() * 2)) % expiryPool.length]
        const quantity = low && k === 0 ? 4 + Math.floor(batchRandom() * 9) : 24 + Math.floor(batchRandom() * 150)
        addBatch(idx, expiration, quantity, round2(cost * (0.96 + batchRandom() * 0.08)), addDays(TODAY, -30 - k * 110 - Math.floor(batchRandom() * 110)), suppliers[(idx + k) % suppliers.length])
      }
    }
  } else if (!hasExpired) {
    addBatch(idx, addDays(TODAY, -45), 0, cost, addDays(TODAY, -300), supplier)
  }
}
const batchesByProduct = new Map<number, Batch[]>()
for (const b of sampleBatches) {
  const list = batchesByProduct.get(b.productId) ?? []
  list.push(b)
  batchesByProduct.set(b.productId, list)
}
for (const m of medicines) {
  const all = (batchesByProduct.get(m.id) ?? []).slice().sort((a, b) => a.expiration.localeCompare(b.expiration))
  const live = all.filter(b => b.expiration >= TODAY && b.quantity > 0 && !b.quarantined)
  m.stock = live.reduce((sum, b) => sum + b.quantity, 0)
  m.expiry = live[0]?.expiration ?? all[0]?.expiration ?? '2028-12-31'
  m.batch = live[0]?.batchNumber ?? all[0]?.batchNumber ?? `RP-${2600 + m.id}`
}
const priceOf = new Map(medicines.map(m => [m.id, m.price]))
const orderTotal = (order: Order) => order.lines.reduce((sum, line) => sum + (priceOf.get(line.id) ?? 0) * line.qty, 0)

/* ---------------- Orders (full December 2026 trading, up to today) ---------------- */

const sellers = staff.filter(s => s.active && ['Owner', 'Pharmacy Manager', 'Pharmacist', 'MCA'].includes(s.role))
const takers = staff.filter(s => s.active && s.canTakePayment)
const orderRandom = rng(424242)
function makeLines(random: () => number) {
  const count = 1 + Math.floor(random() * 4)
  const used = new Set<number>()
  const lines: { id: number; qty: number }[] = []
  let guard = 0
  while (lines.length < count && guard < 12) {
    guard += 1
    const m = medicines[Math.floor(random() * medicines.length)]
    if (used.has(m.id)) continue
    used.add(m.id)
    lines.push({ id: m.id, qty: m.category === 'Consumables' ? 1 + Math.floor(random() * 3) : 1 + Math.floor(random() * 4) })
  }
  return lines
}
function weightedMethod(random: () => number): Method {
  const v = random()
  return v < 0.46 ? 'Cash' : v < 0.84 ? 'MoMo' : 'Card'
}

export const sampleOrders: Order[] = []
let orderNumber = 9000
for (let day = 1; day <= 31; day++) {
  const date = `2026-12-${pad(day)}`
  const isToday = date === TODAY
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
  const dayCount = isToday ? 24 : 18 + Math.floor(orderRandom() * 6) + (weekday === 0 || weekday === 6 ? 2 : 0)
  const times = Array.from({ length: dayCount }, () => {
    const minutes = 8 * 60 + Math.floor(orderRandom() * 12 * 60)
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
  }).sort()
  times.forEach((time, i) => {
    orderNumber += 1
    let status: Status = 'Paid'
    if (isToday) {
      if (i === 4) status = 'Voided'
      else if (i === 9) status = 'Refunded'
      else if (i === 13) status = 'Returned'
      else if (i === 16) status = 'Cancelled'
      else if (i === 19 || i === 21) status = 'Awaiting'
    } else {
      const v = orderRandom()
      if (v < 0.012) status = 'Voided'
      else if (v < 0.022) status = 'Refunded'
      else if (v < 0.028) status = 'Returned'
      else if (v < 0.038) status = 'Cancelled'
    }
    const sender = pick(sellers, orderRandom)
    const lines = makeLines(orderRandom)
    const method = status === 'Paid' || status === 'Refunded' ? weightedMethod(orderRandom) : undefined
    const extra: Partial<Order> = {}
    if (status === 'Paid') extra.paidBy = pick(takers, orderRandom).id
    if (status === 'Awaiting' && i === 21) extra.lock = 'theo'
    if (status === 'Voided') extra.note = 'Duplicate entry corrected at counter'
    if (status === 'Refunded') {
      extra.note = 'Customer returned unopened pack'
      extra.refund = { by: pick(takers, orderRandom).id, date, time }
    }
    if (status === 'Returned') extra.note = 'Returned to dispensing queue'
    if (status === 'Cancelled') extra.note = 'Customer did not proceed'
    sampleOrders.push({ number: orderNumber, date, time, sender: sender.id, status, lines, ...(method ? { method } : {}), ...extra, baseline: true })
  })
}

/* ---------------- Shifts (December reconciliation + open shifts today) ---------------- */

const dayCash = new Map<string, number>()
for (const o of sampleOrders) {
  if (o.status !== 'Paid' || o.method !== 'Cash') continue
  dayCash.set(o.date, round2((dayCash.get(o.date) ?? 0) + orderTotal(o)))
}

export const sampleShifts: Shift[] = []
let shiftId = 0
const cashiers = staff.filter(s => s.active && s.role === 'Cashier')
const floorStaff = staff.filter(s => s.active && ['MCA', 'Pharmacist', 'Pharmacy Manager'].includes(s.role))
for (let day = 1; day <= 30; day++) {
  const date = `2026-12-${pad(day)}`
  const cash = dayCash.get(date) ?? 0
  const opening = 150 + (day % 3) * 50
  const variance = day % 7 === 0 ? (day % 2 ? -2.5 : 1.5) : 0
  shiftId += 1
  sampleShifts.push({ id: shiftId, user: cashiers[(day - 1) % cashiers.length].id, date, opened: '08:00', closed: '14:00', opening, counted: round2(opening + cash + variance) })
  shiftId += 1
  sampleShifts.push({ id: shiftId, user: floorStaff[(day - 1) % floorStaff.length].id, date, opened: '14:00', closed: '20:00', opening: 0, counted: round2(cash) })
}
for (const [id, opened, opening] of [
  ['adrian', '07:30', 200],
  ['selene', '08:00', 200],
  ['idris', '08:00', 0],
  ['nadia', '08:00', 0],
  ['theo', '08:00', 150],
  ['yaa', '12:00', 0],
] as [StaffId, string, number][]) {
  shiftId += 1
  sampleShifts.push({ id: shiftId, user: id, date: TODAY, opened, opening })
}
const priorOpening = sampleShifts.filter(s => s.date === PRIOR_DAY).reduce((sum, s) => sum + (s.opening ?? 0), 0)
export const sampleClosings: Record<string, Closing> = {
  [PRIOR_DAY]: { counted: round2(priorOpening + (dayCash.get(PRIOR_DAY) ?? 0)), expected: round2(priorOpening + (dayCash.get(PRIOR_DAY) ?? 0)), note: '', by: 'selene', time: '20:15' },
}

/* ---------------- 24 months of history ---------------- */

const rev2025 = [28400, 27150, 31200, 29850, 32600, 34150, 35800, 34900, 37250, 38900, 40200, 42150]
const orders2025 = [338, 322, 368, 355, 386, 402, 420, 412, 438, 456, 470, 492]
const exp2025 = [9100, 8950, 9300, 9050, 9250, 9400, 9500, 9450, 9650, 9800, 9950, 10200]
const rev2026 = [38420, 36150, 41890, 40320, 44710, 46980, 49210, 47550, 51340, 53890, 56120]
const orders2026 = [412, 389, 448, 431, 479, 502, 528, 511, 549, 576, 598]
const exp2026 = [9850, 9600, 10200, 9920, 10450, 10800, 10950, 10720, 11100, 11240, 11080]
const DEC_EXPENSES = 11115
const costRatio = (i: number) => 0.615 + (i % 5) * 0.0035

const history: (MonthBreakdown & { cogs: number; expenses: number; lastYear: number })[] = []
for (let m = 0; m < 12; m++) {
  const revenue = rev2025[m]
  history.push({
    month: `2025-${pad(m + 1)}`,
    revenue,
    orders: orders2025[m],
    cogs: round2(revenue * costRatio(m)),
    expenses: exp2025[m],
    lastYear: round2(revenue * (0.86 + (m % 3) * 0.02)),
    categories: [],
    products: [],
    methods: [],
    weekdays: [],
  })
}
for (let m = 0; m < 11; m++) {
  const revenue = rev2026[m]
  history.push({
    month: `2026-${pad(m + 1)}`,
    revenue,
    orders: orders2026[m],
    cogs: round2(revenue * costRatio(m + 12)),
    expenses: exp2026[m],
    lastYear: rev2025[m],
    categories: [],
    products: [],
    methods: [],
    weekdays: [],
  })
}

/* Monthly category, product, weekday and payment splits for historical months. */
const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const weekdayWeights = [0.14, 0.14, 0.15, 0.15, 0.16, 0.15, 0.11]
const methodWeights: [Method, number][] = [['Cash', 0.46], ['MoMo', 0.38], ['Card', 0.16]]
const categoryWeights: [Category, number][] = [['Analgesics', 0.22], ['Antibiotics', 0.18], ['Antimalarials', 0.15], ['Chronic care', 0.17], ['Pediatrics', 0.09], ['OTC', 0.13], ['Consumables', 0.06]]
function splitTotal(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0)
  const values = weights.map(w => round2(total * (w / sum)))
  const diff = round2(total - values.reduce((a, b) => a + b, 0))
  values[values.length - 1] = round2(values[values.length - 1] + diff)
  return values
}
const breakdowns: Record<string, MonthBreakdown> = {}
history.forEach((point, index) => {
  const random = rng(7000 + index * 37)
  const noise = (list: number[]) => list.map(w => w * (0.86 + random() * 0.28))
  const categoryAmounts = splitTotal(point.revenue, noise(categoryWeights.map(([, w]) => w)))
  const methodAmounts = splitTotal(point.revenue, noise(methodWeights.map(([, w]) => w)))
  const weekdayAmounts = splitTotal(point.revenue, noise(weekdayWeights))
  const productShares = [0.095, 0.072, 0.056, 0.045, 0.036]
  const used = new Set<number>()
  const products: { label: string; value: number }[] = []
  for (const share of productShares) {
    let m = medicines[Math.floor(random() * medicines.length)]
    let guard = 0
    while (used.has(m.id) && guard < 20) { m = medicines[Math.floor(random() * medicines.length)]; guard += 1 }
    used.add(m.id)
    products.push({ label: `${m.name} ${m.strength}`, value: round2(point.revenue * share * (0.85 + random() * 0.3)) })
  }
  products.sort((a, b) => b.value - a.value)
  breakdowns[point.month] = {
    month: point.month,
    revenue: point.revenue,
    orders: point.orders,
    categories: categoryWeights.map(([label], i) => ({ label, value: categoryAmounts[i] })),
    products,
    methods: methodWeights.map(([label], i) => ({ label: label as string, value: methodAmounts[i] })),
    weekdays: weekdayLabels.map((label, i) => ({ label, value: weekdayAmounts[i] })),
  }
  point.categories = breakdowns[point.month].categories
  point.products = breakdowns[point.month].products
  point.methods = breakdowns[point.month].methods
  point.weekdays = breakdowns[point.month].weekdays
})
export const monthlyBreakdowns: Record<string, MonthBreakdown> = breakdowns

/* ---------------- Expenses (24 months, summed to each month's ledger total) ---------------- */

export const sampleExpenses: Expense[] = []
let expenseId = 0
const expenseWeights: [ExpenseCategory, number][] = [['Rent', 0.31], ['Salaries', 0.57], ['Utilities', 0.07], ['Supplies', 0.02], ['Transport', 0.02], ['Maintenance', 0.01]]
const expenseDays: Record<ExpenseCategory, string> = { Rent: '01', Salaries: '24', Utilities: '18', Supplies: '15', Transport: '22', Maintenance: '10', Other: '20' }
const expenseNotes: Record<ExpenseCategory, (label: string) => string> = {
  Rent: label => `${label} shop lease — East Legon`,
  Salaries: label => `${label} staff salaries`,
  Utilities: label => `${label} ECG prepaid electricity & cold-chain fridge`,
  Supplies: label => `${label} thermal receipt rolls & dispensing bags`,
  Transport: label => `${label} supplier dispatch rider fees`,
  Maintenance: label => `${label} fridge & equipment servicing`,
  Other: label => `${label} sundry counter costs`,
}
const expenseMonths = [...history.map(h => ({ month: h.month, total: h.expenses })), { month: '2026-12', total: DEC_EXPENSES }]
expenseMonths.forEach(({ month, total }, monthIndex) => {
  const [year, monthNumber] = month.split('-').map(Number)
  const label = monthName(year, monthNumber)
  const random = rng(5100 + monthIndex * 23)
  const amounts = splitTotal(total, expenseWeights.map(([, w]) => w))
  expenseWeights.forEach(([category], i) => {
    expenseId += 1
    sampleExpenses.push({
      id: expenseId,
      category,
      amount: amounts[i],
      spentOn: `${month}-${expenseDays[category]}`,
      description: expenseNotes[category](label),
      recordedBy: (i % 2 === 0 ? 'adrian' : ['selene', 'grace'][Math.floor(random() * 2)]) as StaffId,
    })
  })
})
sampleExpenses.sort((a, b) => b.spentOn.localeCompare(a.spentOn) || a.id - b.id)

/* ---------------- Supplier invoices (last 24 months) ---------------- */

export const sampleInvoices: SupplierInvoice[] = []
let invoiceId = 0
let invoiceSeq = 0
const invoiceRandom = rng(8080)
for (let m = 0; m < 24; m++) {
  const date = new Date(Date.UTC(2025, m, 1))
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  for (let k = 0; k < 2; k++) {
    invoiceId += 1
    invoiceSeq += 1
    const day = k === 0 ? 8 + Math.floor(invoiceRandom() * 6) : 18 + Math.floor(invoiceRandom() * 8)
    const recent = m === 23
    const status: SupplierInvoice['status'] = recent && k === 1 ? 'Pending' : recent && k === 0 ? 'Received' : m === 22 && k === 1 ? 'Partial' : 'Received'
    sampleInvoices.push({
      id: invoiceId,
      invoiceNumber: `INV-${year}-${pad(invoiceSeq, 4)}`,
      supplier: suppliers[(m + k * 3) % suppliers.length],
      date: `${year}-${pad(month)}-${pad(day)}`,
      total: round2(1150 + invoiceRandom() * 4200),
      itemsCount: 4 + Math.floor(invoiceRandom() * 15),
      status,
      ...(status === 'Partial' ? { note: '2 cartons backordered by supplier' } : status === 'Pending' ? { note: 'Awaiting delivery confirmation' } : {}),
    })
  }
}
sampleInvoices.reverse()

/* ---------------- Final 24-month history (live December computed from orders) ---------------- */

const decemberPaid = sampleOrders.filter(o => o.date.startsWith('2026-12') && o.status === 'Paid')
const avgCost = new Map<number, number>()
for (const m of medicines) {
  const list = sampleBatches.filter(b => b.productId === m.id && b.costPrice > 0)
  avgCost.set(m.id, list.length ? list.reduce((s, b) => s + b.costPrice, 0) / list.length : m.price * 0.62)
}
const decemberCogs = round2(decemberPaid.reduce((sum, o) => sum + o.lines.reduce((lineSum, line) => lineSum + (avgCost.get(line.id) ?? 0) * line.qty, 0), 0))
const decemberRevenue = round2(decemberPaid.reduce((sum, o) => sum + orderTotal(o), 0))
const decemberPoint = {
  month: '2026-12',
  revenue: decemberRevenue,
  orders: decemberPaid.length,
  cogs: decemberCogs,
  expenses: DEC_EXPENSES,
  lastYear: rev2025[11],
}
export const priorMonthlyHistory = history.map(({ month, revenue, orders, cogs, expenses, lastYear }) => ({ month, revenue, orders, cogs, expenses, lastYear }))
export const monthlyHistory = [...priorMonthlyHistory, decemberPoint]
