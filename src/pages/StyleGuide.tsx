import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronRight, Inbox, Plus, Search } from 'lucide-react'

import { Accordion } from '../components/Accordion'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import type { BadgeTone } from '../components/Badge'
import { Button } from '../components/Button'
import type { ButtonVariant } from '../components/Button'
import { CodeBlock } from '../components/CodeBlock'
import { Container } from '../components/Container'
import { useSeo } from '../lib/seo'
import { Dialog } from '../components/Dialog'
import { EmptyState } from '../components/EmptyState'
import { Input, SearchInput, Select } from '../components/Field'
import { ChartLegend, LineChart } from '../components/LineChart'
import { Logo } from '../components/Logo'
import { MeterBar } from '../components/MeterBar'
import { Notice } from '../components/Notice'
import { Panel } from '../components/Panel'
import { SectionHeading } from '../components/SectionHeading'
import { Segmented } from '../components/Segmented'
import { Skeleton } from '../components/Skeleton'
import { Slider } from '../components/Slider'
import { Stat } from '../components/Stat'
import { TabLinks } from '../components/TabLinks'
import { ToastPreview, useToast } from '../components/Toast'
import { aggregations, docs, hero, pricing, styleguide } from '../content'
import type { HeroFeature } from '../content'
import { HeroCard } from '../sections/HeroCard'
import { series } from '../shared/series'

const colours = [
  ['page', '#0b0b0b', 'Page background'],
  ['bar', '#141414', 'Announcement bar'],
  ['panel', '#111111', 'Card shell'],
  ['panel-2', '#161616', 'Inset panels, fields'],
  ['panel-3', '#1c1c1c', 'Selected, secondary button'],
  ['line', '#222222', 'Dividers'],
  ['line-strong', '#333333', 'Field borders'],
  ['ink', '#f4f4f4', 'Primary text'],
  ['ink-2', '#d6d6d6', 'Secondary text'],
  ['muted', '#8f8f8f', 'Grey continuation lines, labels'],
  ['faint', '#858585', 'Smallest labels (AA on all panels)'],
  ['silver', '#bdbdbd', 'Code strings, cost dot'],
  ['paper', '#ffffff', 'Primary button'],
  ['success', '#7fd3a4', 'Paid, active'],
  ['warning', '#e6c07a', 'Past due, meter near alert'],
  ['danger', '#f08f86', 'Errors'],
]

const type = [
  ['Display', 'text-[41px] leading-[1.22] tracking-[-0.025em]', '41 / 50, -2.5%'],
  ['Heading', 'text-[32px] leading-[1.3] tracking-[-0.02em]', '32 / 42, -2%'],
  ['Title', 'text-[22px] tracking-[-0.015em]', '22, -1.5%'],
  ['Nav and lists', 'text-[18px] tracking-[-0.01em]', '18, -1%'],
  ['Body', 'text-[15px] leading-7', '15 / 28'],
  ['Label', 'text-[13px] text-muted', '13'],
  ['Mono', 'font-mono text-[13px]', 'Geist Mono 13'],
]

const space = [4, 6, 8, 12, 16, 24, 32, 54, 90]
const radii = [
  ['frame', '6px', 'rounded-frame'],
  ['control-sm', '11px', 'rounded-control-sm'],
  ['control', '14px', 'rounded-control'],
  ['card-sm', '16px', 'rounded-card-sm'],
  ['card', '22px', 'rounded-card'],
  ['pill', '999px', 'round rounded-pill'],
]

