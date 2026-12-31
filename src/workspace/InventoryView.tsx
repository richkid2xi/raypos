import { useMemo, useState, type FormEvent } from 'react'
import { Download, FileText, Layers, Pencil, Plus, Trash2 } from 'lucide-react'

import { TODAY, categories } from './data'
import { DateField } from './DateField'
import type { Batch, Medicine, SupplierInvoice } from './domain'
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

type StockFilter = 'all' | 'in_stock' | 'low' | 'out' | 'expiring' | 'expired'
type DrawerKind =
  | { kind: 'add-product' }
  | { kind: 'add-invoice' }
  | { kind: 'invoices' }
  | { kind: 'batches'; productId: number }
  | { kind: 'edit-price'; productId: number }
  | { kind: 'delete'; productId: number }
  | null

const money = (value: number) => `GH₵\u00A0${value.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(TODAY)) / 86_400_000)

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

type InventoryRow = {
  product: Medicine
  qty: number
  batches: Batch[]
  liveBatches: Batch[]
  expiredBatches: Batch[]
  hasExpiringSoon: boolean
  soonest: string
}

export function InventoryView({
  products,
  setProducts,
  batches,
  setBatches,
  invoices,
  setInvoices,
  globalQuery = '',
  notify,
  expiryDays = 90,
  lowStockDefault = 20,
}: {
  products: Medicine[]
  setProducts: React.Dispatch<React.SetStateAction<Medicine[]>>
  batches: Batch[]
  setBatches: React.Dispatch<React.SetStateAction<Batch[]>>
  invoices: SupplierInvoice[]
  setInvoices: React.Dispatch<React.SetStateAction<SupplierInvoice[]>>
  globalQuery?: string
  notify: (msg: string, options?: boolean | { error?: boolean; detail?: string; action?: { label: string; run: () => void }; duration?: number }) => void
  expiryDays?: number
  lowStockDefault?: number
}) {
  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [drawer, setDrawer] = useState<DrawerKind>(null)
  const [batchTab, setBatchTab] = useState<'list' | 'receive'>('list')
  const [highlightId, setHighlightId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Form states
  const [productForm, setProductForm] = useState({
    name: '',
    strength: '500 mg',
    form: 'Tablet',
    pack: '10 / strip',
    category: categories[0] as string,
    price: '',
    reorder: String(lowStockDefault),
    pom: false,
    barcode: '',
  })
  const [batchForm, setBatchForm] = useState({
    batchNumber: '',
    expiration: '2028-06-30',
    quantity: '50',
    costPrice: '',
    supplier: 'Ernest Chemists',
  })
  const [priceForm, setPriceForm] = useState({ price: '', reorder: '' })
  const [invoiceForm, setInvoiceForm] = useState({
    invoiceNumber: '',
    supplier: 'Ernest Chemists',
    date: TODAY,
    total: '',
    itemsCount: '1',
    note: '',
  })

  const flash = (id: number) => {
    setHighlightId(id)
    window.setTimeout(() => setHighlightId(cur => (cur === id ? null : cur)), 950)
  }

  const productMap = useMemo(() => new Map(products.map(p => [p.id, p])), [products])

  const rows: InventoryRow[] = useMemo(() => {
    return products.map(p => {
      const pBatches = batches.filter(b => b.productId === p.id).sort((a, b) => a.expiration.localeCompare(b.expiration))
      const liveBatches = pBatches.filter(b => b.expiration >= TODAY && b.quantity > 0 && !b.quarantined)
      const expiredBatches = pBatches.filter(b => b.expiration < TODAY && b.quantity > 0)
      const qty = liveBatches.reduce((s, b) => s + b.quantity, 0)
      const hasExpiringSoon = liveBatches.some(b => daysUntil(b.expiration) <= expiryDays)
      const soonest = liveBatches[0]?.expiration ?? pBatches[0]?.expiration ?? p.expiry
      return { product: p, qty, batches: pBatches, liveBatches, expiredBatches, hasExpiringSoon, soonest }
    })
  }, [products, batches, expiryDays])

  const counts = useMemo(() => {
    const out = rows.filter(r => r.qty === 0).length
    const expiring = batches.filter(b => b.expiration >= TODAY && b.quantity > 0 && daysUntil(b.expiration) <= expiryDays).length
    const expired = batches.filter(b => b.expiration < TODAY && b.quantity > 0).length
    return { total: products.length, out, expiring, expired }
  }, [rows, batches, products.length, expiryDays])

  const effectiveSearch = (search || globalQuery).trim().toLowerCase()

  const filtered = useMemo(() => {
    return rows.filter(r => {
      const matchesQ =
        !effectiveSearch ||
        r.product.name.toLowerCase().includes(effectiveSearch) ||
        r.product.category.toLowerCase().includes(effectiveSearch) ||
        r.product.barcode.toLowerCase().includes(effectiveSearch)
      if (!matchesQ) return false
      if (categoryFilter !== 'all' && r.product.category !== categoryFilter) return false
      if (stockFilter === 'in_stock') return r.qty > r.product.reorder
      if (stockFilter === 'low') return r.qty > 0 && r.qty <= r.product.reorder
      if (stockFilter === 'out') return r.qty === 0
      if (stockFilter === 'expiring') return r.hasExpiringSoon
      if (stockFilter === 'expired') return r.expiredBatches.length > 0
      return true
    })
  }, [rows, effectiveSearch, categoryFilter, stockFilter])

  const activeFilterCount = (stockFilter !== 'all' ? 1 : 0) + (categoryFilter !== 'all' ? 1 : 0)

  const openAddProduct = () => {
    setFormError(null)
    setProductForm({ name: '', strength: '500 mg', form: 'Tablet', pack: '10 / strip', category: categories[0], price: '', reorder: String(lowStockDefault), pom: false, barcode: '' })
    setDrawer({ kind: 'add-product' })
  }

  const openAddInvoice = () => {
    setFormError(null)
    setInvoiceForm({
      invoiceNumber: `INV-2026-${String(845 + invoices.length).padStart(4, '0')}`,
      supplier: 'Ernest Chemists',
      date: TODAY,
      total: '',
      itemsCount: '1',
      note: '',
    })
    setDrawer({ kind: 'add-invoice' })
  }

  const openBatches = (productId: number, initialTab: 'list' | 'receive' = 'list') => {
    setFormError(null)
    setBatchTab(initialTab)
    setBatchForm({ batchNumber: `RP-${Math.floor(2700 + Math.random() * 299)}`, expiration: '2028-06-30', quantity: '50', costPrice: '', supplier: 'Ernest Chemists' })
    setDrawer({ kind: 'batches', productId })
  }

  const openEditPrice = (productId: number) => {
    const p = productMap.get(productId)
    if (!p) return
    setFormError(null)
    setPriceForm({ price: String(p.price), reorder: String(p.reorder) })
    setDrawer({ kind: 'edit-price', productId })
  }

  const saveProduct = (e: FormEvent) => {
    e.preventDefault()
    if (!productForm.name.trim()) {
      setFormError('Enter a product name.')
      return
    }
    const price = Number(productForm.price)
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Enter a selling price above 0.')
      return
    }
    setFormError(null)
    setSaving(true)
    window.setTimeout(() => {
      const nextId = Math.max(0, ...products.map(p => p.id)) + 1
      const created: Medicine = {
        id: nextId,
        name: productForm.name.trim(),
        strength: productForm.strength.trim(),
        form: productForm.form.trim(),
        pack: productForm.pack.trim(),
        category: productForm.category,
        pom: productForm.pom,
        price,
        stock: 0,
        reorder: Math.max(0, Number(productForm.reorder) || lowStockDefault),
        expiry: '2028-12-31',
        batch: `RP-${2700 + nextId}`,
        barcode: productForm.barcode.trim() || `603000000${String(nextId).padStart(4, '0')}`,
      }
      setProducts(prev => [created, ...prev])
      setSaving(false)
      flash(created.id)
      notify(`Added ${created.name}.`)
      openBatches(created.id, 'receive')
    }, 150)
  }

  const saveBatch = (e: FormEvent, productId: number) => {
    e.preventDefault()
    const product = productMap.get(productId)
    if (!product) return
    const qty = Number(batchForm.quantity)
    if (!batchForm.batchNumber.trim() || !Number.isFinite(qty) || qty <= 0) {
      setFormError('Enter a batch code and quantity of at least 1.')
      return
    }
    setFormError(null)
    setSaving(true)
    window.setTimeout(() => {
      const nextId = Math.max(0, ...batches.map(b => b.id)) + 1
      const cost = Number(batchForm.costPrice) || Math.round(product.price * 0.62 * 100) / 100
      setBatches(prev => [
        ...prev,
        {
          id: nextId,
          productId,
          batchNumber: batchForm.batchNumber.trim(),
          expiration: batchForm.expiration,
          quantity: qty,
          costPrice: cost,
          receivedAt: TODAY,
          supplier: batchForm.supplier.trim(),
        },
      ])
      setProducts(prev => prev.map(p => (p.id === productId ? { ...p, stock: p.stock + qty } : p)))
      setSaving(false)
      setBatchTab('list')
      flash(productId)
      notify(`Received ${qty} units of ${product.name}.`)
      setBatchForm(prev => ({ ...prev, batchNumber: `RP-${Math.floor(2700 + Math.random() * 299)}`, quantity: '50', costPrice: '' }))
    }, 150)
  }

  const savePrice = (e: FormEvent, productId: number) => {
    e.preventDefault()
    const price = Number(priceForm.price)
    const reorder = Math.max(0, Number(priceForm.reorder) || 0)
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Enter a valid selling price.')
      return
    }
    setFormError(null)
    setSaving(true)
    window.setTimeout(() => {
      setProducts(prev => prev.map(p => (p.id === productId ? { ...p, price, reorder } : p)))
      setSaving(false)
      setDrawer(null)
      flash(productId)
      notify('Price and reorder updated.')
    }, 140)
  }

  const saveInvoice = (e: FormEvent) => {
    e.preventDefault()
    const total = Number(invoiceForm.total)
    if (!invoiceForm.invoiceNumber.trim() || !invoiceForm.supplier.trim() || !Number.isFinite(total) || total <= 0) {
      setFormError('Enter invoice number, supplier, and total above 0.')
      return
    }
    setFormError(null)
    setSaving(true)
    window.setTimeout(() => {
      const nextId = Math.max(0, ...invoices.map(i => i.id)) + 1
      setInvoices(prev => [
        {
          id: nextId,
          invoiceNumber: invoiceForm.invoiceNumber.trim(),
          supplier: invoiceForm.supplier.trim(),
          date: invoiceForm.date,
          total,
          itemsCount: Math.max(1, Number(invoiceForm.itemsCount) || 1),
          status: 'Received',
          note: invoiceForm.note.trim() || undefined,
        },
        ...prev,
      ])
      setSaving(false)
      setDrawer({ kind: 'invoices' })
      notify(`Saved ${invoiceForm.invoiceNumber}.`)
    }, 150)
  }

  const confirmDelete = (productId: number) => {
    const p = productMap.get(productId)
    const removedProduct = products.find(x => x.id === productId)
    const removedBatches = batches.filter(b => b.productId === productId)
    setProducts(prev => prev.filter(x => x.id !== productId))
    setBatches(prev => prev.filter(b => b.productId !== productId))
    setDrawer(null)
    notify(p ? `Deleted ${p.name}` : 'Product deleted', {
      detail: p ? 'The product and its batches were removed.' : undefined,
      action: removedProduct ? { label: 'Undo', run: () => { setProducts(prev => [removedProduct, ...prev]); setBatches(prev => [...removedBatches, ...prev]); notify(`${removedProduct.name} restored.`) } } : undefined,
    })
  }

  const writeOffBatch = (batch: Batch) => {
    setBatches(prev => prev.map(b => (b.id === batch.id ? { ...b, quantity: 0 } : b)))
    notify(`Batch ${batch.batchNumber} written off.`)
  }

  const exportCsv = () => {
    downloadCsv('raypos-inventory.csv', [
      ['Product', 'Category', 'Barcode', 'Price (GHS)', 'Stock', 'Reorder', 'Soonest expiry'],
      ...filtered.map(r => [r.product.name, r.product.category, r.product.barcode, r.product.price.toFixed(2), String(r.qty), String(r.product.reorder), r.soonest]),
    ])
    notify('Inventory exported.')
  }

  const stockBadge = (r: InventoryRow) => {
    if (r.qty === 0) return <StatusBadge tone="bad">Out</StatusBadge>
    if (r.qty <= r.product.reorder) return <StatusBadge tone="warn">Low {r.qty}</StatusBadge>
    return <StatusBadge tone="good">{r.qty}</StatusBadge>
  }

  const stockOptions = [
    { value: 'all', label: 'All stock' },
    { value: 'in_stock', label: 'In stock' },
    { value: 'low', label: 'Low stock' },
    { value: 'out', label: 'Out of stock' },
    { value: 'expiring', label: 'Expiring soon' },
    { value: 'expired', label: 'Expired batches' },
  ]
  const categoryOptions = [
    { value: 'all', label: 'All categories' },
    ...categories.map(c => ({ value: c, label: c })),
  ]

  const columns: Column<InventoryRow>[] = [
    {
      key: 'product',
      header: 'Product',
      render: r => (
        <div className="min-w-0">
          <div className="font-semibold text-ink">{r.product.name}</div>
          <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
            <span>{r.product.strength} · {r.product.form}</span>
            <span className="font-mono">{r.product.barcode}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      nowrap: true,
      render: r => <span className="text-ink">{r.product.category}</span>,
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      nowrap: true,
      render: r => <span className="font-semibold text-ink">{money(r.product.price)}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      nowrap: true,
      render: r => stockBadge(r),
    },
    {
      key: 'expiry',
      header: 'Soonest expiry',
      nowrap: true,
      render: r => {
        const exp = r.soonest < TODAY
        const soon = !exp && daysUntil(r.soonest) <= expiryDays
        return <span className={`font-mono ${exp ? 'font-semibold text-[var(--status-red)]' : soon ? 'font-semibold text-[var(--status-amber)]' : 'text-ink'}`}>{fmtDate(r.soonest)}</span>
      },
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      nowrap: true,
      render: r => (
        <ActionMenu
          label={`Actions for ${r.product.name}`}
          items={[
            { label: 'Batches', icon: <Layers className="size-4" />, onSelect: () => openBatches(r.product.id) },
            { label: 'Edit price & reorder', icon: <Pencil className="size-4" />, onSelect: () => openEditPrice(r.product.id) },
            { label: 'Delete product', icon: <Trash2 className="size-4" />, danger: true, onSelect: () => setDrawer({ kind: 'delete', productId: r.product.id }) },
          ]}
        />
      ),
    },
  ]

  const drawerProduct = drawer && 'productId' in drawer ? productMap.get(drawer.productId) ?? null : null
  const drawerRow = drawer && 'productId' in drawer ? rows.find(r => r.product.id === drawer.productId) ?? null : null

  return (
    <div className="space-y-3">
      <PageHeader
        title="Inventory"
        actions={
          <>
            <ActionButton variant="primary" onClick={openAddProduct}>
              <Plus className="size-4" aria-hidden="true" />
              Add product
            </ActionButton>
            <button type="button" className={btnOutline} onClick={openAddInvoice}>
              Add invoice
            </button>
            <ActionMenu
              label="More inventory actions"
              items={[
                { label: 'Invoices', icon: <FileText className="size-4" />, onSelect: () => setDrawer({ kind: 'invoices' }) },
                { label: 'Export CSV', icon: <Download className="size-4" />, onSelect: exportCsv },
              ]}
            />
          </>
        }
      />

      <MetricBand
        size="lg"
        label="Inventory summary"
        items={[
          { id: 'all', label: 'Products', value: counts.total, active: stockFilter === 'all', onClick: () => setStockFilter('all') },
          { id: 'out', label: 'Out of stock', value: counts.out, tone: counts.out > 0 ? 'bad' : 'default', active: stockFilter === 'out', onClick: () => setStockFilter(f => (f === 'out' ? 'all' : 'out')) },
          { id: 'expiring', label: 'Expiring soon', value: counts.expiring, tone: counts.expiring > 0 ? 'warn' : 'default', active: stockFilter === 'expiring', onClick: () => setStockFilter(f => (f === 'expiring' ? 'all' : 'expiring')) },
          { id: 'expired', label: 'Expired batches', value: counts.expired, tone: counts.expired > 0 ? 'bad' : 'default', active: stockFilter === 'expired', onClick: () => setStockFilter(f => (f === 'expired' ? 'all' : 'expired')) },
        ]}
      />

      <Toolbar
        search={search}
        onSearch={setSearch}
        searchLabel="Search products"
        placeholder="Search name, category or barcode…"
        activeFilterCount={activeFilterCount}
        filters={
          <>
            <SelectMenu
              label="Stock filter"
              value={stockFilter}
              options={stockOptions}
              onChange={v => setStockFilter(v as StockFilter)}
              className="w-[170px]"
            />
            <SelectMenu
              label="Category filter"
              value={categoryFilter}
              options={categoryOptions}
              onChange={setCategoryFilter}
              searchable
              className="w-[190px]"
            />
          </>
        }
      />

      {stockFilter !== 'all' && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-4 py-2.5">
        <h2 className="font-display text-[15px] font-semibold text-ink">{stockOptions.find(option => option.value === stockFilter)?.label}: {filtered.length}</h2>
        <button type="button" onClick={() => setStockFilter('all')} className="rounded-md px-2 py-1 text-xs font-semibold text-accent underline underline-offset-2 hover:bg-tint">Clear</button>
      </div>}

      <DataTable
        ariaLabel="Inventory table"
        rows={filtered}
        columns={columns}
        rowKey={r => r.product.id}
        highlightId={highlightId}
        onRowClick={r => openBatches(r.product.id)}
        emptyTitle="No products match"
        emptyBody="Clear filters or search again."
        emptyAction={
          <button
            type="button"
            className={btnOutline}
            onClick={() => {
              setSearch('')
              setStockFilter('all')
              setCategoryFilter('all')
            }}
          >
            Clear filters
          </button>
        }
        mobileCard={r => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-ink">{r.product.name}</div>
                <div className="text-[13px] text-muted">{r.product.category} · {r.product.strength}</div>
              </div>
              <ActionMenu
                label={`Actions for ${r.product.name}`}
                items={[
                  { label: 'Batches', icon: <Layers className="size-4" />, onSelect: () => openBatches(r.product.id) },
                  { label: 'Edit price & reorder', icon: <Pencil className="size-4" />, onSelect: () => openEditPrice(r.product.id) },
                  { label: 'Delete product', icon: <Trash2 className="size-4" />, danger: true, onSelect: () => setDrawer({ kind: 'delete', productId: r.product.id }) },
                ]}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-[14px]">
              <span className="font-mono font-semibold whitespace-nowrap text-ink">{money(r.product.price)}</span>
              <div className="flex items-center gap-2">
                {stockBadge(r)}
                <span className="font-mono text-[13px] whitespace-nowrap text-muted">{fmtDate(r.soonest)}</span>
              </div>
            </div>
          </div>
        )}
      />

      {/* ============ 440px DRAWER: ADD PRODUCT ============ */}
      {drawer?.kind === 'add-product' && (
        <Drawer
          title="Add product"
          onClose={() => setDrawer(null)}
          footer={
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Cancel</button>
              <ActionButton type="submit" form="add-product-form" busy={saving}>Save product</ActionButton>
            </>
          }
        >
          <form id="add-product-form" onSubmit={saveProduct} noValidate className="space-y-3">
            {formError && <InlineError message={formError} />}
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-muted">Product name</span>
              <input className={inputBase} value={productForm.name} onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))} placeholder="Azithromycin" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Strength</span>
                <input className={inputBase} value={productForm.strength} onChange={e => setProductForm(f => ({ ...f, strength: e.target.value }))} />
              </label>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Form</span>
                <input className={inputBase} value={productForm.form} onChange={e => setProductForm(f => ({ ...f, form: e.target.value }))} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block text-[13px] font-semibold text-muted">Category</span>
                <SelectMenu
                  label="Category"
                  value={productForm.category}
                  options={categories.map(c => ({ value: c, label: c }))}
                  onChange={v => setProductForm(f => ({ ...f, category: v }))}
                  searchable
                />
              </div>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Pack size</span>
                <input className={inputBase} value={productForm.pack} onChange={e => setProductForm(f => ({ ...f, pack: e.target.value }))} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Price (GH₵)</span>
                <input type="number" step="0.01" min="0" className={`${inputBase} font-mono`} value={productForm.price} onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" />
              </label>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Low stock alert</span>
                <input type="number" min="0" className={`${inputBase} font-mono`} value={productForm.reorder} onChange={e => setProductForm(f => ({ ...f, reorder: e.target.value }))} />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-muted">Barcode</span>
              <input className={`${inputBase} font-mono`} value={productForm.barcode} onChange={e => setProductForm(f => ({ ...f, barcode: e.target.value }))} placeholder="Optional" />
            </label>
            <label className="flex h-10 items-center gap-2 text-[14px] font-semibold text-ink">
              <input type="checkbox" className="size-4 accent-[#0B3A82]" checked={productForm.pom} onChange={e => setProductForm(f => ({ ...f, pom: e.target.checked }))} />
              Prescription-only medicine
            </label>
          </form>
        </Drawer>
      )}

      {/* ============ 440px DRAWER: ADD INVOICE ============ */}
      {drawer?.kind === 'add-invoice' && (
        <Drawer
          title="Add invoice"
          onClose={() => setDrawer(null)}
          footer={
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Cancel</button>
              <ActionButton type="submit" form="add-invoice-form" busy={saving}>Save invoice</ActionButton>
            </>
          }
        >
          <form id="add-invoice-form" onSubmit={saveInvoice} noValidate className="space-y-3">
            {formError && <InlineError message={formError} />}
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Invoice #</span>
                <input className={`${inputBase} font-mono`} value={invoiceForm.invoiceNumber} onChange={e => setInvoiceForm(f => ({ ...f, invoiceNumber: e.target.value }))} />
              </label>
              <div className="space-y-1">
                <span className="block text-[13px] font-semibold text-muted">Date</span>
                <DateField label="Invoice date" value={invoiceForm.date} onChange={value => setInvoiceForm(f => ({ ...f, date: value }))} />
              </div>
            </div>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-muted">Supplier</span>
              <input className={inputBase} value={invoiceForm.supplier} onChange={e => setInvoiceForm(f => ({ ...f, supplier: e.target.value }))} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Total (GH₵)</span>
                <input type="number" step="0.01" min="0" className={`${inputBase} font-mono`} value={invoiceForm.total} onChange={e => setInvoiceForm(f => ({ ...f, total: e.target.value }))} placeholder="0.00" />
              </label>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Line items</span>
                <input type="number" min="1" className={`${inputBase} font-mono`} value={invoiceForm.itemsCount} onChange={e => setInvoiceForm(f => ({ ...f, itemsCount: e.target.value }))} />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-muted">Note</span>
              <input className={inputBase} value={invoiceForm.note} onChange={e => setInvoiceForm(f => ({ ...f, note: e.target.value }))} placeholder="Optional" />
            </label>
          </form>
        </Drawer>
      )}

      {/* ============ 440px DRAWER: INVOICES LIST ============ */}
      {drawer?.kind === 'invoices' && (
        <Drawer
          title="Invoices"
          onClose={() => setDrawer(null)}
          footer={
            <ActionButton variant="primary" onClick={openAddInvoice}>
              <Plus className="size-4" aria-hidden="true" />
              Add invoice
            </ActionButton>
          }
        >
          <ul className="divide-y divide-faintline">
            {invoices.map(inv => (
              <li key={inv.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="font-mono text-[13px] font-semibold text-ink">{inv.invoiceNumber}</div>
                  <div className="text-[15px] font-semibold text-ink">{inv.supplier}</div>
                  <div className="font-mono text-[13px] whitespace-nowrap text-muted">{fmtDate(inv.date)} · {inv.itemsCount} items</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono font-semibold tabular-nums whitespace-nowrap text-ink">{money(inv.total)}</div>
                  <div className="mt-1">
                    <StatusBadge tone={inv.status === 'Received' ? 'good' : inv.status === 'Partial' ? 'warn' : 'grey'}>{inv.status}</StatusBadge>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Drawer>
      )}

      {/* ============ 440px TABBED DRAWER: PRODUCT BATCHES & RECEIVE ============ */}
      {drawer?.kind === 'batches' && drawerProduct && drawerRow && (
        <Drawer
          title={drawerProduct.name}
          onClose={() => setDrawer(null)}
          tabs={[
            { id: 'list', label: `Batches (${drawerRow.batches.length})` },
            { id: 'receive', label: 'Receive batch' },
          ]}
          activeTab={batchTab}
          onTabChange={id => {
            setFormError(null)
            setBatchTab(id as 'list' | 'receive')
          }}
          footer={
            batchTab === 'receive' ? (
              <>
                <button type="button" className={btnOutline} onClick={() => setBatchTab('list')}>Back</button>
                <ActionButton type="submit" form="receive-batch-form" busy={saving}>Receive stock</ActionButton>
              </>
            ) : (
              <>
                <button type="button" className={btnOutline} onClick={() => openEditPrice(drawerProduct.id)}>Edit price</button>
                <ActionButton variant="primary" onClick={() => setBatchTab('receive')}>Receive batch</ActionButton>
              </>
            )
          }
        >
          {batchTab === 'list' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <div className="text-[13px] font-semibold text-muted">Available stock</div>
                  <div className="font-mono text-[24px] font-extrabold text-ink">{drawerRow.qty}</div>
                  <div className="text-[12px] text-muted">FEFO: oldest expiry first</div>
                </div>
                <div className="text-right">
                  <div className="text-[13px] font-semibold text-muted">Selling price</div>
                  <div className="font-mono text-[20px] font-extrabold text-ink">{money(drawerProduct.price)}</div>
                </div>
              </div>
              <ul className="divide-y divide-faintline">
                {drawerRow.batches.map(b => {
                  const isExp = b.expiration < TODAY
                  const isSoon = !isExp && daysUntil(b.expiration) <= expiryDays
                  return (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="font-mono text-[14px] font-semibold text-ink">{b.batchNumber}</div>
                        <div className="font-mono text-[13px] whitespace-nowrap text-muted">Exp {fmtDate(b.expiration)} · {money(b.costPrice)}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[15px] font-semibold text-ink">{b.quantity}</span>
                        {b.quantity === 0 ? (
                          <StatusBadge tone="grey">Empty</StatusBadge>
                        ) : isExp ? (
                          <button type="button" onClick={() => writeOffBatch(b)} className="border border-line bg-[var(--status-red)] px-2 py-0.5 text-[13px] font-semibold text-white hover:opacity-90">
                            Write off
                          </button>
                        ) : b.quarantined ? (
                          <StatusBadge tone="warn">Quarantined</StatusBadge>
                        ) : isSoon ? (
                          <StatusBadge tone="warn">Expiring</StatusBadge>
                        ) : (
                          <StatusBadge tone="good">In stock</StatusBadge>
                        )}
                      </div>
                    </li>
                  )
                })}
                {drawerRow.batches.length === 0 && (
                  <li className="py-6 text-center text-[15px] text-muted">No batches yet.</li>
                )}
              </ul>
            </div>
          ) : (
            <form id="receive-batch-form" onSubmit={e => saveBatch(e, drawerProduct.id)} noValidate className="space-y-3">
              {formError && <InlineError message={formError} />}
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[13px] font-semibold text-muted">Batch code</span>
                  <input className={`${inputBase} font-mono`} value={batchForm.batchNumber} onChange={e => setBatchForm(f => ({ ...f, batchNumber: e.target.value }))} />
                </label>
                <div className="space-y-1">
                  <span className="block text-[13px] font-semibold text-muted">Expiry date</span>
                  <DateField label="Expiry date" value={batchForm.expiration} onChange={value => setBatchForm(f => ({ ...f, expiration: value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[13px] font-semibold text-muted">Quantity</span>
                  <input type="number" min="1" className={`${inputBase} font-mono`} value={batchForm.quantity} onChange={e => setBatchForm(f => ({ ...f, quantity: e.target.value }))} />
                </label>
                <label className="block space-y-1">
                  <span className="text-[13px] font-semibold text-muted">Cost (GH₵)</span>
                  <input type="number" step="0.01" min="0" className={`${inputBase} font-mono`} value={batchForm.costPrice} onChange={e => setBatchForm(f => ({ ...f, costPrice: e.target.value }))} placeholder="Optional" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Supplier</span>
                <input className={inputBase} value={batchForm.supplier} onChange={e => setBatchForm(f => ({ ...f, supplier: e.target.value }))} />
              </label>
            </form>
          )}
        </Drawer>
      )}

      {/* ============ 420px COMPACT DIALOG: EDIT PRICE & REORDER ============ */}
      {drawer?.kind === 'edit-price' && drawerProduct && (
        <Dialog
          title={`Edit ${drawerProduct.name}`}
          onClose={() => setDrawer(null)}
          footer={
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Cancel</button>
              <ActionButton type="submit" form="edit-price-form" busy={saving}>Save</ActionButton>
            </>
          }
        >
          <form id="edit-price-form" onSubmit={e => savePrice(e, drawerProduct.id)} noValidate className="space-y-3">
            {formError && <InlineError message={formError} />}
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Price (GH₵)</span>
                <input type="number" step="0.01" min="0" className={`${inputBase} font-mono`} value={priceForm.price} onChange={e => setPriceForm(f => ({ ...f, price: e.target.value }))} />
              </label>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-muted">Low stock alert</span>
                <input type="number" min="0" className={`${inputBase} font-mono`} value={priceForm.reorder} onChange={e => setPriceForm(f => ({ ...f, reorder: e.target.value }))} />
              </label>
            </div>
          </form>
        </Dialog>
      )}

      {/* ============ 420px COMPACT DIALOG: DELETE CONFIRM ============ */}
      {drawer?.kind === 'delete' && drawerProduct && (
        <Dialog
          title="Delete product"
          onClose={() => setDrawer(null)}
          footer={
            <>
              <button type="button" className={btnOutline} onClick={() => setDrawer(null)}>Cancel</button>
              <ActionButton variant="danger" onClick={() => confirmDelete(drawerProduct.id)}>Delete</ActionButton>
            </>
          }
        >
          <p className="text-[15px] text-ink">
            Remove <strong>{drawerProduct.name}</strong> and all of its batches?
          </p>
        </Dialog>
      )}
    </div>
  )
}
