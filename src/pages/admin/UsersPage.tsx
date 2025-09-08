import { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import DataTable from '../../components/common/DataTable'
import Header from '../../components/common/Header'
import { listUsers, setUserRole, createUserRecord, watchUsers, updateUser, removeUser, setUserActive } from '../../api/userService'
import { listDepartments, getOrCreateAdministrationDepartmentId } from '../../api/departmentService'
import type { Role, Department } from '../../Types'
import Modal from '../../components/common/Modal'
import { Plus, Search } from 'lucide-react'

export default function UsersPage() {
  const [items, setItems] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('deptUser')
  const [departmentId, setDepartmentId] = useState('')
  const [departments, setDepartments] = useState<Department[]>([])
  const [deptCodeMap, setDeptCodeMap] = useState<Record<string,string>>({})
  const [editId, setEditId] = useState<string | null>(null)

  async function load() { setItems(await listUsers()) }
  useEffect(() => {
    const unsub = watchUsers(setItems)
    listDepartments().then((ds) => {
      setDepartments(ds)
      setDeptCodeMap(Object.fromEntries(ds.map(d => [d.id, d.code || ''])))
    })
    return () => unsub()
  }, [])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((u) => [u.email, u.role, (deptCodeMap[u.departmentId] || u.departmentId)].some((v: string) => (v || '').toLowerCase().includes(s)))
  }, [items, q, deptCodeMap])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!password && !editId) return
    if (role === 'deptUser' && !departmentId) return
    let deptId = departmentId || undefined
    if (role === 'mgmt' || role === 'tech') {
      deptId = await getOrCreateAdministrationDepartmentId()
    }
    if (editId) {
      await updateUser(editId, { email, role, departmentId: deptId || '' })
    } else {
      await createUserRecord(email, email, role, deptId, password)
    }
    setEmail(''); setPassword(''); setRole('deptUser'); setDepartmentId(''); setEditId(null); setOpen(false); load()
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h1 className="text-xl font-semibold">Users</h1>
            <div className="flex items-center gap-2">
              <label className="input input-bordered flex items-center gap-2">
                <Search size={16} />
                <input className="grow" placeholder="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
              <button className="btn btn-primary gap-2" onClick={() => setOpen(true)}><Plus size={16} /> Add</button>
            </div>
          </div>
          <DataTable data={filtered} columns={[
            { key: 'email', header: 'Email' },
            { key: 'departmentId', header: 'Department', render: (r) => (deptCodeMap[r.departmentId] || r.departmentId) },
            { key: 'role', header: 'Role', render: (r) => (
              <select className="select select-bordered select-sm" defaultValue={r.role} onChange={async (e) => { await setUserRole(r.id, e.target.value as Role); load() }}>
                <option value="deptUser">Department User</option>
                <option value="mgmt">Management</option>
                <option value="tech">Technician</option>
                <option value="admin">Admin</option>
              </select>
            ) },
            { key: 'id', header: 'Active', render: (r) => (
              <input type="checkbox" className="toggle toggle-sm" checked={r.active !== false} onChange={async (e) => { await setUserActive(r.id, e.target.checked); load() }} />
            ) },
            { key: 'updatedAt', header: 'Actions', render: (r) => (
              <div className="flex gap-2">
                <button className="btn btn-ghost btn-xs" onClick={() => { setEditId(r.id); setEmail(r.email); setRole(r.role); setDepartmentId(r.departmentId || ''); setOpen(true) }}>Edit</button>
                <button className="btn btn-ghost btn-xs text-error" onClick={async () => { if (confirm('Deactivate this user?')) { await removeUser(r.id); load() } }}>Delete</button>
              </div>
            ) },
          ]} />
        </main>
      </div>
      <BottomNav />

      <Modal open={open} title={editId ? 'Edit User' : 'Add User'} onClose={() => { setOpen(false); setEditId(null) }}>
        <form onSubmit={save} className="space-y-4">
          <label className="form-control">
            <span className="label-text">Email</span>
            <input className="input input-bordered" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          {!editId && (
            <label className="form-control">
              <span className="label-text">Password</span>
              <input className="input input-bordered" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
          )}
          <label className="form-control">
            <span className="label-text">Role</span>
            <select className="select select-bordered" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="deptUser">Department User</option>
              <option value="mgmt">Management</option>
              <option value="tech">Technician</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label className="form-control">
            <span className="label-text">Department</span>
            <select className="select select-bordered" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} required={role === 'deptUser'} disabled={role === 'mgmt' || role === 'tech'}>
              <option value="">{role === 'deptUser' ? 'Select department' : 'None'}</option>
              {departments.filter((d) => d.hidden !== true).map((d, i) => (
                <option key={`${d.id ?? 'dept'}-${i}`} value={d.id}>{d.code ? `${d.code} — ${d.name}` : d.name}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" type="submit">Save</button>
        </form>
      </Modal>
    </div>
  )
}