const motion = [
  ['fast', '150ms', 'Hover, press'],
  ['base', '240ms', 'Accordion, toasts'],
  ['tick-in', '400ms', 'Counter update (transform only)'],
  ['slow', '700ms', 'Reveal on scroll, meter fill'],
  ['draw', '1.8s', 'Chart line draw'],
  ['ease-out', 'cubic-bezier(0.22, 1, 0.36, 1)', 'Every transition'],
]

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="border-t border-line py-12">
      <h2 id={`${id}-t`} className="mb-8 text-[22px] tracking-[-0.015em]">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Label({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[12px] text-muted">{children}</p>
}

const variants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger']
const tones: BadgeTone[] = ['neutral', 'success', 'warning', 'danger', 'outline']

export function StyleGuide() {
  useSeo({ title: 'Style guide', description: 'Design tokens and components used to build RayPos.', path: '/styleguide' })
  const [replay, setReplay] = useState(0)
  const [seg, setSeg] = useState('30')
  const [slider, setSlider] = useState(0.4)
  const [modal, setModal] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [feature, setFeature] = useState<HeroFeature | null>(null)
  const toast = useToast()
  const points = series(30)

  return (
    <div className="pb-24 pt-12 sm:pt-16">
      <Container>
        <SectionHeading as="h1" size="lg" title={styleguide.title} lead={styleguide.lead} className="mb-12" />

        <Section id="colour" title="Colour">
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-8">
            {colours.map(([name, hex, use]) => (
              <li key={name} className="rounded-card-sm bg-panel-2 p-2">
                <div className="h-16 rounded-[10px] ring-1 ring-white/10" style={{ background: hex }} />
                <p className="mt-2 px-1 text-[13px]">{name}</p>
                <p className="px-1 font-mono text-[12px] text-muted">{hex}</p>
                <p className="px-1 pb-1 text-[12px] text-faint">{use}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="type" title="Type">
          <p className="mb-6 text-[14px] text-muted">Geist and Geist Mono, Google Fonts. Headings pair a white line with a grey continuation.</p>
          <ul className="space-y-5">
            {type.map(([name, cls, spec]) => (
              <li key={name} className="grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-baseline">
                <span className="text-[13px] text-muted">
                  {name} <span className="text-faint">{spec}</span>
                </span>
                <span className={cls}>Bill for what your models do</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="space" title="Spacing, radii, shadows">
          <div className="grid gap-10 lg:grid-cols-3">
            <div>
              <Label>Spacing (px)</Label>
              <ul className="space-y-2">
                {space.map((s) => (
                  <li key={s} className="flex items-center gap-3 text-[13px] text-muted">
                    <span className="tabular w-8">{s}</span>
                    <span className="h-3 rounded-[3px] bg-ink" style={{ width: s }} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Label>Radii (squircle)</Label>
              <ul className="grid grid-cols-3 gap-3">
                {radii.map(([n, v, cls]) => (
                  <li key={n}>
                    <div className={`h-14 border border-line-strong bg-panel-2 ${cls}`} />
                    <p className="mt-1.5 text-[12px]">{n}</p>
                    <p className="font-mono text-[12px] text-muted">{v}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Label>Shadows</Label>
              <div className="grid grid-cols-2 gap-4 rounded-card-sm bg-[#9c9c9c] p-6">
                <div className="grid h-20 place-items-center rounded-card bg-panel text-[12px] text-muted shadow-card">card</div>
                <div className="grid h-20 place-items-center rounded-card bg-panel text-[12px] text-muted shadow-float">float</div>
              </div>
            </div>
          </div>
        </Section>

        <Section id="motion" title="Motion">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <ul className="divide-y divide-line border-y border-line">
              {motion.map(([n, v, use]) => (
                <li key={n} className="grid grid-cols-[90px_minmax(0,1fr)] gap-3 py-3 text-[13px]">
                  <span className="text-ink">{n}</span>
                  <span>
                    <span className="break-all font-mono text-muted">{v}</span> <span className="text-faint">{use}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Panel variant="inset" className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <Label>Chart draw and meter fill</Label>
                <Button size="sm" variant="secondary" onClick={() => setReplay((n) => n + 1)}>
                  Replay
                </Button>
              </div>
              <div key={replay}>
                <LineChart points={points} height={140} compact label="Motion sample chart" />
                <div className="mt-4 h-1.5 overflow-hidden rounded-pill bg-panel-3">
                  <div className="h-full w-[64%] animate-grow rounded-pill bg-ink" style={{ transformOrigin: 'left' }} />
                </div>
                <p className="mt-3 animate-tick-in text-[13px] text-muted">Counters tick in with tick-in (400ms).</p>
              </div>
            </Panel>
          </div>
        </Section>

        <Section id="buttons" title="Buttons">
          <div className="space-y-6">
            {variants.map((v) => (
              <div key={v}>
                <Label>{v}</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant={v}>Default</Button>
                  <Button variant={v} force="hover">
                    Hover
                  </Button>
                  <Button variant={v} force="focus">
                    Focus
                  </Button>
                  <Button variant={v} force="pressed">
                    Pressed
                  </Button>
                  <Button variant={v} disabled>
                    Disabled
                  </Button>
                  <Button variant={v} loading>
                    Loading
                  </Button>
                </div>
              </div>
            ))}
            <div>
              <Label>Sizes and icons</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg" icon={<ChevronRight className="size-4" aria-hidden />}>
                  Get started
                </Button>
                <Button variant="secondary" iconLeft={<Plus className="size-4" aria-hidden />}>
                  New meter
                </Button>
              </div>
            </div>
          </div>
        </Section>

        <Section id="fields" title="Fields">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Default" placeholder="you@company.com" />
            <Input label="Hover" placeholder="you@company.com" force="hover" />
            <Input label="Focus" placeholder="you@company.com" force="focus" />
            <Input label="With hint" mono defaultValue="audio.minutes" hint="Lowercase, dot-separated" />
            <Input label="Error" defaultValue="Audio Minutes" error="Use lowercase words separated by dots." />
            <Input label="Disabled" defaultValue="mt_test_4242" disabled />
            <Input label="Prefix" prefix="$" defaultValue="0.006" />
            <Select label="Select" options={aggregations} defaultValue="sum" />
            <div>
              <Label>Search</Label>
              <SearchInput label="Search customers" icon={<Search className="size-4" aria-hidden />} />
            </div>
            <Slider label="Slider" value={slider} min={0} max={1} step={0.01} onChange={setSlider} display={`${Math.round(slider * 100)}%`} />
          </div>
        </Section>

        <Section id="choice" title="Segmented, tabs, badges, avatars">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-6">
              <div>
                <Label>Segmented (arrow keys move)</Label>
                <Segmented label="Sample range" options={[{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} value={seg} onChange={setSeg} />
              </div>
              <div>
                <Label>Segmented, small</Label>
                <Segmented size="sm" label="Sample language" options={docs.langs} value="ts" onChange={() => {}} />
              </div>
              <div>
                <Label>Tab links (current page underlined)</Label>
                <TabLinks label="Sample tabs" items={[{ label: 'Style guide', href: '/styleguide' }, { label: 'Docs', href: '/docs' }, { label: 'Pricing', href: '/pricing' }]} />
              </div>
            </div>
            <div className="space-y-6">
              <div>
                <Label>Badges</Label>
                <div className="flex flex-wrap gap-2">
                  {tones.map((t) => (
                    <Badge key={t} tone={t} dot={t !== 'outline'}>
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <Label>Avatars and logo</Label>
                <div className="flex items-center gap-3">
                  <Avatar name="Kumasi Central Pharmacy" />
                  <Avatar name="Adom Chemist" size="sm" />
                  <Logo />
                  <Logo wordmark />
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Section id="feedback" title="Feedback and states">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <Notice tone="info">Test mode: no cards are charged.</Notice>
              <Notice tone="success">Meter audio.minutes created.</Notice>
              <Notice
                tone="error"
                action={
                  <Button size="sm" variant="secondary">
                    Try again
                  </Button>
                }
              >
                We could not load metrics.
              </Notice>
              <ToastPreview message="Sale recorded and stock updated." />
              <Button variant="secondary" onClick={() => toast('This is a live toast.')}>
                Show a toast
              </Button>
            </div>
            <div className="space-y-3">
              <Panel className="p-0">
                <EmptyState icon={<Inbox className="size-5" aria-hidden />} title="No customers match" body="Try a different name or clear the status filter." action={<Button variant="secondary">Clear filters</Button>} />
              </Panel>
              <Panel className="space-y-3 p-5">
                <Label>Loading skeleton</Label>
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-24 w-full" />
              </Panel>
            </div>
          </div>
        </Section>

        <Section id="data" title="Data display">
          <div className="grid gap-1.5 lg:grid-cols-3">
            <Panel variant="inset" className="p-5">
              <Stat label="Revenue" value="GH₵18,441.74" sub="Current cycle" />
            </Panel>
            <Panel variant="inset" className="space-y-4 p-5">
              <Label>Meter bar: normal and past 85%</Label>
              <MeterBar value={40} max={100} label="Sample meter" />
              <MeterBar value={92} max={100} label="Sample hot meter" />
            </Panel>
            <Panel variant="inset" className="p-5">
              <Label>Legend</Label>
              <ChartLegend items={[{ label: 'Revenue', value: 'GH₵9.99' }, { label: 'Cost', value: 'GH₵4.71', dashed: true }]} />
            </Panel>
          </div>
          <Panel className="mt-1.5 p-5 sm:p-6">
            <Label>Line chart: hover or focus and use the arrow keys</Label>
            <LineChart points={series(90)} height={240} label="Sample revenue and cost, 90 days" />
          </Panel>
        </Section>

        <Section id="surfaces" title="Surfaces, code, accordion">
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel variant="card" className="p-5 text-[14px] text-muted">
              Panel card
            </Panel>
            <Panel variant="inset" className="p-5 text-[14px] text-muted">
              Panel inset
            </Panel>
            <Panel variant="plain" className="p-5 text-[14px] text-muted">
              Panel plain
            </Panel>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <CodeBlock title="TypeScript" code={docs.steps[3].code.ts} />
            <Accordion items={pricing.faq.slice(0, 3)} />
          </div>
        </Section>

        <Section id="overlays" title="Overlays">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setModal(true)}>
              Open modal
            </Button>
            <Button variant="secondary" onClick={() => setDrawer(true)}>
              Open drawer
            </Button>
          </div>
          <Dialog open={modal} onClose={() => setModal(false)} title="Modal dialog" description="Focus is trapped inside. Esc or the backdrop closes it, and focus returns to the button.">
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(false)}>
                Cancel
              </Button>
              <Button onClick={() => setModal(false)}>Confirm</Button>
            </div>
          </Dialog>
          <Dialog open={drawer} onClose={() => setDrawer(false)} variant="drawer" title="Drawer" description="Used for customer details and the mobile menu.">
            <Input label="Credits to grant (GHS)" prefix="GH₵" placeholder="500" />
          </Dialog>
        </Section>

        <Section id="hero-card" title="Hero product card">
          <div className="mb-6">
            <Segmented
              size="sm"
              label="Spotlight a feature"
              options={[{ value: 'none', label: 'None' }, ...hero.features.map((f) => ({ value: f.id, label: f.label }))]}
              value={feature ?? 'none'}
              onChange={(v) => setFeature(v === 'none' ? null : (v as HeroFeature))}
              className="max-w-full overflow-x-auto"
            />
          </div>
          <div className="@container max-w-[1025px] rounded-frame bg-[#9c9c9c] p-[5.3%]">
            <HeroCard feature={feature} />
          </div>
        </Section>
      </Container>
    </div>
  )
}
