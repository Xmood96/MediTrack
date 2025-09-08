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
