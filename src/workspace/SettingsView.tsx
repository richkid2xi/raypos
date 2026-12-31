import { useMemo, useState, type ReactNode } from 'react'
import { Bell, Clock, CreditCard, Palette, Receipt, ShieldCheck, Store } from 'lucide-react'

import { methods, type AppSettings, type Method, type PermissionKey, type Role } from './domain'
import { ActionButton, InlineError, PageHeader, StatusBadge, btnOutline, inputBase } from './ui'

type SectionId = 'profile' | 'receipt' | 'checkout' | 'shifts' | 'stock' | 'roles' | 'appearance'

const sections: { id: SectionId; label: string; icon: ReactNode }[] = [
  { id: 'profile', label: 'Pharmacy profile', icon: <Store className="size-4" aria-hidden /> },
  { id: 'receipt', label: 'Receipt', icon: <Receipt className="size-4" aria-hidden /> },
  { id: 'checkout', label: 'Checkout', icon: <CreditCard className="size-4" aria-hidden /> },
  { id: 'shifts', label: 'Shifts', icon: <Clock className="size-4" aria-hidden /> },
  { id: 'stock', label: 'Stock alerts', icon: <Bell className="size-4" aria-hidden /> },
  { id: 'roles', label: 'Roles and permissions', icon: <ShieldCheck className="size-4" aria-hidden /> },
  { id: 'appearance', label: 'Appearance', icon: <Palette className="size-4" aria-hidden /> },
]

