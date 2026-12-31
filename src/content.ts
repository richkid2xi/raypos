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
  releaseWorkspace: '/images/release-workspace.webp',
  releaseBrand: '/images/release-brand.webp',
}

export const announcement = { label: 'New: Expiry radar now flags stock 90 days out', href: '/changelog' }

export const nav = [
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Changelog', href: '/changelog' },
]

export const navCta = { signIn: 'Sign in', start: 'Get started free', startHref: '/dashboard?mode=signup' }

export const hero = {
  title: 'Meet RayPos',
  subtitle: 'Pharmacy inventory and POS, in one calm system.',
  cta: { label: 'Start for free', href: '/dashboard?mode=signup' },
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
  body: 'RayPos is completely free to use. No card needed, no per-sale fees, and your stock list imports in minutes.',
  primary: 'Get started free',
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
        { label: 'Opening checklist', href: '/docs#checklist' },
        { label: 'Demo dashboard', href: '/demo' },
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
  title: 'Free for every pharmacy counter.',
  lead: 'RayPos is completely free to use — no monthly subscription, no per-sale fees and no surprise charges at month end.',
  billing: { monthly: 'Monthly', yearly: 'Yearly', save: '100% Free' },
  plans: [
    {
      id: 'counter',
      name: 'Counter',
      blurb: 'For a single pharmacy just getting started.',
      monthly: 0,
      branches: '1 branch · 1 till',
      cta: 'Get started free',
      href: '/dashboard?mode=signup',
      features: ['Full point of sale', 'Batch and expiry tracking', 'Barcode scanning and receipts', 'Low-stock alerts', 'Email support'],
    },
    {
      id: 'pharmacy',
      name: 'Pharmacy',
      blurb: 'For busy pharmacies that need it all.',
      monthly: 0,
      branches: 'Up to 5 branches',
      cta: 'Get started free',
      href: '/dashboard?mode=signup',
      featured: true,
      features: ['Everything in Counter', 'Unlimited tills and users', 'Automatic purchase orders', 'Expiry radar and stock reports', 'Stock transfers between branches', 'Priority chat support'],
    },
    {
      id: 'chain',
      name: 'Chain',
      blurb: 'For multi-branch chains and hospitals.',
      monthly: 0,
      branches: 'Unlimited branches',
      cta: 'Talk to us',
      href: 'mailto:hello@raypos.com.gh?subject=RayPos%20Chain%20plan',
      features: ['Everything in Pharmacy', 'Warehouse and central purchasing', 'Branch transfers and consolidation', 'SSO and audit log', 'Dedicated onboarding team', '99.98% uptime SLA'],
    },
  ] satisfies Plan[],
  perMonth: '/mo',
  custom: 'Custom',
  branchNote: (branches: string) => branches,
  popular: 'Recommended',
  calculator: {
    title: 'Estimate your monthly cost',
    lead: 'Pick how many branches you run. RayPos is free for pharmacies of every size.',
    branchesLabel: 'Branches',
    branchesUnit: (n: number) => `${n} ${n === 1 ? 'branch' : 'branches'}`,
    extraBranch: 0,
    extraBranchNote: 'Each extra branch',
    includedPharmacyBranches: 5,
    result: 'Your RayPos bill',
    breakdownBase: 'Plan fee',
    breakdownExtra: 'Extra branches',
    best: 'Best fit for your pharmacy',
    customNote: 'No subscription fees, no per-sale charges — free to use.',
    quote: 'Request onboarding',
  },
  compare: {
    title: 'Compare plans',
    hint: 'Swipe the table sideways to see every plan.',
    rows: [
      { label: 'Price', values: ['Free', 'Free', 'Free'] },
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
    body: 'Community pharmacies, CHAG facilities, clinics and charity pharmacies get free guided onboarding and stock import. Tell us about your community.',
    cta: 'Apply with your work email',
  },
  faq: [
    {
      q: 'Is RayPos really free?',
      a: 'Yes. RayPos is free to use with no monthly subscription fee, no per-sale fee and no card required.',
    },
    {
      q: 'Is there a per-sale fee?',
      a: 'No. Scanned barcodes, printed receipts and branches cost nothing.',
    },
    {
      q: 'What hardware do I need?',
      a: 'Any laptop, desktop or tablet with a modern browser, plus a USB or Bluetooth barcode scanner and a 58 mm or 80 mm thermal receipt printer. RayPos runs on Windows, macOS and Android.',
    },
    {
      q: 'Can I import my current stock list?',
      a: 'Yes. Import products, prices, batches and expiry dates from Excel or CSV at no cost.',
    },
    {
      q: 'Does it work if the internet drops?',
      a: 'Counter sales keep running offline and sync back the moment you reconnect. Stock counts correct themselves automatically.',
    },
    {
      q: 'Do I need a card to get started?',
      a: 'No. RayPos is free and does not ask for a card or payment details.',
    },
    {
      q: 'Is RayPos built for Ghana?',
      a: 'Yes. RayPos is designed and built in Ghana for Ghanaian pharmacies. Amounts display in Ghana Cedis (GHS), receipts follow local practice and the till supports cash, card and mobile money.',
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
  plan: 'Counter' | 'Pharmacy' | 'Chain'
  status: CustomerStatus
  country: string
  mrr: number
  usage: number
  cost: number
  credits: number
  since: string
}

export const customers: Customer[] = [
  { id: 'cus_adom', name: 'Adom Chemist', email: 'ops@adomchemist.com.gh', plan: 'Chain', status: 'active', country: 'Greater Accra', mrr: 4841.74, usage: 3_420, cost: 2109.08, credits: 2500, since: '2025-03-14' },
  { id: 'cus_kumasi', name: 'Kumasi Central Pharmacy', email: 'billing@kumasicentral.com.gh', plan: 'Pharmacy', status: 'active', country: 'Ashanti', mrr: 2820.1, usage: 1_940, cost: 1220.55, credits: 0, since: '2025-06-02' },
  { id: 'cus_takoradi', name: 'Takoradi Health Mart', email: 'ops@takoradihealth.com.gh', plan: 'Pharmacy', status: 'active', country: 'Western', mrr: 2412.4, usage: 1_610, cost: 910.3, credits: 750, since: '2025-01-21' },
  { id: 'cus_tamale', name: 'Tamale Care Pharmacy', email: 'finance@tamalecare.com.gh', plan: 'Chain', status: 'past_due', country: 'Northern', mrr: 3120.0, usage: 2_180, cost: 1405.2, credits: 0, since: '2024-11-08' },
  { id: 'cus_cape', name: 'Cape Coast Chemists', email: 'ap@capecoastchemists.com.gh', plan: 'Pharmacy', status: 'active', country: 'Central', mrr: 2380.65, usage: 1_470, cost: 840.0, credits: 300, since: '2025-08-19' },
  { id: 'cus_ho', name: 'Volta Wellness Pharmacy', email: 'accounts@voltawellness.com.gh', plan: 'Pharmacy', status: 'active', country: 'Volta', mrr: 1905.2, usage: 1_120, cost: 610.75, credits: 0, since: '2025-04-30' },
  { id: 'cus_tema', name: 'Tema Community Pharmacy', email: 'team@temapharmacy.com.gh', plan: 'Counter', status: 'trial', country: 'Greater Accra', mrr: 0, usage: 240, cost: 96.4, credits: 100, since: '2026-10-28' },
  { id: 'cus_east', name: 'Koforidua Family Pharmacy', email: 'billing@koforiduafamily.com.gh', plan: 'Chain', status: 'active', country: 'Eastern', mrr: 4210.0, usage: 2_890, cost: 1802.9, credits: 5000, since: '2024-09-12' },
  { id: 'cus_sunyani', name: 'Sunyani Good Health', email: 'hi@sunyanigoodhealth.com.gh', plan: 'Counter', status: 'active', country: 'Bono', mrr: 860.3, usage: 530, cost: 290.1, credits: 0, since: '2026-02-05' },
  { id: 'cus_techiman', name: 'Techiman Royal Pharmacy', email: 'pay@techimanroyal.com.gh', plan: 'Pharmacy', status: 'past_due', country: 'Bono East', mrr: 2140.85, usage: 1_310, cost: 880.4, credits: 0, since: '2025-10-17' },
  { id: 'cus_winneba', name: 'Winneba Clinic Pharmacy', email: 'cfo@winnebaclinic.com.gh', plan: 'Counter', status: 'trial', country: 'Central', mrr: 0, usage: 115, cost: 31.2, credits: 50, since: '2026-11-03' },
  { id: 'cus_bolga', name: 'Bolga Ridge Pharmacy', email: 'admin@bolgaridge.com.gh', plan: 'Pharmacy', status: 'active', country: 'Upper East', mrr: 1988.0, usage: 1_240, cost: 834.6, credits: 200, since: '2025-12-01' },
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
  { id: 'mtr_rx', event: 'prescriptions.filled', name: 'Prescriptions filled', aggregation: 'count', unit: 'script', unitPrice: 45, usage: 1_840, alertAt: 2_500 },
  { id: 'mtr_otc', event: 'otc.sales', name: 'OTC packs sold', aggregation: 'sum', unit: 'pack', unitPrice: 18.5, usage: 4_210, alertAt: 5_500 },
  { id: 'mtr_batches', event: 'batches.expiring', name: 'Batches expiring (90d)', aggregation: 'count', unit: 'batch', unitPrice: 120, usage: 38, alertAt: 60 },
  { id: 'mtr_reorders', event: 'po.sent', name: 'Supplier orders', aggregation: 'count', unit: 'order', unitPrice: 380, usage: 94, alertAt: 120 },
  { id: 'mtr_tills', event: 'tills.active', name: 'Active tills', aggregation: 'unique', unit: 'till', unitPrice: 0, usage: 18, alertAt: 25 },
]

export const aggregations: { value: Aggregation; label: string }[] = [
  { value: 'sum', label: 'Sum of quantity' },
  { value: 'count', label: 'Count of events' },
  { value: 'max', label: 'Max quantity' },
  { value: 'unique', label: 'Unique tills' },
]

export const dashboard = {
  workspace: 'Adom Chemist',
  env: 'Demo data',
  tabs: [
    { label: 'Overview', href: '/dashboard' },
    { label: 'Branches', href: '/dashboard/customers' },
    { label: 'Stock counters', href: '/dashboard/meters' },
  ],
  overview: {
    title: 'Overview',
    ranges: [
      { value: '30', label: '30 days' },
      { value: '90', label: '90 days' },
    ],
    kpis: { revenue: 'Sales revenue', cost: 'Stock cost', margin: 'Gross margin', customers: 'Active branches' },
    chartTitle: 'Sales and stock cost',
    metersTitle: 'Pharmacy counters',
    metersLink: 'All counters',
    topTitle: 'Top branches',
    topLink: 'All branches',
    error: 'We could not load pharmacy metrics.',
    retry: 'Try again',
  },
  customers: {
    title: 'Branches',
    search: 'Search branches',
    filters: [
      { value: 'all', label: 'All' },
      { value: 'active', label: 'Active' },
      { value: 'trial', label: 'Onboarding' },
      { value: 'past_due', label: 'Restock due' },
    ],
    columns: { name: 'Branch', plan: 'Setup', status: 'Status', usage: 'Items sold', mrr: 'Sales', margin: 'Margin' },
    empty: 'No branches match',
    emptyBody: 'Try a different name or clear the status filter.',
    clear: 'Clear filters',
    grant: 'Record petty cash / credit',
    grantLabel: 'Amount to add (GHS)',
    grantDone: (amt: string, name: string) => `${amt} added to ${name}.`,
    detail: { mrr: 'Monthly sales', cost: 'Stock cost', margin: 'Gross margin', credits: 'Store credit', since: 'Branch since', invoices: 'Recent supplier invoices', usage: 'Items sold this month' },
  },
  meters: {
    title: 'Stock counters',
    lead: 'Track prescriptions, OTC packs, expiring batches and supplier orders across your pharmacy.',
    create: 'New counter',
    createTitle: 'Create a stock counter',
    createDesc: 'Events with this name start counting right away for your pharmacy.',
    fields: { event: 'Counter key', name: 'Display name', aggregation: 'Aggregation', unitPrice: 'Avg. unit value (GHS)', unit: 'Unit' },
    eventHint: 'Lowercase, dot-separated, e.g. stock.dispensed',
    submit: 'Create counter',
    created: (e: string) => `Counter ${e} created.`,
    test: 'Log sample entry',
    tested: (e: string) => `Sample entry logged to ${e}.`,
    remove: 'Delete',
    removeTitle: 'Delete this counter?',
    removeBody: (e: string) => `Entries logged under ${e} will stop counting. Past sales are unaffected.`,
    removeConfirm: 'Delete counter',
    cancel: 'Cancel',
    alert: 'Alert at',
    reset: 'Reset demo data',
    empty: 'No counters yet',
    emptyBody: 'Create a stock counter to track pharmacy activity.',
  },
}

/* ------------------------------------------------------------------ */
/* Docs quickstart                                                     */
/* ------------------------------------------------------------------ */

export type Lang = 'py' | 'ts'

export const docs = {
  title: 'Setup guide',
  lead: 'Open your pharmacy in RayPos in about an afternoon. Import your stock list, receive deliveries and open the till — no technical skills needed.',
  langs: [
    { value: 'py', label: 'Counter steps' },
    { value: 'ts', label: 'Sample spreadsheet' },
  ] as { value: Lang; label: string }[],
  steps: [
    {
      id: 'import',
      title: 'Import your products',
      body: 'Download the product template, add one row per item and upload it under Settings, Products. RayPos checks every barcode, price and expiry date before saving anything.',
      code: {
        py: 'Settings > Products > Import CSV\n1. Download the Excel or CSV template\n2. Add your product names, barcodes and prices\n3. Upload and review before saving',
        ts: 'name,generic,barcode,unit,price\nParacetamol 500mg,Paracetamol,6031000000001,tablet,4.00\nAmoxicillin 500mg,Amoxicillin,6031000000002,capsule,6.50\nSalbutamol nebule,Salbutamol,6031000000003,nebule,11.00',
      },
    },
    {
      id: 'batches',
      title: 'Receive your first delivery',
      body: 'Scan each box as it arrives. Every delivery gets a batch number, expiry date and cost price, so earliest-expiry stock sells first and expiry alerts start right away.',
      code: {
        py: 'Products > Receive stock\n1. Scan the product or box barcode\n2. Check the batch number and expiry date\n3. Enter the quantity and cost price',
        ts: 'product,batch,qty,expires,cost\nAmoxicillin 500mg,A4-118,100,2027-08-31,4.10\nParacetamol 500mg,B2-093,250,2028-02-28,2.20\nInsulin 100 IU,I1-077,20,2027-03-15,68.00',
      },
    },
    {
      id: 'till',
      title: 'Open the till',
      body: 'Set an opening cash float for each till before serving customers. Sales, returns and cash counts stay grouped to the same shift for an accurate end-of-day report.',
      code: {
        py: 'Counter > Open shift\n1. Select your branch and till\n2. Enter the opening cash float\n3. Confirm cashier and start serving',
        ts: 'branch,till,cashier,opening_float\nOsu Branch,Counter 1,Ama Mensah,2000.00\nOsu Branch,Counter 2,Kwame Boateng,1000.00',
      },
    },
    {
      id: 'events',
      title: 'Sell and print receipts',
      body: 'Scan barcodes or search by brand or generic name. Accept cash, card or mobile money and print clean receipts — sales keep running even when the internet drops.',
      code: {
        py: 'Counter > New sale\n1. Scan or search for the item\n2. Choose cash, card or mobile money\n3. Print or share the receipt',
        ts: 'receipt,item,qty,payment,total\n#1042,Amoxicillin 500mg,2,MTN MoMo,13.00\n#1043,Paracetamol 500mg,3,Cash,12.00',
      },
    },
    {
      id: 'usage',
      title: 'Check stock and expiry',
      body: 'View what is on hand across every branch, spot batches expiring within 90 days, and export stock or sales reports to Excel or CSV anytime.',
      code: {
        py: 'Reports > Stock on hand\n1. Filter by branch, category or expiry window\n2. Flag items running low for reorder\n3. Export to Excel or CSV',
        ts: 'branch,item,on_hand,next_expiry,status\nOsu Branch,Amoxicillin 500mg,4,2027-08-31,Low stock\nOsu Branch,Salbutamol nebule,6,2027-02-14,Expiring soon',
      },
    },
  ],
  checklist: {
    id: 'checklist',
    title: 'Opening-day checklist',
    body: 'Tick off these quick steps before your first shift on RayPos.',
    items: [
      { id: 'stock-list', label: 'Export your current stock list from Excel or your old system' },
      { id: 'hardware', label: 'Connect your barcode scanner and 58 mm or 80 mm receipt printer' },
      { id: 'staff', label: 'Add cashier and pharmacist accounts with the right permissions' },
      { id: 'float', label: 'Count and enter the opening cash float for each till' },
      { id: 'test-sale', label: 'Run one test sale and print a sample receipt' },
    ],
  },
  next: {
    title: 'Next steps',
    links: [
      { label: 'Open the demo dashboard', href: '/demo' },
      { label: 'See plans (Free)', href: '/pricing' },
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

export type ChangeTag = 'POS' | 'Inventory' | 'Reports' | 'Blog' | 'Platform'

export type Release = {
  id: string
  date: string
  version: string
  title: string
  tags: ChangeTag[]
  body: string
  image?: keyof typeof images
  link?: { label: string; href: string }
  items: string[]
}

export const changelog = {
  title: 'Changelog',
  lead: 'Real milestones and updates shipped across RayPos.',
  all: 'All',
  tags: ['POS', 'Inventory', 'Reports', 'Blog', 'Platform'] as ChangeTag[],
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
      id: '2026-12-31-blog-seo',
      date: '2026-12-31',
      version: 'v0.10',
      title: 'Blog, comparison guides & launch SEO',
      tags: ['Blog', 'Platform'],
      link: { label: 'Read the blog & comparisons', href: '/blog' },
      body: 'Published the RayPos blog section with pharmacy POS comparison guides, interlinked buyer checklists, custom OG branding, structured data (FAQ, Breadcrumb, BlogPosting) and AI discovery files.',
      items: [
        'Side-by-side comparison: RayPos vs pharmacy POS, retail tills & Excel',
        'Internal cross-linking across all guides, pricing, setup and changelog',
        'New 1200×630 OG image using the real three-chevron RayPos logo mark',
        'Added llms-full.txt, FAQPage schema and explicit AI crawler support',
      ],
    },
    {
      id: '2026-12-29',
      date: '2026-12-29',
      version: 'v0.9',
      title: 'Shared sessions connecting landing site and workspaces',
      tags: ['Platform', 'POS'],
      body: 'Landing page CTAs now route pharmacy owners straight into the live RayPos workspace or an interactive demo workspace with shared session handling across routes.',
      items: [
        'Start for free and sign-in CTAs connected to the workspace',
        'Dedicated demo workspace route for safe exploration',
        'Shared session state between marketing pages and app shell',
      ],
    },
    {
      id: '2026-12-28-workspace',
      date: '2026-12-28',
      version: 'v0.8',
      title: 'New RayPos workspace: POS, Cashier & Orders',
      tags: ['POS', 'Inventory'],
      image: 'releaseWorkspace',
      body: 'Replaced the early prototype with a restyled, calm pharmacy workspace bringing together product search, cart checkout, cashier queue and orders management in one interface.',
      items: [
        'Fast POS screen with product search, cart and checkout modes',
        'Dedicated Cashier queue and Orders history views',
        'Restyled sidebar shell with light and dark theme support',
      ],
    },
    {
      id: '2026-12-28-rebrand',
      date: '2026-12-28',
      version: 'v0.7',
      title: 'Deep blue brand refresh and refined visuals',
      tags: ['Platform'],
      image: 'releaseBrand',
      body: 'Recolored the entire RayPos experience from green to a calm, high-contrast deep blue palette with matching hero and CTA satin artwork across both dark and light themes.',
      items: [
        'Updated design tokens and brand marks for deep blue',
        'Recolored hero and call-to-action background visuals',
        'Consistent wordmark styling across navigation and footer',
      ],
    },
    {
      id: '2026-12-27-pharmacy-polish',
      date: '2026-12-27',
      version: 'v0.6',
      title: 'Free access, pharmacy setup guide & wider layouts',
      tags: ['Inventory', 'Reports', 'Platform'],
      body: 'Removed paid trial copy so RayPos clearly reflects free access, replaced technical API pages with a plain-English pharmacy setup guide, and widened large-screen layouts.',
      items: [
        'Updated pricing and legal copy to Free with no card required',
        'Added interactive opening-day checklist for new pharmacies',
        'Tailored demo overview, branches and stock counters to Ghana',
        'Added Start for free hero CTA, custom scrollbar and wider gutters',
      ],
    },
    {
      id: '2026-12-27-backend-workspaces',
      date: '2026-12-27',
      version: 'v0.5',
      title: 'Multi-tenant workspaces, onboarding & per-workspace stock',
      tags: ['Inventory', 'Platform'],
      body: 'Added workspace isolation on the Django backend so every pharmacy gets its own stock, orders, invoices and enabled modules, plus a guided onboarding flow.',
      items: [
        'New tenants app with workspace scoping and module catalogue',
        'Per-workspace stock tracking separated from the product catalogue',
        'Guided business, modules and review onboarding steps',
        'Management commands for seeding products and assigning legacy rows',
      ],
    },
    {
      id: '2026-12-27-landing-launch',
      date: '2026-12-27',
      version: 'v0.4',
      title: 'RayPos landing site launched on standalone branch',
      tags: ['Platform'],
      body: 'Published the React/Vite marketing site on its own landing-page branch with a live hero counter card, blog comparisons, pricing overview and style guide.',
      items: [
        'Interactive hero card previewing daily pharmacy sales',
        'Buyer guides and comparison articles tailored to Ghana',
        'Dark and light mode design tokens with accessible contrast',
      ],
    },
    {
      id: '2026-12-13-core-django',
      date: '2026-12-13',
      version: 'v0.1',
      title: 'Initial RayPos Django foundation',
      tags: ['POS', 'Inventory', 'Reports'],
      body: 'Initial commit of the core RayPos pharmacy and point-of-sale Django application, establishing products, cart, orders, held orders, invoicing and financial reporting.',
      items: [
        'Core product, batch, order, held order and invoice models',
        'User authentication, roles and profile management',
        'README documentation and pinned Python dependencies',
      ],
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
      { label: 'Pricing and fees', values: ['Free to use, no per-sale fee', 'Often per till or per module', 'Varies', 'Free, but costs staff hours'] },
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
      title: 'Free to use with GHS support and no hidden add-ons',
      body: 'Every core pharmacy feature — the till, batch and expiry alerts, cashier queue and reports — is free to use in Ghana Cedis with no per-sale charge and no surprise invoice.',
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
  relatedTitle: 'Related guides & comparisons',
  exploreLinks: [
    { label: 'Side-by-side comparison', href: '/blog#comparison' },
    { label: 'Why pharmacies switch from Excel', href: '/blog/pharmacy-spreadsheet-vs-raypos' },
    { label: '9-point buying checklist', href: '/blog/how-to-choose-a-pharmacy-pos-in-ghana' },
    { label: 'Setup guide', href: '/docs' },
  ],
  faqTitle: 'Frequently asked questions about pharmacy POS in Ghana',
  faq: [
    {
      q: 'What is the best free pharmacy POS system in Ghana?',
      a: 'RayPos is a free pharmacy inventory and point of sale (POS) system built specifically for Ghanaian pharmacies, clinics and chemist shops. Unlike generic retail tills or paid foreign systems, it includes batch and expiry tracking, FEFO batch picking, mobile money support, offline checkout and GHS reporting at no cost.',
    },
    {
      q: 'How does RayPos compare to other pharmacy POS software in Ghana?',
      a: 'Many competing pharmacy POS tools charge per till, quote in US dollars, or lock batch tracking, expiry alerts and reports behind paid add-ons. RayPos includes batch-level stock control, 90-day expiry radar, cashier queue, orders history and sales reports together in one free, Ghana-built system.',
    },
    {
      q: 'Does RayPos support MTN MoMo, Telecel Cash and AT Money?',
      a: 'Yes. RayPos is built for how customers pay in Ghana, supporting cash, card and mobile money (MTN MoMo, Telecel Cash and AT Money), plus split payments and payment totals inside shift reports.',
    },
    {
      q: 'Does RayPos work offline when the internet drops?',
      a: 'Yes. Counter checkout is designed to keep running when mobile data or broadband drops, queuing sales locally and syncing stock counts automatically when the connection returns.',
    },
    {
      q: 'Is RayPos better than using Excel or Google Sheets for a pharmacy?',
      a: 'Yes. Spreadsheets do not update automatically on every sale, do not pick earliest-expiring batches first (FEFO), and do not warn you 90 days before drugs expire. RayPos updates stock on every sale, tracks batches and speeds up counter checkout.',
    },
    {
      q: 'Can I migrate my existing pharmacy stock list into RayPos?',
      a: 'Yes. You can import products, barcodes, prices, batches and expiry dates from Excel or CSV using the step-by-step setup guide at raypos.com.gh/docs.',
    },
  ],
  back: 'All articles',
  writtenBy: 'Written by',
  cta: {
    badge: 'Free to use',
    title: 'See RayPos at your own counter.',
    body: 'RayPos is free to use with every feature unlocked. No card needed, and your stock list imports in minutes.',
    primary: 'Get started free',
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
            'Many systems quote in US dollars, charge per till, or sell batch tracking as an extra module. RayPos is currently free to use with every feature included.',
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
          points: ['Free to use with every feature unlocked', 'Free data import from Excel or CSV', 'Local support by chat and email', 'No per-sale fees or card required'],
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
            'One wasted vial of insulin or a crate of expired antibiotics costs real money. Because RayPos is free to use right now, saving even one or two batches a month is pure upside for your pharmacy.',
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
          body: ['RayPos earns a yes on all nine points. It is built in Ghana for Ghanaian pharmacies, displays amounts in Ghana Cedis, and is currently free to use.'],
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
        heading: '3. Free access',
        body: [
          'RayPos is currently free to use with every feature unlocked and no card required. If pricing ever changes in the future, we will give pharmacies advance notice before any charge applies.',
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
          'We may suspend an account that breaches these terms or poses a security risk, after we try to contact you.',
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
          'To run your account and send important service messages such as security alerts and product updates.',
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
