import { useMemo, useState, type FormEvent } from 'react'
import { Plus, UserPlus } from 'lucide-react'

import type { AppSettings, Order, Role, Shift, StaffId, StaffMember } from './domain'
import {
  ActionButton,
  ActionMenu,
  DataTable,
  Dialog,
  Drawer,
  InlineError,
  MetricBand,
  PageHeader,
  SelectMenu,
  StatusBadge,
  Toolbar,
  btnOutline,
  inputBase,
  type Column,
} from './ui'
import { Dropdown } from './workspace-ui'

const roles: Role[] = ['Owner', 'Pharmacy Manager', 'Pharmacist', 'MCA', 'Cashier']
const money = (value: number) => `${value < 0 ? '−' : ''}GH₵ ${Math.abs(value).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtDate = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
const initials = (name: string) => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

type StatusFilter = 'all' | 'on_shift' | 'inactive'
type DrawerState =
  | { kind: 'view'; id: StaffId; tab: 'profile' | 'access' | 'activity' }
  | { kind: 'add' }
  | { kind: 'deactivate'; id: StaffId }
  | null

export function StaffView({
  staff,
  setStaff,
  shifts,
  orders,
  totalOf,
  settings,
  currentUser,
  isOwner,
  notify,
}: {
  staff: StaffMember[]
  setStaff: (updater: (previous: StaffMember[]) => StaffMember[]) => void
  shifts: Shift[]
  orders: Order[]
  totalOf: (lines: { id: number; qty: number }[]) => number
  settings: AppSettings
  currentUser: StaffId
  isOwner: boolean
  notify: (msg: string, options?: boolean | { error?: boolean; detail?: string; action?: { label: string; run: () => void }; duration?: number }) => void
}) {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [drawer, setDrawer] = useState<DrawerState>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', role: 'MCA' as Role })
  const [pin, setPin] = useState('')
  const [addForm, setAddForm] = useState({ name: '', phone: '', role: 'MCA' as Role, pin: '', canTakePayment: false })

  const openShiftOf = (id: StaffId) => shifts.find(s => s.user === id && !s.closed)
  const isOnShift = (id: StaffId) => Boolean(openShiftOf(id))
  const isLastOwner = (member: StaffMember) =>
    member.role === 'Owner' && member.active && staff.filter(m => m.role === 'Owner' && m.active).length <= 1

  const counts = useMemo(() => ({
    total: staff.length,
    onShift: staff.filter(m => isOnShift(m.id)).length,
    inactive: staff.filter(m => !m.active).length,
  }), [staff, shifts])

  const filtered = useMemo(() => staff.filter(member => {
    const q = search.trim().toLowerCase()
    const matchesQ = !q || `${member.name} ${member.phone} ${member.role}`.toLowerCase().includes(q)
    const matchesRole = roleFilter === 'all' || member.role === roleFilter
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'on_shift' ? isOnShift(member.id) : !member.active)
    return matchesQ && matchesRole && matchesStatus
  }), [staff, search, roleFilter, statusFilter, shifts])

  const drawerMember = drawer && 'id' in drawer ? staff.find(m => m.id === drawer.id) ?? null : null

  function openMember(member: StaffMember, tab: 'profile' | 'access' | 'activity' = 'profile') {
    setFormError(null)
    setPin('')
    setProfileForm({ name: member.name, phone: member.phone, role: member.role })
    setDrawer({ kind: 'view', id: member.id, tab })
  }

  function openAdd() {
    setFormError(null)
    setAddForm({ name: '', phone: '', role: 'MCA', pin: '', canTakePayment: false })
    setDrawer({ kind: 'add' })
  }

  function updateMember(id: StaffId, changes: Partial<StaffMember>) {
    setStaff(previous => previous.map(m => m.id === id ? { ...m, ...changes } : m))
  }

  function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!drawerMember) return
    if (!profileForm.name.trim()) { setFormError('Enter the staff name.'); return }
    if (!profileForm.phone.trim()) { setFormError('Enter a phone number.'); return }
    if (profileForm.role !== drawerMember.role && !isOwner) { setFormError('Only the Owner can change roles.'); return }
    if (drawerMember.role === 'Owner' && profileForm.role !== 'Owner' && isLastOwner(drawerMember)) {
      setFormError('The last active Owner cannot lose the Owner role.')
      return
    }
    setFormError(null)
    updateMember(drawerMember.id, { name: profileForm.name.trim(), phone: profileForm.phone.trim(), role: profileForm.role })
    notify('Profile saved', { detail: `${profileForm.name.trim()} is now ${profileForm.role}.` })
  }

  function resetPin() {
    if (!drawerMember) return
    if (!/^\d{4}$/.test(pin)) { setFormError('Enter a new 4-digit PIN.'); return }
    setFormError(null)
    updateMember(drawerMember.id, { pin })
    setPin('')
    notify('PIN reset', { detail: `${drawerMember.name} must use the new 4-digit PIN.` })
  }

  function submitAdd(event: FormEvent) {
    event.preventDefault()
    if (!addForm.name.trim()) { setFormError('Enter the staff name.'); return }
    if (!addForm.phone.trim()) { setFormError('Enter a phone number.'); return }
    if (!/^\d{4}$/.test(addForm.pin)) { setFormError('Enter a 4-digit PIN.'); return }
    const base = addForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const id = `${base || 'staff'}-${Date.now().toString(36).slice(-4)}`
    const member: StaffMember = {
      id,
      name: addForm.name.trim(),
      phone: addForm.phone.trim(),
      role: addForm.role,
      pin: addForm.pin,
      active: true,
      canTakePayment: addForm.canTakePayment || addForm.role === 'Cashier' || addForm.role === 'Owner' || addForm.role === 'Pharmacy Manager',
      lastActive: 'Just now',
    }
    setStaff(previous => [...previous, member])
    setFormError(null)
    setDrawer(null)
    notify('Staff added', { detail: `${member.name} can now sign in as ${member.role}.` })
  }

  const deactivateMember = drawer && drawer.kind === 'deactivate' ? staff.find(m => m.id === drawer.id) ?? null : null
  const blockedShift = deactivateMember ? openShiftOf(deactivateMember.id) : undefined
  const blockedLastOwner = deactivateMember ? isLastOwner(deactivateMember) : false

  function confirmDeactivate() {
    if (!deactivateMember || blockedShift || blockedLastOwner) return
    updateMember(deactivateMember.id, { active: false })
    setDrawer(null)
    notify('Staff deactivated', {
      detail: `${deactivateMember.name} is inactive and cannot take new work.`,
      action: { label: 'Undo', run: () => { updateMember(deactivateMember.id, { active: true }); notify(`${deactivateMember.name} reactivated.`) } },
    })
  }

  const memberActivity = useMemo(() => {
    if (!drawerMember) return { shifts: [] as Shift[], sales: 0, revenue: 0, differences: [] as { label: string; diff: number }[] }
    const memberShifts = shifts.filter(s => s.user === drawerMember.id)
    const paid = orders.filter(o => o.status === 'Paid' && (o.paidBy === drawerMember.id || o.sender === drawerMember.id))
    const revenue = paid.reduce((sum, o) => sum + totalOf(o.lines), 0)
    const differences = memberShifts.filter(s => s.closed && s.counted !== undefined).map(s => {
      const cash = orders.filter(o => o.date === s.date && o.status === 'Paid' && o.method === 'Cash').reduce((sum, o) => sum + totalOf(o.lines), 0)
      const expected = (s.opening ?? 0) + cash
      return { label: `${fmtDate(s.date)} · closed ${s.closed}`, diff: Math.round((s.counted! - expected) * 100) / 100 }
    })
    return { shifts: memberShifts, sales: paid.length, revenue, differences }
  }, [drawerMember, shifts, orders, totalOf])

  const columns: Column<StaffMember>[] = [
    {
      key: 'name',
      header: 'Name',
      render: m => (
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-tint text-xs font-bold text-accent">{initials(m.name)}</span>
          <div className="min-w-0">
            <div className="font-semibold text-ink">{m.name}{m.id === currentUser && <span className="ml-1.5 text-xs font-normal text-muted">(you)</span>}</div>
            <div className="text-[13px] text-muted">{m.id}</div>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', nowrap: true, render: m => <span className="text-ink">{m.role}</span> },
    { key: 'phone', header: 'Phone', nowrap: true, render: m => <span className="font-mono text-[13px] text-ink">{m.phone}</span> },
    { key: 'shift', header: 'Shift', nowrap: true, render: m => isOnShift(m.id) ? <StatusBadge tone="good">On shift</StatusBadge> : <StatusBadge tone="grey">Off shift</StatusBadge> },
    { key: 'pay', header: 'Can take payment', nowrap: true, render: m => <StatusBadge tone={m.canTakePayment ? 'good' : 'grey'}>{m.canTakePayment ? 'Yes' : 'No'}</StatusBadge> },
    { key: 'last', header: 'Last active', nowrap: true, render: m => <span className="text-[13px] text-muted">{m.lastActive}</span> },
    { key: 'status', header: 'Status', nowrap: true, render: m => <StatusBadge tone={m.active ? 'good' : 'bad'}>{m.active ? 'Active' : 'Inactive'}</StatusBadge> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      nowrap: true,
      render: m => (
        <ActionMenu
          label={`Actions for ${m.name}`}
          items={[
            { label: 'View profile', icon: <UserPlus className="size-4" />, onSelect: () => openMember(m) },
            ...(m.active
              ? [{ label: 'Deactivate', danger: true, onSelect: () => setDrawer({ kind: 'deactivate', id: m.id }) }]
              : [{ label: 'Reactivate', onSelect: () => { updateMember(m.id, { active: true }); notify(`${m.name} reactivated.`) } }]),
          ]}
        />
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <PageHeader
        title="Staff"
        actions={
          <ActionButton variant="primary" onClick={openAdd}>
            <Plus className="size-4" aria-hidden="true" /> Add staff
          </ActionButton>
        }
      />

      <MetricBand
        label="Staff summary"
        items={[
          { id: 'all', label: 'Staff', value: counts.total, active: statusFilter === 'all', onClick: () => setStatusFilter('all') },
          { id: 'on_shift', label: 'On shift', value: counts.onShift, tone: counts.onShift > 0 ? 'good' : 'default', active: statusFilter === 'on_shift', onClick: () => setStatusFilter(f => f === 'on_shift' ? 'all' : 'on_shift') },
          { id: 'inactive', label: 'Inactive', value: counts.inactive, tone: counts.inactive > 0 ? 'bad' : 'default', active: statusFilter === 'inactive', onClick: () => setStatusFilter(f => f === 'inactive' ? 'all' : 'inactive') },
        ]}
      />

      <Toolbar
        search={search}
        onSearch={setSearch}
        searchLabel="Search staff"
        placeholder="Search name, phone or role…"
        activeFilterCount={(roleFilter !== 'all' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0)}
        filters={
          <>
            <SelectMenu label="Role filter" value={roleFilter} options={[{ value: 'all', label: 'All roles' }, ...roles.map(r => ({ value: r, label: r }))]} onChange={setRoleFilter} className="w-[180px]"/>
            <SelectMenu label="Status filter" value={statusFilter} options={[{ value: 'all', label: 'All statuses' }, { value: 'on_shift', label: 'On shift' }, { value: 'inactive', label: 'Inactive' }]} onChange={v => setStatusFilter(v as StatusFilter)} className="w-[150px]"/>
          </>
        }
      />

      {statusFilter !== 'all' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5">
          <h2 className="font-display text-[15px] font-semibold text-ink">{statusFilter === 'on_shift' ? 'On shift' : 'Inactive'}: {filtered.length}</h2>
          <button type="button" onClick={() => setStatusFilter('all')} className="rounded-md px-2 py-1 text-xs font-semibold text-accent underline underline-offset-2 hover:bg-tint">Clear</button>
        </div>
      )}

      <DataTable
        ariaLabel="Staff table"
        rows={filtered}
        columns={columns}
        rowKey={m => m.id}
        onRowClick={m => openMember(m)}
        emptyTitle="No staff match"
        emptyBody="Change your search or filters to see more staff."
        emptyAction={<button type="button" className={btnOutline} onClick={() => { setSearch(''); setRoleFilter('all'); setStatusFilter('all') }}>Clear filters</button>}
        mobileCard={m => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-tint text-xs font-bold text-accent">{initials(m.name)}</span>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{m.name}</div>
                  <div className="text-[13px] text-muted">{m.role} · {m.phone}</div>
                </div>
              </div>
              <StatusBadge tone={m.active ? 'good' : 'bad'}>{m.active ? 'Active' : 'Inactive'}</StatusBadge>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {isOnShift(m.id) ? <StatusBadge tone="good">On shift</StatusBadge> : <StatusBadge tone="grey">Off shift</StatusBadge>}
              <StatusBadge tone={m.canTakePayment ? 'good' : 'grey'}>{m.canTakePayment ? 'Takes payment' : 'No payment'}</StatusBadge>
              <span className="text-muted">Active {m.lastActive}</span>
            </div>
          </div>
        )}
      />

      {drawer?.kind === 'add' && (
        <Drawer
          title="Add staff"
          onClose={() => setDrawer(null)}
          footer={
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Cancel</button>
              <ActionButton type="submit" form="add-staff-form">Add staff</ActionButton>
            </>
          }
        >
          <form id="add-staff-form" onSubmit={submitAdd} noValidate className="space-y-3">
            {formError && <InlineError message={formError}/>}
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-muted">Full name</span>
              <input className={inputBase} value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} placeholder="Esi Mensah"/>
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-muted">Phone</span>
              <input className={`${inputBase} font-mono`} value={addForm.phone} onChange={e => setAddForm(f => ({ ...f, phone: e.target.value }))} placeholder="024 000 0000"/>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block text-[13px] font-semibold text-muted">Role</span>
                <Dropdown label="Role" value={addForm.role} options={roles.map(r => ({ value: r, label: r }))} onChange={v => setAddForm(f => ({ ...f, role: v as Role }))}/>
              </div>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">4-digit PIN</span>
                <input className={`${inputBase} font-mono`} inputMode="numeric" maxLength={4} value={addForm.pin} onChange={e => setAddForm(f => ({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 4) }))} placeholder="1234"/>
              </label>
            </div>
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-ink">
              <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={addForm.canTakePayment} onChange={e => setAddForm(f => ({ ...f, canTakePayment: e.target.checked }))}/>
              Can take payment
            </label>
            <p className="text-xs leading-5 text-muted">The new member can sign in with their PIN on a shared counter device. Roles and permissions can be changed later.</p>
          </form>
        </Drawer>
      )}

      {drawer?.kind === 'view' && drawerMember && (
        <Drawer
          title={drawerMember.name}
          onClose={() => setDrawer(null)}
          tabs={[
            { id: 'profile', label: 'Profile' },
            { id: 'access', label: 'Access' },
            { id: 'activity', label: 'Activity' },
          ]}
          activeTab={drawer.tab}
          onTabChange={id => setDrawer({ kind: 'view', id: drawerMember.id, tab: id as 'profile' | 'access' | 'activity' })}
          footer={drawer.tab === 'profile' ? (
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Close</button>
              <ActionButton type="submit" form="staff-profile-form">Save profile</ActionButton>
            </>
          ) : undefined}
        >
          {drawer.tab === 'profile' && (
            <div className="space-y-4">
              {formError && <InlineError message={formError}/>}
              <div className="flex items-center gap-3 rounded-xl border border-line bg-soft/60 p-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-md bg-tint text-sm font-bold text-accent">{initials(drawerMember.name)}</span>
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{drawerMember.name}</p>
                  <p className="text-[13px] text-muted">{drawerMember.role} · {drawerMember.active ? 'Active' : 'Inactive'}</p>
                </div>
              </div>
              <form id="staff-profile-form" onSubmit={saveProfile} className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-[13px] font-semibold text-muted">Full name</span>
                  <input className={inputBase} value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}/>
                </label>
                <label className="block space-y-1">
                  <span className="text-[13px] font-semibold text-muted">Phone</span>
                  <input className={`${inputBase} font-mono`} value={profileForm.phone} onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))}/>
                </label>
                <div className="space-y-1">
                  <span className="block text-[13px] font-semibold text-muted">Role</span>
                  <Dropdown label="Role" value={profileForm.role} options={roles.map(r => ({ value: r, label: r }))} onChange={v => setProfileForm(f => ({ ...f, role: v as Role }))}/>
                  {!isOwner && <p className="text-xs text-muted">Only the Owner can change roles.</p>}
                  {isOwner && drawerMember.role === 'Owner' && isLastOwner(drawerMember) && <p className="text-xs text-caution">This is the last active Owner. The Owner role cannot be removed.</p>}
                </div>
              </form>
              <div className="space-y-2 rounded-xl border border-line p-3">
                <p className="text-sm font-semibold text-ink">Reset PIN</p>
                <p className="text-xs leading-5 text-muted">Set a new 4-digit PIN. The old PIN stops working at once.</p>
                <div className="flex gap-2">
                  <input aria-label="New 4-digit PIN" className={`${inputBase} w-28 font-mono`} inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="1234"/>
                  <button type="button" className={btnOutline} onClick={resetPin}>Reset PIN</button>
                </div>
              </div>
            </div>
          )}

          {drawer.tab === 'access' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-soft/60 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">Can take payment</p>
                    <p className="text-xs text-muted">Allow this member to collect payment at the counter.</p>
                  </div>
                  <input aria-label="Can take payment" type="checkbox" role="switch" className="size-5 shrink-0 accent-[var(--brand)]" checked={drawerMember.canTakePayment} onChange={e => { updateMember(drawerMember.id, { canTakePayment: e.target.checked }); notify(e.target.checked ? 'Payment access on' : 'Payment access off', { detail: drawerMember.name }) }}/>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Role permissions for {drawerMember.role}</p>
                <p className="mt-0.5 text-xs text-muted">Set in Settings → Roles and permissions.</p>
                <ul className="mt-3 divide-y divide-faintline rounded-xl border border-line">
                  {([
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
                  ] as const).map(([key, label]) => {
                    const allowed = settings.rolePermissions[drawerMember.role][key]
                    return (
                      <li key={key} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                        <span className="text-ink">{label}</span>
                        <StatusBadge tone={allowed ? 'good' : 'grey'}>{allowed ? 'Allowed' : 'Blocked'}</StatusBadge>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          )}

          {drawer.tab === 'activity' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-line bg-panel p-3">
                  <p className="text-xs font-medium text-muted">Paid sales handled</p>
                  <p className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">{memberActivity.sales}</p>
                </div>
                <div className="rounded-xl border border-line bg-panel p-3">
                  <p className="text-xs font-medium text-muted">Paid revenue</p>
                  <p className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">{money(memberActivity.revenue)}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Shifts</p>
                {memberActivity.shifts.length === 0 ? <p className="mt-1 text-sm text-muted">No shifts recorded yet.</p> : (
                  <ul className="mt-2 divide-y divide-faintline rounded-xl border border-line">
                    {memberActivity.shifts.map(s => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
                        <span className="text-ink">{fmtDate(s.date)} · opened {s.opened}</span>
                        <StatusBadge tone={s.closed ? 'grey' : 'good'}>{s.closed ? `Closed ${s.closed}` : 'Open'}</StatusBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Activity audit</p>
                {(drawerMember.activity ?? []).length === 0 ? <p className="mt-1 text-sm text-muted">No activity recorded yet.</p> : (
                  <ul className="mt-2 divide-y divide-faintline rounded-xl border border-line">
                    {(drawerMember.activity ?? []).slice(0, 12).map(a => (
                      <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
                        <div className="min-w-0">
                          <span className="font-medium text-ink">{a.action}</span>
                          {a.detail && <span className="ml-2 text-muted">{a.detail}</span>}
                        </div>
                        <span className="font-mono text-[12px] text-muted">{fmtDate(a.date)} {a.time}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Cash differences</p>
                {memberActivity.differences.length === 0 ? <p className="mt-1 text-sm text-muted">No closed shifts with a cash count yet.</p> : (
                  <ul className="mt-2 divide-y divide-faintline rounded-xl border border-line">
                    {memberActivity.differences.map(d => (
                      <li key={d.label} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
                        <span className="text-muted">{d.label}</span>
                        <span className={`font-mono font-semibold tabular-nums ${d.diff === 0 ? 'text-positive' : d.diff > 0 ? 'text-caution' : 'text-negative'}`}>{d.diff === 0 ? 'Balanced' : `${d.diff > 0 ? '+' : '−'}${money(Math.abs(d.diff))}`}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </Drawer>
      )}

      {drawer?.kind === 'deactivate' && deactivateMember && (
        <Dialog
          title="Deactivate staff"
          onClose={() => setDrawer(null)}
          footer={
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Cancel</button>
              <ActionButton variant="danger" disabled={Boolean(blockedShift) || blockedLastOwner} onClick={confirmDeactivate}>Deactivate</ActionButton>
            </>
          }
        >
          <div className="space-y-3">
            {blockedLastOwner ? (
              <p className="rounded-xl border border-caution/30 bg-caution-soft px-3 py-2.5 text-sm text-caution">This is the last active Owner. The last Owner cannot be removed.</p>
            ) : blockedShift ? (
              <p className="rounded-xl border border-caution/30 bg-caution-soft px-3 py-2.5 text-sm text-caution">Close the open shift for {deactivateMember.name} first. Staff on shift cannot be deactivated.</p>
            ) : (
              <p className="text-sm leading-6 text-ink">Deactivate <strong>{deactivateMember.name}</strong>? They will be marked inactive and cannot take new work. Their past orders and shifts stay in the records.</p>
            )}
            <dl className="rounded-xl border border-line bg-soft/60 px-3 py-2 text-sm">
              <div className="flex justify-between gap-3 py-1"><dt className="text-muted">Role</dt><dd className="font-medium text-ink">{deactivateMember.role}</dd></div>
              <div className="flex justify-between gap-3 py-1"><dt className="text-muted">Shift</dt><dd className="font-medium text-ink">{blockedShift ? `Open since ${blockedShift.opened}` : 'Not on shift'}</dd></div>
            </dl>
          </div>
        </Dialog>
      )}
    </div>
  )
}
