/*
  Every string, number and seed record on the site lives here. Edit copy,
  plans, customers, meters and changelog entries in this one file.
*/

export const brand = {
  name: 'RayPos',
  tagline: 'Pharmacy inventory and POS, in one calm system',
  email: 'hello@raypos.com.gh',
  url: 'https://raypos.com.gh',
  country: 'Ghana',
  currency: 'GHS',
  currencyName: 'Ghana Cedis',
  developer: {
    name: 'Richard Elikem Amenorpe',
    url: 'https://elidex.vercel.app',
  },
}

/** Every image on the site. Files live in public/images; swap in your own. */
export const images = {
  heroWaves: '/images/raypos-hero.jpg',
  ctaWaves: '/images/raypos-cta.jpg',
  releaseCredits: '/images/release-credits.webp',
  releaseInsights: '/images/release-insights.webp',
}

export const announcement = { label: 'New: Expiry radar now flags stock 90 days out', href: '/changelog' }

export const nav = [
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Changelog', href: '/changelog' },
]

export const navCta = { signIn: 'Sign in', start: 'Start free trial', startHref: '/pricing' }

export const signIn = {
  title: 'Sign in to RayPos',
  description: 'We will email you a one-time sign-in link. No password needed.',
  label: 'Work email',
  placeholder: 'you@company.com',
  submit: 'Email me a link',
  sentTitle: 'Check your inbox',
  sent: (email: string) => `We sent a sign-in link to ${email}. It expires in 15 minutes.`,
  demo: 'Open the demo dashboard',
}

export const hero = {
  title: 'Meet RayPos',
  subtitle: 'Pharmacy inventory and POS, in one calm system.',
  pitchTitle: 'Every shelf, every sale, in sync.',
  pitch: 'Batch-level stock, expiry alerts and a fast counter checkout, built in Ghana for community pharmacies, clinics and chemist shops.',
  featuresLabel: 'At the counter',
  features: [
    { id: 'checkout', label: 'Fast counter checkout' },
    { id: 'stock', label: 'Batch & expiry tracking' },
    { id: 'expiry', label: 'Expiry radar' },
    { id: 'reorder', label: 'Smart reordering' },
    { id: 'reports', label: 'Sales & margin reports' },
  ] as const,
}

export type HeroFeature = (typeof hero.features)[number]['id']

/** The product card in the hero: a live view of one pharmacy's day. */
export const heroCard = {
  store: { name: 'Adom Chemist', meta: 'Osu branch, Accra · Open until 9 PM' },
  salesLabel: "Today's sales",
  sales: 12_480.5,
  receiptsLabel: 'Receipts',
  receipts: 126,
  stockTitle: 'Stock watch',
  stock: [
    { name: 'Amoxicillin 500mg', detail: '10 caps · Lot A4-118', qty: 4, status: 'Low', tone: 'low' },
    { name: 'Paracetamol 500mg', detail: '20 tabs · Lot B2-093', qty: 86, status: 'In stock', tone: 'ok' },
    { name: 'Salbutamol nebule', detail: '2.5 mg · Lot S9-204', qty: 6, status: 'Expiring', tone: 'warn' },
    { name: 'Insulin 100 IU', detail: 'vial · Lot I1-077', qty: 2, status: 'Low', tone: 'low' },
  ] as { name: string; detail: string; qty: number; status: string; tone: 'low' | 'ok' | 'warn' }[],
  receipt: { label: 'Latest receipt', no: '04127', pay: 'Cash', total: 248 },
  drawerLabel: 'Cash in drawer',
  drawer: 4_250,
  stockValueLabel: 'Stock value',
  stockValue: 480_500,
  expiryLabel: 'Expiring in 90 days',
  expiry: 12_200,
  legendSales: 'Sales',
  legendCost: 'Cost of goods',
  legendSalesValue: 'GH₵18,240',
  legendCostValue: 'GH₵9,700',
  legendNote: 'yesterday',
}

export const featureSection = {
  eyebrow: 'Features',
  title: 'Everything between a delivery and a receipt.',
  lead: 'Track every batch, ring up every sale and know what to reorder next, without a spreadsheet in sight.',
  items: [
    {
      id: 'checkout',
      title: 'Counter checkout',
      body: 'Scan, search or tap a product, pick the batch and take cash, card or mobile money. A receipt prints before the customer finds their change.',
      stat: '< 2 s',
      statLabel: 'average checkout',
    },
    {
      id: 'batches',
      title: 'Batch & expiry tracking',
      body: 'Every unit carries a lot number, expiry date and cost price. Stock leaves in FEFO order, so the oldest batch sells first.',
      stat: '100%',
      statLabel: 'batch traceability',
    },
    {
      id: 'inventory',
      title: 'Live stock counts',
      body: 'Stock updates on every sale, return and delivery. Set par levels and see what is low before the shelf runs empty.',
      stat: '0',
      statLabel: 'manual stock counts',
    },
    {
      id: 'reorder',
      title: 'Smart reordering',
      body: 'RayPos drafts purchase orders from what sold last week and what expires soon. Send it to your supplier in one click.',
      stat: '3 days',
      statLabel: 'earlier reorders on average',
    },
    {
      id: 'reports',
      title: 'Sales & margin reports',
      body: 'See profit by product, category and batch. Know which fast movers pay the rent and which slow stock ties up your cash.',
      stat: '60 s',
      statLabel: 'to close the day',
    },
  ],
}

export const workflow = {
  eyebrow: 'How it works',
  title: 'One clean loop, from delivery to receipt.',
  lead: 'No modules to bolt together. Stock, sales and ordering share one record, so every scan keeps everything true.',
  note: 'One shared record for every batch, sale and reorder.',
  steps: [
    {
      id: 'receive',
      title: 'Receive',
      body: 'Scan the delivery. Each box gets a lot number, expiry date and cost price, and the shelf count updates itself.',
      points: ['Barcode scan or CSV import', 'Lot and expiry capture'],
    },
    {
      id: 'sell',
      title: 'Sell',
      body: 'Ring up a sale at the counter. RayPos picks the earliest-expiring batch first and takes the stock out as the receipt prints.',
      points: ['Cash, card and mobile money', 'FEFO batch picking'],
    },
    {
      id: 'reorder',
      title: 'Reorder',
      body: 'Par levels and expiry radar watch the shelves. When something runs low, a draft purchase order is ready to send.',
      points: ['Low-stock alerts', 'One-click supplier orders'],
    },
  ],
}

