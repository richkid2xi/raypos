import { useSeo } from '../lib/seo'
import { useLocation } from '../lib/router'
import Workspace from '../workspace/App'
import '../workspace/index.css'

export function DashboardPage() {
  const { path } = useLocation()
  useSeo({
    title: 'Pharmacy workspace',
    description: 'Manage pharmacy sales, medicine inventory, cashier payments, staff shifts, and end-of-day reconciliation in one clear point-of-sale dashboard.',
    path,
  })

  return <Workspace />
}