const roleOrder: Role[] = ['Owner', 'Pharmacy Manager', 'Pharmacist', 'MCA', 'Cashier']
const permissionLabels: [PermissionKey, string][] = [
  ['pos', 'Sell on POS'],
  ['takePayment', 'Take payment'],
  ['voidOrder', 'Void orders'],
  ['refundOrder', 'Refund orders'],
  ['manageDay', 'Manage trading day'],
  ['inventoryView', 'View inventory'],
  ['inventoryWrite', 'Edit inventory'],
  ['reports', 'View reports'],
  ['staff', 'Manage staff'],
  ['settings', 'Manage settings'],
]

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`flex min-h-11 items-start justify-between gap-4 rounded-xl border border-line bg-panel px-3.5 py-3 text-sm ${disabled ? 'opacity-60' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className="block font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-5 text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" disabled={disabled} className="mt-0.5 size-5 shrink-0 accent-[var(--brand)]" checked={checked} onChange={e => onChange(e.target.checked)} />
    </label>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-[13px] font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs leading-5 text-muted">{hint}</span>}
    </label>
  )
}

export function SettingsView({
  settings,
  onSave,
  currentRole,
  notify,
}: {
  settings: AppSettings
  onSave: (next: AppSettings) => void
  currentRole: Role
  notify: (msg: string, options?: boolean | { error?: boolean; detail?: string; action?: { label: string; run: () => void }; duration?: number }) => void
}) {
  const [section, setSection] = useState<SectionId>('profile')
  const [draft, setDraft] = useState<AppSettings>(settings)
  const [error, setError] = useState<string | null>(null)
  const isOwner = currentRole === 'Owner'
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(settings), [draft, settings])

  function update(changes: Partial<AppSettings>) {
    setDraft(current => ({ ...current, ...changes }))
    setError(null)
  }

  function setPermission(role: Role, key: PermissionKey, value: boolean) {
    if (!isOwner || role === 'Owner') return
    setDraft(current => ({
      ...current,
      rolePermissions: {
        ...current.rolePermissions,
        [role]: { ...current.rolePermissions[role], [key]: value },
      },
    }))
  }

  function toggleMethod(method: Method, checked: boolean) {
    const next = { ...draft.paymentMethods, [method]: checked }
    if (!methods.some(m => next[m])) {
      notify('Keep at least one payment method enabled.', true)
      return
    }
    update({ paymentMethods: next })
  }

  function save() {
    if (!draft.pharmacyName.trim()) { setError('Enter the pharmacy name.'); return }
    if (!draft.phone.trim()) { setError('Enter the pharmacy phone number.'); return }
    if (!draft.address.trim()) { setError('Enter the pharmacy address.'); return }
    if (!Number.isFinite(draft.lowStockDefault) || draft.lowStockDefault < 0) { setError('Low stock alert must be 0 or more.'); return }
    if (!Number.isFinite(draft.expiryWarningDays) || draft.expiryWarningDays < 1) { setError('Expiry warning days must be at least 1.'); return }
    if (!methods.some(m => draft.paymentMethods[m])) { setError('Enable at least one payment method.'); return }
    if (!dirty) return
    setError(null)
    onSave({ ...draft, pharmacyName: draft.pharmacyName.trim(), phone: draft.phone.trim(), address: draft.address.trim(), logoText: draft.logoText.trim().slice(0, 4).toUpperCase() || 'RP', receiptHeader: draft.receiptHeader.trim(), receiptFooter: draft.receiptFooter.trim() })
    setDraft(prev => ({ ...prev, pharmacyName: prev.pharmacyName.trim(), phone: prev.phone.trim(), address: prev.address.trim() }))
    notify('Settings saved', { detail: 'Changes are active right away.' })
  }

  function discard() {
    setDraft(settings)
    setError(null)
  }

  return (
    <div className="space-y-3">
      <PageHeader title="Settings" />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-[860px]/workspace:grid-cols-[224px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="min-w-0 rounded-xl border border-line bg-panel p-1.5">
          <ul className="flex w-full gap-1 overflow-x-auto rp-no-scrollbar @min-[860px]/workspace:flex-col">
            {sections.map(item => {
              const active = section === item.id
              return (
                <li key={item.id} className="shrink-0 @min-[860px]/workspace:shrink">
                  <button
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSection(item.id)}
                    className={`flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold whitespace-nowrap transition-colors duration-150 ${active ? 'bg-primary text-white' : 'text-muted hover:bg-soft hover:text-ink'}`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-3">
          <section className="rounded-xl border border-line bg-panel p-4 sm:p-5">
            {section === 'profile' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">Pharmacy profile</h2>
                  <p className="mt-0.5 text-xs text-muted">Shown on receipts and printed documents.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Pharmacy name">
                    <input className={inputBase} value={draft.pharmacyName} onChange={e => update({ pharmacyName: e.target.value })}/>
                  </Field>
                  <Field label="Phone">
                    <input className={`${inputBase} font-mono`} value={draft.phone} onChange={e => update({ phone: e.target.value })}/>
                  </Field>
                  <Field label="Address / branch">
                    <input className={inputBase} value={draft.address} onChange={e => update({ address: e.target.value })}/>
                  </Field>
                  <Field label="Receipt initials" hint="Up to 4 letters, shown in the receipt logo block.">
                    <input className={`${inputBase} font-mono uppercase`} maxLength={4} value={draft.logoText} onChange={e => update({ logoText: e.target.value.toUpperCase() })}/>
                  </Field>
                </div>
              </div>
            )}

            {section === 'receipt' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">Receipt</h2>
                  <p className="mt-0.5 text-xs text-muted">Text that prints above and below every receipt.</p>
                </div>
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
                  <div className="space-y-3">
                    <Field label="Receipt header">
                      <input className={inputBase} value={draft.receiptHeader} onChange={e => update({ receiptHeader: e.target.value })}/>
                    </Field>
                    <Field label="Receipt footer">
                      <textarea className={`${inputBase} !h-auto min-h-24 py-2`} value={draft.receiptFooter} onChange={e => update({ receiptFooter: e.target.value })}/>
                    </Field>
                    <p className="text-xs leading-5 text-muted">The receipt also shows the pharmacy name, address and phone from the profile.</p>
                  </div>
                  <div className="rounded-xl border border-line bg-soft/50 p-3">
                    <p className="mb-2 text-[13px] font-semibold text-muted">Live preview</p>
                    <div className="mx-auto w-full max-w-[220px] rounded-lg border border-line bg-panel px-3 py-4 text-[11px] leading-5 text-ink">
                      <div className="text-center">
                        <span className="mx-auto grid size-8 place-items-center rounded-md bg-primary text-[12px] font-bold text-white">{draft.logoText || 'RP'}</span>
                        <p className="mt-1.5 font-semibold">{draft.pharmacyName || 'Pharmacy name'}</p>
                        <p className="text-muted">{draft.address || 'Address'}</p>
                        <p className="font-mono text-muted">{draft.phone || 'Phone'}</p>
                        {draft.receiptHeader && <p className="mt-1 text-muted">{draft.receiptHeader}</p>}
                      </div>
                      <div className="my-2.5 border-t border-dashed border-line"/>
                      <div className="flex justify-between gap-2 font-mono"><span className="text-muted">Receipt</span><span>RP-20261228-1041</span></div>
                      <div className="flex justify-between gap-2"><span>Paracetamol 500 mg × 1</span><span className="font-mono">GH₵ 5.00</span></div>
                      <div className="flex justify-between gap-2 border-t border-line pt-1.5 font-semibold"><span>Total</span><span className="font-mono">GH₵ 5.00</span></div>
                      <div className="my-2.5 border-t border-dashed border-line"/>
                      {draft.receiptFooter && <p className="text-center text-[10px] leading-4 text-muted">{draft.receiptFooter}</p>}
                      <p className="mt-2 text-center text-[9px] font-semibold tracking-widest text-muted uppercase">Powered by RayPos</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === 'checkout' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">Checkout</h2>
                  <p className="mt-0.5 text-xs text-muted">How sales reach the cashier and how customers can pay.</p>
                </div>
                <Toggle label="Dedicated cashier" hint="Send unpaid sales to the cashier queue instead of taking payment on the POS." checked={draft.dedicatedCashier} onChange={value => update({ dedicatedCashier: value })}/>
                <div>
                  <p className="text-sm font-semibold text-ink">Payment methods</p>
                  <p className="mt-0.5 text-xs text-muted">Turn off methods you do not accept at the counter.</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {methods.map(method => (
                      <label key={method} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-panel px-3 text-sm font-medium text-ink">
                        <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={draft.paymentMethods[method]} onChange={e => toggleMethod(method, e.target.checked)}/>
                        {method === 'MoMo' ? 'Mobile Money' : method}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {section === 'shifts' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">Shifts</h2>
                  <p className="mt-0.5 text-xs text-muted">Rules for opening, closing and overnight shifts.</p>
                </div>
                <div className="space-y-2">
                  <Toggle label="Require shifts" hint="Staff must open a shift before they can create sales or take payment." checked={draft.shiftsEnabled} onChange={value => update({ shiftsEnabled: value })}/>
                  <Toggle label="Opening cash required" hint="Ask for the float in the drawer when a shift opens." checked={draft.openingCashRequired} onChange={value => update({ openingCashRequired: value })}/>
                  <Toggle label="Warn on overnight shifts" hint="Show a warning when a shift stays open past midnight." checked={draft.overnightWarning} onChange={value => update({ overnightWarning: value })}/>
                </div>
              </div>
            )}

            {section === 'stock' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">Stock alerts</h2>
                  <p className="mt-0.5 text-xs text-muted">Defaults used for new products and expiry warnings.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Low stock level (units)" hint="Default reorder level when you add a product.">
                    <input type="number" min="0" className={`${inputBase} font-mono`} value={draft.lowStockDefault} onChange={e => update({ lowStockDefault: Number(e.target.value) })}/>
                  </Field>
                  <Field label="Expiry warning (days)" hint="Batches expiring within this many days are flagged.">
                    <input type="number" min="1" className={`${inputBase} font-mono`} value={draft.expiryWarningDays} onChange={e => update({ expiryWarningDays: Number(e.target.value) })}/>
                  </Field>
                </div>
              </div>
            )}

            {section === 'roles' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-ink">Roles and permissions</h2>
                    <p className="mt-0.5 text-xs text-muted">{isOwner ? 'Tick a permission to allow it for that role.' : 'Only the Owner can edit roles and permissions.'}</p>
                  </div>
                  {!isOwner && <StatusBadge tone="grey">Read only</StatusBadge>}
                </div>
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="rp-thead border-b border-line text-xs">
                      <tr>
                        <th scope="col" className="px-3 py-2.5 font-semibold">Permission</th>
                        {roleOrder.map(role => <th key={role} scope="col" className="px-2 py-2.5 text-center font-semibold whitespace-nowrap">{role}</th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-faintline">
                      {permissionLabels.map(([key, label]) => (
                        <tr key={key} className="hover:bg-hover">
                          <th scope="row" className="px-3 py-2.5 text-left text-[13px] font-medium text-ink">{label}</th>
                          {roleOrder.map(role => {
                            const locked = !isOwner || role === 'Owner'
                            const checked = role === 'Owner' ? true : draft.rolePermissions[role][key]
                            return (
                              <td key={role} className="px-2 py-2 text-center">
                                <input
                                  type="checkbox"
                                  aria-label={`${label} for ${role}`}
                                  checked={checked}
                                  disabled={locked}
                                  onChange={e => setPermission(role, key, e.target.checked)}
                                  className={`size-4 accent-[var(--brand)] ${locked ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'}`}
                                />
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {isOwner && <p className="text-xs leading-5 text-muted">Owner permissions stay on so the pharmacy cannot lock itself out.</p>}
              </div>
            )}

            {section === 'appearance' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">Appearance</h2>
                  <p className="mt-0.5 text-xs text-muted">Choose how the workspace looks. System follows your device setting.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {([
                    ['light', 'Light', 'Bright counters and clear paper-white panels.'],
                    ['dark', 'Dark', 'Low-light comfort for evening shifts.'],
                    ['system', 'System', 'Matches your device light or dark setting.'],
                  ] as const).map(([value, label, hint]) => (
                    <label key={value} className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition-colors ${draft.appearance === value ? 'border-primary bg-tint' : 'border-line bg-panel hover:bg-soft'}`}>
                      <input type="radio" name="appearance" className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" checked={draft.appearance === value} onChange={() => update({ appearance: value })}/>
                      <span>
                        <span className="block font-semibold text-ink">{label}</span>
                        <span className="mt-0.5 block text-xs leading-5 text-muted">{hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </section>

          {dirty && (
            <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-panel px-4 py-3 shadow-none">
              <p className="text-sm font-medium text-ink">You have unsaved changes.</p>
              <div className="flex items-center gap-2">
                <button type="button" className={btnOutline} onClick={discard}>Discard</button>
                <ActionButton variant="primary" onClick={save}>Save changes</ActionButton>
              </div>
            </div>
          )}
          {error && <InlineError message={error}/>}
        </div>
      </div>
    </div>
  )
}
