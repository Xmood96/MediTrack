import { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import DataTable from '../../components/common/DataTable'
import Modal from '../../components/common/Modal'
import Header from '../../components/common/Header'
import { listDepartments, createDepartment, updateDepartment, removeDepartment, watchDepartments } from '../../api/departmentService'
import type { Department } from '../../Types'
import { Pencil, Trash2, Plus, Search } from 'lucide-react'

export default function DepartmentsPage() {
  const [items, setItems] = useState<Department[]>([])
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<Department | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [active, setActive] = useState(true)
  const [q, setQ] = useState('')

  async function load() { setItems(await listDepartments()) }
  useEffect(() => {
    const unsub = watchDepartments(setItems)
    return () => unsub()
  }, [])

  useEffect(() => {
    if (edit) { setName(edit.name); setCode(edit.code || ''); setActive(edit.active) } else { setName(''); setCode(''); setActive(true) }
  }, [edit])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((d) => [d.name, d.code].some((v) => (v || '').toLowerCase().includes(s)))
  }, [items, q])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (edit) await updateDepartment(edit.id, { name, code, active })
    else await createDepartment({ id: '', name, code, active })
    setOpen(false); setEdit(null); load()
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h1 className="text-xl font-semibold">Departments</h1>
            <div className="flex items-center gap-2">
              <label className="input input-bordered flex items-center gap-2">
                <Search size={16} />
                <input className="grow" placeholder="Search departments" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
              <button className="btn btn-primary gap-2" onClick={() => { setEdit(null); setOpen(true) }}><Plus size={16} /> Add</button>
            </div>
          </div>
          <DataTable data={filtered} columns={[
            { key: 'name', header: 'Name' },
            { key: 'code', header: 'Code' },
            { key: 'active', header: 'Active' },
            { key: 'id', header: 'Actions', render: (r) => (
              <div className="flex gap-2">
                <button className="btn btn-ghost btn-xs" onClick={() => { setEdit(r); setOpen(true) }}><Pencil size={16} /></button>
                <button className="btn btn-ghost btn-xs text-error" onClick={async () => { await removeDepartment(r.id); load() }}><Trash2 size={16} /></button>
              </div>
            ) },
          ]} />
        </main>
      </div>
      <BottomNav />
      <Modal open={open} title={edit ? 'Edit Department' : 'New Department'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <label className="form-control">
            <span className="label-text">Name</span>
            <input className="input input-bordered" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="form-control">
            <span className="label-text">Code</span>
            <input className="input input-bordered" value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <label className="label cursor-pointer justify-start gap-3">
            <input type="checkbox" className="toggle" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span className="label-text">Active</span>
          </label>
          <button className="btn btn-primary" type="submit">Save</button>
        </form>
      </Modal>
    </div>
  )
}
