import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { TODAY, defaultStaffId, staff as seedStaff, setStaffRoster, staffName, categories, medicines, medicineById, totalOf, getTotals, sampleOrders, sampleShifts, sampleClosings, sampleBatches, sampleInvoices, sampleExpenses, defaultSettings } from './data'
import { methods, statuses, countOf, type AppSettings, type Batch, type Expense, type Order, type Line, type Medicine, type Method, type Status, type StaffId, type StaffMember, type Closing, type Shift, type SupplierInvoice } from './domain'
import { canTakePayment } from './permissions'
import { StaffView } from './StaffView'
import { SettingsView } from './SettingsView'
import { AnimatedValue, Dropdown, RefreshSkeleton, WorkspaceDrawer, useScrollLock } from './workspace-ui'
import { DateField } from './DateField'
import AuthScreen, { type AuthView } from './AuthScreen'
import { InventoryView } from './InventoryView'
import { ReportsView } from './ReportsView'
import { demoAuth, demoCredentials, staffEmail, type DemoSession } from './mock/auth'
import { clearSession, demoHref, landingHref, readSession, saveSession } from '../lib/session'

const icons = {
  pos: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4M9 9h6m-3-3v6"/></>,
  cashier: <><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3m5 0h2"/></>,
  orders: <><path d="M6 3l3 2 3-2 3 2 3-2v18l-3-2-3 2-3-2-3 2zM9 9h6m-6 4h6"/></>,
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/></>,
  inventory: <><path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5M12 13v8M7.5 5.5l9 5"/></>,
  reports: <path d="M4 4v16h16M8 16v-4m5 4V8m5 8V5"/>,
  staff: <><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-16a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5v2"/></>,
  settings: <><path d="M10 3h4l.5 2.5 2 .9 2.2-1.3L21 9l-1.8 1.7v2.6L21 15l-2.3 3.9-2.2-1.3-2 .9L14 21h-4l-.5-2.5-2-.9-2.2 1.3L3 15l1.8-1.7v-2.6L3 9l2.3-3.9 2.2 1.3 2-.9L10 3Z"/><circle cx="12" cy="12" r="3"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></>,
  moon: <path d="M20.5 15A8.8 8.8 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  left: <path d="m14 6-6 6 6 6"/>,
  right: <path d="m10 6 6 6-6 6"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  pill: <><path d="M5 19a5 5 0 0 1 0-7l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7 0Zm3-10 7 7"/></>,
  alert: <><path d="m10 4-8 14a1.4 1.4 0 0 0 1.2 2h17.6a1.4 1.4 0 0 0 1.2-2L14 4a2.3 2.3 0 0 0-4 0Zm2 5v4m0 3v.1"/></>,
  scan: <path d="M8 4H5a1 1 0 0 0-1 1v3m12-4h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3m8 0h3a1 1 0 0 0 1-1v-3M8 8v8m4-8v8m4-8v8"/>,
  filter: <path d="M4 7h16M7 12h10m-7 5h4"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  minus: <path d="M5 12h14"/>,
  cart: <><path d="M2 3h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
  bag: <><rect x="5" y="7" width="14" height="14" rx="2"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
  keyboard: <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 13h.1m4 0h.1m4 0h.1m4 0h.1M9 16h6"/></>,
  demo: <><path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8m-5 3h.1"/></>,
  x: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4m-4 4v2"/></>,
  print: <><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1"/></>,
  sidebar: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m4-11 3 3-3 3"/></>,
  pause: <><path d="M9 5v14m6-14v14"/></>,
  resume: <path d="m9 5 11 7-11 7V5Z"/>,
  held: <><rect x="6" y="7" width="14" height="13" rx="2"/><path d="M16 4H6a3 3 0 0 0-3 3v9m8-5v5m4-5v5"/></>,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13m-8 4v5m4-5v5"/>,
  cash: <><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.1m11.9 0h.1"/></>,
  phone: <><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 17.5h4"/></>,
  reply: <path d="m9 6-6 6 6 6m-6-6h12a5 5 0 0 1 5 5v2"/>,
  trendUp: <path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>,
  trendDown: <path d="m3 7 6 6 4-4 7 8m-5 0h5v-5"/>,
  refresh: <><path d="M20 5v5h-5M4 19v-5h5"/><path d="M5.4 9a7.5 7.5 0 0 1 12.7-3L20 10M4 14l1.9 4A7.5 7.5 0 0 0 18.6 15"/></>,
}
type IconName = keyof typeof icons
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{icons[name]}</svg>
}
const nav = [['POS', 'pos'], ['Cashier', 'cashier'], ['Orders', 'orders'], ['Inventory', 'inventory'], ['Reports', 'reports'], ['Staff', 'staff'], ['Settings', 'settings']] as const
type View = typeof nav[number][0]
type DialogKind = 'demo' | 'notifications' | 'shortcuts' | 'shift' | 'payment' | 'send' | 'clear' | 'return' | 'details' | 'void' | 'refund' | 'cancel' | 'close' | 'reopen' | 'summary' | 'receipt' | 'held' | 'discardHold'
type HeldCart = { id: number; user: StaffId; lines: Line[]; time: string }
type Notice = { id: number; user: StaffId; message: string; time: string }
const panel = 'rounded-2xl border border-line bg-panel'
const button = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55'
const primary = `${button} bg-primary text-accent-ink hover:bg-primary/90`
const outline = `${button} border border-line bg-panel text-ink hover:bg-soft`
const iconButton = 'inline-grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-tint hover:text-accent disabled:cursor-not-allowed disabled:opacity-45'
const field = 'min-h-11 min-w-0 rounded-xl border border-line bg-soft px-3 text-sm text-ink placeholder:text-muted transition-colors duration-150 ease-out hover:bg-raise/60 focus:border-accent'
const filterField = 'h-10 min-w-0 rounded-xl border border-transparent bg-soft px-3 text-sm text-ink placeholder:text-muted transition-colors duration-150 ease-out hover:bg-raise focus:border-accent'
const stepper = 'inline-grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors duration-150 ease-out hover:bg-tint hover:text-accent disabled:cursor-not-allowed disabled:opacity-40'
const money = (value: number) => `${value < 0 ? '−' : ''}GH₵ ${Math.abs(value).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const initial = (name: string) => name.split(' ').map(word => word[0]).join('')
const timeNow = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Accra' })
const displayDate = (date: string, short = false) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(!short ? { weekday: 'long' } : {}), timeZone: 'UTC' }).format(new Date(date))
const previousDate = (date: string) => new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10)
const asCount = (value: number) => Math.round(value).toLocaleString('en-GH')
const expiryDate = (date: string) => new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date))
const expired = (medicine: Medicine) => medicine.expiry < TODAY
const soon = (medicine: Medicine, days = 90) => !expired(medicine) && (Date.parse(medicine.expiry) - Date.parse(TODAY)) / 86400000 <= days
const amountValue = (value: string) => /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value.trim()) ? Number(value) : NaN
const diffOf = (a: number, b: number) => (Math.round(a * 100) - Math.round(b * 100)) / 100
const paymentIcons: Record<Method, IconName> = { Cash: 'cash', MoMo: 'phone', Card: 'cashier' }
const tenderValid = (method: Method, reference: string) => method === 'Cash' || (method === 'MoMo' ? /^\d{3}$/.test(reference.trim()) : /^[A-Za-z0-9-]{4,16}$/.test(reference.trim()))
const paymentReady = (method: Method, amount: string, total: number, reference: string) => tenderValid(method, reference) && (method !== 'Cash' || (Number.isFinite(amountValue(amount)) && diffOf(amountValue(amount), total) >= 0))
const receiptId = (order: Order) => `RP-${order.date.replace(/-/g, '')}-${String(order.number).padStart(4, '0')}`
const tenderText = (order: Order) => order.method === 'MoMo' ? `MoMo ID ending ${order.reference ?? '—'}` : order.method === 'Card' ? `Card ref ${order.reference ?? '—'}` : ''
const badgeColors = {
  blue: 'bg-tint text-accent', neutral: 'bg-soft text-muted',
  good: 'bg-positive-soft text-positive', warning: 'bg-caution-soft text-caution', bad: 'bg-negative-soft text-negative',
  violet: 'bg-violet-soft text-violet',
}
const statusTone: Record<Status, keyof typeof badgeColors> = { Paid: 'good', Awaiting: 'warning', Refunded: 'bad', Returned: 'violet', Voided: 'bad', Cancelled: 'neutral' }
function Badge({ children, tone = 'blue', dot = ['good', 'warning', 'bad', 'violet'].includes(tone) }: { children: ReactNode; tone?: keyof typeof badgeColors; dot?: boolean }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap ${badgeColors[tone]}`}>{dot && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current"/>}{children}</span>
}
function Empty({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return <div className="grid justify-items-center gap-1.5 px-5 py-10 text-center"><span className="mb-1 grid size-9 place-items-center rounded-full bg-soft text-muted"><Icon name={icon} size={17}/></span><h3 className="font-display text-sm font-medium text-ink">{title}</h3><p className="max-w-xs text-xs leading-5 text-muted">{children}</p></div>
}
function Modal({ title, children, busy, onClose }: { title: string; children: ReactNode; busy: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useScrollLock(true)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); if (!busy) onClose() }} className="fixed inset-x-[max(12px,env(safe-area-inset-right),env(safe-area-inset-left))] top-[max(12px,env(safe-area-inset-top))] bottom-[max(12px,env(safe-area-inset-bottom))] m-auto max-h-[min(86dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-24px))] w-auto max-w-md animate-arrive overflow-auto overscroll-contain rounded-2xl border border-line bg-panel p-0 text-ink">
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-panel px-5 py-3.5 print:hidden"><h2 id="dialog-title" className="font-display text-[17px] leading-tight font-semibold tracking-[-0.02em]">{title}</h2><button className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink disabled:opacity-45" aria-label="Close dialog" disabled={busy} onClick={onClose}><Icon name="x" size={17}/></button></div>
    <div className="px-5 py-4">{children}</div>
  </dialog>
}
function DemoControls({ user, switchUser, members, dedicated, setDedicated, shiftsOn, setShiftsOn, grants, setGrants }: {
  user: StaffId; switchUser: (id: StaffId) => void; members: StaffMember[]; dedicated: boolean; setDedicated: (value: boolean) => void; shiftsOn: boolean; setShiftsOn: (value: boolean) => void; grants: { MCA: boolean; Pharmacist: boolean }; setGrants: (value: { MCA: boolean; Pharmacist: boolean }) => void
}) {
  const options = [
    { label: 'Dedicated cashier', description: 'Send unpaid sales to the cashier queue.', checked: dedicated, change: setDedicated },
    { label: 'Require shifts', description: 'Require an open shift for new sales and payments.', checked: shiftsOn, change: setShiftsOn },
    { label: 'Grant MCA payments', description: 'Allow MCAs to take payment on the POS.', checked: grants.MCA, change: (checked: boolean) => setGrants({ ...grants, MCA: checked }) },
    { label: 'Grant pharmacist payments', description: 'Allow pharmacists to take payment on the POS.', checked: grants.Pharmacist, change: (checked: boolean) => setGrants({ ...grants, Pharmacist: checked }) },
  ]
  return <div className="space-y-4"><p className="text-[13px] text-muted">This is a local demo. Changes reset on refresh.</p><div className="space-y-2"><p className="font-medium">Active staff member</p><Dropdown label="Active staff member" value={user} options={members.map(member => ({ value: member.id, label: `${member.name} · ${member.role}` }))} onChange={switchUser}/></div>{options.map(option => <label key={option.label} className="flex min-h-11 cursor-pointer items-center justify-between gap-4 border-t border-line py-3 text-sm"><span><span className="block font-medium">{option.label}</span><span className="block text-muted">{option.description}</span></span><input className="size-5 shrink-0 accent-accent" type="checkbox" role="switch" checked={option.checked} onChange={e => option.change(e.target.checked)}/></label>)}</div>
}
function PaymentFields({ method, setMethod, amount, setAmount, reference, setReference, total, disabled = false, enabled = methods }: { method: Method; setMethod: (value: Method) => void; amount: string; setAmount: (value: string) => void; reference: string; setReference: (value: string) => void; total: number; disabled?: boolean; enabled?: readonly Method[] }) {
  const received = amountValue(amount)
  const valid = Number.isFinite(received)
  const malformed = amount.trim() !== '' && !valid
  const difference = diffOf(valid ? received : 0, total)
  const quickCash = [5, 10, 20, 50, 100, 200].filter(value => value > total).slice(0, 2)
  return <fieldset disabled={disabled} className="min-w-0 space-y-2.5">
    <legend className="mb-1.5 text-sm font-medium">Payment method</legend>
    <div className="grid grid-cols-3 gap-1.5">
      {enabled.map(type => <label key={type} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-raise'} ${method === type ? 'border-accent bg-tint text-accent' : 'border-transparent bg-soft text-muted'}`}>
        <input type="radio" name="payment-method" className="sr-only" checked={method === type} onChange={() => { if (method !== type) { setMethod(type); setReference('') } }}/><Icon name={paymentIcons[type]} size={16}/>{type}
      </label>)}
    </div>
    {method === 'Cash' ? <div className="space-y-2">
      <label className="grid gap-1.5 text-sm font-medium">Cash received
        <span className="relative"><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">GH₵</span><input aria-label="Cash received (Ghana cedis)" aria-invalid={malformed} aria-describedby={malformed ? 'cash-entry-error' : undefined} className={`${field} w-full pr-3 pl-12 font-medium tabular-nums ${malformed ? 'border-negative' : ''}`} inputMode="decimal" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} required/></span>
      </label>
      {malformed && <p id="cash-entry-error" className="text-sm text-negative">Enter a cash amount with up to two decimal places.</p>}
      <div className="flex flex-wrap gap-2">
        {[{ value: total, label: 'Exact' }, ...quickCash.map(value => ({ value, label: `GH₵ ${value}` }))].map(option => <button key={option.label} type="button" aria-pressed={valid && diffOf(received, option.value) === 0} onClick={() => setAmount(option.value.toFixed(2))} className={`${outline} !min-h-9 !border-transparent !bg-soft !px-2.5 text-xs hover:!bg-raise aria-pressed:!border-accent/40 aria-pressed:bg-tint aria-pressed:text-accent`}>{option.label}</button>)}
      </div>
      <output aria-live="polite" className={`flex min-h-14 items-center justify-between gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 transition-colors duration-150 ease-out ${valid ? difference < 0 ? 'bg-caution-soft text-caution' : 'bg-positive-soft text-positive' : 'bg-soft text-ink'}`}>
        <span className="text-[13px] font-medium">{valid && difference < 0 ? 'Balance due' : 'Change to give'}</span>
        <strong key={difference} className="animate-tick font-display text-[22px] leading-none font-semibold whitespace-nowrap tabular-nums">{malformed || !valid ? '—' : money(Math.abs(difference))}</strong>
      </output>
    </div> : <div className="animate-arrive space-y-2.5 rounded-xl bg-soft p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 font-medium"><span>{method === 'MoMo' ? 'Mobile money amount' : 'Card amount'}</span><strong className="font-display text-lg font-semibold whitespace-nowrap tabular-nums">{money(total)}</strong></div>
      <label className="grid gap-1.5 text-sm font-medium">{method === 'MoMo' ? 'MoMo transaction ID · last 3 digits' : 'Card last 4 digits or reference'}
        <input aria-label={method === 'MoMo' ? 'Last 3 digits of MoMo transaction ID' : 'Card last 4 digits or reference number'} className={`${field} w-full bg-panel font-medium tracking-[0.18em] tabular-nums placeholder:tracking-normal`} inputMode={method === 'MoMo' ? 'numeric' : 'text'} autoComplete="off" maxLength={method === 'MoMo' ? 3 : 16} placeholder={method === 'MoMo' ? '123' : '1234'} value={reference} onChange={e => setReference(method === 'MoMo' ? e.target.value.replace(/\D/g, '').slice(0, 3) : e.target.value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 16))} required/>
      </label>
      <p className="text-xs leading-5 text-muted">{method === 'MoMo' ? 'Find the last 3 digits of the transaction ID in the customer’s mobile money SMS. Used for audit tracking.' : 'Enter the digits printed on the card receipt, or the terminal reference number. Used for audit tracking.'} No cash change is due.</p>
    </div>}
  </fieldset>
}
function Lines({ lines }: { lines: Line[] }) {
  return <ul className="divide-y divide-faintline">{lines.map(line => {
    const m = medicineById(line.id)
    return <li key={line.id} className="flex items-start justify-between gap-3 py-2.5 text-sm"><span className="min-w-0"><strong className="block font-medium break-words text-ink">{m.name}</strong><span className="mt-0.5 block text-xs text-muted tabular-nums">{m.strength} × {line.qty}</span></span><strong className="shrink-0 font-medium tabular-nums">{money(m.price * line.qty)}</strong></li>
  })}</ul>
}
export default function App({ demo = false }: { demo?: boolean }) {
  const [view, setView] = useState<View>(() => {
    const param = new URLSearchParams(window.location.search).get('view')
    const match = nav.find(([label]) => label.toLowerCase() === param?.toLowerCase())
    if (match) return match[0]
    const initialMember = seedStaff.find(m => m.id === defaultStaffId)
    if (initialMember?.role === 'Cashier') return 'Cashier'
    if (initialMember?.role === 'Pharmacy Manager' || initialMember?.role === 'Owner') return 'Orders'
    return 'POS'
  })
  const [authView, setAuthView] = useState<AuthView | null>(() => {
    if (demo || readSession()) return null
    return new URLSearchParams(window.location.search).get('mode') === 'signup' ? 'signup' : 'login'
  })
  const [session, setSession] = useState<DemoSession | null>(() => (demo ? null : readSession()))
  const [wideScreen, setWideScreen] = useState(() => window.matchMedia('(min-width: 1280px)').matches)
  const [mobileNav, setMobileNav] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  const [navOpen, setNavOpen] = useState(false)
  const [sidebarPreference, setSidebarPreference] = useState<boolean | null>(null)
  const expanded = sidebarPreference ?? wideScreen
  const labels = expanded || navOpen
  const [user, setUser] = useState<StaffId>(defaultStaffId)
  const [staffList, setStaffList] = useState<StaffMember[]>(seedStaff)
  setStaffRoster(staffList)
  const person = staffList.find(member => member.id === user) ?? staffList[0]
  const profileName = session?.staffId === user ? session.name : person.name
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const rolePerms = settings.rolePermissions[person.role]
  const rights = { sell: rolePerms.pos, payment: rolePerms.takePayment, manageDay: rolePerms.manageDay, void: rolePerms.voidOrder, refund: rolePerms.refundOrder }
  const dedicated = settings.dedicatedCashier
  const setDedicated = (value: boolean) => setSettings(s => ({ ...s, dedicatedCashier: value }))
  const shiftsOn = settings.shiftsEnabled
  const setShiftsOn = (value: boolean) => setSettings(s => ({ ...s, shiftsEnabled: value }))
  const [grants, setGrants] = useState({ MCA: false, Pharmacist: false })
  const pays = canTakePayment(person.role, dedicated, grants)
  const enabledMethods = methods.filter(m => settings.paymentMethods[m])
  const firstMethod = enabledMethods[0] ?? 'Cash'
  function saveSettings(next: AppSettings) {
    setSettings(next)
    if (next.appearance === 'system') setDark(window.matchMedia('(prefers-color-scheme: dark)').matches)
    else setDark(next.appearance === 'dark')
  }
  const [dark, setDark] = useState(() => {
    try {
      const saved = window.localStorage.getItem('raypos:theme')
      if (saved === '"dark"') return true
      if (saved === '"light"') return false
    } catch { /* ignore */ }
    return false
  })
  const [orders, setOrders] = useState<Order[]>(sampleOrders)
  const [shifts, setShifts] = useState<Shift[]>(sampleShifts)
  const [closings, setClosings] = useState<Record<string, Closing>>(sampleClosings)
  const [invProducts, setInvProducts] = useState<Medicine[]>(medicines)
  const [invBatches, setInvBatches] = useState<Batch[]>(sampleBatches)
  const [invInvoices, setInvInvoices] = useState<SupplierInvoice[]>(sampleInvoices)
  const [invExpenses, setInvExpenses] = useState<Expense[]>(sampleExpenses)
  const [carts, setCarts] = useState<Partial<Record<StaffId, Line[]>>>({})
  const [heldCarts, setHeldCarts] = useState<HeldCart[]>([])
  const [notices, setNotices] = useState<Notice[]>([])
  const [discardId, setDiscardId] = useState<number | null>(null)
  const holdSequence = useRef(0)
  const myHolds = heldCarts.filter(hold => hold.user === user)
  const cart = carts[user] ?? []
  const setCart = (lines: Line[]) => setCarts(current => ({ ...current, [user]: lines }))
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [alertsOnly, setAlertsOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<number | null>(null)
  const [date, setDate] = useState(TODAY)
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [staffFilter, setStaffFilter] = useState('All staff')
  const [orderSearch, setOrderSearch] = useState('')
  const [dialog, setDialog] = useState<DialogKind | null>(null)
  const detailsButton = useRef<HTMLButtonElement | null>(null)
  const [refundReview, setRefundReview] = useState(false)
  const [method, setMethod] = useState<Method>('Cash')
  const [amount, setAmount] = useState('')
  const [reference, setReference] = useState('')
  const [password, setPassword] = useState('')
  const [rejected, setRejected] = useState<{ id: number; key: number } | null>(null)
  const [note, setNote] = useState('')
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const processing = useRef(false)
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState<{ key: number; title: string; detail?: string; error: boolean; action?: { label: string; run: () => void }; duration: number }>()
  const [orderMetric, setOrderMetric] = useState<'all' | 'net' | 'items' | 'voided' | 'refunded'>('all')
  const searchRef = useRef<HTMLInputElement>(null)
  const orderSearchRef = useRef<HTMLInputElement>(null)
  const checkoutHeading = useRef<HTMLHeadingElement>(null)
  const cartPanel = useRef<HTMLElement>(null)
  const cashierPanel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (settings.appearance !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setDark(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [settings.appearance])
  const [refreshing, setRefreshing] = useState(false)
  const refreshTimer = useRef<number | null>(null)

  const todayClosed = Boolean(closings[TODAY])
  const dayClosed = Boolean(closings[date])
  const shift = shifts.find(s => s.user === user && !s.closed)
  const overnight = Boolean(shift && shift.date < TODAY)
  const activeShifts = shifts.filter(s => !s.closed && s.date <= date)
  const dayOrders = orders.filter(o => o.date === date)
  const dayWaiting = dayOrders.filter(o => o.status === 'Awaiting')
  const waiting = orders.filter(o => o.date === TODAY && o.status === 'Awaiting')
  const totals = getTotals(dayOrders)
  const priorDate = previousDate(date)
  const priorOrders = orders.filter(order => order.date === priorDate)
  const priorTotals = getTotals(priorOrders)
  const hasPrior = priorOrders.length > 0 || Boolean(closings[priorDate])
  const expected = shifts.filter(s => s.date === date).reduce((sum, s) => sum + (s.opening ?? 0), 0) + totals.byMethod[0].total
  const shiftOpeningTotal = shift ? shifts.filter(s => s.date === shift.date).reduce((sum, s) => sum + (s.opening ?? 0), 0) : 0
  const shiftCashNet = shift ? getTotals(orders.filter(o => o.date === shift.date)).byMethod[0].total : 0
  const shiftExpected = shiftOpeningTotal + shiftCashNet
  const shiftCounted = amountValue(amount)
  const shiftDiff = Number.isFinite(shiftCounted) ? diffOf(shiftCounted, shiftExpected) : null
  const selected = orders.find(o => o.number === selection)
  const nextNumber = Math.max(...orders.map(o => o.number)) + 1
  const cartTotal = totalOf(cart)
  const checkoutTotal = totalOf(selected?.lines ?? [])
  const canWork = !todayClosed && (!shiftsOn || Boolean(shift && !overnight)) && !overnight
  const locked = Boolean(selected?.lock && selected.lock !== user)
  const cartAllowed = rights.sell && !todayClosed
  const stockDeltas = new Map<number, number>()
  for (const order of orders) {
    if (order.date !== TODAY) continue
    const initial = sampleOrders.find(seed => seed.number === order.number)?.status
    const delta = Number(initial === 'Paid' || initial === 'Awaiting') - Number(order.status === 'Paid' || order.status === 'Awaiting')
    for (const line of order.lines) stockDeltas.set(line.id, (stockDeltas.get(line.id) ?? 0) + delta * line.qty)
  }
  const stockFor = (m: Medicine) => Math.max(0, m.stock + (stockDeltas.get(m.id) ?? 0))
  const canFulfill = (line: Line) => {
    const medicine = medicineById(line.id)
    return !expired(medicine) && line.qty <= stockFor(medicine)
  }
  const isAlert = (m: Medicine) => stockFor(m) <= m.reorder || expired(m) || soon(m, settings.expiryWarningDays)
  const matches = medicines.filter(m => (`${m.name} ${m.strength} ${m.category} ${m.batch} ${m.barcode}`).toLowerCase().includes(search.trim().toLowerCase()) && (category === 'All categories' || m.category === category) && (!alertsOnly || isAlert(m)))
  const pageSize = 8
  const maxPage = Math.max(1, Math.ceil(matches.length / pageSize))
  const currentPage = Math.min(page, maxPage)
  const shown = matches.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)')
    const mobile = window.matchMedia('(max-width: 767px)')
    const update = () => setWideScreen(media.matches)
    const updateMobile = () => { setMobileNav(mobile.matches); if (!mobile.matches) setNavOpen(false) }
    media.addEventListener('change', update)
    mobile.addEventListener('change', updateMobile)
    return () => { media.removeEventListener('change', update); mobile.removeEventListener('change', updateMobile) }
  }, [])
  useEffect(() => {
    if (!rejected) return
    const timer = window.setTimeout(() => setRejected(null), 700)
    return () => window.clearTimeout(timer)
  }, [rejected])
  useEffect(() => () => { if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current) }, [])
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.style.colorScheme = dark ? 'dark' : 'light'
    try { window.localStorage.setItem('raypos:theme', JSON.stringify(dark ? 'dark' : 'light')) } catch { /* storage blocked */ }
  }, [dark])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(undefined), toast.duration)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (authView) return
      if (!dialog && navOpen && event.key === 'Escape') { setNavOpen(false); return }
      if (dialog === 'details' && event.key === 'Escape' && !event.defaultPrevented) {
        setDialog(null)
        requestAnimationFrame(() => detailsButton.current?.focus())
      }
      if (dialog) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (view === 'Orders') orderSearchRef.current?.focus()
        else searchRef.current?.focus()
      }
      if (event.key === 'F2' && view === 'POS') { event.preventDefault(); searchRef.current?.focus() }
      if (event.key === '?' && !(event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]'))) setDialog('shortcuts')
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [authView, dialog, view, navOpen])

  function notify(message: string, options: boolean | { error?: boolean; detail?: string; action?: { label: string; run: () => void }; duration?: number } = false) {
    const opts = typeof options === 'boolean' ? { error: options } : options
    const dot = message.indexOf('. ')
    const title = opts.detail !== undefined || dot < 0 ? message.replace(/\.$/, '') : message.slice(0, dot)
    const detail = opts.detail ?? (dot >= 0 ? message.slice(dot + 2) : undefined)
    const error = Boolean(opts.error)
    setToast({ key: Date.now(), title, detail, error, action: opts.action, duration: opts.duration ?? (error ? 6500 : opts.action ? 6000 : 4500) })
  }
  function start(kind: DialogKind) {
    setFormError(''); setAmount(''); setReference(''); setPassword(''); setNote(''); setStep(1); setDialog(kind)
    if (kind === 'refund') setRefundReview(false)
    if (kind === 'payment') setMethod(firstMethod)
  }
  function perform(action: () => void) {
    if (processing.current) return
    processing.current = true
    setBusy(true); setFormError('')
    action()
    setBusy(false); processing.current = false
  }
  function go(next: View) {
    if (next === view || busy) return
    if (view === 'Cashier' && selected?.status === 'Awaiting' && selected.lock === user) updateOrder(selected.number, { lock: undefined })
    setNavOpen(false); setView(next); setSelection(null); setFormError(''); setDialog(null)
    if (next === 'Cashier') {
      const first = waiting.find(order => !order.lock || order.lock === user) ?? waiting[0]
      if (first) selectWaiting(first)
    }
  }
  function updateOrder(number: number, changes: Partial<Order>) {
    setOrders(previous => previous.map(o => o.number === number ? { ...o, ...changes } : o))
  }
  function reject(m: Medicine, message: string) {
    setRejected({ id: m.id, key: Date.now() })
    notify(message, true)
  }
  function add(m: Medicine) {
    if (!cartAllowed) { notify(todayClosed ? 'This trading day is closed.' : 'This role cannot create sales.', true); return false }
    const qty = cart.find(line => line.id === m.id)?.qty ?? 0
    if (expired(m)) { reject(m, `${m.name} is expired and cannot be dispensed.`); return false }
    if (qty >= stockFor(m)) { reject(m, `No more units of ${m.name} are available.`); return false }
    setCart(qty ? cart.map(line => line.id === m.id ? { ...line, qty: qty + 1 } : line) : [...cart, { id: m.id, qty: 1 }])
    notify(`${m.name} added to cart.`)
    return true
  }
  function scan(event: FormEvent) {
    event.preventDefault()
    const code = search.trim()
    if (!code) return
    const m = medicines.find(item => item.barcode === code)
    if (!m) { notify('No medicine matches that barcode. Check the code or search by name.', true); return }
    if (add(m)) { setSearch(''); setPage(1) }
  }
  function createHold(): HeldCart {
    return { id: ++holdSequence.current, user, lines: cart, time: timeNow() }
  }
  function holdCart() {
    if (!cartAllowed || !cart.length) return
    const hold = createHold()
    setHeldCarts(current => [hold, ...current])
    setCart([])
    notify(`Sale H${String(hold.id).padStart(2, '0')} held. Ready for a new sale.`)
  }
  function resumeHold(hold: HeldCart) {
    if (!cartAllowed || hold.user !== user) return
    const currentHold = cart.length ? createHold() : null
    setHeldCarts(current => [...(currentHold ? [currentHold] : []), ...current.filter(item => item.id !== hold.id)])
    setCart(hold.lines)
    setDialog(null)
    const unavailable = hold.lines.some(line => !canFulfill(line))
    notify(unavailable ? 'Cart resumed. Check the items with changed stock.' : currentHold ? 'Sale resumed. Your previous cart is now on hold.' : 'Held sale resumed.', unavailable)
  }
  function discardHold() {
    if (!myHolds.some(hold => hold.id === discardId) || !cartAllowed) return
    perform(() => {
      setHeldCarts(current => current.filter(hold => hold.id !== discardId))
      setDiscardId(null)
      setDialog(null)
      const restored = heldCarts.find(hold => hold.id === discardId)
      notify('Held sale discarded', { detail: restored ? `Sale H${String(restored.id).padStart(2, '0')} was removed from your held sales.` : undefined, action: restored ? { label: 'Undo', run: () => { setHeldCarts(current => [restored, ...current]); notify('Held sale restored.') } } : undefined })
    })
  }
  function openCheckout() {
    if (!cart.length || !cartAllowed) return
    if (!canWork) { notify(overnight ? 'Close the overnight shift before continuing.' : 'Open your shift before completing a sale.', true); start('shift'); return }
    if (cart.some(line => !canFulfill(line))) { notify('Stock changed. Adjust the cart before continuing.', true); return }
    start(pays ? 'payment' : 'send')
  }
  function validatePayment(total: number) {
    if (method === 'Cash' && !paymentReady(method, amount, total, reference)) {
      setFormError(amount.trim() === '' || !Number.isFinite(amountValue(amount)) ? 'Enter the cash amount received.' : 'Enter an amount equal to or greater than the total.')
      return null
    }
    if (method === 'MoMo' && !tenderValid(method, reference)) { setFormError('Enter the last 3 digits of the MoMo transaction ID.'); return null }
    if (method === 'Card' && !tenderValid(method, reference)) { setFormError('Enter the card’s last 4 digits or the reference number.'); return null }
    return { method, received: method === 'Cash' ? amountValue(amount) : total, reference: method === 'Cash' ? undefined : reference.trim() }
  }
  function finishCart(payment?: { method: Method; received: number; reference?: string }) {
    if (!cartAllowed || !canWork || !cart.length || payment && !pays) return
    perform(() => {
      const order: Order = { number: nextNumber, date: TODAY, time: timeNow(), sender: user, status: payment ? 'Paid' : 'Awaiting', lines: cart, ...payment, paidBy: payment ? user : undefined }
      setOrders(current => [...current, order]); setCart([])
      if (payment) { setSelection(order.number); setDialog('receipt') } else setDialog(null)
      notify(payment ? `Payment confirmed for #${order.number}.` : `Order #${order.number} sent to cashier.`)
    })
  }
  function selectWaiting(order: Order, actor = user) {
    if (busy) return
    const actorRole = staffList.find(member => member.id === actor)!.role
    const actorShift = shifts.find(item => item.user === actor && !item.closed)
    const mayClaim = canTakePayment(actorRole, dedicated, grants) && !todayClosed &&
      (actorShift ? actorShift.date === TODAY : !shiftsOn)
    setSelection(order.number); setMethod(firstMethod); setAmount(''); setReference(''); setFormError('')
    setOrders(previous => previous.map(item => {
      if (item.status !== 'Awaiting') return item
      const release = view === 'Cashier' && item.number === selection && item.lock === user && (order.number !== item.number || actor !== user)
      const owner = release ? undefined : item.lock
      const lock = item.number === order.number && !owner && mayClaim ? actor : owner
      return item.lock === lock ? item : { ...item, lock }
    }))
  }
  function switchStaff(id: StaffId) {
    setUser(id); setDialog(null); setFormError('')
    if (view === 'Cashier') {
      const isAvailable = (order: Order) => !order.lock || order.lock === id || order.number === selection && order.lock === user
      const order = selected?.status === 'Awaiting' && isAvailable(selected) ? selected : waiting.find(isAvailable) ?? waiting[0]
      if (order) selectWaiting(order, id)
      else setSelection(null)
    } else {
      setSelection(null)
    }
    if (id !== user) notify(`Switched to ${staffName(id)}.`)
  }
  function confirmWaiting(event: FormEvent) {
    event.preventDefault()
    if (!selected || selected.status !== 'Awaiting' || locked || !pays || !canWork) return
    const payment = validatePayment(checkoutTotal)
    if (!payment) return
    perform(() => {
      updateOrder(selected.number, { status: 'Paid', ...payment, paidBy: user, lock: undefined })
      notify(`Payment confirmed for #${selected.number}.`)
      window.requestAnimationFrame(() => checkoutHeading.current?.focus({ preventScroll: true }))
    })
  }
  function releaseWaiting() {
    if (selected?.status === 'Awaiting' && selected.lock === user && !todayClosed) { updateOrder(selected.number, { lock: undefined }); setSelection(null); notify('Order released back to the queue.') }
  }
  function changeOrder(kind: 'return' | 'void' | 'refund' | 'cancel') {
    if (!selected || closings[selected.date]) return
    const valid = kind === 'return' ? selected.status === 'Awaiting' && pays && canWork && !locked
      : kind === 'cancel' ? selected.status === 'Awaiting' && rights.manageDay
      : selected.status === 'Paid' && (kind === 'void' ? rights.void : rights.refund)
    if (!valid) return
    if (!note.trim()) { setFormError('Enter a reason to continue.'); return }
    if (kind === 'refund' && !refundReview) { setFormError(''); setRefundReview(true); return }
    const reason = note.trim()
    if (kind === 'return') {
      const orderNumber = selected.number
      const sender = selected.sender
      const lines = selected.lines
      const toCart = cart.length === 0
      perform(() => {
        updateOrder(orderNumber, { status: 'Returned', note: reason, lock: undefined, returned: { by: user, date: TODAY, time: timeNow() } })
        let holdId: number | null = null
        if (toCart) setCart(lines)
        else {
          holdId = ++holdSequence.current
          const hold: HeldCart = { id: holdId, user, lines, time: timeNow() }
          setHeldCarts(current => [hold, ...current])
        }
        setNotices(current => [...current, { id: Date.now(), user: sender, message: `Order #${orderNumber} was returned by ${staffName(user)}. Reason: ${reason}`, time: timeNow() }])
        setDialog(null)
        if (view === 'Cashier') {
          const next = waiting.find(order => order.number !== orderNumber && (!order.lock || order.lock === user)) ?? waiting.find(order => order.number !== orderNumber)
          if (next) selectWaiting(next)
          else setSelection(null)
        } else setSelection(null)
        const destination = toCart ? 'Items are back in your cart.' : `Items are saved in held sale H${String(holdId).padStart(2, '0')}.`
        notify(sender === user ? `Order #${orderNumber} returned. ${destination}` : `Order #${orderNumber} returned to ${staffName(sender)}. ${destination}`)
      })
      return
    }
    const status = { return: 'Returned', void: 'Voided', refund: 'Refunded', cancel: 'Cancelled' } as const
    perform(() => {
      updateOrder(selected.number, { status: status[kind], note: reason, lock: undefined, ...(kind === 'refund' ? { refund: { by: user, date: TODAY, time: timeNow() } } : {}) })
      setDialog(kind === 'refund' || kind === 'void' ? 'details' : null); notify(`Order #${selected.number} ${status[kind].toLowerCase()}.`)
    })
  }
  function submitShift(event: FormEvent) {
    event.preventDefault()
    if (todayClosed && !shift) return
    if (!password) { setFormError('Enter your account password to verify your identity.'); return }
    if (!demoAuth.verify(staffEmail(user), password)) { setFormError('That password is incorrect. Check it and try again.'); return }
    const value = amountValue(amount)
    if (!Number.isFinite(value)) { setFormError(shift ? 'Enter the counted cash amount, including 0 if none.' : 'Enter the opening cash amount, including 0 if none.'); return }
    perform(() => {
      if (shift) setShifts(previous => previous.map(s => s.id === shift.id ? { ...s, closed: timeNow(), counted: value } : s))
      else setShifts(previous => [...previous, { id: Date.now(), user, date: TODAY, opened: timeNow(), opening: value }])
      setDialog(null); notify(shift ? `Shift closed · ${money(value)} counted.` : `Shift opened with ${money(value)} in the drawer.`)
    })
  }
  function submitDay(event: FormEvent) {
    event.preventDefault()
    if (!rights.manageDay || dayClosed || dayWaiting.length || activeShifts.length) return
    if (step === 1) { setStep(2); return }
    const counted = amountValue(amount)
    if (!Number.isFinite(counted)) { setFormError('Enter a valid counted cash amount.'); return }
    if (step === 2) { setFormError(''); setStep(3); return }
    if (diffOf(counted, expected) !== 0 && !note.trim()) { setFormError('Add a note to explain the cash difference.'); return }
    perform(() => {
      setClosings(previous => ({ ...previous, [date]: { counted, expected, note: note.trim(), by: user, time: timeNow() } }))
      setDialog('summary'); notify('Trading day closed.')
    })
  }
  function reopenDay() {
    if (!rights.manageDay || !dayClosed) return
    if (!note.trim()) { setFormError('Enter a reason to reopen the day.'); return }
    perform(() => {
      setClosings(previous => { const updated = { ...previous }; delete updated[date]; return updated })
      setReopenNotes(previous => ({ ...previous, [date]: `${note.trim()} — ${person.name}` }))
      setDialog(null); notify('Trading day reopened.')
    })
  }
  const [reopenNotes, setReopenNotes] = useState<Record<string, string>>({})
  const errorMessage = formError && <p role="alert" className="animate-arrive rounded-lg bg-negative-soft px-3 py-2 text-sm font-medium text-negative">{formError}</p>
  const workingLabel = (label: string) => busy ? 'Working…' : label
  const titles: Record<DialogKind, string> = {
    demo: 'Demo controls', notifications: 'Notifications', shortcuts: 'Keyboard shortcuts', shift: shift ? 'Close shift' : 'Open shift', payment: 'Take payment', send: 'Send to cashier', clear: 'Clear this cart?', return: 'Return to sender', details: `Order #${selected?.number ?? ''}`, void: 'Void order', refund: 'Refund order', cancel: 'Cancel waiting order', close: 'Close trading day', reopen: 'Reopen trading day', summary: 'End-of-day summary', receipt: 'Receipt preview', held: 'Held sales', discardHold: 'Discard held sale?',
  }
