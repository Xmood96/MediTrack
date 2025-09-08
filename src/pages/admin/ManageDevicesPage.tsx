import { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import DataTable from '../../components/common/DataTable'
import DeviceForm from '../../components/admin/DeviceForm'
import { listDevices, removeDevice, watchDevices } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'
import type { Device, Department } from '../../Types'
import Modal from '../../components/common/Modal'
import Header from '../../components/common/Header'
import { Pencil, Trash2, Plus, Search } from 'lucide-react'

export default function ManageDevicesPage() {
  const [items, setItems] = useState<Device[]>([])
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Device | null>(null)
  const [q, setQ] = useState('')
  const [departments, setDepartments] = useState<Department[]>([])
  const [deptMap, setDeptMap] = useState<Record<string, string>>({})
  const [hiddenDeptIds, setHiddenDeptIds] = useState<Set<string>>(new Set())
  const [selectedDept, setSelectedDept] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  async function load() { setItems(await listDevices()) }
  useEffect(() => {
    const unsub = watchDevices(undefined, setItems)
    listDepartments().then((ds: Department[]) => {
      setDepartments(ds)
      setDeptMap(Object.fromEntries(ds.map(d => [d.id, d.name])))
      setHiddenDeptIds(new Set(ds.filter(d => d.hidden === true).map(d => d.id)))
    })
    return () => unsub()
  }, [])

  function escapeHtml(s: string) {
    return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  }

  function exportPdf() {
    try {
      const list = selectedDept ? items.filter(d => d.departmentId === selectedDept && !hiddenDeptIds.has(d.departmentId)) : items.filter(d => !hiddenDeptIds.has(d.departmentId))
      const deptName = selectedDept ? (deptMap[selectedDept] || selectedDept) : 'All Departments'

      function fmtDate(v: any) {
        if (!v) return ''
        const d = (v instanceof Date) ? v : (typeof v === 'object' && v && typeof v.toDate === 'function' ? v.toDate() : new Date(v))
        if (!d || Number.isNaN(d.getTime())) return ''
        return d.toLocaleDateString()
      }

      const rows = list.map(d => `
        <tr>
          <td>${escapeHtml(d.deviceCode || '')}</td>
          <td>${escapeHtml(d.name || '')}</td>
          <td>${escapeHtml(d.vendor || '')}</td>
          <td>${escapeHtml(d.model || '')}</td>
          <td>${escapeHtml(d.serialNumber || '')}</td>
          <td>${escapeHtml(fmtDate(d.ppm))}</td>
          <td>${escapeHtml(fmtDate(d.nextPpm))}</td>
          <td>${escapeHtml(deptMap[d.departmentId] || d.departmentId)}</td>
        </tr>
      `).join('\n')

      const html = `<!doctype html>
        <html>
        <head>
          <meta charset="utf-8" />
          <title>Devices - ${escapeHtml(deptName)}</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; padding: 20px; }
            h1 { margin-bottom: 0.5rem }
            table { width: 100%; border-collapse: collapse; margin-top: 10px }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px }
            th { background: #f4f4f4; }
          </style>
        </head>
        <body>
          <h1>Devices - ${escapeHtml(deptName)}</h1>
          <div>Generated: ${new Date().toLocaleString()}</div>
          <table>
            <thead>
              <tr>
                <th>Device Code</th>
                <th>Name</th>
                <th>Vendor</th>
                <th>Model</th>
                <th>Serial</th>
                <th>PPM</th>
                <th>NEXTPPM</th>
                <th>Department</th>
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
      console.error('Failed to export devices to PDF', err)
      alert('Failed to export PDF')
    }
  }

  const visible = useMemo(() => items.filter((d) => !hiddenDeptIds.has(d.departmentId)), [items, hiddenDeptIds])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    let base = visible
    if (selectedDept) base = base.filter((d) => d.departmentId === selectedDept)
    if (!s) return base
    return base.filter((d) => [d.name, d.deviceCode, d.vendor, d.model, d.serialNumber, d.departmentId].some((v) => (v || '').toLowerCase().includes(s)))
  }, [visible, q, selectedDept])

  // Reset current page when filters change
  useEffect(() => { setCurrentPage(1) }, [q, selectedDept, pageSize])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageData = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, currentPage, pageSize])

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h1 className="text-xl font-semibold">Manage Devices</h1>
            <div className="flex items-center gap-2">
              <label className="input input-bordered flex items-center gap-2">
                <Search size={16} />
                <input className="grow" placeholder="Search devices" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>

              <label className="flex items-center gap-2">
                <span className="label-text">Department</span>
                <select className="select select-bordered" value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                  <option value="">All</option>
                  {departments.filter(d => d.hidden !== true).map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2">
                <span className="label-text">Per page</span>
                <select className="select select-bordered" value={String(pageSize)} onChange={(e) => setPageSize(Number(e.target.value))}>
                  <option value="5">5</option>
                  <option value="10">10</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                </select>
              </label>

              <button className="btn btn-outline gap-2" onClick={() => exportPdf()}><svg width="16" height="16" className="lucide lucide-file-text"><path d="" /></svg> Export PDF</button>

              <button className="btn btn-primary gap-2" onClick={() => { setEdit(null); setOpen(true) }}><Plus size={16} /> Add</button>
            </div>
          </div>
          <DataTable data={pageData} columns={[
            { key: 'deviceCode', header: 'DEVICE CODE' },
            { key: 'name', header: 'DEVICE NAME' },
            { key: 'vendor', header: 'MANUFACTURE' },
            { key: 'model', header: 'MODEL' },
            { key: 'serialNumber', header: 'SERIAL NUMBER' },
            { key: 'departmentId', header: 'DEPARTMENT', render: (r) => deptMap[r.departmentId] || r.departmentId },
            { key: 'ppm', header: 'PPM', render: (r) => r.ppm ? new Date(r.ppm).toLocaleDateString() : '' },
            { key: 'nextPpm', header: 'NEXTPPM', render: (r) => r.nextPpm ? new Date(r.nextPpm).toLocaleDateString() : '' },
            { key: 'id', header: 'Actions', render: (r) => (
              <div className="flex gap-2">
                <button className="btn btn-ghost btn-xs" onClick={() => { setEdit(r); setOpen(true) }}><Pencil size={16} /></button>
                <button className="btn btn-ghost btn-xs text-error" onClick={async () => { await removeDevice(r.id); load() }}><Trash2 size={16} /></button>
              </div>
            ) },
          ]} />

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
      <Modal open={open} title={edit ? 'Edit Device' : 'New Device'} onClose={() => setOpen(false)}>
        <DeviceForm initial={edit || undefined} onSaved={() => { setOpen(false); setEdit(null); load(); }} />
      </Modal>
    </div>
  )
}