export const integrate = {
  eyebrow: 'Get started',
  title: 'Bring your shelves online in one afternoon.',
  lead: 'Import your product list, scan your shelf labels and start selling. On Pharmacy and Chain plans we migrate your first 2,000 products for free.',
  cta: 'Read the setup guide',
  file: {
    name: 'products.csv',
    summary: '2,148 rows imported · 0 errors',
    code: 'name,generic,barcode,unit,price\nParacetamol 500mg,Paracetamol,6031000000001,tablet,4.00\nAmoxicillin 500mg,Amoxicillin,6031000000002,capsule,6.50\nSalbutamol nebule,Salbutamol,6031000000003,nebule,11.00\nInsulin 100 IU,Insulin human,6031000000004,vial,412.00',
  },
}

export const stats = [
  { value: '1,200+', label: 'pharmacies running RayPos' },
  { value: '3.2M', label: 'receipts printed every month' },
  { value: '99.98%', label: 'checkout uptime, last 12 months' },
  { value: '< 2 s', label: 'average time to ring up a sale' },
]

export const cta = {
  title: 'Run your pharmacy, not a spreadsheet.',
  body: 'Try every feature free for 14 days. No card needed, and your stock list imports in minutes.',
  primary: 'Start free trial',
  secondary: 'Open the demo dashboard',
}

export const footer = {
  blurb: 'Pharmacy inventory and point of sale, in one calm system. Designed and built in Ghana for Ghanaian pharmacies.',
  columns: [
    {
      title: 'Product',
      links: [
        { label: 'Features', href: '/#features' },
        { label: 'How it works', href: '/#how' },
        { label: 'Pricing', href: '/pricing' },
        { label: 'Blog', href: '/blog' },
        { label: 'Changelog', href: '/changelog' },
      ],
    },
    {
      title: 'Get started',
      links: [
        { label: 'Setup guide', href: '/docs' },
        { label: 'Import products', href: '/docs#import' },
        { label: 'Try the API', href: '/docs#try' },
        { label: 'Demo dashboard', href: '/dashboard' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'Community program', href: '/pricing#startups' },
        { label: 'FAQ', href: '/pricing#faq' },
        { label: 'Contact', href: 'mailto:hello@raypos.com.gh' },
        { label: 'Terms of Service', href: '/terms' },
        { label: 'Privacy Policy', href: '/privacy' },
      ],
    },
  ],
  legal: '© 2026 RayPos. Pharmacy inventory and POS, made in Ghana for Ghana.',
}

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

export type Plan = {
  id: 'counter' | 'pharmacy' | 'chain'
  name: string
  blurb: string
  monthly: number | null
  branches: string
  cta: string
  href: string
  featured?: boolean
  features: string[]
}

export const pricing = {
  title: 'Simple pricing for every counter.',
  lead: 'One flat monthly price per pharmacy in Ghana Cedis. No per-sale fees and no surprise charges at month end.',
  billing: { monthly: 'Monthly', yearly: 'Yearly', save: 'Save 20%' },
  plans: [
    {
      id: 'counter',
      name: 'Counter',
      blurb: 'For a single pharmacy just getting started.',
      monthly: 199,
      branches: '1 branch · 1 till',
      cta: 'Start free trial',
      href: '/docs',
      features: ['Full point of sale', 'Batch and expiry tracking', 'Barcode scanning and receipts', 'Low-stock alerts', 'Email support'],
    },
    {
      id: 'pharmacy',
      name: 'Pharmacy',
      blurb: 'For busy pharmacies that need it all.',
      monthly: 599,
      branches: 'Up to 5 branches',
      cta: 'Start free trial',
      href: '/docs',
      featured: true,
      features: ['Everything in Counter', 'Unlimited tills and users', 'Automatic purchase orders', 'Expiry radar and stock reports', 'Stock transfers between branches', 'Priority chat support'],
    },
    {
      id: 'chain',
      name: 'Chain',
      blurb: 'For multi-branch chains and hospitals.',
      monthly: null,
      branches: 'Unlimited branches',
      cta: 'Talk to us',
      href: 'mailto:hello@raypos.com.gh?subject=RayPos%20Chain%20plan',
      features: ['Everything in Pharmacy', 'Warehouse and central purchasing', 'Branch transfers and consolidation', 'SSO and audit log', 'Dedicated onboarding team', '99.98% uptime SLA'],
    },
  ] satisfies Plan[],
  perMonth: '/mo',
  custom: 'Custom',
  branchNote: (branches: string) => branches,
  popular: 'Most popular',
  calculator: {
    title: 'Estimate your monthly cost',
    lead: 'Pick how many branches you run. We show the best plan and what it costs each month.',
    branchesLabel: 'Branches',
    branchesUnit: (n: number) => `${n} ${n === 1 ? 'branch' : 'branches'}`,
    extraBranch: 129,
    extraBranchNote: 'Each extra branch on Pharmacy',
    includedPharmacyBranches: 5,
    result: 'Your RayPos bill',
    breakdownBase: 'Plan fee',
    breakdownExtra: 'Extra branches',
    best: 'Best fit for your pharmacy',
    customNote: 'Let us price your chain.',
    quote: 'Request a quote',
  },
  compare: {
    title: 'Compare plans',
    hint: 'Swipe the table sideways to see every plan.',
    rows: [
      { label: 'Branches', values: ['1', 'Up to 5', 'Unlimited'] },
      { label: 'Tills', values: ['1', 'Unlimited', 'Unlimited'] },
      { label: 'Batch and expiry tracking', values: [true, true, true] },
      { label: 'Purchase orders', values: ['Basic', 'Automatic', 'Automatic'] },
      { label: 'Stock transfers', values: [false, true, true] },
      { label: 'Reports', values: ['Core', 'Advanced', 'Advanced'] },
      { label: 'SSO and audit log', values: [false, false, true] },
      { label: 'Support', values: ['Email', 'Priority chat', 'Dedicated team'] },
    ] as { label: string; values: (string | boolean)[] }[],
  },
  startups: {
    title: 'Community pharmacy program',
    body: 'Community pharmacies, CHAG facilities, clinics and charity pharmacies get six months of Pharmacy free. Tell us about your community.',
    cta: 'Apply with your work email',
  },
  faq: [
    {
      q: 'Is there a per-sale fee?',
      a: 'No. Every plan is a flat monthly fee. Scanned barcodes, printed receipts and the branches in your plan do not cost extra.',
    },
    {
      q: 'What hardware do I need?',
      a: 'Any laptop, desktop or tablet with a modern browser, plus a USB or Bluetooth barcode scanner and a 58 mm or 80 mm thermal receipt printer. RayPos runs on Windows, macOS and Android.',
    },
    {
      q: 'Can I import my current stock list?',
      a: 'Yes. Import products, prices, batches and expiry dates from Excel or CSV. On Pharmacy and Chain plans our team does the first import for you at no cost.',
    },
    {
      q: 'Does it work if the internet drops?',
      a: 'Counter sales keep running offline and sync back the moment you reconnect. Stock counts correct themselves automatically.',
    },
    {
      q: 'How long is the free trial?',
      a: '14 days on any plan, with every feature unlocked. No card is needed to start.',
    },
    {
      q: 'How do I pay for RayPos?',
      a: 'Billing is in Ghana Cedis (GHS) by MTN MoMo, Telecel Cash, AT Money, card or bank transfer. Every plan is a flat monthly fee with no per-sale charge.',
    },
    {
      q: 'Is RayPos built for Ghana?',
      a: 'Yes. RayPos is designed and built in Ghana for Ghanaian pharmacies. Prices are in Ghana Cedis, receipts follow local practice and the till accepts mobile money.',
    },
  ],
}