const metricStatus = orderMetric === 'net' || orderMetric === 'items' ? 'Paid' : orderMetric === 'voided' ? 'Voided' : orderMetric === 'refunded' ? 'Refunded' : null
const metricLabel = orderMetric === 'net' ? 'Paid' : orderMetric === 'items' ? 'Paid items' : orderMetric === 'voided' ? 'Voided' : orderMetric === 'refunded' ? 'Refunded' : ''
const filteredOrders = dayOrders.filter(o => (statusFilter === 'All statuses' || o.status === statusFilter) && (!metricStatus || o.status === metricStatus) && (staffFilter === 'All staff' || o.sender === staffFilter || o.paidBy === staffFilter) && `${o.number} ${staffName(o.sender)} ${o.lines.map(line => medicineById(line.id).name).join(' ')}`.toLowerCase().includes(orderSearch.replace(/^#/, '').trim().toLowerCase())).sort((a, b) => b.number - a.number)
  const alertCount = medicines.filter(isAlert).length
  const myNotices = notices.filter(notice => notice.user === user)
  const waitingTotal = waiting.reduce((sum, order) => sum + totalOf(order.lines), 0)
  const canCheckOut = pays && canWork && !locked
  const nextWaiting = waiting.find(order => !order.lock || order.lock === user) ?? waiting[0]
  const demoCashier = staffList.find(member => member.role === 'Cashier') ?? staffList[0]
  const closeDetails = () => {
    setDialog(null)
    requestAnimationFrame(() => detailsButton.current?.focus())
  }
  function openAuth(next: AuthView) {
    if (view === 'Cashier' && selected?.lock === user && selected.status === 'Awaiting') updateOrder(selected.number, { lock: undefined })
    setSelection(null); setDialog(null); setAuthView(next); setToast(undefined)
  }
  function refreshWorkspace() {
    if (refreshTimer.current !== null || busy) return
    setRefreshing(true)
    refreshTimer.current = window.setTimeout(() => {
      // Re-read the current client-side snapshot without restoring the seed or discarding drafts.
      setOrders(current => current.slice())
      setShifts(current => current.slice())
      setRefreshing(false)
      refreshTimer.current = null
      notify('Workspace refreshed. Your changes are still here.')
    }, 470)
  }
  if (authView) return <div data-theme={dark ? 'dark' : 'light'} className="rp-workspace"><AuthScreen view={authView} onNavigate={setAuthView} onSession={identity => {
    saveSession(identity); setSession(identity); setUser(identity.staffId); setView('POS'); setAuthView(null); notify(`Signed in as ${identity.name}.`)
  }} onGuest={() => {
    if (!demo) { window.location.assign(demoHref()); return }
    setSession(null); setUser(defaultStaffId); setView('POS'); setAuthView(null)
  }}/></div>

  return <div data-theme={dark ? 'dark' : 'light'} className="rp-workspace h-dvh overflow-hidden bg-page pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] font-sans text-sm text-ink">
    {navOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" aria-hidden="true" onClick={() => setNavOpen(false)}/>}
    <aside id="workspace-sidebar" inert={mobileNav && !navOpen} className={`fixed inset-y-0 left-[env(safe-area-inset-left)] z-40 flex w-[220px] flex-col border-r border-line bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] transition-[transform,width] duration-150 ease-out md:z-20 md:translate-x-0 md:transition-[width] ${navOpen ? 'translate-x-0' : '-translate-x-full'} ${expanded ? 'md:w-[200px]' : 'md:w-[60px]'}`}>
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/20 px-3">
        <button onClick={() => { setNavOpen(false); go('POS') }} className="flex h-10 min-w-0 items-center gap-2.5 text-left text-white" aria-label="RayPos home">
          <span className="grid size-8 shrink-0 place-items-center bg-white"><img src="/raypos-mark-light.png" alt="" draggable={false} className="size-5 object-contain"/></span>
          {labels && <span className="min-w-0 truncate whitespace-nowrap text-[18px] leading-none font-extrabold tracking-[-0.02em]">RayPos</span>}
        </button>

      </div>
      <div className={`mt-2 min-h-0 flex-1 overscroll-contain rp-sidebar-scroll py-1 ${labels ? 'overflow-y-auto px-2' : 'overflow-visible px-1.5'}`}>
        {(['Workspace', 'Management'] as const).map((group, index) => <div key={group} className={index ? 'mt-3 border-t border-white/20 pt-2' : ''}>
          {labels && <div aria-hidden="true" className="px-2 pb-1 text-[13px] font-semibold text-[var(--sidebar-muted)]">{group}</div>}
          <nav aria-label={group} className="space-y-0.5">{nav.slice(index ? 3 : 0, index ? undefined : 3).map(([label, icon]) => {
            const active = view === label
            return <button key={label} aria-label={label === 'Cashier' ? `Cashier, ${waiting.length} waiting` : label} aria-current={active ? 'page' : undefined} onClick={() => go(label)} className={`group/nav relative flex h-10 w-full shrink-0 items-center gap-2.5 text-[14px] font-semibold transition-colors duration-150 ease-out ${labels ? 'px-2.5' : 'justify-center px-0'} ${active ? 'bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-fg)]' : 'text-[var(--sidebar-fg)] hover:bg-white/10 hover:text-white'}`}>
              <Icon name={icon}/>
              {labels && <span className="whitespace-nowrap">{label}</span>}
              {label === 'Cashier' && <span key={waiting.length} className={`inline-grid min-w-[20px] place-items-center px-1.5 font-mono text-[13px] leading-[20px] font-semibold tabular-nums ${labels ? 'ml-auto' : 'absolute top-0 right-0'} ${active ? 'bg-white text-[var(--sidebar-bg)]' : 'bg-white text-[var(--sidebar-bg)]'}`}>{waiting.length}</span>}
              {!labels && <span aria-hidden="true" className="pointer-events-none invisible absolute left-full z-50 ml-2.5 whitespace-nowrap border border-line bg-panel px-2.5 py-1.5 text-[13px] font-semibold text-ink opacity-0 transition-opacity duration-150 group-hover/nav:visible group-hover/nav:opacity-100 group-focus-visible/nav:visible group-focus-visible/nav:opacity-100">{label}{label === 'Cashier' && waiting.length > 0 ? ` (${waiting.length})` : ''}</span>}
            </button>
          })}</nav>
        </div>)}
      </div>
      <div className="shrink-0 space-y-0.5 border-t border-white/20 p-2">
        <button type="button" onClick={() => setSidebarPreference(!expanded)} aria-expanded={expanded} aria-controls="workspace-sidebar" aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'} className={`group/nav relative hidden h-10 w-full items-center gap-2.5 text-[13px] font-semibold whitespace-nowrap text-[var(--sidebar-fg)] hover:bg-white/10 hover:text-white md:flex ${labels ? 'px-2.5' : 'justify-center px-0'}`}><span className={`transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}><Icon name="sidebar" size={17}/></span>{labels ? <span>Collapse</span> : <span aria-hidden="true" className="pointer-events-none invisible absolute left-full z-50 ml-2.5 whitespace-nowrap border border-line bg-panel px-2.5 py-1.5 text-[13px] font-semibold text-ink opacity-0 group-hover/nav:visible group-hover/nav:opacity-100">Expand</span>}</button>
        {demo && <button onClick={() => { setNavOpen(false); start('demo') }} aria-label="Demo controls" className={`group/nav relative flex h-10 w-full items-center gap-2.5 text-left text-[13px] font-semibold whitespace-nowrap text-[var(--sidebar-fg)] hover:bg-white/10 hover:text-white ${labels ? 'px-2.5' : 'justify-center px-0'}`}><Icon name="demo" size={16}/>{labels ? <span>Demo controls</span> : <span aria-hidden="true" className="pointer-events-none invisible absolute left-full z-50 ml-2.5 whitespace-nowrap border border-line bg-panel px-2.5 py-1.5 text-[13px] font-semibold text-ink opacity-0 group-hover/nav:visible group-hover/nav:opacity-100">Demo controls</span>}</button>}
      </div>
    </aside>
    <div className={`flex h-full min-w-0 flex-col transition-[padding-left] duration-150 ease-out ${expanded ? 'md:pl-[200px]' : 'md:pl-[60px]'}`}>
      <header className="relative z-20 flex h-[calc(56px+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b border-line bg-chrome px-4 pt-[env(safe-area-inset-top)]">
        <button className="inline-grid size-10 shrink-0 place-items-center border border-line bg-panel text-ink hover:bg-soft md:hidden" aria-label="Open navigation" aria-expanded={navOpen} aria-controls="workspace-sidebar" onClick={() => setNavOpen(true)}><Icon name="sidebar" size={18}/></button>
        <div className="relative min-w-0 max-w-[360px] flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"><Icon name="search" size={16}/></span>
          <input ref={searchRef} aria-label="Global search" placeholder="Search medicines, orders…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="h-10 w-full min-w-0 border border-line bg-panel pr-16 pl-9 text-[15px] font-medium text-ink placeholder:text-muted focus:border-brand focus:outline-none"/>
          <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 border border-line bg-soft px-1.5 py-0.5 font-mono text-[13px] leading-none font-medium text-ink sm:inline-block">⌘K</kbd>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button onClick={() => start('shift')} title={shift ? 'Manage open shift' : 'Open shift'} className="hidden h-10 items-center gap-2 whitespace-nowrap border border-line bg-panel px-3 text-[13px] font-semibold text-ink hover:bg-soft sm:flex"><span className={`size-2.5 ${overnight ? 'bg-[var(--status-amber)]' : shift ? 'bg-[var(--status-green)]' : 'bg-[var(--status-grey)]'}`}/><span>{overnight ? 'Overnight' : shift ? 'Shift open' : shiftsOn ? 'Shift closed' : 'Shifts off'}</span></button>
          <button type="button" onClick={() => setDark(value => !value)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={dark} className="inline-grid size-10 shrink-0 place-items-center border border-line bg-panel text-ink hover:bg-soft"><Icon name={dark ? 'sun' : 'moon'} size={18}/></button>
          <button className="relative inline-grid size-10 shrink-0 place-items-center border border-line bg-panel text-ink hover:bg-soft" aria-label={myNotices.length ? `Notifications, ${myNotices.length} new` : 'Notifications'} onClick={() => start('notifications')}><Icon name="bell" size={18}/>{(waiting.length > 0 || alertCount > 0 || myNotices.length > 0) && <span className="absolute top-1.5 right-1.5 size-2.5 bg-[var(--status-red)]"/>}</button>
          <Dropdown label={`Account menu for ${profileName}`} trigger={<span className="flex items-center gap-2"><span className="grid size-7 shrink-0 place-items-center bg-brand text-[13px] font-extrabold text-white">{initial(profileName).slice(0, 2)}</span><span className="hidden max-w-[130px] truncate text-[14px] font-semibold text-ink lg:block">{profileName}</span></span>} options={[
            { value: 'refresh', label: 'Refresh workspace' },
            { value: 'shift', label: 'Manage shift' },
            ...(demo ? [{ value: 'demo', label: 'Demo controls' }] : []),
            ...(session ? [{ value: 'logout', label: 'Sign out' }] : [{ value: 'login', label: 'Sign in' }, { value: 'signup', label: 'Create an account' }]),
          ]} onChange={action => {
            if (action === 'refresh') refreshWorkspace()
            else if (action === 'demo') start('demo')
            else if (action === 'shift' || action === 'notifications') start(action)
            else if (action === 'logout') {
              clearSession()
              if (demo) { setSession(null); openAuth('login') }
              else window.location.assign(landingHref('/'))
            }
            else openAuth(action as AuthView)
          }}/>
        </div>
      </header>
      <div className="@container/workspace relative min-h-0 flex-1 overflow-hidden">
      <div key={view} inert={dialog === 'details' || refreshing} aria-busy={refreshing} className="rp-page-scroll rp-no-scrollbar h-full overflow-y-auto overscroll-contain">
      <main className={`@container rp-page-enter p-4 pb-[calc(16px+env(safe-area-inset-bottom))] ${view === 'POS' || view === 'Cashier' ? '@max-[820px]/workspace:pb-[calc(70px+env(safe-area-inset-bottom))]' : ''}`}>
        {view !== 'Inventory' && view !== 'Staff' && view !== 'Settings' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-[28px] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink">{view === 'POS' ? 'POS' : view}</h1>
  
          </div>
        )}
        {overnight && <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-caution-soft px-4 py-2 text-caution"><Icon name="alert"/><span className="flex-1 font-medium">Your shift was left open overnight.</span><button className={`${button} underline`} onClick={() => start('shift')}>Close shift</button></div>}
        {view === 'POS' && <>
          <div className="grid items-start gap-4 @min-[820px]/workspace:grid-cols-[minmax(0,1fr)_292px] @min-[1100px]/workspace:grid-cols-[minmax(0,1fr)_320px]">
            <section className={`${panel} @container min-w-0`} aria-labelledby="catalog-title">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0 px-4 pt-4 sm:px-5">
                <h2 id="catalog-title" className="font-display text-[15px] leading-tight font-semibold tracking-[-0.02em]">Medicine catalog</h2>
                <button className={`${button} !min-h-8 !px-2.5 text-xs ${alertsOnly ? 'bg-caution-soft text-caution' : 'text-muted hover:bg-soft hover:text-ink'}`} aria-pressed={alertsOnly} title={alertsOnly ? 'Clear alerts filter' : 'Stock and expiry alerts'} onClick={() => { setAlertsOnly(value => !value); setCategory('All categories'); setSearch(''); setPage(1) }}><Icon name={alertsOnly ? 'x' : 'alert'} size={16}/>{alertsOnly ? 'Clear alerts filter' : `${alertCount} alerts`}</button>
              </div>
              <div className="flex flex-wrap items-center gap-2 px-4 pt-2 pb-4 sm:px-5">
                <form onSubmit={scan} role="search" className="relative min-w-0 flex-1 basis-full @min-[480px]:basis-[220px] @min-[480px]:max-w-[360px]">
                  <label className="sr-only" htmlFor="quick-search">Quick search drugs or scan barcode</label>
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"><Icon name={search ? 'search' : 'scan'} size={16}/></span>
                  <input id="quick-search" ref={searchRef} className={`${filterField} w-full pr-12 pl-9`} placeholder="Quick search drugs / Scan barcode" autoComplete="off" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}/>
                  <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"><kbd className="rounded bg-panel px-1.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-inset ring-line">F2</kbd></span>
                </form>
                <Dropdown label="Medicine category" value={category} className="min-w-[126px] flex-1 @min-[450px]:max-w-[170px]" options={['All categories', ...categories].map(item => ({ value: item, label: item }))} onChange={value => { setCategory(value); setPage(1) }}/>
              </div>
              <div className="hidden overflow-x-auto @min-[590px]:block" tabIndex={0} aria-label="Medicine table">
                <table className="w-full min-w-[520px] border-collapse text-left">
                  <thead className="border-y border-faintline bg-soft/50 text-xs text-muted"><tr>{['Medicine', 'Type', 'Price (GH₵)', 'Stock', 'Expiry', ''].map((label, i) => <th scope="col" key={label} className={`px-3 py-2.5 font-medium whitespace-nowrap first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${i === 5 ? 'text-right' : ''}`}>{label || <span className="sr-only">Action</span>}</th>)}</tr></thead>
                  <tbody className="divide-y divide-faintline">{shown.map(m => {
                    const stock = stockFor(m)
                    const inCart = cart.find(line => line.id === m.id)?.qty ?? 0
                    const isRejected = rejected?.id === m.id
                    return <tr key={m.id} onClick={expired(m) ? () => reject(m, `${m.name} is expired and cannot be dispensed.`) : undefined} className={`group transition-colors duration-150 ease-out hover:bg-hover ${expired(m) ? 'cursor-not-allowed' : ''} ${isRejected ? 'bg-negative-soft motion-safe:animate-shake' : ''}`}>
                      <th scope="row" className="px-3 py-3.5 pl-4 text-left sm:pl-5"><span className="min-w-0"><span className={`block whitespace-nowrap font-medium ${isRejected ? 'text-negative' : 'text-ink'}`}>{m.name}</span><span className="mt-0.5 block whitespace-nowrap text-xs text-muted">{m.strength} · {m.form} · {m.pack}</span></span></th>
                      <td className="px-3 py-3.5"><Badge tone={m.pom ? 'blue' : 'neutral'}>{m.pom ? 'POM' : 'OTC'}</Badge></td>
                      <td className="px-3 py-3.5 font-medium whitespace-nowrap tabular-nums">{m.price.toFixed(2)}</td>
                      <td className="px-3 py-3.5"><span className={`font-medium tabular-nums ${!stock ? 'text-negative' : stock <= m.reorder ? 'text-caution' : 'text-positive'}`} title={!stock ? 'Out of stock' : stock <= m.reorder ? 'Low stock' : 'In stock'}>{stock}<span className="sr-only">{!stock ? ' · out of stock' : stock <= m.reorder ? ' · low stock' : ' · in stock'}</span></span></td>
                      <td className="px-3 py-3.5 text-[13px] whitespace-nowrap text-muted">{expiryDate(m.expiry)}{(expired(m) || soon(m, settings.expiryWarningDays)) && <div className="mt-1"><Badge tone={expired(m) ? 'bad' : 'warning'}>{expired(m) ? 'Expired' : 'Expiring soon'}</Badge></div>}</td>
                      <td className="px-3 py-3.5 pr-4 text-right sm:pr-5"><button title={expired(m) ? 'Expired · cannot be dispensed' : !stock ? 'Out of stock' : `Add ${m.name}`} aria-label={expired(m) ? `${m.name} is expired` : `Add ${m.name}`} onClick={event => { if (expired(m)) event.stopPropagation(); add(m) }} disabled={!cartAllowed || (!expired(m) && stock <= inCart)} className={`inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-full border border-transparent px-2.5 text-xs font-medium text-accent transition-all duration-150 ease-out hover:bg-tint active:scale-95 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-muted disabled:opacity-35 ${expired(m) ? 'text-negative hover:bg-negative-soft' : ''} ${inCart ? 'bg-tint opacity-100' : 'opacity-70'} group-hover:opacity-100`}><Icon name={expired(m) ? 'alert' : 'plus'} size={14}/><span>{expired(m) ? 'Expired' : 'Add'}</span></button></td>
                    </tr>
                  })}</tbody>
                </table>
              </div>
              <ul aria-label="Medicines" className="divide-y divide-faintline border-t border-line @min-[590px]:hidden">
                {shown.map(m => {
                  const stock = stockFor(m)
                  const disabled = !cartAllowed || (!expired(m) && stock <= (cart.find(line => line.id === m.id)?.qty ?? 0))
                  const isRejected = rejected?.id === m.id
                  return <li key={m.id} onClick={expired(m) ? () => reject(m, `${m.name} is expired and cannot be dispensed.`) : undefined} className={`flex items-start gap-2 px-4 py-0.5 sm:px-5 ${expired(m) ? 'cursor-not-allowed' : ''} ${isRejected ? 'rounded-lg bg-negative-soft motion-safe:animate-shake' : ''}`}>
                    <details className="group min-w-0 flex-1">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg [&::-webkit-details-marker]:hidden">
                        <span className="min-w-0 flex-1"><strong className="block truncate">{m.name}</strong><span className="block truncate text-muted">{m.strength} · {expired(m) ? <span className="text-negative">Expired</span> : <span className={`font-medium ${!stock ? 'text-negative' : stock <= m.reorder ? 'text-caution' : 'text-positive'}`}>{stock}<span className="sr-only">{!stock ? ' out of stock' : stock <= m.reorder ? ' low stock' : ' in stock'}</span></span>}</span></span>
                        <span className="text-muted transition-transform group-open:rotate-180"><Icon name="chevron" size={14}/></span>
                      </summary>
                      <dl className="mb-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-lg bg-soft p-2"><dt className="text-muted">Pack</dt><dd>{m.pack}</dd><dt className="text-muted">Category</dt><dd>{m.category} · {m.pom ? 'POM' : 'OTC'}</dd><dt className="text-muted">Stock</dt><dd className={`font-medium ${!stock ? 'text-negative' : stock <= m.reorder ? 'text-caution' : 'text-positive'}`}>{stock}<span className="sr-only">{!stock ? ' out of stock' : stock <= m.reorder ? ' low stock' : ' in stock'}</span></dd><dt className="text-muted">Expiry</dt><dd>{expiryDate(m.expiry)}{expired(m) ? ' · Expired' : soon(m, settings.expiryWarningDays) ? ' · Expiring soon' : ''}</dd></dl>
                    </details>
                    <span className="flex min-h-11 shrink-0 items-center font-medium whitespace-nowrap tabular-nums">{money(m.price)}</span>
                    <button className={`inline-grid size-9 shrink-0 place-items-center rounded-full border border-line bg-soft ${expired(m) ? 'text-negative' : 'text-accent'} transition-colors duration-150 hover:bg-tint active:scale-95 disabled:cursor-not-allowed disabled:opacity-40`} disabled={disabled} aria-label={expired(m) ? `${m.name} is expired` : `Add ${m.name}`} title={expired(m) ? 'Expired · cannot be dispensed' : !stock ? 'Out of stock' : `Add ${m.name}`} onClick={event => { if (expired(m)) event.stopPropagation(); add(m) }}><Icon name={expired(m) ? 'alert' : 'plus'} size={17}/></button>
                  </li>
                })}
              </ul>
              {!shown.length && <Empty icon="search" title="No medicines found">Try a different search or change the selected category.</Empty>}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-faintline px-4 py-2 text-xs text-muted sm:px-5"><span>{matches.length ? `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, matches.length)} of ${matches.length} medicines` : '0 medicines'}</span><div className="flex items-center gap-1"><button aria-label="Previous page" title="Previous page" className={iconButton} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><Icon name="left" size={16}/></button><span className="inline-grid min-w-7 place-items-center rounded-lg bg-tint px-2 py-0.5 text-xs font-medium text-accent tabular-nums" aria-label={`Page ${currentPage} of ${maxPage}`}>{currentPage}</span><button aria-label="Next page" title="Next page" className={iconButton} disabled={currentPage >= maxPage} onClick={() => setPage(currentPage + 1)}><Icon name="right" size={16}/></button></div></div>
            </section>
            <section ref={cartPanel} tabIndex={-1} className={`${panel} flex min-w-0 scroll-mt-3 flex-col @min-[820px]/workspace:sticky @min-[820px]/workspace:top-3`} aria-labelledby="cart-title">
              <div className="flex items-center gap-2.5 px-4 pt-4 pb-3">
                <span className="text-accent"><Icon name="cart" size={17}/></span>
                <div className="min-w-0 flex-1"><h2 id="cart-title" className="truncate font-display text-[15px] font-semibold">Current sale</h2><p className="whitespace-nowrap text-xs text-muted tabular-nums">Order #{nextNumber}</p></div>
                <span key={countOf(cart)} className="animate-tick"><Badge tone={cart.length ? 'blue' : 'neutral'}>{countOf(cart)} {countOf(cart) === 1 ? 'item' : 'items'}</Badge></span>
                {cart.length > 0 && <button className={`${iconButton} hover:bg-negative-soft hover:text-negative`} disabled={!cartAllowed} title="Clear cart" aria-label="Clear cart" onClick={() => start('clear')}><Icon name="trash" size={16}/></button>}
              </div>
              <div className="grid grid-cols-2 gap-1.5 border-b border-line px-4 pb-3">
                <button className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-soft px-2.5 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-raise active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45" onClick={holdCart} disabled={!cart.length || !cartAllowed}><Icon name="pause" size={14}/> Hold sale</button>
                <button className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition-colors duration-150 ease-out active:scale-[0.98] ${myHolds.length ? 'bg-tint text-accent hover:bg-tint' : 'bg-soft text-muted hover:bg-raise hover:text-ink'}`} onClick={() => start('held')} aria-haspopup="dialog">Held sales <span key={myHolds.length} className="inline-grid min-w-4 animate-tick place-items-center rounded-full bg-panel px-1 text-[11px] leading-4 font-medium text-accent tabular-nums">{myHolds.length}</span></button>
              </div>
              {cart.length ? <div className="max-h-[min(40dvh,330px)] flex-1 overflow-y-auto overscroll-contain px-4">
                <ul className="divide-y divide-faintline">{cart.map(line => {
                  const m = medicineById(line.id)
                  return <li key={line.id} className="animate-arrive py-2.5">
                    <div className="flex items-baseline justify-between gap-2"><strong className="truncate font-medium text-ink" title={m.name}>{m.name}</strong><strong key={line.qty} className="shrink-0 animate-tick font-medium whitespace-nowrap tabular-nums">{money(m.price * line.qty)}</strong></div>
                    {!canFulfill(line) && <div className="mt-1"><Badge tone="bad">{expired(m) ? 'Expired' : `${stockFor(m)} available`}</Badge></div>}
                    <div className="mt-0.5 flex items-center justify-between gap-2"><span className="truncate text-xs text-muted tabular-nums" title={`${m.strength} · ${money(m.price)}`}>{m.strength} · {money(m.price)}</span><div className="flex shrink-0 items-center gap-0.5"><button aria-label={`Decrease ${m.name}`} className={stepper} disabled={!cartAllowed} onClick={() => { setCart(cart.map(row => row.id === line.id ? { ...row, qty: row.qty - 1 } : row).filter(row => row.qty)); if (line.qty === 1) notify(`${m.name} removed.`) }}><Icon name="minus" size={15}/></button><span key={line.qty} className="min-w-5 animate-tick text-center text-[13px] font-medium tabular-nums">{line.qty}</span><button aria-label={`Increase ${m.name}`} className={stepper} disabled={!cartAllowed || expired(m) || stockFor(m) <= line.qty} onClick={() => add(m)}><Icon name="plus" size={15}/></button></div></div>
                  </li>
                })}</ul>
              </div> :
                <div className="flex animate-arrive flex-1 flex-col items-center justify-center gap-2 px-4 py-10 text-center"><span className="grid size-10 place-items-center rounded-full bg-soft text-muted/70"><Icon name="bag" size={18}/></span><div><h3 className="font-display text-sm font-medium text-ink">Cart is empty</h3><p className="mt-0.5 text-xs text-muted">Add or scan a medicine to start a sale.</p></div></div>}
              <div className="mt-auto rounded-b-2xl border-t border-line bg-soft/40 px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-2 font-medium whitespace-nowrap"><span className="text-[13px] text-muted">Total payable</span><AnimatedValue value={cartTotal} format={money} className="font-display text-xl font-semibold tracking-[-0.02em] text-accent tabular-nums"/></div>
                <button onClick={openCheckout} disabled={!cart.length || !cartAllowed} className={`${primary} group mt-3 hidden w-full disabled:bg-soft disabled:text-muted disabled:opacity-100 @min-[820px]/workspace:inline-flex`}>{pays ? 'Take payment' : 'Send to cashier'} <span className="transition-transform duration-150 ease-out group-enabled:group-hover:translate-x-0.5"><Icon name="arrow" size={17}/></span></button>
                {(todayClosed || !rights.sell) && <p className="mt-1.5 text-center text-xs text-muted">{todayClosed ? 'Trading day closed · read-only' : 'This role cannot create sales'}</p>}
              </div>
            </section>
          </div>
          <button onClick={() => start('shortcuts')} className={`${button} !min-h-9 !px-0 text-xs text-muted hover:text-accent`}><Icon name="keyboard" size={17}/> Keyboard shortcuts</button>
        </>}
        {view === 'Cashier' && <div className="grid items-start gap-4 @min-[755px]:grid-cols-[minmax(230px,.72fr)_minmax(0,1.6fr)] @min-[1010px]:grid-cols-[minmax(235px,.72fr)_minmax(0,2fr)]">
          <section className={`${panel} min-w-0`} aria-labelledby="waiting-title">
            <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5">
              <h2 id="waiting-title" className="font-display text-[15px] font-semibold whitespace-nowrap">Waiting orders</h2>
              <span className="animate-tick" key={waiting.length}><Badge tone={waiting.length ? 'blue' : 'neutral'}>{waiting.length} waiting</Badge></span>
            </header>
            {waiting.length ? <>
              <ol className="max-h-[150px] space-y-1 overflow-y-auto p-2 @min-[755px]:max-h-[360px]">{waiting.map(o => {
                const othersLock = o.lock && o.lock !== user
                const active = selection === o.number
                return <li key={o.number}>
                  <button disabled={busy} onClick={() => {
                    if (!active) selectWaiting(o)
                    const panel = cashierPanel.current
                    if (panel && (panel.parentElement?.clientWidth ?? 0) < 755) {
                      panel.focus({ preventScroll: true }); panel.scrollIntoView({ block: 'start' })
                    }
                  }} aria-pressed={active} className={`relative flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors duration-150 ease-out ${active ? 'border-accent/30 bg-tint text-accent' : 'border-transparent hover:bg-soft'}`}>
                    {active && <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-accent"/>}
                    <span className="min-w-0"><span className="flex items-center gap-1.5"><strong className="whitespace-nowrap tabular-nums">#{o.number}</strong><span className="truncate text-[13px] text-muted">{staffName(o.sender)}</span></span><span className="mt-0.5 block truncate text-xs text-muted tabular-nums">{o.time} · {countOf(o.lines)} {countOf(o.lines) === 1 ? 'item' : 'items'}</span></span>
                    <span className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] tabular-nums">{othersLock && <span title={`Open with ${staffName(o.lock!)}`}><Icon name="lock" size={14}/><span className="sr-only">Open with {staffName(o.lock!)}</span></span>}<strong className="font-medium">{money(totalOf(o.lines))}</strong></span>
                  </button>
                </li>
              })}</ol>
              <div className="flex items-center justify-between gap-2 border-t border-faintline px-4 py-3 text-xs text-muted"><span className="whitespace-nowrap">Total waiting</span><strong className="whitespace-nowrap font-medium text-ink tabular-nums">{money(waitingTotal)}</strong></div>
            </> : <Empty icon="check" title="Queue is clear">New orders sent from the POS will appear here.</Empty>}
          </section>
          <section ref={cashierPanel} tabIndex={-1} className={`${panel} min-w-0 scroll-mt-2`} aria-label="Checkout" aria-busy={busy}>
            {selected?.status === 'Awaiting' ? <div key={selected.number} className="animate-arrive">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 pt-5 pb-4">
                <div className="min-w-0"><h2 ref={checkoutHeading} tabIndex={-1} className="font-display text-xl font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums">Order #{selected.number}</h2><p className="mt-1 text-[13px] text-muted">{staffName(selected.sender)} · <span className="tabular-nums">{selected.time}</span></p></div>
                <div className="shrink-0 text-right"><p className="text-xs font-medium text-muted">{locked ? 'Locked' : 'Total due'}</p><p className="mt-1 font-display text-[22px] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap text-accent tabular-nums">{money(checkoutTotal)}</p></div>
              </header>
              <div className="grid @min-[1010px]:grid-cols-[minmax(0,.82fr)_minmax(0,1.2fr)]">
                <div className="min-w-0 border-b border-line px-5 pt-4 pb-3 @min-[1010px]:border-r @min-[1010px]:border-b-0">
                  <div className="flex items-center justify-between gap-2"><h3 className="font-display text-sm font-semibold">Order items</h3><Badge tone="neutral">{countOf(selected.lines)} {countOf(selected.lines) === 1 ? 'item' : 'items'}</Badge></div>
                  <div className="mt-1 max-h-[min(30dvh,240px)] overflow-y-auto overscroll-contain"><Lines lines={selected.lines}/></div>
                  <div className="flex flex-wrap items-center gap-x-1 border-t border-faintline pt-1">
                    <button className={`${button} !min-h-9 !px-2 text-xs text-muted hover:bg-soft hover:text-accent`} aria-label="Preview receipt" disabled={busy} onClick={() => setDialog('receipt')}><Icon name="orders" size={15}/> Receipt</button>
                    {canCheckOut && <button className={`${button} !min-h-9 !px-2 text-xs text-muted hover:bg-soft hover:text-ink`} aria-label="Return to sender" disabled={busy} onClick={() => start('return')}><Icon name="reply" size={15}/> Return</button>}
                    {canCheckOut && selected.lock === user && <button className={`${button} !min-h-9 !px-2 text-xs text-muted hover:bg-soft hover:text-ink`} aria-label="Release order" disabled={busy} onClick={releaseWaiting}><Icon name="lock" size={15}/> Release</button>}
                  </div>
                </div>
                <form id="cashier-payment" className="min-w-0 space-y-3 p-4 sm:p-5" onSubmit={confirmWaiting}>
                  {!canCheckOut ? <div className="space-y-3 rounded-xl border border-line bg-soft/60 p-4">
                    <div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-panel text-muted"><Icon name="lock" size={16}/></span><div className="min-w-0"><p className="font-medium text-ink">{todayClosed ? 'Trading day closed' : locked ? `Open with ${staffName(selected.lock!)}` : !pays ? 'Cashier access required' : 'Open a shift to take payment'}</p><p className="mt-0.5 text-xs leading-5 text-muted">{todayClosed ? 'Reopen the trading day from Orders to take payment.' : locked ? 'This order is open with another staff member. Ask them to release it.' : !pays ? 'Switch to a cashier account to collect payment.' : 'Open your shift before taking payment.'}</p></div></div>
                    {!todayClosed && !pays && <button type="button" className={`${outline} group w-full`} onClick={() => switchStaff(demoCashier.id)}>Switch to demo cashier <span className="transition-transform duration-150 ease-out group-hover:translate-x-0.5"><Icon name="arrow" size={16}/></span></button>}
                    {!todayClosed && !locked && pays && !canWork && <button type="button" className={`${outline} w-full`} onClick={() => start('shift')}>{overnight ? 'Manage overnight shift' : 'Open shift'}</button>}
                  </div> : <PaymentFields method={method} setMethod={setMethod} amount={amount} setAmount={setAmount} reference={reference} setReference={setReference} total={checkoutTotal} disabled={busy} enabled={enabledMethods}/>}
                  {errorMessage}
                  {canCheckOut && <button type="submit" className={`${primary} hidden w-full @min-[820px]/workspace:inline-flex`} disabled={busy || !paymentReady(method, amount, checkoutTotal, reference)}><Icon name="check" size={17}/>{busy ? 'Recording payment…' : 'Confirm payment'}</button>}
                </form>
              </div>
            </div> : selected?.status === 'Paid' ? <div className="animate-arrive p-5">
              <h2 ref={checkoutHeading} tabIndex={-1} className="flex items-center gap-2 font-display text-lg font-semibold"><span className="text-positive"><Icon name="check" size={19}/></span>Payment complete</h2>
              <p className="mt-1 text-muted">Order #{selected.number} was paid by {selected.method} and removed from the queue.</p>
              <dl className="mt-4 grid divide-y divide-faintline rounded-xl border border-line bg-soft/60 px-4">
                <div className="flex justify-between gap-2 py-2.5"><dt>Order total</dt><dd className="font-medium tabular-nums">{money(checkoutTotal)}</dd></div>
                {selected.method === 'Cash' && <><div className="flex justify-between gap-2 py-2.5"><dt>Cash received</dt><dd className="font-medium tabular-nums">{money(selected.received ?? checkoutTotal)}</dd></div><div className="flex justify-between gap-2 py-2.5"><dt>Change to give</dt><dd className="font-medium tabular-nums">{money(diffOf(selected.received ?? checkoutTotal, checkoutTotal))}</dd></div></>}
                {selected.method && selected.method !== 'Cash' && <div className="flex justify-between gap-2 py-2.5"><dt>{selected.method === 'MoMo' ? 'MoMo transaction ID' : 'Card reference'}</dt><dd className="font-medium tabular-nums">{selected.reference ? (selected.method === 'MoMo' ? `···${selected.reference}` : selected.reference) : '—'}</dd></div>}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2"><button className={primary} onClick={() => setDialog('receipt')}><Icon name="orders" size={17}/> View receipt</button>{nextWaiting && <button className={`${outline} group`} onClick={() => selectWaiting(nextWaiting)}>Next order <span className="transition-transform duration-150 ease-out group-hover:translate-x-0.5"><Icon name="arrow" size={16}/></span></button>}</div>
            </div> : <Empty icon="cashier" title="No order selected">Choose a waiting order to review its items and take payment.</Empty>}
          </section>
        </div>}
        {view === 'Orders' && <>
          <section aria-label="Trading day summary" className="mb-4 grid grid-cols-2 gap-2.5 @min-[790px]:grid-cols-4">
            {([
              { id: 'net', label: date === TODAY ? 'Net sales today' : 'Net sales', value: totals.net, prior: priorTotals.net, format: money, detail: 'Payments less refunds' },
              { id: 'items', label: 'Items sold', value: totals.items, prior: priorTotals.items, format: asCount, detail: 'Units in paid orders' },
              { id: 'voided', label: 'Voided orders', value: totals.voids, prior: priorTotals.voids, format: asCount, detail: 'Sales reversed by staff' },
              { id: 'refunded', label: 'Refunded sales', value: totals.refunds, prior: priorTotals.refunds, format: money, detail: `${totals.refundCount} ${totals.refundCount === 1 ? 'refund' : 'refunds'} recorded` },
            ] as const).map(metric => {
              const change = diffOf(metric.value, metric.prior)
              const active = orderMetric === metric.id
              return <button key={metric.id} type="button" aria-pressed={active} onClick={() => { setOrderMetric(current => current === metric.id ? 'all' : metric.id); setStatusFilter('All statuses') }} className={`relative min-w-0 overflow-hidden rounded-xl border px-4 py-3 text-left transition-colors duration-150 ease-out ${active ? 'border-primary bg-primary text-white' : 'border-line bg-panel hover:bg-soft'}`}>
                <span className={`block truncate text-xs font-medium ${active ? 'text-white/85' : 'text-muted'}`}>{metric.label}</span>
                <AnimatedValue value={metric.value} format={metric.format} className={`mt-1.5 block font-display text-[22px] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums ${active ? 'text-white' : 'text-ink'}`}/>
                <span className={`mt-1.5 block truncate text-xs ${active ? 'text-white/85' : 'text-muted'}`}>{metric.detail}</span>
                <span className={`mt-2.5 flex items-center gap-x-1.5 border-t pt-2 text-xs whitespace-nowrap ${active ? 'border-white/25 text-white/85' : 'border-faintline text-muted'}`}>
                  {hasPrior ? <><span className={`inline-flex shrink-0 items-center gap-1 ${active ? 'text-white' : change > 0 ? 'text-positive' : change < 0 ? 'text-negative' : 'text-muted'}`}>{change !== 0 && <Icon name={change > 0 ? 'trendUp' : 'trendDown'} size={13}/>}<span className="tabular-nums">{change === 0 ? 'No change' : `${change > 0 ? '+' : '−'}${metric.format(Math.abs(change))}`}</span></span><span className="truncate">vs {displayDate(priorDate, true)}</span></> : <span>No prior-day data</span>}
                </span>
                {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-white/80"/>}
              </button>
            })}
          </section>
          <section className={`${panel} @container min-w-0`}>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5"><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-[15px] font-semibold">{orderMetric !== 'all' ? `${metricLabel}: ${filteredOrders.length}` : date === TODAY ? 'Today’s orders' : `Orders · ${displayDate(date, true)}`}</h2>{orderMetric !== 'all' && <button type="button" onClick={() => { setOrderMetric('all'); setStatusFilter('All statuses') }} className="rounded-md px-2 py-1 text-xs font-semibold text-accent underline underline-offset-2 hover:bg-tint">Clear</button>}</div>{dayClosed && <p className="mt-0.5 text-muted">Closed trading day · read-only</p>}{reopenNotes[date] && <p className="mt-1 text-muted">Reopened: {reopenNotes[date]}</p>}</div><div className="flex flex-wrap gap-2">{dayClosed && <button className={outline} onClick={() => start('summary')}><Icon name="orders" size={17}/> View summary</button>}{rights.manageDay && <button className={primary} onClick={() => start(dayClosed ? 'reopen' : 'close')}><Icon name={dayClosed ? 'clock' : 'lock'} size={17}/>{dayClosed ? 'Reopen day' : 'Close day'}</button>}</div></div>
            <div className="flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-5">
              <input ref={orderSearchRef} aria-label="Search orders" className={`${filterField} min-w-[160px] flex-1 basis-[180px]`} placeholder="Search orders…" value={orderSearch} onChange={e => setOrderSearch(e.target.value)}/>
              <Dropdown label="Order status" value={statusFilter} className="w-[calc(50%-4px)] min-w-[130px] @min-[650px]:w-[140px]" options={['All statuses', ...statuses].map(status => ({ value: status, label: status }))} onChange={value => { setStatusFilter(value); setOrderMetric('all') }}/>
              <Dropdown label="Staff filter" value={staffFilter} className="w-[calc(50%-4px)] min-w-[130px] @min-[650px]:w-[150px]" options={[{ value: 'All staff', label: 'All staff' }, ...staffList.map(member => ({ value: member.id, label: member.name }))]} onChange={setStaffFilter}/>
              <DateField label="Trading date" compact value={date} max={TODAY} onChange={value => setDate(value || TODAY)} className="w-[calc(50%-4px)] min-w-[130px] @min-[650px]:w-[150px]"/>
            </div>
            {filteredOrders.length ? <div className="overflow-x-auto" tabIndex={0} aria-label="Orders table"><table className="w-full text-left"><thead className="rp-thead border-y border-line text-xs"><tr>{['Order', 'Time', 'Staff', 'Items', 'Payment', 'Status', 'Total', ''].map((col, i) => <th key={col || i} scope="col" className={`px-2 py-2.5 font-medium whitespace-nowrap first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${i >= 1 && i <= 4 ? 'hidden @min-[650px]:table-cell' : ''} ${i === 6 ? 'text-right' : ''}`}>{col || <span className="sr-only">Details</span>}</th>)}</tr></thead><tbody className="divide-y divide-faintline">{filteredOrders.map(o => <tr key={o.number} onClick={event => { if ((event.target as HTMLElement).closest('button')) return; detailsButton.current = null; setSelection(o.number); start('details') }} className="group/row cursor-pointer transition-colors duration-150 ease-out hover:bg-hover"><th scope="row" className="py-3.5 pr-2 pl-4 whitespace-nowrap font-medium tabular-nums sm:pl-5">#{o.number}</th><td className="hidden px-2 py-3.5 whitespace-nowrap text-[13px] text-muted tabular-nums @min-[650px]:table-cell">{o.time}</td><td className="hidden px-2 py-3.5 text-[13px] whitespace-nowrap @min-[650px]:table-cell">{staffName(o.sender)}</td><td className="hidden px-2 py-3.5 text-[13px] tabular-nums @min-[650px]:table-cell">{countOf(o.lines)}</td><td className="hidden px-2 py-3.5 text-[13px] @min-[650px]:table-cell">{o.method || '—'}</td><td className="px-2 py-3.5"><Badge tone={statusTone[o.status]}>{o.status}</Badge>{o.note && <p className="mt-1 max-w-[170px] truncate text-[11px] leading-4 text-muted" title={o.note}>{o.note}</p>}</td><td className="px-2 py-3.5 text-right font-medium whitespace-nowrap tabular-nums">{money(totalOf(o.lines))}</td><td className="py-3.5 pr-4 pl-2 text-right sm:pr-5"><button className={`${button} min-w-11 !gap-1 !px-2.5 text-xs text-accent hover:bg-tint`} aria-label={`View details for order ${o.number}`} onClick={event => { detailsButton.current = event.currentTarget; setSelection(o.number); start('details') }}><span className="hidden @min-[650px]:inline">Details</span><span className="transition-transform duration-150 ease-out group-hover/row:translate-x-0.5"><Icon name="right" size={14}/></span></button></td></tr>)}</tbody></table></div> : <Empty icon="orders" title="No orders found">Choose another date or adjust your filters.</Empty>}
            <details className="group border-t border-line">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 text-[13px] font-medium text-muted transition-colors duration-150 hover:bg-hover hover:text-ink sm:px-5 [&::-webkit-details-marker]:hidden">Net sales by payment method <span className="transition-transform group-open:rotate-180"><Icon name="chevron" size={16}/></span></summary>
              <dl className="grid gap-2 border-t border-faintline px-4 py-3 sm:grid-cols-3 sm:px-5">{totals.byMethod.map(row => <div key={row.method} className="flex items-center justify-between gap-2 rounded-xl bg-soft px-3 py-2.5 text-[13px]"><dt className="flex items-center gap-2 text-muted"><Icon name={paymentIcons[row.method]} size={16}/>{row.method}</dt><dd className="font-medium tabular-nums">{money(row.total)}</dd></div>)}</dl>
            </details>
          </section>
        </>}
        {view === 'Inventory' && (
          <InventoryView
            products={invProducts}
            setProducts={setInvProducts}
            batches={invBatches}
            setBatches={setInvBatches}
            invoices={invInvoices}
            setInvoices={setInvInvoices}
            globalQuery={search}
            notify={notify}
            expiryDays={settings.expiryWarningDays}
            lowStockDefault={settings.lowStockDefault}
          />
        )}
        {view === 'Reports' && (
          <ReportsView
            orders={orders}
            products={invProducts}
            batches={invBatches}
            expenses={invExpenses}
            setExpenses={setInvExpenses}
            currentUser={user}
            totalOf={totalOf}
            notify={notify}
          />
        )}
        {view === 'Staff' && (
          <StaffView
            staff={staffList}
            setStaff={updater => setStaffList(updater)}
            shifts={shifts}
            orders={orders}
            totalOf={totalOf}
            settings={settings}
            currentUser={user}
            isOwner={person.role === 'Owner'}
            notify={notify}
          />
        )}
        {view === 'Settings' && (
          <SettingsView settings={settings} onSave={saveSettings} currentRole={person.role} notify={notify}/>
        )}
      </main>
      </div>
      {refreshing && <><span className="sr-only" role="status">Refreshing workspace</span><RefreshSkeleton view={view}/></>}
      {!refreshing && dialog !== 'details' && (view === 'POS' || view === 'Cashier' && selected?.status === 'Awaiting' && canCheckOut) && <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 border-t border-line bg-chrome px-3 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))] @min-[820px]/workspace:hidden">
        {view === 'POS' ? <>
          <button className={`${outline} !px-2`} aria-label={`View cart, ${countOf(cart)} items`} onClick={() => { cartPanel.current?.focus({ preventScroll: true }); cartPanel.current?.scrollIntoView({ block: 'start' }) }}><Icon name="cart" size={16}/> Cart <Badge>{countOf(cart)}</Badge></button>
          <button className={`${primary} !px-2.5`} onClick={openCheckout} disabled={!cart.length || !cartAllowed}>{pays ? 'Take payment' : 'Send to cashier'}</button>
        </> : <>
          <span className="truncate font-medium whitespace-nowrap tabular-nums">{money(checkoutTotal)}</span>
          <button type="submit" form="cashier-payment" className={`${primary} !px-2.5`} disabled={busy || !paymentReady(method, amount, checkoutTotal, reference)}>{busy ? 'Recording payment…' : 'Confirm payment'}</button>
        </>}
      </div>}
      {dialog === 'details' && selected && <WorkspaceDrawer title={`Order #${selected.number}`} onClose={closeDetails}>
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-line bg-soft/60 px-4 py-3.5">
            <div><p className="font-medium text-muted">Order total</p><p className="mt-0.5 font-display text-2xl font-semibold tracking-tight tabular-nums">{money(checkoutTotal)}</p></div>
            <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <div><dt className="text-muted">Trading date</dt><dd className="mt-0.5 font-medium">{displayDate(selected.date, true)} · {selected.time}</dd></div>
            <div><dt className="text-muted">Submitted by</dt><dd className="mt-0.5 font-medium">{staffName(selected.sender)}</dd></div>
            {selected.paidBy && <><div><dt className="text-muted">Payment method</dt><dd className="mt-0.5 font-medium">{selected.method || '—'}</dd></div><div><dt className="text-muted">Payment recorded by</dt><dd className="mt-0.5 font-medium">{staffName(selected.paidBy)}</dd></div>{selected.method && selected.method !== 'Cash' && <div className="col-span-2"><dt className="text-muted">Payment reference</dt><dd className="mt-0.5 font-medium tabular-nums">{selected.reference ? tenderText(selected) : 'Not recorded'}</dd></div>}</>}
            {selected.lock && <div><dt className="text-muted">Opened by</dt><dd className="mt-0.5 font-medium">{staffName(selected.lock)}</dd></div>}
          </dl>
          <div className="border-t border-line pt-4"><h3 className="font-display text-base font-semibold">Order items</h3><Lines lines={selected.lines}/></div>
          {(selected.note || selected.refund || selected.returned) && <div className="rounded-xl border border-line bg-soft p-3.5">
            <h3 className="font-medium">{selected.status === 'Refunded' ? 'Refund recorded' : selected.status === 'Returned' ? 'Returned to sender' : 'Order note'}</h3>
            {selected.refund && <p className="mt-1 text-muted">{money(checkoutTotal)} · {selected.method} · {staffName(selected.refund.by)} · {displayDate(selected.refund.date, true)} at {selected.refund.time}</p>}
            {selected.returned && <p className="mt-1 text-muted">Returned by {staffName(selected.returned.by)} · {displayDate(selected.returned.date, true)} at {selected.returned.time}</p>}
            {selected.note && <p className="mt-1 wrap-break-word text-muted">{selected.note}</p>}
          </div>}
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <button className={outline} onClick={() => setDialog('receipt')}><Icon name="orders" size={17}/> {selected.status === 'Awaiting' ? 'Preview receipt' : 'View receipt'}</button>
            {!closings[selected.date] && selected.status === 'Paid' && rights.refund && <button className={primary} onClick={() => start('refund')}><Icon name="reply" size={17}/> Record refund</button>}
            {!closings[selected.date] && selected.status === 'Paid' && rights.void && <button className={`${button} text-muted hover:bg-soft hover:text-ink`} onClick={() => start('void')}>Void order</button>}
            {!closings[selected.date] && selected.status === 'Awaiting' && rights.manageDay && <button className={outline} onClick={() => start('cancel')}>Cancel waiting order</button>}
          </div>
          {selected.status === 'Paid' && (closings[selected.date] || !rights.refund) && <p className="text-muted">{closings[selected.date] ? 'Reopen this trading day before recording changes.' : 'Only a pharmacy manager or owner can record refunds.'}</p>}
        </div>
      </WorkspaceDrawer>}
      </div>
    </div>
    {dialog && dialog !== 'details' && <Modal key={dialog} title={titles[dialog]} busy={busy} onClose={() => setDialog(view === 'Orders' && ['void', 'refund', 'receipt', 'cancel'].includes(dialog) ? 'details' : null)}>
      {dialog === 'demo' && <DemoControls user={user} switchUser={switchStaff} members={staffList} dedicated={dedicated} setDedicated={setDedicated} shiftsOn={shiftsOn} setShiftsOn={setShiftsOn} grants={grants} setGrants={setGrants}/>}
      {dialog === 'held' && (myHolds.length ? <div className="space-y-3">
        <p className="text-muted">{!cartAllowed ? 'Held sales are read-only while the trading day is closed.' : cart.length ? 'Resuming a held sale will put your current cart on hold.' : 'Resume a draft to continue the sale. Stock is not reserved.'}</p>
        <ul className="space-y-2">{myHolds.map(hold => (
          <li key={hold.id} className="animate-arrive rounded-xl border border-line bg-soft/60 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><strong>Sale H{String(hold.id).padStart(2, '0')}</strong><Badge tone="blue">On hold</Badge></div><p className="mt-1 text-muted">{hold.time} · {countOf(hold.lines)} {countOf(hold.lines) === 1 ? 'item' : 'items'}</p></div>
              <strong className="shrink-0 tabular-nums">{money(totalOf(hold.lines))}</strong>
            </div>
            <p className="mt-2 text-muted [overflow-wrap:anywhere]">{hold.lines.map(line => `${medicineById(line.id).name} × ${line.qty}`).join(' · ')}</p>
            <div className="mt-2 flex items-center justify-end gap-2"><button className={iconButton} title="Discard held sale" aria-label={`Discard held sale H${String(hold.id).padStart(2, '0')}`} disabled={!cartAllowed} onClick={() => { setDiscardId(hold.id); start('discardHold') }}><Icon name="trash" size={17}/></button><button className={primary} disabled={!cartAllowed} onClick={() => resumeHold(hold)}><Icon name="resume" size={16}/> {cart.length ? 'Hold & resume' : 'Resume sale'}</button></div>
          </li>
        ))}</ul>
      </div> : <Empty icon="held" title="No held sales">Use Hold sale to set a cart aside and start another. Only your held carts appear here.</Empty>)}
      {dialog === 'discardHold' && <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-negative-soft px-4 py-3 text-negative">
          <span className="mt-0.5 shrink-0"><Icon name="alert" size={18}/></span>
          <div className="text-[13px] leading-5"><p className="font-medium">Discard held sale H{String(discardId).padStart(2, '0')}?</p><p className="mt-0.5 opacity-90">Its items are removed from your held sales. No order or payment was created.</p></div>
        </div>
        {(() => { const hold = heldCarts.find(item => item.id === discardId); return hold ? <div className="rounded-xl border border-line bg-soft/60 px-4 py-1"><Lines lines={hold.lines}/><div className="flex justify-between border-t border-line py-2.5 font-medium"><span className="text-[13px] text-muted">Held at {hold.time}</span><span className="tabular-nums">{money(totalOf(hold.lines))}</span></div></div> : null })()}
        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <button className={outline} disabled={busy} onClick={() => { setDiscardId(null); setDialog('held') }}>Keep sale</button>
          <button className={`${button} bg-negative-soft text-negative hover:ring-1 hover:ring-negative`} disabled={busy} onClick={discardHold}>{workingLabel('Discard sale')}</button>
        </div>
      </div>}
      {dialog === 'notifications' && <div className="space-y-2">{!alertCount && !waiting.length && !overnight && !myNotices.length ? <Empty icon="bell" title="All caught up">There are no new notifications.</Empty> : <>
        {myNotices.length > 0 && <div className="space-y-2">
          <div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-muted">Return notices</p><button className="rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-soft hover:text-ink" onClick={() => setNotices(current => current.filter(notice => notice.user !== user))}>Clear</button></div>
          {myNotices.slice().reverse().map(notice => <div key={notice.id} className="animate-arrive flex items-start gap-3 rounded-xl border border-line bg-soft/60 px-3.5 py-3 text-[13px]"><span className="mt-0.5 shrink-0 text-accent"><Icon name="reply" size={15}/></span><div className="min-w-0"><p className="leading-5 [overflow-wrap:anywhere]">{notice.message}</p><p className="mt-0.5 text-xs text-muted tabular-nums">{notice.time}</p></div></div>)}
        </div>}
        {alertCount > 0 && <button className={`${outline} w-full !justify-start`} onClick={() => { setAlertsOnly(true); setSearch(''); setCategory('All categories'); setPage(1); go('POS'); setDialog(null) }}><Icon name="alert"/> {alertCount} stock or expiry alerts</button>}{waiting.length > 0 && <button className={`${outline} w-full !justify-start`} onClick={() => { go('Cashier'); setDialog(null) }}><Icon name="clock"/> {waiting.length} waiting orders</button>}{overnight && <button className={`${outline} w-full !justify-start`} onClick={() => start('shift')}><Icon name="clock"/> Overnight shift needs attention</button>}</>}</div>}
      {dialog === 'shortcuts' && <dl className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm">{[['Focus header search', 'Ctrl / ⌘ + K'], ['Focus quick search / barcode (POS)', 'F2'], ['Add scanned medicine', 'Enter'], ['Open shortcuts', '?'], ['Close dialog', 'Esc']].map(([label, key]) => <div key={label} className="contents"><dt>{label}</dt><dd><kbd className="rounded-md border border-line bg-soft px-2 py-1 font-medium">{key}</kbd></dd></div>)}</dl>}
      {dialog === 'shift' && <form className="space-y-5" onSubmit={submitShift}>
        <div className="flex items-start gap-3 rounded-xl bg-soft px-4 py-3">
          <span className={`mt-1.5 size-2 shrink-0 rounded-full ${overnight ? 'bg-caution' : shift ? 'bg-positive motion-safe:animate-live' : 'bg-muted'}`}/>
          <div><p className="font-medium">{shift ? (overnight ? 'Overnight shift open' : 'Shift open') : 'No open shift'}</p><p className="mt-0.5 text-[13px] text-muted">{shift ? `${staffName(shift.user)} · started ${displayDate(shift.date, true)} at ${shift.opened}` : `Start a shift for ${person.name} on ${displayDate(TODAY, true)}.`}</p></div>
        </div>
        {todayClosed && !shift && <p className="rounded-lg bg-caution-soft px-3 py-2 text-[13px] text-caution">Reopen the trading day before starting a shift.</p>}
        <label className="grid gap-1.5 text-sm font-medium" htmlFor="shift-cash">{shift ? 'Closing cash counted in drawer (GH₵)' : 'Opening cash in drawer (GH₵)'}
          <span className="relative"><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">GH₵</span><input id="shift-cash" className={`${field} w-full pr-3 pl-12 font-medium tabular-nums`} inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" aria-describedby="shift-cash-hint" required/></span>
          <span id="shift-cash-hint" className="text-xs font-normal text-muted">{shift ? 'Count all cash physically in the drawer, including the float.' : 'Count the float in the drawer before the first sale.'}</span>
        </label>
        {shift && <div className="rounded-xl border border-line bg-soft/60 px-4 py-3">
          <dl className="divide-y divide-faintline text-[13px]">
            <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-muted">Opening float</dt><dd className="font-medium tabular-nums">{money(shiftOpeningTotal)}</dd></div>
            <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-muted">Net cash sales</dt><dd className="font-medium tabular-nums">{money(shiftCashNet)}</dd></div>
            <div className="flex items-center justify-between gap-3 py-1.5"><dt className="font-medium">Expected in drawer</dt><dd className="font-semibold tabular-nums">{money(shiftExpected)}</dd></div>
          </dl>
          <output aria-live="polite" className={`mt-2 flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium ${shiftDiff === null ? 'bg-panel text-muted' : shiftDiff < 0 ? 'bg-negative-soft text-negative' : shiftDiff > 0 ? 'bg-positive-soft text-positive' : 'bg-panel text-ink'}`}>
            <span>{shiftDiff === null ? 'Difference' : shiftDiff < 0 ? 'Shortage' : shiftDiff > 0 ? 'Overage' : 'Balanced'}</span>
            <strong key={shiftDiff ?? 'none'} className="animate-tick font-display text-lg font-semibold tabular-nums">{shiftDiff === null ? '—' : `${shiftDiff > 0 ? '+' : shiftDiff < 0 ? '−' : ''}${money(Math.abs(shiftDiff))}`}</strong>
          </output>
          <p className="mt-2 text-xs leading-5 text-muted">Ties to paid cash sales, cash refunds and opening float on the Orders page.</p>
        </div>}
        <label className="grid gap-1.5 text-sm font-medium" htmlFor="shift-password">Account password
          <input id="shift-password" type="password" className={`${field} w-full`} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Re-enter your password" aria-describedby="shift-password-hint" required/>
          <span id="shift-password-hint" className="text-xs font-normal text-muted">Re-enter your password to verify it is you. Demo password: <span className="font-medium text-ink">{demoCredentials.password}</span></span>
        </label>
        {errorMessage}
        <button className={`${primary} w-full`} disabled={busy || (todayClosed && !shift)}>{workingLabel(shift ? 'Verify and close shift' : 'Verify and open shift')}</button>
      </form>}
      {dialog === 'payment' && <form className="space-y-5" onSubmit={e => { e.preventDefault(); const payment = validatePayment(cartTotal); if (payment) finishCart(payment) }}>
        <p className="flex items-center justify-between rounded-xl bg-soft px-4 py-3 text-[13px] font-medium"><span>Total payable</span><span className="font-display text-lg font-semibold text-accent tabular-nums">{money(cartTotal)}</span></p>
        <PaymentFields method={method} setMethod={setMethod} amount={amount} setAmount={setAmount} reference={reference} setReference={setReference} total={cartTotal} disabled={busy} enabled={enabledMethods}/>
        {errorMessage}
        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <button type="button" className={outline} disabled={busy} onClick={() => setDialog(null)}>Cancel</button>
          <button type="submit" className={primary} disabled={busy || !paymentReady(method, amount, cartTotal, reference)}>{workingLabel('Confirm payment')}</button>
        </div>
      </form>}
      {dialog === 'send' && <div className="space-y-5">
        <p className="text-[13px] leading-5 text-muted">Send order #{nextNumber} to the cashier queue. It will wait there until the cashier collects payment.</p>
        <div className="rounded-xl border border-line bg-soft/60 px-4 py-1"><Lines lines={cart}/><div className="flex justify-between border-t border-line py-2.5 font-medium"><span className="text-[13px] text-muted">{countOf(cart)} {countOf(cart) === 1 ? 'item' : 'items'}</span><span className="tabular-nums">{money(cartTotal)}</span></div></div>
        {errorMessage}
        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <button type="button" className={outline} disabled={busy} onClick={() => setDialog(null)}>Go back</button>
          <button type="button" className={primary} disabled={busy} onClick={() => finishCart()}><Icon name="arrow" size={17}/>{workingLabel('Send order')}</button>
        </div>
      </div>}
      {dialog === 'clear' && <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-negative-soft px-4 py-3 text-negative">
          <span className="mt-0.5 shrink-0"><Icon name="alert" size={18}/></span>
          <div className="text-[13px] leading-5"><p className="font-medium">Remove {countOf(cart)} {countOf(cart) === 1 ? 'item' : 'items'} from this sale?</p><p className="mt-0.5 opacity-90">This empties the cart. No order is created and stock does not change.</p></div>
        </div>
        {cart.length > 0 && <div className="rounded-xl border border-line bg-soft/60 px-4 py-1"><Lines lines={cart}/><div className="flex justify-between border-t border-line py-2.5 font-medium"><span className="text-[13px] text-muted">Total removed</span><span className="tabular-nums">{money(cartTotal)}</span></div></div>}
        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <button className={outline} disabled={busy} onClick={() => setDialog(null)}>Keep items</button>
          <button className={`${button} bg-negative-soft text-negative hover:ring-1 hover:ring-negative`} disabled={busy} onClick={() => perform(() => { setCart([]); setDialog(null); notify('Cart cleared.') })}><Icon name="trash" size={16}/>{workingLabel('Clear cart')}</button>
        </div>
      </div>}
      {dialog === 'return' && selected && (() => {
        const toCart = cart.length === 0
        const holdPreview = `H${String(holdSequence.current + 1).padStart(2, '0')}`
        return <form className="space-y-5" onSubmit={event => { event.preventDefault(); changeOrder('return') }}>
          <div className="rounded-xl bg-soft px-4 pt-3.5 pb-1">
            <div className="flex items-start justify-between gap-3 pb-1">
              <div><p className="font-medium">Order #{selected.number}</p><p className="mt-0.5 text-[13px] text-muted">Sent by {staffName(selected.sender)} · <span className="tabular-nums">{selected.time}</span></p></div>
              <span className="shrink-0 font-display text-lg font-semibold tabular-nums">{money(checkoutTotal)}</span>
            </div>
            <Lines lines={selected.lines}/>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-line bg-soft/60 px-4 py-3">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-panel text-accent"><Icon name="reply" size={16}/></span>
            <div className="min-w-0 text-[13px] leading-5">
              <p className="font-medium text-ink">This order will be marked Returned</p>
              <p className="mt-0.5 text-muted">{toCart ? 'Your cart is empty, so the items go straight back into your cart.' : `Your cart has ${countOf(cart)} ${countOf(cart) === 1 ? 'item' : 'items'}, so the items go to held sales as ${holdPreview}.`} {selected.sender === user ? 'You will get a notice in the bell menu.' : `${staffName(selected.sender)} will get a notice in the bell menu.`}</p>
            </div>
          </div>
          <label className="grid gap-1.5 text-sm font-medium">Reason for return
            <textarea className={`${field} min-h-24 w-full py-2`} value={note} onChange={e => setNote(e.target.value)} required placeholder="Tell the sender why the order is coming back…"/>
          </label>
          {errorMessage}
          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <button type="button" className={outline} disabled={busy} onClick={() => setDialog(null)}>Keep order</button>
            <button type="submit" className={primary} disabled={busy || !note.trim()}><Icon name="reply" size={17}/>{workingLabel('Return order')}</button>
          </div>
        </form>
      })()}
      {(['void', 'cancel', 'reopen'] as const).map(kind => dialog === kind && <form key={kind} className="space-y-5" onSubmit={e => { e.preventDefault(); if (kind === 'reopen') reopenDay(); else changeOrder(kind) }}>
        {kind !== 'reopen' && selected && <div className="flex items-start justify-between gap-3 rounded-xl bg-soft px-4 py-3">
          <div><p className="font-medium">Order #{selected.number}</p><p className="mt-0.5 text-[13px] text-muted">Sent by {staffName(selected.sender)} · {countOf(selected.lines)} {countOf(selected.lines) === 1 ? 'item' : 'items'}</p></div>
          <span className="shrink-0 font-display text-lg font-semibold tabular-nums">{money(checkoutTotal)}</span>
        </div>}
        <p className="text-[13px] leading-5 text-muted">{kind === 'reopen' ? `Allow changes again for ${displayDate(date, true)}? Reopened days can take new orders and payments.` : kind === 'void' ? 'Voiding marks this paid order as Voided. It no longer counts toward net sales.' : 'Cancelling removes this waiting order from the cashier queue. The customer must be served again.'}</p>
        <label className="grid gap-1.5 text-sm font-medium">Reason
          <textarea className={`${field} min-h-24 w-full py-2`} value={note} onChange={e => setNote(e.target.value)} required placeholder={kind === 'void' ? 'Why is this order being voided?' : kind === 'cancel' ? 'Why is this order being cancelled?' : 'Why is the day being reopened?'}/>
        </label>
        {errorMessage}
        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <button type="button" className={outline} disabled={busy} onClick={() => setDialog(view === 'Orders' && kind !== 'reopen' ? 'details' : null)}>Go back</button>
          <button type="submit" className={primary} disabled={busy || !note.trim()}>{workingLabel(kind === 'void' ? 'Void order' : kind === 'cancel' ? 'Cancel waiting order' : 'Reopen day')}</button>
        </div>
      </form>)}
      {dialog === 'refund' && selected && <form className="space-y-4" onSubmit={e => { e.preventDefault(); changeOrder('refund') }}>
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-soft px-4 py-3">
          <div><p className="font-medium">Order #{selected.number}</p><p className="text-muted">Original payment: {selected.method || 'Not recorded'}</p></div><span className="font-display text-xl font-semibold text-accent">{money(checkoutTotal)}</span>
        </div>
        {!refundReview ? <><p className="text-muted">This records a full refund against the original payment method.</p><label className="grid gap-2 font-medium">Refund reason<textarea className={`${field} min-h-24 py-2`} value={note} onChange={e => setNote(e.target.value)} required placeholder="Why is the order being refunded?"/></label></> :
          <div key="review" className="animate-arrive space-y-3"><div className="rounded-xl border border-line p-3.5"><p className="font-medium">Refund reason</p><p className="mt-1 wrap-break-word text-muted">{note.trim()}</p></div><p className="rounded-xl bg-caution-soft p-3.5 text-caution">Confirm only after returning the payment outside RayPos. This demo records the refund but does not move money.</p></div>}
        {errorMessage}
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
          <button type="button" className={outline} disabled={busy} onClick={() => refundReview ? setRefundReview(false) : setDialog('details')}>{refundReview ? 'Edit reason' : 'Cancel'}</button>
          <button type="submit" className={primary} disabled={busy || !note.trim()}>{workingLabel(refundReview ? 'Confirm refund' : 'Review refund')}</button>
        </div>
      </form>}
      {dialog === 'receipt' && selected && <div className="space-y-5">
        <div data-print className="relative isolate mx-auto w-full max-w-[300px] overflow-hidden rounded-xl border border-line bg-panel px-5 py-6 text-[12px] leading-5 text-ink">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 grid place-items-center"><span className="-rotate-[28deg] font-display text-[52px] leading-none font-semibold tracking-[-0.04em] text-ink/[0.05] select-none">RayPos</span></div>
          <header className="text-center">
            <p className="font-display text-[17px] leading-tight font-semibold tracking-[-0.02em]">{settings.pharmacyName}</p>
            {settings.receiptHeader && <p className="mt-0.5 text-muted">{settings.receiptHeader}</p>}
            <p className="mt-1 text-muted">{settings.address}</p>
            <p className="text-muted tabular-nums">{settings.phone}</p>
          </header>
          <div className="my-3.5 border-t border-dashed border-line"/>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[11px]">
            <dt className="text-muted">Receipt</dt><dd className="text-right font-medium tabular-nums">{receiptId(selected)}</dd>
            <dt className="text-muted">Order</dt><dd className="text-right font-medium tabular-nums">#{selected.number}</dd>
            <dt className="text-muted">Date</dt><dd className="text-right font-medium tabular-nums">{displayDate(selected.date, true)} · {selected.time}</dd>
            <dt className="text-muted">Served by</dt><dd className="text-right font-medium">{staffName(selected.sender)}</dd>
            {selected.paidBy && <><dt className="text-muted">Cashier</dt><dd className="text-right font-medium">{staffName(selected.paidBy)}</dd></>}
            <dt className="text-muted">Status</dt><dd className="text-right font-medium">{selected.status}</dd>
          </dl>
          <div className="my-3.5 border-t border-dashed border-line"/>
          <ul className="space-y-2">
            {selected.lines.map(line => { const m = medicineById(line.id); return <li key={line.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3">
              <span className="min-w-0 break-words font-medium">{m.name}<span className="block text-[11px] text-muted tabular-nums">{m.strength}</span></span>
              <span className="text-right tabular-nums"><span className="block font-medium">{money(m.price * line.qty)}</span><span className="block text-[11px] text-muted">{line.qty} × {money(m.price)}</span></span>
            </li> })}
          </ul>
          <div className="my-3.5 border-t border-dashed border-line"/>
          <dl className="space-y-1.5 text-[12px]">
            {selected.method && <div className="flex justify-between gap-3"><dt className="text-muted">Payment</dt><dd className="font-medium">{selected.method}</dd></div>}
            {selected.method === 'MoMo' && <div className="flex justify-between gap-3"><dt className="text-muted">MoMo transaction</dt><dd className="font-medium tabular-nums">{selected.reference ? `ID ···${selected.reference}` : '—'}</dd></div>}
            {selected.method === 'Card' && <div className="flex justify-between gap-3"><dt className="text-muted">Card</dt><dd className="font-medium tabular-nums">{selected.reference ? `Ref ${selected.reference}` : '—'}</dd></div>}
            <div className="flex justify-between gap-3 border-t border-line pt-2 text-[14px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(checkoutTotal)}</dd></div>
            {selected.method === 'Cash' && selected.received !== undefined && <><div className="flex justify-between gap-3"><dt className="text-muted">Cash tendered</dt><dd className="font-medium tabular-nums">{money(selected.received)}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Change given</dt><dd className="font-medium tabular-nums">{money(diffOf(selected.received, checkoutTotal))}</dd></div></>}
          </dl>
          {selected.status === 'Awaiting' && <p className="mt-3 rounded-md bg-caution-soft px-2.5 py-1.5 text-center text-[11px] font-medium text-caution">Unpaid preview · payment has not been collected.</p>}
          {selected.note && <p className="mt-3 break-words text-[11px] text-muted">Note: {selected.note}</p>}
          <div className="my-3.5 border-t border-dashed border-line"/>
          <footer className="text-center text-[11px] text-muted">
            {settings.receiptFooter && <p className="font-medium text-ink">{settings.receiptFooter}</p>}
            <p className="mt-2 text-[10px] font-medium tracking-[0.18em] uppercase">Powered by RayPos</p>
          </footer>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button className={`${primary} w-full sm:flex-1`} onClick={() => window.print()}><Icon name="print" size={17}/> {selected.status === 'Awaiting' ? 'Print preview' : 'Print receipt'}</button>
          <button className={`${outline} w-full sm:w-auto`} onClick={() => setDialog(view === 'Orders' ? 'details' : null)}>{view === 'Orders' ? 'Back to details' : 'Close'}</button>
        </div>
      </div>}
      {dialog === 'close' && <form className="space-y-4" onSubmit={submitDay}>
        <div className="flex flex-wrap gap-2">{['Resolve orders', 'Count cash', 'Review & close'].map((label, i) => <Badge key={label} tone={step === i + 1 ? 'blue' : 'neutral'}>{i + 1}. {label}</Badge>)}</div>
        {step === 1 && date === TODAY && heldCarts.length > 0 && <p className="rounded-lg bg-tint px-3 py-2 text-accent">Held sales are drafts. The {heldCarts.length} on hold won’t count toward close-out totals.</p>}
        {step === 1 && <><p className="text-muted">Resolve all waiting orders and close all open shifts before closing {displayDate(date, true)}.</p><ul className="space-y-2"><li><Badge tone={dayWaiting.length ? 'warning' : 'good'}>{dayWaiting.length} waiting {dayWaiting.length === 1 ? 'order' : 'orders'}</Badge></li><li><Badge tone={activeShifts.length ? 'warning' : 'good'}>{activeShifts.length} open {activeShifts.length === 1 ? 'shift' : 'shifts'}</Badge></li></ul>{activeShifts.length > 0 && <p className="text-muted">Open shifts: {activeShifts.map(s => staffName(s.user)).join(', ')}. Each staff member can close their own shift.</p>}{dayWaiting.length > 0 && <button type="button" className={outline} onClick={() => { setStatusFilter('Awaiting'); setStaffFilter('All staff'); setOrderSearch(''); setDialog(null) }}>Review waiting orders</button>}</>}
        {step === 2 && <><p className="text-muted">Count the cash physically on hand. Expected cash is revealed after you enter your count.</p><label className="grid gap-2 font-medium">Counted cash (GH₵)<input className={field} inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" required/></label></>}
        {step === 3 && <><dl className="space-y-2 rounded-xl bg-soft p-3">{[['Counted cash', money(amountValue(amount))], ['Expected cash', money(expected)], ['Difference', money(diffOf(amountValue(amount), expected))]].map(([key, value]) => <div className="flex justify-between gap-3" key={key}><dt>{key}</dt><dd className="font-medium">{value}</dd></div>)}</dl><label className="grid gap-2 font-medium">Reconciliation note {diffOf(amountValue(amount), expected) ? '(required)' : '(optional)'}<textarea className={`${field} min-h-20 py-2`} value={note} onChange={e => setNote(e.target.value)} required={diffOf(amountValue(amount), expected) !== 0}/></label><p className="text-muted">Confirming makes this trading day read-only.</p></>}
        {errorMessage}<button className={primary} disabled={busy || dayWaiting.length > 0 || activeShifts.length > 0}>{workingLabel(step === 3 ? 'Confirm and close day' : step === 2 ? 'Reveal expected cash' : 'Continue to cash count')}</button>
      </form>}
      {dialog === 'summary' && closings[date] && <div className="space-y-4"><div data-print className="space-y-2 rounded-xl border border-line p-4"><h3 className="font-display text-lg font-semibold">RayPos · Trading day summary</h3><p>{displayDate(date)} · Closed by {staffName(closings[date].by)} at {closings[date].time}</p><dl className="space-y-1 border-t border-line pt-2">{[['Net sales', money(totals.net)], ...totals.byMethod.map(row => [row.method, money(row.total)]), ['Items sold', totals.items], ['Voids', totals.voids], ['Refunds', money(totals.refunds)], ['Counted cash', money(closings[date].counted)], ['Expected cash', money(closings[date].expected)], ['Difference', money(diffOf(closings[date].counted, closings[date].expected))]].map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>{closings[date].note && <p className="border-t border-line pt-2">Note: {closings[date].note}</p>}</div><button className={primary} onClick={() => window.print()}><Icon name="print" size={17}/> Print summary</button></div>}
    </Modal>}
    {toast && <div key={toast.key} role={toast.error ? 'alert' : 'status'} aria-live={toast.error ? 'assertive' : 'polite'} className={`fixed right-[max(16px,env(safe-area-inset-right))] top-[calc(68px+env(safe-area-inset-top))] z-40 w-[min(360px,calc(100%-32px))] animate-drop overflow-hidden rounded-xl border text-[13px] ${toast.error ? 'border-negative/30 bg-negative-soft text-negative' : 'border-accent/25 bg-tint text-ink'}`}>
      <div className="flex items-start gap-2.5 px-4 py-3">
        <span className={`mt-0.5 shrink-0 ${toast.error ? 'text-negative' : 'text-accent'}`}><Icon name={toast.error ? 'alert' : 'check'} size={16}/></span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-5">{toast.title}</p>
          {toast.detail && <p className={`mt-0.5 truncate text-xs leading-5 ${toast.error ? 'text-negative/90' : 'text-muted'}`}>{toast.detail}</p>}
        </div>
        {toast.action && <button type="button" className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-accent underline underline-offset-2 hover:bg-panel" onClick={() => { toast.action?.run(); setToast(undefined) }}>{toast.action.label}</button>}
        <button className={`grid size-7 shrink-0 place-items-center rounded-md ${toast.error ? 'text-negative hover:bg-negative/10' : 'text-muted hover:bg-panel hover:text-ink'}`} aria-label="Dismiss notification" onClick={() => setToast(undefined)}><Icon name="x" size={14}/></button>
      </div>
      <span aria-hidden="true" className="block h-[3px] origin-left animate-timer bg-current/40" style={{ animationDuration: `${toast.duration}ms` }}/>
    </div>}
  </div>
}
