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
import { Pencil, Trash2, Plus, Search, Calendar } from 'lucide-react'
import DeleteButton from '../../components/common/DeleteButton'
import { fmtDateTime } from '../../utils/date'

import { useAuthContext } from '../../context/AuthContext'

export default function ManageDevicesPage() {
  const { profile } = useAuthContext()
  const isAdmin = profile.role === 'admin'
  const [items, setItems] = useState<Device[]>([])
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Device | null>(null)
  const [q, setQ] = useState('')
  const [departments, setDepartments] = useState<Department[]>([])
  const [deptMap, setDeptMap] = useState<Record<string, string>>({})
  const [hiddenDeptIds, setHiddenDeptIds] = useState<Set<string>>(new Set())
  const [selectedDept, setSelectedDept] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyDevice, setHistoryDevice] = useState<Device | null>(null)
  const [historyReports, setHistoryReports] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  async function load() { setItems(await listDevices()) }

  async function loadReportsForDevice(deviceId: string) {
    setHistoryLoading(true)
    try {
      const all = await import('../../api/reportService').then(m => m.listReports())
      const rows = all.filter((r: any) => r.deviceId === deviceId).sort((a: any,b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      setHistoryReports(rows)
    } catch (err) {
      console.error('Failed to load reports for device', err)
      setHistoryReports([])
    } finally {
      setHistoryLoading(false)
    }
  }

  function openHistory(device: Device) {
    setHistoryDevice(device)
    setHistoryOpen(true)
    loadReportsForDevice(device.id)
  }

  function generateDevicePdf(device: Device) {
    try {
      const rows = historyReports.map(r => `
        <tr>
          <td>${escapeHtml(r.subject || '')}</td>
          <td>${escapeHtml(fmtDateTime(r.createdAt))}</td>
          <td>${escapeHtml(r.description || '')}</td>
          <td>${escapeHtml(r.priority || '')}</td>
          <td>${escapeHtml(r.assignedTo || '')}</td>
          <td>${escapeHtml((r.spareParts || []).map((s:any)=>s.name + ' x'+(s.qty||0)).join(', '))}</td>
          <td>${escapeHtml((r.timeline && r.timeline.length) ? r.timeline.map((t:any)=> (t.note||'')).join(' | ') : '')}</td>
        </tr>
      `).join('\n')

      const html = `<!doctype html>
        <html>
        <head>
          <meta charset="utf-8" />
          <title>Device Report - ${escapeHtml(device.name || device.deviceCode || '')}</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; padding: 20px; }
            h1 { margin-bottom: 0.5rem }
            table { width: 100%; border-collapse: collapse; margin-top: 10px }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px }
            th { background: #f4f4f4; }
            .meta { margin-top: 8px }
          </style>
        </head>
        <body>
          <h1>Device Details</h1>
          <div class="meta"><strong>Code:</strong> ${escapeHtml(device.deviceCode || '')} &nbsp; <strong>Name:</strong> ${escapeHtml(device.name || '')}</div>
          <div class="meta"><strong>Vendor:</strong> ${escapeHtml(device.vendor || '')} &nbsp; <strong>Model:</strong> ${escapeHtml(device.model || '')} &nbsp; <strong>Serial:</strong> ${escapeHtml(device.serialNumber || '')}</div>

          <h2 style="margin-top:16px">Maintenance History</h2>
          <table>
            <thead>
              <tr><th>Report</th><th>Date</th><th>Description</th><th>Priority</th><th>Assigned to</th><th>Spare parts</th><th>Notes</th></tr>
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
      console.error('Failed to generate device PDF', err)
      alert('Failed to generate PDF')
    }
  }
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

  function fmtDate(v: any) {
    if (!v) return ''
    const d = (v instanceof Date) ? v : (typeof v === 'object' && v && typeof v.toDate === 'function' ? v.toDate() : new Date(v))
    if (!d || Number.isNaN(d.getTime())) return ''
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}/${m}/${day}`
  }

  function exportPdf() {
    try {
      const list = selectedDept ? items.filter(d => d.departmentId === selectedDept && !hiddenDeptIds.has(d.departmentId)) : items.filter(d => !hiddenDeptIds.has(d.departmentId))
      const deptName = selectedDept ? (deptMap[selectedDept] || selectedDept) : 'All Departments'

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
          <div>Generated: ${fmtDate(new Date())}</div>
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
    if (selectedStatus) base = base.filter((d) => d.status === selectedStatus)
    if (!s) return base
    return base.filter((d) => [d.name, d.deviceCode, d.vendor, d.model, d.serialNumber, d.departmentId].some((v) => (v || '').toLowerCase().includes(s)))
  }, [visible, q, selectedDept, selectedStatus])

  // Reset current page when filters change
  useEffect(() => { setCurrentPage(1) }, [q, selectedDept, pageSize, selectedStatus])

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

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <label className="input input-bordered flex items-center gap-2 w-full md:w-64">
                <Search size={16} />
                <input className="w-full" placeholder="Search devices" value={q} onChange={(e) => setQ(e.target.value)} />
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
                <span className="label-text">Status</span>
                <select className="select select-bordered" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
                  <option value="">All</option>
                  <option value="active">Active</option>
                  <option value="out_of_service">Out of service</option>
                  <option value="retired">Retired</option>
                </select>
              </label>

              <label className="flex items-center gap-2">
                <span className="label-text hidden md:inline">Per page</span>
                <select className="select select-bordered" value={String(pageSize)} onChange={(e) => setPageSize(Number(e.target.value))}>
                  <option value="5">5</option>
                  <option value="10">10</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                </select>
              </label>

              <div className="ml-auto flex gap-2">
                <button className="btn btn-outline gap-2" onClick={() => exportPdf()}><svg width="16" height="16" className="lucide lucide-file-text"><path d="" /></svg> Export PDF</button>
                {isAdmin && <button className="btn btn-primary gap-2" onClick={() => { setEdit(null); setOpen(true) }}><Plus size={16} /> Add</button>}
              </div>
            </div>
          </div>
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <DataTable data={pageData} columns={[
                { key: 'deviceCode', header: 'Device Code', render: (r) => <div className="font-medium">{r.deviceCode}</div> },
                { key: 'name', header: 'Name', render: (r) => <div className="font-medium">{r.name}</div> },
                { key: 'vendor', header: 'Vendor' },
                { key: 'model', header: 'Model' },
                { key: 'serialNumber', header: 'Serial' },
                { key: 'departmentId', header: 'Department', render: (r) => deptMap[r.departmentId] || r.departmentId },
                { key: 'status', header: 'Status', render: (r) => (
                  <div>{r.status === 'active' ? <span className="px-2 py-1 rounded text-sm font-semibold bg-primary/10 text-primary">Active</span> : r.status === 'out_of_service' ? <span className="px-2 py-1 rounded text-sm font-semibold bg-warning/10 text-warning">Out of service</span> : <span className="px-2 py-1 rounded text-sm font-semibold bg-base-200 text-gray-600">{r.status}</span>}</div>
                ) },
                { key: 'ppm', header: 'PPM', render: (r) => r.ppm ? fmtDate(r.ppm) : '' },
            { key: 'nextPpm', header: 'Next PPM', render: (r) => r.nextPpm ? fmtDate(r.nextPpm) : '' },
                { key: 'id', header: 'Actions', render: (r) => (
                  <div className="flex gap-2">
                    {isAdmin ? <button className="btn btn-ghost btn-xs" onClick={() => { setEdit(r); setOpen(true) }} aria-label="Edit Device"><Pencil size={16} className="text-primary" /></button> : <button className="btn btn-ghost btn-xs btn-disabled" aria-label="View Device"><Pencil size={16} className="text-primary opacity-50" /></button>}
                    <button className="btn btn-ghost btn-xs" aria-label="History" onClick={() => openHistory(r)}><Calendar size={16} /></button>
                    {isAdmin ? <DeleteButton onConfirm={async () => { await removeDevice(r.id); load() }} ariaLabel="Delete device"><Trash2 size={16} className="text-error" /></DeleteButton> : <button className="btn btn-ghost btn-xs btn-disabled" aria-label="Delete disabled"><Trash2 size={16} className="text-error opacity-50" /></button>}
                  </div>
                ) },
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
      <Modal open={open} title={edit ? 'Edit Device' : 'New Device'} onClose={() => setOpen(false)}>
        <DeviceForm initial={edit || undefined} onSaved={() => { setOpen(false); setEdit(null); load(); }} />
      </Modal>

      <Modal open={historyOpen} title={historyDevice ? `Maintenance history: ${historyDevice.name || historyDevice.deviceCode}` : 'Maintenance history'} onClose={() => { setHistoryOpen(false); setHistoryDevice(null); setHistoryReports([]) }}>
        <div className="space-y-4">
          {historyLoading && <div className="text-sm opacity-70">Loading...</div>}
          {!historyLoading && !historyReports.length && <div className="text-sm opacity-70">No previous reports for this device</div>}
          {!historyLoading && historyReports.length > 0 && (
            <div className="space-y-3">
              {historyReports.map((rep, i) => (
                <div key={rep.id || i} className="card bg-base-100 shadow-sm p-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-semibold">{rep.subject}</div>
                      <div className="text-xs opacity-70">{fmtDateTime(rep.createdAt)}</div>
                    </div>
                    <div className="text-xs badge badge-ghost">{rep.priority}</div>
                  </div>
                  <div className="text-sm mt-2">{rep.description}</div>
                  <div className="mt-2 text-xs opacity-75 flex flex-wrap gap-2">
                    {rep.assignedTo && <div className="badge badge-outline">Assigned: {rep.assignedTo}</div>}
                    {(rep.spareParts || []).length > 0 && <div className="badge badge-outline">Spare: {(rep.spareParts || []).map((s:any)=> s.name + ' x'+(s.qty||0)).join(', ')}</div>}
                  </div>
                </div>
              ))}
              <div className="flex justify-end gap-2">
                <button className="btn btn-outline" onClick={() => { if (historyDevice) generateDevicePdf(historyDevice) }}>Generate full PDF</button>
                <button className="btn" onClick={() => { setHistoryOpen(false); setHistoryDevice(null); setHistoryReports([]) }}>Close</button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