/* ------------------------------------------------------------------ */
/* Dashboard seed data                                                 */
/* ------------------------------------------------------------------ */

export type CustomerStatus = 'active' | 'trial' | 'past_due'

export type Customer = {
  id: string
  name: string
  email: string
  plan: 'Starter' | 'Growth' | 'Scale'
  status: CustomerStatus
  country: string
  mrr: number
  usage: number
  cost: number
  credits: number
  since: string
}

export const customers: Customer[] = [
  { id: 'cus_adom', name: 'Adom Chemist', email: 'ops@adomchemist.com.gh', plan: 'Scale', status: 'active', country: 'Greater Accra', mrr: 4841.74, usage: 9_220_000_000, cost: 2109.08, credits: 2500, since: '2025-03-14' },
  { id: 'cus_kumasi', name: 'Kumasi Central Pharmacy', email: 'billing@kumasicentral.com.gh', plan: 'Growth', status: 'active', country: 'Ashanti', mrr: 2820.1, usage: 4_310_000_000, cost: 1220.55, credits: 0, since: '2025-06-02' },
  { id: 'cus_takoradi', name: 'Takoradi Health Mart', email: 'ops@takoradihealth.com.gh', plan: 'Growth', status: 'active', country: 'Western', mrr: 2412.4, usage: 3_050_000_000, cost: 910.3, credits: 750, since: '2025-01-21' },
  { id: 'cus_tamale', name: 'Tamale Care Pharmacy', email: 'finance@tamalecare.com.gh', plan: 'Scale', status: 'past_due', country: 'Northern', mrr: 3120.0, usage: 2_640_000_000, cost: 1405.2, credits: 0, since: '2024-11-08' },
  { id: 'cus_cape', name: 'Cape Coast Chemists', email: 'ap@capecoastchemists.com.gh', plan: 'Growth', status: 'active', country: 'Central', mrr: 2380.65, usage: 1_870_000_000, cost: 840.0, credits: 300, since: '2025-08-19' },
  { id: 'cus_ho', name: 'Volta Wellness Pharmacy', email: 'accounts@voltawellness.com.gh', plan: 'Growth', status: 'active', country: 'Volta', mrr: 1905.2, usage: 1_210_000_000, cost: 610.75, credits: 0, since: '2025-04-30' },
  { id: 'cus_tema', name: 'Tema Community Pharmacy', email: 'team@temapharmacy.com.gh', plan: 'Starter', status: 'trial', country: 'Greater Accra', mrr: 0, usage: 182_000_000, cost: 96.4, credits: 100, since: '2026-10-28' },
  { id: 'cus_east', name: 'Koforidua Family Pharmacy', email: 'billing@koforiduafamily.com.gh', plan: 'Scale', status: 'active', country: 'Eastern', mrr: 4210.0, usage: 5_480_000_000, cost: 1802.9, credits: 5000, since: '2024-09-12' },
  { id: 'cus_sunyani', name: 'Sunyani Good Health', email: 'hi@sunyanigoodhealth.com.gh', plan: 'Starter', status: 'active', country: 'Bono', mrr: 860.3, usage: 340_000_000, cost: 290.1, credits: 0, since: '2026-02-05' },
  { id: 'cus_techiman', name: 'Techiman Royal Pharmacy', email: 'pay@techimanroyal.com.gh', plan: 'Growth', status: 'past_due', country: 'Bono East', mrr: 2140.85, usage: 920_000_000, cost: 880.4, credits: 0, since: '2025-10-17' },
  { id: 'cus_winneba', name: 'Winneba Clinic Pharmacy', email: 'cfo@winnebaclinic.com.gh', plan: 'Starter', status: 'trial', country: 'Central', mrr: 0, usage: 64_000_000, cost: 31.2, credits: 50, since: '2026-11-03' },
  { id: 'cus_bolga', name: 'Bolga Ridge Pharmacy', email: 'admin@bolgaridge.com.gh', plan: 'Growth', status: 'active', country: 'Upper East', mrr: 1988.0, usage: 1_420_000_000, cost: 834.6, credits: 200, since: '2025-12-01' },
]

export type Aggregation = 'sum' | 'count' | 'max' | 'unique'

export type Meter = {
  id: string
  event: string
  name: string
  aggregation: Aggregation
  unit: string
  unitPrice: number
  usage: number
  alertAt: number
}

export const meters: Meter[] = [
  { id: 'mtr_tokens_in', event: 'tokens.in', name: 'Input tokens', aggregation: 'sum', unit: 'token', unitPrice: 0.0000005, usage: 18_420_000_000, alertAt: 25_000_000_000 },
  { id: 'mtr_tokens_out', event: 'tokens.out', name: 'Output tokens', aggregation: 'sum', unit: 'token', unitPrice: 0.000002, usage: 6_210_000_000, alertAt: 8_000_000_000 },
  { id: 'mtr_images', event: 'images.generated', name: 'Images generated', aggregation: 'count', unit: 'image', unitPrice: 0.02, usage: 412_300, alertAt: 600_000 },
  { id: 'mtr_gpu', event: 'gpu.seconds', name: 'GPU seconds', aggregation: 'sum', unit: 'second', unitPrice: 0.0011, usage: 3_120_400, alertAt: 3_500_000 },
  { id: 'mtr_seats', event: 'seats.active', name: 'Active seats', aggregation: 'unique', unit: 'seat', unitPrice: 12, usage: 1_284, alertAt: 2_000 },
]

