import { ChevronLeft, ChevronRight, LayoutDashboard, ShoppingCart, Receipt, Users, Gauge, Settings, LogOut } from 'lucide-react'
import { cx } from '../lib/cx'
import { Link, useLocation } from '../lib/router'
import { useStored } from '../lib/store'

const COLLAPSED_KEY = 'raypos:dashboard:sidebar-collapsed'

type NavItem = { label: string; href: string; icon: React.ComponentType<{ className?: string }>; badge?: string }

const mainItems: NavItem[] = [
  { label: 'POS', href: '/dashboard/pos', icon: ShoppingCart },
  { label: 'Cashier', href: '/dashboard/cashier', icon: Receipt },
  { label: 'Orders', href: '/dashboard/orders', icon: LayoutDashboard },
]

const otherItems: NavItem[] = [
  { label: 'Branches', href: '/dashboard/customers', icon: Users },
  { label: 'Stock counters', href: '/dashboard/meters', icon: Gauge },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings, badge: 'Soon' },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useStored<boolean>(COLLAPSED_KEY, false)
  const { path } = useLocation()

  return (
    <aside
      className={cx(
        'fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-line bg-bar transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-60',
      )}
      aria-label="Dashboard navigation"
    >
      <div className="flex h-16 items-center justify-between px-3">
        {!collapsed && (
          <Link href="/" className="truncate text-[15px] font-medium text-ink">
            RayPos
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="grid size-9 place-items-center rounded-control-sm text-muted hover:bg-ink/[0.06] hover:text-ink"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
        <div className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wide text-faint">
          {!collapsed && 'Main'}
        </div>
        {mainItems.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} active={path === item.href || path.startsWith(item.href + '/')} />
        ))}
        <div className="mt-4 px-2 pb-1 text-[11px] font-medium uppercase tracking-wide text-faint">
          {!collapsed && 'Other'}
        </div>
        {otherItems.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} active={path === item.href} />
        ))}
      </nav>

      <div className="border-t border-line p-2">
        <Link
          href="/"
          className={cx(
            'flex items-center gap-3 rounded-control-sm px-2 py-2 text-[14px] text-muted hover:bg-ink/[0.06] hover:text-ink',
            collapsed && 'justify-center',
          )}
        >
          <LogOut className="size-4 shrink-0" aria-hidden />
          {!collapsed && <span>Back to site</span>}
        </Link>
      </div>
    </aside>
  )
}

function NavLink({ item, collapsed, active }: { item: NavItem; collapsed: boolean; active: boolean }) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      className={cx(
        'flex items-center gap-3 rounded-control-sm px-2 py-2 text-[14px] transition-colors',
        active ? 'bg-accent-bg text-ink' : 'text-muted hover:bg-ink/[0.06] hover:text-ink',
        collapsed && 'justify-center',
      )}
      aria-current={active ? 'page' : undefined}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {!collapsed && (
        <>
          <span className="truncate">{item.label}</span>
          {item.badge && <span className="ml-auto rounded-pill bg-panel-3 px-2 py-0.5 text-[11px] text-faint">{item.badge}</span>}
        </>
      )}
    </Link>
  )
}