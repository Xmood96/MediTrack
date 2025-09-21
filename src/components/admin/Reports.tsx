import { useEffect, useMemo, useState } from 'react'
import { watchReports, updateReport, removeReport } from '../../api/reportService'
import DataTable from '../common/DataTable'
import { Search, Eye, Trash2 } from 'lucide-react'
import DeleteButton from '../common/DeleteButton'
import Modal from '../common/Modal'
import { listDepartments } from '../../api/departmentService'
import { listUsers } from '../../api/userService'
import { listSpareParts, updateSparePart } from '../../api/sparePartService'
import { getDevice } from '../../api/deviceService'
import { useAuthContext } from '../../context/AuthContext'
import { fmtDateTime } from '../../utils/date'
import logo from '../../img/trace.png'
export default function Reports() {
  const { user, profile } = useAuthContext()
  const readonlyForMgmt = profile.role === 'mgmt'
  const [rows, setRows] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [deptMap, setDeptMap] = useState<Record<string, any>>({})
  const [techUsers, setTechUsers] = useState<any[]>([])
  const [spareParts, setSpareParts] = useState<any[]>([])
  const [usersMap, setUsersMap] = useState<Record<string, any>>({})

  const [page, setPage] = useState(0)
  const pageSize = 10

  const [selected, setSelected] = useState<any | null>(null)
  const [open, setOpen] = useState(false)
  const [assignedTo, setAssignedTo] = useState<string | ''>('')
  const [newStatus, setNewStatus] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [deviceName, setDeviceName] = useState<string>('')
  const [deviceCodes, setDeviceCodes] = useState<Record<string,string>>({})
  const [spareSelection, setSpareSelection] = useState<{ id: string; name: string; qty: number }[]>([])
  const [spareQuery, setSpareQuery] = useState<string>('')

  useEffect(() => {
    const unsub = watchReports(undefined, setRows)
    return () => unsub()
  }, [])

  useEffect(() => {
    listDepartments().then((ds) => {
      const m: Record<string, any> = {}
      ds.forEach((d: any) => { m[d.id] = d })
      setDeptMap(m)
    }).catch(() => {})
    listUsers().then((us) => {
      setTechUsers(us.filter((u: any) => u.role === 'tech' && u.active !== false))
      const um: Record<string, any> = {}
      us.forEach((u: any) => { um[u.id] = u })
      setUsersMap(um)
    }).catch(() => {})
    listSpareParts().then((s) => setSpareParts(s)).catch(() => {})
  }, [])

  const spareFiltered = useMemo(() => {
    const q = spareQuery.trim().toLowerCase()
    if (!q) return []
    return spareParts.filter((p) => p.name.toLowerCase().includes(q))
  }, [spareParts, spareQuery])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false
      if (!s) return true
      return [r.subject, r.priority, r.status, (deptMap[r.departmentId]?.code || deptMap[r.departmentId]?.name || r.departmentId || '')].some((v: string) => (v || '').toLowerCase().includes(s))
    })
  }, [rows, q, statusFilter, deptMap])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { if (page >= pageCount) setPage(0) }, [pageCount])
  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize)

  const priorityColor = (p: string) => {
    if (p === 'high') return 'bg-red-100 text-red-700'
    if (p === 'medium') return 'bg-yellow-100 text-yellow-700'
    return 'bg-green-100 text-green-700'
  }
  const statusColor = (s: string) => {
    if (s === 'open') return 'bg-blue-100 text-blue-700'
    if (s === 'in_progress') return 'bg-orange-100 text-orange-700'
    if (s === 'resolved') return 'bg-green-100 text-green-700'
    return 'bg-gray-100 text-gray-700'
  }

  useEffect(() => {
    const ids = Array.from(new Set(rows.map((i) => i.deviceId).filter(Boolean)))
    const missing = ids.filter((id) => !deviceCodes[id])
    if (!missing.length) return
    let mounted = true
    Promise.all(missing.map((id) => getDevice(id).catch(() => null))).then((res) => {
      if (!mounted) return
      const map: Record<string,string> = {}
      missing.forEach((id, idx) => {
        const d = res[idx]
        if (d) map[id] = d.deviceCode || d.name || id
        else map[id] = id
      })
      setDeviceCodes((prev) => ({ ...prev, ...map }))
    })
    return () => { mounted = false }
  }, [rows])

  const resolveActor = (by: any) => {
    if (!by) return '-'
    if (typeof by !== 'string') return String(by)
    // If it's a user id present in usersMap
    const u = usersMap[by]
    if (u) return u.name || u.email || by
    // If looks like email
    if (by.includes('@')) return by
    // If device code available
    if (deviceCodes[by]) return deviceCodes[by]
    // If department
    if (deptMap[by]) return deptMap[by].code || deptMap[by].name || by
    return by
  }

  const openReport = async (r: any) => {
    setSelected(r)
    setAssignedTo(r.assignedTo || '')
    setNewStatus(r.status || '')
    setNote('')
    setSpareSelection([])
    setOpen(true)
    if (r.deviceId) {
      try {
        const d = await getDevice(r.deviceId)
        setDeviceName(d?.name || '')
      } catch { setDeviceName('') }
    } else setDeviceName('')
  }

  const addSpare = (p: any) => {
    if (!p) return
    const exists = spareSelection.find((s) => s.id === p.id)
    if (exists) return
    setSpareSelection((s) => [...s, { id: p.id, name: p.name, qty: 1 }])
  }
  const updateSpareQty = (id: string, qty: number) => {
    setSpareSelection((s) => s.map((x) => x.id === id ? { ...x, qty: Math.max(0, qty) } : x))
  }
  const removeSpare = (id: string) => setSpareSelection((s) => s.filter((x) => x.id !== id))

  const save = async () => {
    if (!selected) return
    try {
      const by = user?.email || 'system'
      const timeline = Array.isArray(selected.timeline) ? [...selected.timeline] : []
      if (note) timeline.push({ by, at: new Date(), note, statusChange: newStatus })
      const patch: any = { updatedAt: new Date(), status: newStatus }
      if (assignedTo) patch.assignedTo = assignedTo
      patch.timeline = timeline
      // attach spare parts to report for audit
      if (spareSelection.length) patch.spareParts = spareSelection.map((s) => ({ id: s.id, name: s.name, qty: Number(s.qty) || 0 }))
      // if closing, mark handledBy and closedAt
      if (newStatus === 'closed') {
        patch.handledBy = assignedTo || user?.email || 'manager'
        patch.closedAt = new Date()
      }
      await updateReport(selected.id, patch)
      // if closed, deduct spare parts
      if (newStatus === 'closed' && spareSelection.length) {
        // refresh spare parts list to get latest quantities
        const latestParts = await listSpareParts()
        for (const sp of spareSelection) {
          const p = latestParts.find((x: any) => x.id === sp.id)
          if (!p) continue
          const newQty = Math.max(0, (Number(p.quantity) || 0) - Number(sp.qty || 0))
          await updateSparePart(sp.id, { quantity: newQty })
        }
      }
      setOpen(false)
    } catch (err) {
      console.error('Failed to update report', err)
      alert('Failed to update report')
    }
  }
  const rendpdf = <button
  className="btn btn-primary"
  onClick={() => {
    if (!selected) return;

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Report ${selected.subject}</title>
  <style>
    @media print {
      @page { size: A4; margin: 20mm; }
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #111;
      margin: 0;
      padding: 20px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 25px;
      border-bottom: 2px solid #333;
      padding-bottom: 10px;
    }
    header h1 {
      font-size: 22px;
      margin: 0;
    }
    header img {
      height: 50px;
    }
    .row {
      margin-bottom: 10px;
    }
    .row strong {
      width: 150px;
      display: inline-block;
    }
    ul {
      margin: 5px 0;
      padding-left: 20px;
    }
  </style>
</head>
<body>
  <header>
    <h1>Report: ${selected.subject}</h1>
    <img src="https://res.cloudinary.com/dvm1red5z/image/upload/v1758454599/trace_ucznfb.png" alt="Logo" />
  </header>

  <div class="row"><strong>Device code:</strong> ${deviceCodes[selected.deviceId] || selected.deviceId || '-'}</div>
  <div class="row"><strong>Device name:</strong> ${deviceName || '-'}</div>
  <div class="row"><strong>Department:</strong> ${deptMap[selected.departmentId]?.code || deptMap[selected.departmentId]?.name || selected.departmentId}</div>
  <div class="row"><strong>Priority:</strong> ${selected.priority}</div>
  <div class="row"><strong>Status:</strong> ${selected.status}</div>
  <div class="row"><strong>Handled by:</strong> ${resolveActor(selected.handledBy || selected.assignedTo)}</div>
  <div class="row"><strong>Created:</strong> ${selected.createdAt ? fmtDateTime(selected.createdAt) : '-'}</div>

  ${selected.description ? `<div class="row"><strong>Description:</strong><div>${String(selected.description).replace(/\n/g,'<br/>')}</div></div>` : ''}

  ${selected.spareParts && selected.spareParts.length ? `<div class="row"><strong>Spare parts:</strong><ul>${selected.spareParts.map((s: any)=>`<li>${s.name} — qty: ${s.qty}</li>`).join('')}</ul></div>` : ''}

  ${selected.timeline && selected.timeline.length ? `<div class="row"><strong>Timeline/Notes:</strong><ul>${selected.timeline.map((t: any)=>`<li>${t.note ? `${t.note} — ${resolveActor(t.by)} (${t.at ? fmtDateTime(t.at) : ''})` : (t.statusChange ? `Status: ${t.statusChange} — ${resolveActor(t.by)||''} (${t.at?fmtDateTime(t.at):''})` : '')}</li>`).join('')}</ul></div>` : ''}

</body>
</html>`;

    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.print();
  }}
>
  Export PDF
</button>

    
  

  return (
    <div className="card bg-base-100 shadow">
      <div className="card-body">
        <div className="flex items-center justify-between">
          <h3 className="card-title">Reports</h3>
          <div className="flex items-center gap-3">
            <label className="input input-bordered flex items-center gap-2 max-w-xs">
              <Search size={16} />
              <input className="grow" placeholder="Search reports" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <select className="select select-bordered" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        <DataTable data={pageRows} columns={[
          { key: 'subject', header: 'Subject', render: (r) => <div className="font-medium">{r.subject}</div> },
          { key: 'priority', header: 'Priority', render: (r) => <span className={`px-2 py-1 rounded text-xs font-semibold ${priorityColor(r.priority)}`}>{r.priority}</span> },
          { key: 'status', header: 'Status', render: (r) => <span className={`px-2 py-1 rounded text-xs font-semibold ${statusColor(r.status)}`}>{r.status.replace('_', ' ')}</span> },
          { key: 'deviceId', header: 'Device', render: (r) => <div className="text-sm">{deviceCodes[r.deviceId] || r.deviceId || '-'}</div> },
          { key: 'departmentId', header: 'Department', render: (r) => (deptMap[r.departmentId]?.code || deptMap[r.departmentId]?.name || r.departmentId) },
          { key: 'createdAt', header: 'Created', render: (r) => (r.createdAt ? fmtDateTime(r.createdAt) : '') },
          { key: 'id', header: 'Action', render: (r) => (
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost btn-sm" aria-label="Open report" onClick={() => openReport(r)}>
                <Eye size={16} className="text-primary" />
              </button>
              {(!readonlyForMgmt && r.status !== 'closed') && (
                <DeleteButton onConfirm={async () => { try { await removeReport(r.id) ; if (selected && selected.id === r.id) setOpen(false) } catch (err) { console.error('Failed to delete report', err); alert('Failed to delete report') } }} ariaLabel="Delete report">
                  <Trash2 size={16} className="text-error" />
                </DeleteButton>
              )}
            </div>
          ) },
        ]} />

        <div className="flex items-center justify-between mt-2">
          <div className="text-sm">Page {page + 1} of {pageCount}</div>
          <div className="btn-group">
            <button className="btn btn-sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Prev</button>
            <button className="btn btn-sm" onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} disabled={page >= pageCount - 1}>Next</button>
          </div>
        </div>
      </div>

      <Modal open={open} title={selected ? `Report: ${selected.subject}` : 'Report'} onClose={() => setOpen(false)}>
        {selected && (
          <div className="space-y-3">
            {/* always show description if exists */}
            {selected.description && <div className="text-sm"><strong>Description:</strong> <div className="mt-1 text-gray-700">{selected.description}</div></div>}

            {/* if report already closed OR mgmt user -> read-only summary + export */}
            {(selected.status === 'closed' || readonlyForMgmt) ? (
              <div className="space-y-2">
                <div className="text-sm">Device code: <span className="font-semibold">{deviceCodes[selected.deviceId] || selected.deviceId || '-'}</span></div>
                <div className="text-sm">Device name: <span className="font-semibold">{deviceName || '-'}</span></div>
                <div className="text-sm">Department: <span className="font-semibold">{deptMap[selected.departmentId]?.code || deptMap[selected.departmentId]?.name || selected.departmentId}</span></div>
                <div className="text-sm">Priority: <span className={`px-2 py-1 rounded text-xs font-semibold ${priorityColor(selected.priority)}`}>{selected.priority}</span></div>
                <div className="text-sm">Status: <span className={`px-2 py-1 rounded text-xs font-semibold ${statusColor('closed')}`}>Closed</span></div>
                <div className="text-sm">Handled by: <span className="font-semibold">{resolveActor(selected.handledBy || selected.assignedTo)}</span></div>
                <div className="text-sm">Created: <span className="font-semibold">{selected.createdAt ? fmtDateTime(selected.createdAt) : '-'}</span></div>
                {selected.timeline && selected.timeline.length > 0 && (
                  <div className="text-sm">Notes:
                    <ul className="list-disc pl-5 mt-1 text-sm">
                      {selected.timeline.map((t: any, idx: number) => (
                        <li key={idx}>{t.note ? `${t.note} — ${resolveActor(t.by)} (${t.at ? fmtDateTime(t.at) : ''})` : (t.statusChange ? `Status: ${t.statusChange} — ${resolveActor(t.by)} (${t.at ? fmtDateTime(t.at) : ''})` : '')}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selected.spareParts && selected.spareParts.length > 0 && (
                  <div className="text-sm">Spare parts:
                    <ul className="list-disc pl-5 mt-1 text-sm">
                      {selected.spareParts.map((s: any) => (<li key={s.id}>{s.name} — qty: {s.qty}</li>))}
                    </ul>
                  </div>
                )}

                <div className="flex justify-end gap-2 mt-3">
                  <button className="btn" onClick={() => setOpen(false)}>Close</button>
  {rendpdf}
                </div>
              </div>
            ) : (
              // editable form
              <div className="space-y-3">
                <div className="text-sm">Device: <span className="font-semibold">{deviceName || selected.deviceId || '-'}</span></div>
                <div className="text-sm">Department: <span className="font-semibold">{deptMap[selected.departmentId]?.code || deptMap[selected.departmentId]?.name || selected.departmentId}</span></div>
                <div className="text-sm">Priority: <span className={`px-2 py-1 rounded text-xs font-semibold ${priorityColor(selected.priority)}`}>{selected.priority}</span></div>
                <div className="text-sm">Status: <span className={`px-2 py-1 rounded text-xs font-semibold ${statusColor(selected.status)}`}>{selected.status}</span></div>
                <div className="pt-2">
                  <label className="label"><span className="label-text">Assign to (tech)</span></label>
                  <select className="select select-bordered w-full" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                    <option value="">Manager handle</option>
                    {techUsers.map((t) => <option key={t.id} value={t.id}>{t.name || t.email}</option>)}
                  </select>
                </div>

                <div>
                  <label className="label"><span className="label-text">Add spare parts</span></label>
                  <input placeholder="Search spare parts by name" className="input input-bordered w-full mb-2" value={spareQuery} onChange={(e) => setSpareQuery(e.target.value)} />
                  <div className="max-h-48 overflow-y-auto border rounded p-2 divide-y divide-base-200">
                    {spareQuery.trim().length === 0 ? (
                      <div className="text-sm opacity-60 p-2">Type to search spare parts</div>
                    ) : (
                      spareFiltered.length ? spareFiltered.map((p) => (
                        <div key={p.id} className="flex items-center justify-between py-2">
                          <div className="text-sm">{p.name} <span className="opacity-60 text-xs">({p.quantity})</span></div>
                          <button className="btn btn-xs btn-outline" onClick={() => addSpare(p)}>Add</button>
                        </div>
                      )) : <div className="text-sm opacity-70 p-2">No spare parts match</div>
                    )}
                  </div>
                  <div className="mt-2 space-y-2">
                    {spareSelection.map((s) => (
                      <div key={s.id} className="flex items-center gap-2">
                        <div className="grow">{s.name}</div>
                        <input type="number" min={0} className="input input-sm w-20" value={String(s.qty)} onChange={(e) => updateSpareQty(s.id, Number(e.target.value))} />
                        <button className="btn btn-xs btn-error" onClick={() => removeSpare(s.id)}>Remove</button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="label"><span className="label-text">Status</span></label>
                  <select className="select select-bordered w-full" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="label"><span className="label-text">Note</span></label>
                  <textarea className="textarea textarea-bordered w-full" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={save}>Save</button>
                {rendpdf}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