export const aggregations: { value: Aggregation; label: string }[] = [
  { value: 'sum', label: 'Sum of value' },
  { value: 'count', label: 'Count of events' },
  { value: 'max', label: 'Max of value' },
  { value: 'unique', label: 'Unique customers' },
]

export const dashboard = {
  workspace: 'Adom Chemist',
  env: 'Demo data',
  tabs: [
    { label: 'Overview', href: '/dashboard' },
    { label: 'Customers', href: '/dashboard/customers' },
    { label: 'Meters', href: '/dashboard/meters' },
  ],
  overview: {
    title: 'Overview',
    ranges: [
      { value: '30', label: '30 days' },
      { value: '90', label: '90 days' },
    ],
    kpis: { revenue: 'Revenue', cost: 'Inference cost', margin: 'Gross margin', customers: 'Paying customers' },
    chartTitle: 'Revenue and cost',
    metersTitle: 'Usage meters',
    metersLink: 'All meters',
    topTitle: 'Top customers',
    topLink: 'All customers',
    error: 'We could not load metrics.',
    retry: 'Try again',
  },
  customers: {
    title: 'Customers',
    search: 'Search customers',
    filters: [
      { value: 'all', label: 'All' },
      { value: 'active', label: 'Active' },
      { value: 'trial', label: 'Trial' },
      { value: 'past_due', label: 'Past due' },
    ],
    columns: { name: 'Customer', plan: 'Plan', status: 'Status', usage: 'Tokens', mrr: 'MRR', margin: 'Margin' },
    empty: 'No customers match',
    emptyBody: 'Try a different name or clear the status filter.',
    clear: 'Clear filters',
    grant: 'Grant credits',
    grantLabel: 'Credits to grant (GHS)',
    grantDone: (amt: string, name: string) => `${amt} in credits granted to ${name}.`,
    detail: { mrr: 'MRR', cost: 'Cost to serve', margin: 'Gross margin', credits: 'Credit balance', since: 'Customer since', invoices: 'Recent invoices', usage: 'Usage this cycle' },
  },
  meters: {
    title: 'Meters',
    lead: 'A meter turns raw events into a billable quantity.',
    create: 'New meter',
    createTitle: 'Create a meter',
    createDesc: 'Events with this name start counting the moment the meter exists.',
    fields: { event: 'Event name', name: 'Display name', aggregation: 'Aggregation', unitPrice: 'Price per unit (GHS)', unit: 'Unit' },
    eventHint: 'Lowercase, dot-separated, e.g. audio.minutes',
    submit: 'Create meter',
    created: (e: string) => `Meter ${e} created.`,
    test: 'Send test event',
    tested: (e: string) => `Test event accepted by ${e}.`,
    remove: 'Delete',
    removeTitle: 'Delete this meter?',
    removeBody: (e: string) => `Events named ${e} will stop counting. Past invoices are unaffected.`,
    removeConfirm: 'Delete meter',
    cancel: 'Cancel',
    alert: 'Alert at',
    reset: 'Reset demo data',
    empty: 'No meters yet',
    emptyBody: 'Create a meter to start counting events.',
  },
}

/* ------------------------------------------------------------------ */
/* Docs quickstart                                                     */
/* ------------------------------------------------------------------ */

export type Lang = 'ts' | 'py' | 'curl'

export const docs = {
  title: 'Setup and API',
  lead: 'Open your pharmacy in RayPos in about an afternoon. Start with the product import, then connect your own app with the stock API if you need it.',
  langs: [
    { value: 'ts', label: 'CSV import' },
    { value: 'py', label: 'Counter steps' },
    { value: 'curl', label: 'API call' },
  ] as { value: Lang; label: string }[],
  steps: [
    {
      id: 'import',
      title: 'Import your products',
      body: 'Download the product template, add one row per SKU and upload it under Settings, Products. RayPos checks every barcode, price and expiry date before it saves anything.',
      code: {
        ts: 'name,generic,barcode,unit,price\nParacetamol 500mg,Paracetamol,6031000000001,tablet,4.00\nAmoxicillin 500mg,Amoxicillin,6031000000002,capsule,6.50\nSalbutamol nebule,Salbutamol,6031000000003,nebule,11.00',
        py: 'Settings > Products > Import CSV\n1. Download the template\n2. Add one row per SKU\n3. Upload and review the 2,148 rows',
        curl: 'curl https://api.raypos.com.gh/v1/products/import \\\n  -H "Authorization: Bearer rp_live_..." \\\n  -F file=@products.csv',
      },
    },
    {
      id: 'batches',
      title: 'Receive your first delivery',
      body: 'Scan each box as it arrives. Every lot gets a batch number, expiry date and cost price, so FEFO picking and expiry radar start working at once.',
      code: {
        ts: "await raypos.batches.create({\n  product: 'amoxicillin-500mg',\n  lot: 'A4-118',\n  qty: 100,\n  expires: '2027-08-31',\n  cost: 4.10,\n})",
        py: 'Products > Receive stock\n1. Scan the lot barcode\n2. Check the expiry date\n3. Enter the cost price and quantity',
        curl: 'curl https://api.raypos.com.gh/v1/batches \\\n  -H "Authorization: Bearer rp_live_..." \\\n  -d product=amoxicillin-500mg -d lot=A4-118 -d qty=100 -d expires=2027-08-31',
      },
    },
    {
      id: 'till',
      title: 'Open the till',
      body: 'Set an opening cash float for each till. Sales, returns and cash counts post to the same shift, so the Z-report is ready when you close.',
      code: {
        ts: "await raypos.shifts.open({\n  branch: 'br_main',\n  till: 'counter_1',\n  openingFloat: 2000,\n})",
        py: 'Counter > Open shift\n1. Count the opening float\n2. Pick the till and cashier\n3. Start scanning sales',
        curl: 'curl https://api.raypos.com.gh/v1/shifts \\\n  -H "Authorization: Bearer rp_live_..." \\\n  -d branch=br_main -d till=counter_1 -d opening_float=2000',
      },
    },
    {
      id: 'events',
      title: 'Sync sales and stock',
      body: 'Each sale records one stock.sold event per line. Send your own events with the same shape and the stock ledger updates at once.',
      code: {
        ts: "await raypos.events.ingest({\n  event: 'stock.sold',\n  customer: 'cus_branch1',\n  value: 2,\n})",
        py: 'Counter > Scan or search\n1. Pick the product and batch\n2. Take cash, card or e-wallet\n3. Print the receipt',
        curl: 'curl https://api.raypos.com.gh/v1/events \\\n  -H "Authorization: Bearer rp_live_..." \\\n  -H "Content-Type: application/json" \\\n  -d \'{"event":"stock.sold","customer":"cus_branch1","value":2}\'',
      },
    },
    {
      id: 'usage',
      title: 'Read live stock',
      body: 'Pull on-hand quantities by branch, including near-expiry batches, to power your own reports or a customer storefront.',
      code: {
        ts: "const stock = await raypos.stock.get({ branch: 'br_main' })\nconsole.log(stock.items['amoxicillin-500mg'].onHand)",
        py: 'Reports > Stock on hand\n1. Filter by branch or category\n2. Check the expiry column\n3. Export to Excel or CSV',
        curl: 'curl "https://api.raypos.com.gh/v1/stock?branch=br_main" \\\n  -H "Authorization: Bearer rp_live_..."',
      },
    },
  ],
  try: {
    id: 'try',
    title: 'Try the stock API',
    body: 'Send a stock event to this site\'s Worker, which validates it exactly like the real RayPos API. Leave a field empty or break the event name to see a 422.',
    event: 'Event name',
    customer: 'Branch id',
    value: 'Quantity',
    submit: 'Send event',
    response: 'Response',
    idle: 'Send an event to see the response.',
  },
  next: {
    title: 'Next steps',
    links: [
      { label: 'Open the demo dashboard', href: '/dashboard' },
      { label: 'Compare plans', href: '/pricing' },
      { label: 'See what shipped recently', href: '/changelog' },
    ],
  },
  copy: 'Copy',
  copied: 'Copied',
  onThisPage: 'On this page',
}

