import { Panel } from '../components/Panel'
import { EmptyState } from '../components/EmptyState'

export function InProgressPage({ title }: { title: string }) {
  return (
    <Panel className="p-6">
      <EmptyState title={`${title} — In progress`} body="This section is not built yet." />
    </Panel>
  )
}