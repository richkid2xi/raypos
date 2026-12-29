import { useSeo } from '../lib/seo'
import { useLocation } from '../lib/router'
import Workspace from '../workspace/App'
import '../workspace/index.css'

export function DashboardPage() {
  const { path } = useLocation()
  const demo = path === '/demo' || path.startsWith('/demo/')
  useSeo({
    title: demo ? 'RayPos demo workspace' : 'Pharmacy workspace',
    description: demo
      ? 'Try the RayPos pharmacy workspace with sample medicines, sales, orders, cashier payments and shift tools.'
      : 'Manage pharmacy sales, medicine inventory, cashier payments, staff shifts, and end-of-day reconciliation in one clear point-of-sale dashboard.',
    path,
  })

  return <Workspace key={demo ? 'demo' : 'live'} demo={demo} />
}