/* ------------------------------------------------------------------ */
/* Changelog                                                           */
/* ------------------------------------------------------------------ */

export type ChangeTag = 'POS' | 'Inventory' | 'Ordering' | 'Reports'

export type Release = {
  id: string
  date: string
  version: string
  title: string
  tags: ChangeTag[]
  body: string
  image?: keyof typeof images
  items: string[]
}

export const changelog = {
  title: 'Changelog',
  lead: 'New features and fixes, shipped every week.',
  all: 'All',
  tags: ['POS', 'Inventory', 'Ordering', 'Reports'] as ChangeTag[],
  more: 'Show older releases',
  empty: 'Nothing shipped under this tag yet.',
  subscribe: {
    title: 'Get releases by email',
    body: 'One short email when something ships. Unsubscribe anytime.',
    label: 'Email address',
    placeholder: 'you@company.com',
    submit: 'Subscribe',
    done: 'You are subscribed. See you next release.',
  },
  releases: [
    {
      id: '2026-11-10',
      date: '2026-11-10',
      version: 'v2.14',
      title: 'Expiry radar, now 90 days ahead',
      tags: ['Inventory'],
      image: 'releaseCredits',
      body: 'Expiry radar now looks three months ahead and ranks batches by value at risk. Send a near-expiry list to the front shelf or flag it for supplier return.',
      items: ['90-day lookahead with value at risk', 'Move-to-front-shelf task list', 'Supplier return draft from any batch'],
    },
    {
      id: '2026-11-03',
      date: '2026-11-03',
      version: 'v2.13',
      title: 'Profit by product and batch',
      tags: ['Reports', 'Inventory'],
      image: 'releaseInsights',
      body: 'Reports now show gross margin for every product, category and batch, so you can see which fast movers pay the rent and which slow stock ties up your cash.',
      items: ['Margin column on stock reports', 'Slow-mover list with days on shelf', 'Cost price history on each batch'],
    },
    {
      id: '2026-10-27',
      date: '2026-10-27',
      version: 'v2.12',
      title: 'Offline sales that sync back',
      tags: ['POS'],
      body: 'The counter keeps selling when the internet drops. Sales queue on the till and post to stock the moment the connection returns.',
      items: ['Offline checkout with local queue', 'Automatic stock correction on sync', 'Clear offline banner on the till screen'],
    },
    {
      id: '2026-10-20',
      date: '2026-10-20',
      version: 'v2.11',
      title: 'Draft purchase orders from par levels',
      tags: ['Ordering'],
      body: 'RayPos compares what sold last week with what is on hand and drafts a supplier order before anything runs out. Review, adjust and send.',
      items: ['Par level and sales velocity in one view', 'Draft order grouped by supplier', 'Email or PDF order in one click'],
    },
    {
      id: '2026-10-13',
      date: '2026-10-13',
      version: 'v2.10',
      title: 'Stock transfers between branches',
      tags: ['Inventory', 'Ordering'],
      body: 'Move stock from a branch with a surplus to one that needs it. Both shelves update when the transfer is received.',
      items: ['Transfer request from any low stock row', 'In-transit view for each branch', 'Batch and expiry carried across intact'],
    },
    {
      id: '2026-10-06',
      date: '2026-10-06',
      version: 'v2.9',
      title: 'E-wallet and split payments',
      tags: ['POS'],
      body: 'Take MTN MoMo, Telecel Cash, AT Money, card or cash, or split a sale across two of them. Every payment lands on the same receipt and shift report.',
      items: ['QR mobile money payments', 'Split payment on one receipt', 'Shift totals by payment type'],
    },
    {
      id: '2026-09-29',
      date: '2026-09-29',
      version: 'v2.8',
      title: 'Barcode receiving for deliveries',
      tags: ['Inventory', 'Ordering'],
      body: 'Scan the lot and expiry barcode on supplier boxes to receive a whole delivery in minutes, with no typing.',
      items: ['GS1 DataMatrix lot and expiry scanning', 'One screen to match a delivery to its order', 'Mismatch flags before you sign off'],
    },
  ] satisfies Release[],
}

export const notFound = {
  title: 'Nothing on this shelf',
  body: 'The page you asked for does not exist or has moved.',
  home: 'Back to home',
  docs: 'Read the docs',
}

export const styleguide = {
  title: 'Style guide',
  lead: 'The tokens and components this template is built from, rendered by the real components.',
}

/* ------------------------------------------------------------------ */
/* Blog                                                                */
/* ------------------------------------------------------------------ */

export type BlogSection = {
  heading: string
  body: string[]
  points?: string[]
  negative?: string[]
  table?: boolean
}

export type BlogPost = {
  slug: string
  date: string
  readTime: string
  title: string
  excerpt: string
  tags: string[]
  sections: BlogSection[]
}

