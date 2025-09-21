import { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import DataTable from '../../components/common/DataTable'
import Header from '../../components/common/Header'
import Modal from '../../components/common/Modal'
import { listSpareParts, watchSpareParts, createSparePart, updateSparePart, removeSparePart } from '../../api/sparePartService'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import DeleteButton from '../../components/common/DeleteButton'
import { fmtDate } from '../../utils/date'

import { useAuthContext } from '../../context/AuthContext'

export default function SparePartsPage() {
  const { profile } = useAuthContext()
  const isMgmt = profile.role === 'mgmt'

  const [items, setItems] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState<number | ''>('')
  const [pageSize, _setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  async function load() { setItems(await listSpareParts()) }
  useEffect(() => {
    const unsub = watchSpareParts(setItems)
    return () => unsub()
  }, [])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((r) => [r.name, String(r.quantity)].some((v: string) => (v || '').toLowerCase().includes(s)))
  }, [items, q])

  // pagination
  useEffect(() => { setCurrentPage(1) }, [q, pageSize])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageData = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, currentPage, pageSize])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const qty = quantity === '' ? 0 : Number(quantity)
    if (!name) return
    if (editId) await updateSparePart(editId, { name, quantity: qty })
    else await createSparePart({ name, quantity: qty })
    setEditId(null); setName(''); setQuantity(''); setOpen(false); load()
  }

  function escapeHtml(s: string) {
    return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  }

  function exportPdf() {
    try {
      const rows = (filtered).map((r: any) => `
        <tr>
          <td>${escapeHtml(r.name || '')}</td>
          <td>${escapeHtml(String(r.quantity || ''))}</td>
          <td>${escapeHtml(r.createdAt ? fmtDate(r.createdAt) : '')}</td>
        </tr>
      `).join('\n')

      const html = `<!doctype html>
        <html>
        <head>
          <meta charset="utf-8" />
          <title>Spare Parts</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; padding: 20px; }
            h1 { margin-bottom: 0.5rem }
            table { width: 100%; border-collapse: collapse; margin-top: 10px }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px }
            th { background: #f4f4f4; }
          </style>
        </head>
        <body>
          <h1>Spare Parts</h1>
          <div>Generated: ${fmtDate(new Date())}</div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Quantity</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </body>
        </html>`

      const w = window.open('', '_blank')
      if (!w) { alert('Please allow popups to export PDF') ; return }
      w.document.open()
      w.document.write(html)
      w.document.close()
      w.focus()
      setTimeout(() => { w.print(); }, 500)
    } catch (err) {
      console.error('Failed to export spare parts to PDF', err)
      alert('Failed to export PDF')
    }
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h1 className="text-xl font-semibold">Spare parts</h1>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <label className="input input-bordered flex items-center gap-2 w-full md:w-64">
                <Search size={16} />
                <input className="w-full" placeholder="Search spare parts" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>

              <div className="ml-auto flex gap-2">
                <button className="btn btn-outline gap-2" onClick={() => exportPdf()}><svg width="16" height="16" className="lucide lucide-file-text"><path d="" /></svg> Export PDF</button>
                {!isMgmt && <button className="btn btn-primary gap-2" onClick={() => { setEditId(null); setName(''); setQuantity(''); setOpen(true) }}><Plus size={16} /> Add</button>}
              </div>
            </div>
          </div>
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <DataTable data={pageData} columns={[
                { key: 'name', header: 'Name', render: (r: any) => <div className="font-medium">{r.name}</div> },
                { key: 'quantity', header: 'Quantity', render: (r: any) => (
                  <div>{Number(r.quantity) <= 5 ? <span className="px-2 py-1 rounded text-sm font-semibold bg-warning/10 text-warning">{r.quantity}</span> : <span className="px-2 py-1 rounded text-sm font-semibold bg-primary/10 text-primary">{r.quantity}</span>}</div>
                ) },
                ...(isMgmt ? [] : [{ key: 'id', header: 'Actions', render: (r: any) => (
                  <div className="flex gap-2">
                    <button className="btn btn-ghost btn-xs" onClick={() => { setEditId(r.id); setName(r.name); setQuantity(r.quantity); setOpen(true) }} aria-label="Edit spare part"><Pencil size={16} className="text-primary" /></button>
                    <DeleteButton onConfirm={async () => { await removeSparePart(r.id); load() }} ariaLabel="Delete spare part"><Trash2 size={16} className="text-error" /></DeleteButton>
                  </div>
                ) }])
              ]} />
            </div>
          </div>

          <div className="flex items-center justify-between px-2">
            <div className="text-sm">Showing {Math.min((currentPage-1)*pageSize+1, filtered.length||0)} - {Math.min(currentPage*pageSize, filtered.length)} of {filtered.length}</div>
            <div className="btn-group">
              <button className="btn btn-sm" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>«</button>
              <button className="btn btn-sm" onClick={() => setCurrentPage((p) => Math.max(1, p-1))} disabled={currentPage === 1}>Prev</button>
              <button className="btn btn-sm">{currentPage} / {totalPages}</button>
              <button className="btn btn-sm" onClick={() => setCurrentPage((p) => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}>Next</button>
              <button className="btn btn-sm" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>»</button>
            </div>
          </div>
        </main>
      </div>
      <BottomNav />

      <Modal open={open} title={editId ? 'Edit Spare part' : 'Add Spare part'} onClose={() => { setOpen(false); setEditId(null) }}>
        {!isMgmt ? (
          <form onSubmit={save} className="space-y-4 flex flex-col gap-2">
            <label className="form-control flex flex-col gap-2">
              <span className="label-text">Name</span>
              <input className="input input-bordered" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label className="form-control flex flex-col gap-2">
              <span className="label-text">Quantity</span>
              <input type="number" min={0} className="input input-bordered" value={quantity} onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))} required />
            </label>
            <button className="btn btn-primary" type="submit">Save</button>
          </form>
        ) : (
          <div className="text-sm">Management users cannot modify spare parts here. Please contact an admin for changes.</div>
        )}
      </Modal>
    </div>
  )
}
