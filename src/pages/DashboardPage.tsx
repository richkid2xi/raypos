import type { ReactNode } from 'react'
import { useSeo } from '../lib/seo'
import { useLocation } from '../lib/router'
import { useStored } from '../lib/store'
import { SEED_USERS, DEFAULT_USER_ID, DEFAULT_CHECKOUT_MODE } from '../dashboard/seed'
import { Sidebar } from '../dashboard/Sidebar'
import { PosPage } from '../dashboard/PosPage'
import { CashierPage } from '../dashboard/CashierPage'
import { OrdersPage } from '../dashboard/OrdersPage'
import { InProgressPage } from '../dashboard/InProgressPage'
import { Select } from '../components/Field'
import { Badge } from '../components/Badge'

export function DashboardPage() {
  const { path } = useLocation()
  useSeo({
    title: 'Pharmacy dashboard',
    description: 'RayPos pharmacy POS, cashier and orders.',
    path,
  })

  const [collapsed] = useStored<boolean>('raypos:dashboard:sidebar-collapsed', false)
  const [userId, setUserId] = useStored('raypos:pharmacy:user', DEFAULT_USER_ID)
  const [checkoutMode, setCheckoutMode] = useStored<'A' | 'B'>('raypos:pharmacy:checkoutMode', DEFAULT_CHECKOUT_MODE)

  let view: ReactNode
  if (path === '/dashboard/pos') view = <PosPage />
  else if (path === '/dashboard/cashier') view = <CashierPage />
  else if (path === '/dashboard/orders') view = <OrdersPage />
  else if (path === '/dashboard/customers') view = <InProgressPage title="Branches" />
  else if (path === '/dashboard/meters') view = <InProgressPage title="Stock counters" />
  else if (path === '/dashboard/settings') view = <InProgressPage title="Settings" />
  else view = <PosPage />

  return (
    <div className="min-h-screen bg-page">
      <Sidebar />
      <div className={collapsed ? 'pl-16' : 'pl-60'}>
        <header className="sticky top-0 z-30 border-b border-line bg-bar/80 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="text-[15px] font-medium text-ink">Dashboard</span>
              <Badge tone="warning">Demo data</Badge>
            </div>
            <div className="flex items-center gap-3">
              <Select
                label="User"
                options={SEED_USERS.map((u) => ({ value: u.id, label: `${u.name} (${u.role})` }))}
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-[220px]"
              />
              <Select
                label="Checkout mode"
                options={[
                  { value: 'A', label: 'Mode A (dedicated cashier)' },
                  { value: 'B', label: 'Mode B (combined)' },
                ]}
                value={checkoutMode}
                onChange={(e) => setCheckoutMode(e.target.value as 'A' | 'B')}
                className="w-[220px]"
              />
            </div>
          </div>
        </header>
        <main className="px-5 py-6 sm:px-6">{view}</main>
      </div>
    </div>
  )
}