export const blog = {
  eyebrow: 'Blog',
  title: 'RayPos vs other pharmacy POS systems in Ghana.',
  lead: 'A clear look at how RayPos compares with pharmacy POS software, generic retail tills and spreadsheets, and why Ghanaian pharmacies choose RayPos.',
  seoDescription:
    'Compare RayPos with other pharmacy POS systems in Ghana. Batch and expiry tracking, mobile money, Ghana Cedi pricing and offline sales, and why RayPos is the better choice for Ghanaian pharmacies.',
  compare: {
    title: 'How RayPos compares',
    lead: 'Five things that matter at a Ghanaian pharmacy counter, side by side.',
    hint: 'Swipe the table sideways to see every option.',
    columns: ['RayPos', 'Generic pharmacy POS software', 'Generic retail POS', 'Spreadsheets'],
    rows: [
      { label: 'Batch and expiry tracking', values: [true, 'Often a paid add-on', false, false] },
      { label: 'FEFO batch picking at the till', values: [true, false, false, false] },
      { label: 'Expiry radar (90 days ahead)', values: [true, 'Rare', false, false] },
      { label: 'Mobile money: MTN MoMo, Telecel Cash, AT Money', values: [true, 'Add-on or not offered', 'Partly', false] },
      { label: 'Ghana Cedi (GHS) pricing and receipts', values: [true, 'Sometimes, after setup', 'Sometimes', 'Manual'] },
      { label: 'Offline sales that sync back', values: [true, 'Varies by vendor', false, false] },
      { label: 'Draft purchase orders from par levels', values: [true, 'Usually extra', false, false] },
      { label: 'Stock transfers between branches', values: [true, 'Extra module', false, false] },
      { label: 'Built and supported in Ghana', values: [true, 'Often resold from abroad', false, false] },
      { label: 'Flat monthly fee, no per-sale charge', values: [true, 'Often per till or per module', 'Varies', 'Free, but costs staff hours'] },
      { label: 'Free data import from Excel or CSV', values: [true, 'Extra fee', 'Varies', 'Manual'] },
      { label: 'Time to go live', values: ['One afternoon', 'Days to weeks', 'Days', 'Weeks of typing'] },
    ] as { label: string; values: (string | boolean)[] }[],
    note: 'Comparison is based on features commonly offered by pharmacy POS vendors in Ghana. Always check the current offer of any vendor before you buy.',
  },
  reasons: [
    {
      title: 'Made for the pharmacy counter, not a supermarket',
      body: 'Drugs have batches, expiry dates and generics. RayPos treats each batch as a real record, so the oldest batch sells first and near-expiry stock is easy to move.',
    },
    {
      title: 'Ghana Cedi pricing with no hidden add-ons',
      body: 'One flat monthly fee in GHS covers the till, stock, expiry alerts and reports. No per-sale charge and no surprise invoice at month end.',
    },
    {
      title: 'Mobile money, card or cash on one receipt',
      body: 'Accept MTN MoMo, Telecel Cash, AT Money, card or cash. Split a sale across two payment types and each shift report shows totals by payment type.',
    },
    {
      title: 'Sales keep going when the internet drops',
      body: 'Counter sales queue on the till and post to stock the moment the connection returns. A dropped call to the network does not stop a sale.',
    },
    {
      title: 'Up in one afternoon, not next month',
      body: 'Import your product list from Excel or CSV and start selling. On Pharmacy and Chain plans we migrate your first 2,000 products for free.',
    },
    {
      title: 'Built and supported in Ghana',
      body: 'RayPos is designed and built in Ghana by a local developer who understands how Ghanaian pharmacies work. Support is a chat away.',
    },
  ],
  postsTitle: 'From the blog',
  back: 'All articles',
  writtenBy: 'Written by',
  cta: {
    badge: '14-day free trial',
    title: 'See RayPos at your own counter.',
    body: 'Try every feature free for 14 days. No card needed, and your stock list imports in minutes.',
    primary: 'Start free trial',
    secondary: 'Read the setup guide',
  },
  notFound: {
    title: 'Article not found',
    body: 'This article does not exist or has moved.',
    back: 'Back to the blog',
  },
  posts: [
    {
      slug: 'raypos-vs-other-pharmacy-pos-software-in-ghana',
      date: '2026-12-18',
      readTime: '6 min read',
      title: 'RayPos vs other pharmacy POS software in Ghana: which one should you use?',
      excerpt:
        'A practical comparison of pharmacy POS software in Ghana across batch tracking, expiry alerts, mobile money, offline sales and pricing in GHS.',
      tags: ['Comparison', 'Pharmacy POS', 'Ghana'],
      sections: [
        {
          heading: 'Why the right POS matters for a Ghanaian pharmacy',
          body: [
            'A pharmacy is not a shop that happens to sell medicine. Every box has a lot number, an expiry date and a cost price. The wrong system makes your staff type those by hand, or hide them in a spreadsheet no one checks.',
            'A good pharmacy POS does three things well: it tracks each batch, it sells the oldest batch first, and it warns you before stock expires or runs out. RayPos was built for exactly this, in Ghana.',
          ],
        },
        {
          heading: 'How RayPos compares with other pharmacy POS software',
          body: ['Here is the short version across the features that matter most at the counter.'],
          table: true,
        },
        {
          heading: 'Batch and expiry tracking: the biggest difference',
          body: [
            'Many POS systems track products as a single count: 50 amoxicillin in stock. They do not know that 10 of those expire in March and 40 expire in August.',
            'RayPos stores every batch separately with its lot number, expiry date and cost price. When you sell, it picks the earliest-expiring batch first (FEFO). Expiry radar looks 90 days ahead and ranks batches by the value at risk.',
          ],
          points: ['Every unit carries a lot number and expiry date', 'FEFO picking at the till, automatically', 'Expiry radar with 90-day lookahead and value at risk', 'Move-to-front-shelf list and supplier return drafts'],
        },
        {
          heading: 'Payments built for Ghana',
          body: [
            'Customers in Ghana pay by cash, mobile money and card. A till that cannot take MTN MoMo, Telecel Cash or AT Money sends people to the next shop.',
            'RayPos takes mobile money, card and cash on one receipt, and lets a customer split a sale across two payment types. Shift reports show totals by payment type, so the cash drawer balances at close.',
          ],
        },
        {
          heading: 'Pricing in Ghana Cedis, with no surprises',
          body: [
            'Many systems quote in US dollars, charge per till, or sell batch tracking as an extra module. RayPos is one flat monthly fee in Ghana Cedis: GH₵199 for a single counter and GH₵599 for up to five branches, with every feature included.',
            'There is no per-sale charge. Scanned barcodes, printed receipts and the branches in your plan do not cost extra.',
          ],
        },
        {
          heading: 'Works when the network drops',
          body: [
            'Mobile data can drop at any time. A cloud-only POS stops selling when it does. RayPos keeps the counter running offline and posts queued sales to stock the moment the connection returns.',
          ],
        },
        {
          heading: 'Why you should use RayPos',
          body: [
            'If you run a pharmacy in Ghana, RayPos gives you pharmacy-grade stock control without enterprise pricing or a long setup. You import your product list, scan your first delivery and start selling the same afternoon.',
            'And because RayPos is made in Ghana, support speaks your language, understands mobile money and knows how local suppliers deliver.',
          ],
          points: ['Free 14-day trial with every feature unlocked', 'Free data import on Pharmacy and Chain plans', 'Local support by chat and email', 'Flat GHS pricing with no per-sale fees'],
        },
      ],
    },
    {
      slug: 'pharmacy-spreadsheet-vs-raypos',
      date: '2026-12-10',
      readTime: '5 min read',
      title: 'Spreadsheet or pharmacy POS: the real cost of managing stock in Excel',
      excerpt: 'Excel looks free, but manual counts, expired stock and slow checkout cost a Ghanaian pharmacy more than any monthly fee.',
      tags: ['Spreadsheets', 'Inventory', 'Ghana'],
      sections: [
        {
          heading: 'Excel feels free, until it is not',
          body: [
            'Most pharmacies start with a spreadsheet. It is quick to set up and costs nothing. But a spreadsheet does not update itself when you sell, does not warn you about expiry, and does not stop two staff from overwriting each other.',
          ],
          negative: ['Stock counts drift from the shelf within days', 'Expired stock is found only when a customer brings it back', 'Checkout is slow because staff search rows by hand', 'No record of which batch left the shelf', 'End-of-day totals are typed twice and often disagree'],
        },
        {
          heading: 'What a real pharmacy POS changes',
          body: [
            'With RayPos, every sale updates stock in the same second. Every batch has a lot number and expiry date. The counter takes cash, card or mobile money and prints a receipt in under two seconds.',
          ],
          points: ['Stock updates on every sale, return and delivery', 'FEFO batch picking and expiry alerts', 'Automatic draft purchase orders from par levels', 'Next-day reports on profit by product and batch'],
        },
        {
          heading: 'The money case in Ghana Cedis',
          body: [
            'One wasted vial of insulin or a crate of expired antibiotics can cost more than a month of RayPos. At GH₵199 a month for a single counter, the system pays for itself if it saves one or two wasted batches a month.',
            'Add the hours saved on manual counts and end-of-day totals, and the spreadsheet stops looking free.',
          ],
        },
      ],
    },
    {
      slug: 'how-to-choose-a-pharmacy-pos-in-ghana',
      date: '2026-12-02',
      readTime: '7 min read',
      title: 'How to choose a pharmacy POS in Ghana: a 9-point checklist',
      excerpt: 'Ask these nine questions before you pay for any pharmacy POS. They separate pharmacy tools from generic tills.',
      tags: ['Guide', 'Ghana', 'Buying'],
      sections: [
        {
          heading: '1. Does it track batches and expiry dates?',
          body: ['This is the line between a pharmacy system and a retail till. If the system only counts units, not batches, you cannot pick the oldest stock first or report near-expiry stock.'],
        },
        {
          heading: '2. Does it pick the oldest batch first (FEFO)?',
          body: ['FEFO means first-expiry, first-out. The till should choose the earliest-expiring batch on its own. If staff pick the batch by hand, mistakes will happen on busy days.'],
        },
        {
          heading: '3. Can it take mobile money, card and cash?',
          body: ['Look for MTN MoMo, Telecel Cash, AT Money, card and cash, plus split payments. Your customers expect the option at the counter.'],
        },
        {
          heading: '4. Are prices in Ghana Cedis?',
          body: ['GHS pricing means no exchange-rate surprises each month. Check that receipts and reports print in Ghana Cedis too.'],
        },
        {
          heading: '5. Does it work when the internet drops?',
          body: ['A pharmacy cannot stop selling because the network is down. Ask how the system handles offline sales and how it syncs stock afterwards.'],
        },
        {
          heading: '6. Can you import your stock list from Excel or CSV?',
          body: ['Moving from a spreadsheet should take an afternoon, not a month. Ask if the import is free and what the vendor does when rows fail to match.'],
        },
        {
          heading: '7. What does it cost after month one?',
          body: ['Look past the headline price. Ask about per-till fees, per-sale fees, charges for extra branches and paid modules for batch tracking or reports.'],
        },
        {
          heading: '8. Are purchase orders and transfers included?',
          body: ['Low-stock alerts and draft purchase orders save money. Stock transfers between branches matter if you run more than one shop.'],
        },
        {
          heading: '9. Is the team based in Ghana?',
          body: ['A local team answers faster, understands mobile money and can help when you are busy. RayPos is built and supported in Ghana.'],
        },
        {
          heading: 'The short answer',
          body: ['RayPos earns a yes on all nine points. It is built in Ghana for Ghanaian pharmacies, priced in Ghana Cedis, and free to try for 14 days.'],
        },
      ],
    },
  ] satisfies BlogPost[],
}

/* ------------------------------------------------------------------ */
/* Legal                                                               */
/* ------------------------------------------------------------------ */

const legalDoc = (title: string, summary: string, updated: string, sections: { heading: string; body: string[]; points?: string[] }[]) => ({
  title,
  summary,
  updated,
  sections,
})

export const legal = {
  eyebrow: 'Legal',
  updated: 'Last updated',
  terms: legalDoc(
    'Terms of Service',
    'These terms govern your use of RayPos, a pharmacy inventory and point of sale service built and operated in Ghana.',
    'December 26, 2026',
    [
      {
        heading: '1. About RayPos',
        body: [
          'RayPos is a pharmacy inventory management and point of sale service designed and developed in Ghana by Richard Elikem Amenorpe.',
          'By creating an account or using RayPos, you agree to these Terms of Service. If you use RayPos for a pharmacy, clinic or company, you agree on behalf of that organisation.',
        ],
      },
      {
        heading: '2. Your account',
        body: [
          'You must give correct details when you sign up and keep your sign-in email secure. You are responsible for all activity under your account.',
          'Tell us at hello@raypos.com.gh as soon as you think someone has accessed your account without permission.',
        ],
      },
      {
        heading: '3. Free trial',
        body: [
          'New pharmacies can try every feature free for 14 days. No card is needed. At the end of the trial you can pick a plan or stop using RayPos. We may limit the trial to one per pharmacy.',
        ],
      },
      {
        heading: '4. Plans, billing and payment',
        body: [
          'RayPos is billed in Ghana Cedis (GHS) at the price shown on the Pricing page when you subscribe. Monthly and yearly plans renew automatically until you cancel.',
          'You can pay by MTN MoMo, Telecel Cash, AT Money, card or bank transfer where available. Yearly plans are billed at the discounted rate shown at checkout.',
        ],
        points: [
          'Prices may change. We will tell you at least 30 days before a change affects your plan.',
          'Fees already paid are not refundable, except where Ghanaian law says otherwise.',
          'We may suspend an account that is more than 14 days late on payment, after we try to contact you.',
        ],
      },
      {
        heading: '5. Your data',
        body: [
          'You own the data you put into RayPos, including products, stock records, sales and customer details. You give us permission to host, process and back up that data only to run the service for you.',
          'You can export your data at any time. You are responsible for keeping your records in line with Ghanaian pharmacy and tax rules.',
        ],
      },
      {
        heading: '6. Acceptable use',
        body: ['You agree not to misuse RayPos. In particular, you must not:'],
        points: [
          'Use RayPos for any unlawful purpose or to sell controlled medicines in breach of Ghanaian law.',
          'Try to access another pharmacy\'s account or data.',
          'Copy, resell or reverse-engineer the service without our written permission.',
          'Send viruses, spam or automated traffic that harms the service.',
        ],
      },
      {
        heading: '7. Service availability',
        body: [
          'We work to keep RayPos online and secure. Counter sales keep running offline when the internet drops and sync back when you reconnect.',
          'We do not promise that the service will never be interrupted. Planned maintenance is announced in advance where possible.',
        ],
      },
      {
        heading: '8. Liability',
        body: [
          'RayPos helps you manage stock and sales. It does not replace your professional judgement, your pharmacist or your legal duties.',
          'To the extent allowed by Ghanaian law, RayPos is not liable for indirect losses, lost profit or losses caused by data you entered wrongly or by a supplier or network failure.',
        ],
      },
      {
        heading: '9. Ending your use',
        body: [
          'You can cancel at any time from your account or by emailing hello@raypos.com.gh. After cancellation you have 30 days to export your data, after which we may delete it.',
          'We may end or suspend access if these terms are broken in a serious way.',
        ],
      },
      {
        heading: '10. Governing law',
        body: ['These terms are governed by the laws of the Republic of Ghana. Disputes will first be discussed in good faith before any court action in Ghana.'],
      },
      {
        heading: '11. Changes to these terms',
        body: ['We may update these terms from time to time. The date at the top of this page shows the latest version. If a change is significant, we will tell you by email before it takes effect.'],
      },
    ],
  ),
  privacy: legalDoc(
    'Privacy Policy',
    'This policy explains what personal data RayPos collects, why we collect it, and how we protect it under the Data Protection Act, 2012 (Act 843) of Ghana.',
    'December 26, 2026',
    [
      {
        heading: '1. Who we are',
        body: [
          'RayPos is a pharmacy inventory and point of sale service built and operated in Ghana by Richard Elikem Amenorpe. We are the data controller for the personal data described in this policy.',
          'For privacy questions, email hello@raypos.com.gh.',
        ],
      },
      {
        heading: '2. Data we collect',
        body: ['We collect only what we need to run RayPos and support your pharmacy.'],
        points: [
          'Account data: your name, work email, pharmacy name and phone number.',
          'Billing data: your plan, branch count and payment reference. We do not store full card numbers.',
          'Pharmacy data: products, batches, stock counts, sales, receipts and any customer details you choose to record.',
          'Usage data: sign-in times, pages opened in the app and basic technical logs such as browser type and IP address.',
          'Messages: emails or chat messages you send to our support team.',
        ],
      },
      {
        heading: '3. Why we use your data',
        body: ['Under the Data Protection Act, 2012 (Act 843) we process personal data for these reasons:'],
        points: [
          'To provide and secure RayPos, and to keep your records available to you.',
          'To bill you and send service messages such as trial reminders and security alerts.',
          'To answer support requests.',
          'To improve the product using combined, non-identifying usage figures.',
          'To meet Ghanaian tax and accounting duties.',
        ],
      },
      {
        heading: '4. Sharing your data',
        body: [
          'We do not sell your data. We share it only with providers who help us run RayPos, such as hosting, email and payment partners, and only as far as they need it.',
          'Some of these providers may process data outside Ghana. Where that happens we use a provider with an adequate level of protection and a written data processing agreement.',
          'We may also disclose data where Ghanaian law requires it, such as a valid court order or a request from a lawful authority.',
        ],
      },
      {
        heading: '5. Customer data in your pharmacy records',
        body: [
          'When your pharmacy records details about its own customers, those records belong to your pharmacy. We process them only to provide RayPos to you. Your pharmacy is responsible for having a lawful reason to collect them.',
        ],
      },
      {
        heading: '6. How long we keep data',
        body: [
          'We keep account and pharmacy data while your account is active. After you cancel, you have 30 days to export your data, then we delete or anonymise it within a further 60 days.',
          'Billing records are kept for as long as Ghanaian tax law requires.',
        ],
      },
      {
        heading: '7. How we protect data',
        body: ['We use encryption in transit, access controls and regular backups. Only the people who run the service can reach production data, and only when they need to.'],
      },
      {
        heading: '8. Your rights',
        body: ['Under Act 843 you have the right to:'],
        points: [
          'Ask what personal data we hold about you and get a copy.',
          'Ask us to correct data that is wrong or out of date.',
          'Ask us to delete data that we no longer need.',
          'Object to a use of your data, or withdraw consent where we rely on consent.',
          'Complain to the Data Protection Commission of Ghana.',
        ],
      },
      {
        heading: '9. Cookies and local storage',
        body: [
          'RayPos uses only the storage it needs to work: a saved theme choice and basic session data. We do not use advertising cookies. If we add analytics later, we will update this policy and ask for consent where the law requires it.',
        ],
      },
      {
        heading: '10. Changes to this policy',
        body: ['We may update this policy from time to time. The date at the top of this page shows the latest version. Significant changes are announced by email before they take effect.'],
      },
    ],
  ),
}
