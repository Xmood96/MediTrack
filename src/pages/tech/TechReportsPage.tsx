import { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import Header from '../../components/common/Header'
import DataTable from '../../components/common/DataTable'
import Modal from '../../components/common/Modal'
import { watchReports, updateReport } from '../../api/reportService'
import { getDevice } from '../../api/deviceService'
import { useAuthContext } from '../../context/AuthContext'
import { fmtDateTime } from '../../utils/date'
import { Check, Loader2, Eye } from 'lucide-react'

export default function TechReportsPage() {
  const { user } = useAuthContext()
  const userId = user?.uid
  const [items, setItems] = useState<any[]>([])
  const [selected, setSelected] = useState<any | null>(null)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [newStatus, setNewStatus] = useState('')
  const [assignedTo, setAssignedTo] = useState<string | ''>('')
  const [deviceName, setDeviceName] = useState('')
  const [deviceCodes, setDeviceCodes] = useState<Record<string,string>>({})

  useEffect(() => {
    const unsub = watchReports(undefined, (rs) => {
      // only keep reports assigned to this tech
      const my = rs.filter((r: any) => r.assignedTo === userId)
      setItems(my)
    })
    return () => unsub()
  }, [userId])

  // maintain a map of deviceId => "CODE — Name" for display (avoid showing raw id)
  useEffect(() => {
    const ids = Array.from(new Set(items.map((i) => i.deviceId).filter(Boolean)))
    const missing = ids.filter((id) => !deviceCodes[id])
    if (!missing.length) return
    let mounted = true
    Promise.all(missing.map((id) => getDevice(id).catch(() => null))).then((res) => {
      if (!mounted) return
      const map: Record<string,string> = {}
      missing.forEach((id, idx) => {
        const d = res[idx]
        if (d) map[id] = d.deviceCode ? `${d.deviceCode} — ${d.name || id}` : (d.name || id)
        else map[id] = id
      })
      setDeviceCodes((prev) => ({ ...prev, ...map }))
    })
    return () => { mounted = false }
  }, [items])

  const assignedOpen = useMemo(() => items.filter((r) => r.status === 'open' || r.status === 'in_progress'), [items])
  const history = useMemo(() => items.filter((r) => !(r.status === 'open' || r.status === 'in_progress')).sort((a,b)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime()), [items])

  const openReport = async (r: any) => {
    setSelected(r)
    setAssignedTo(r.assignedTo || '')
    setNewStatus(r.status || '')
    setNote('')
    setOpen(true)
    if (r.deviceId) {
      try {
        const d = await getDevice(r.deviceId)
        if (d) setDeviceName(d.deviceCode ? `${d.deviceCode} — ${d.name || ''}` : (d.name || ''))
        else setDeviceName('')
      } catch { setDeviceName('') }
    } else setDeviceName('')
  }

  const save = async () => {
    if (!selected) return
    try {
      const by = user?.email || 'tech'
      const timeline = Array.isArray(selected.timeline) ? [...selected.timeline] : []
      if (note) timeline.push({ by, at: new Date(), note, statusChange: newStatus })
      const patch: any = { updatedAt: new Date(), status: newStatus }
      if (assignedTo) patch.assignedTo = assignedTo
      patch.timeline = timeline
      if (newStatus === 'closed') {
        patch.handledBy = assignedTo || user?.email || 'tech'
        patch.closedAt = new Date()
      }
      await updateReport(selected.id, patch)
      setOpen(false)
    } catch (err) {
      console.error('Failed to update report', err)
      alert('Failed to update report')
    }
  }

  const renderStatus = (r: any) => {
    if (r.status === 'closed') return (
      <div className="flex items-center gap-2"><span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-green-100 text-green-700"><Check size={14} /></span><span className="text-sm text-gray-700">Closed</span></div>
    )
    if (r.status === 'in_progress') return (
      <div className="flex items-center gap-2"><span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-orange-100 text-orange-700"><Loader2 className="animate-spin" size={14} /></span><span className="text-sm text-gray-700">In progress</span></div>
    )
    return <span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-blue-100 text-blue-700">Open</span>
  }

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-h-screen">
        <Header />
        <main className="p-4 md:p-6 space-y-4">
          <h1 className="text-xl font-semibold">Assigned Reports</h1>

          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <DataTable data={assignedOpen} columns={[
                { key: 'subject', header: 'Subject', render: (r) => <div className="font-medium">{r.subject}</div> },
                { key: 'deviceId', header: 'Device', render: (r) => <div className="text-sm text-gray-700">{deviceCodes[r.deviceId] || r.deviceId || '-'}</div> },
                { key: 'priority', header: 'Priority', render: (r) => <span className={`px-2 py-1 rounded text-xs font-semibold ${r.priority === 'high' ? 'bg-red-100 text-red-700' : r.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{r.priority}</span> },
                { key: 'status', header: 'Status', render: (r) => renderStatus(r) },
                { key: 'createdAt', header: 'Created', render: (r) => (r.createdAt ? fmtDateTime(r.createdAt) : '') },
                { key: 'id', header: 'Action', render: (r) => (
                  <div className="flex gap-2 items-center">
                    <button className="btn btn-ghost btn-sm" onClick={() => openReport(r)} aria-label="Open report"><Eye size={16} className="text-primary" /></button>
                  </div>
                ) }
              ]} />
            </div>
          </div>

          <h2 className="text-lg font-semibold">History</h2>
          <div className="card bg-base-100 shadow">
            <div className="card-body">
              <DataTable data={history} columns={[
                { key: 'subject', header: 'Subject', render: (r) => <div className="font-medium">{r.subject}</div> },
                { key: 'deviceId', header: 'Device', render: (r) => <div className="text-sm text-gray-700">{deviceCodes[r.deviceId] || r.deviceId || '-'}</div> },
                { key: 'priority', header: 'Priority', render: (r) => <span className={`px-2 py-1 rounded text-xs font-semibold ${r.priority === 'high' ? 'bg-red-100 text-red-700' : r.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{r.priority}</span> },
                { key: 'status', header: 'Status', render: (r) => renderStatus(r) },
                { key: 'createdAt', header: 'Created', render: (r) => (r.createdAt ? fmtDateTime(r.createdAt) : '') },
                { key: 'id', header: 'Action', render: (r) => (
                  <div className="flex gap-2 items-center">
                    <button className="btn btn-ghost btn-sm" onClick={() => openReport(r)} aria-label="Open report"><Eye size={16} className="text-primary" /></button>
                  </div>
                ) }
              ]} />
            </div>
          </div>

        </main>
      </div>
      <BottomNav />

      <Modal open={open} title={selected ? `Report: ${selected.subject}` : 'Report'} onClose={() => setOpen(false)}>
        {selected && (() => {
          const isHistory = !(selected.status === 'open' || selected.status === 'in_progress')
          if (isHistory) {
            return (
              <div className="space-y-2">
                {selected.description && <div className="text-sm"><strong>Description:</strong> <div className="mt-1 text-gray-700">{selected.description}</div></div>}
                <div className="text-sm">Device code: <span className="font-semibold">{selected.deviceId || '-'}</span></div>
                <div className="text-sm">Device name: <span className="font-semibold">{deviceName || '-'}</span></div>
                <div className="text-sm">Priority: <span className={`px-2 py-1 rounded text-xs font-semibold ${selected.priority === 'high' ? 'bg-red-100 text-red-700' : selected.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{selected.priority}</span></div>
                <div className="text-sm">Status: <span className={`px-2 py-1 rounded text-xs font-semibold ${selected.status === 'closed' ? 'bg-gray-100 text-gray-700' : 'bg-gray-100 text-gray-700'}`}>{selected.status}</span></div>
                <div className="text-sm">Handled by: <span className="font-semibold">{selected.handledBy || selected.assignedTo || '-'}</span></div>
                <div className="text-sm">Created: <span className="font-semibold">{selected.createdAt ? fmtDateTime(selected.createdAt) : '-'}</span></div>
                {selected.timeline && selected.timeline.length > 0 && (
                  <div className="text-sm">Notes:
                    <ul className="list-disc pl-5 mt-1 text-sm">
                      {selected.timeline.map((t: any, idx: number) => (
                        <li key={idx}>{t.note ? `${t.note} — ${t.by || ''} (${t.at ? fmtDateTime(t.at) : ''})` : (t.statusChange ? `Status: ${t.statusChange} — ${t.by || ''} (${t.at ? fmtDateTime(t.at) : ''})` : '')}</li>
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
                  <button className="btn btn-primary" onClick={() => {
                    if (!selected) return
                    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Report ${selected.subject}</title><style>body{font-family:Arial,Helvetica,sans-serif;padding:20px;color:#111}h1{font-size:18px;margin-bottom:8px} .row{margin-bottom:8px}</style></head><body>
                      <h1>Report: ${selected.subject}</h1>
                      <div class="row"><strong>Device code:</strong> ${selected.deviceId || '-'}</div>
                      <div class="row"><strong>Device name:</strong> ${deviceName || '-'}</div>
                      <div class="row"><strong>Priority:</strong> ${selected.priority}</div>
                      <div class="row"><strong>Status:</strong> ${selected.status}</div>
                      <div class="row"><strong>Handled by:</strong> ${selected.handledBy || selected.assignedTo || '-'}</div>
                      <div class="row"><strong>Created:</strong> ${selected.createdAt ? fmtDateTime(selected.createdAt) : '-'}</div>
                      ${selected.description ? `<div class="row"><strong>Description:</strong><div>${String(selected.description).replace(/\n/g,'<br/>')}</div></div>` : ''}
                      ${selected.spareParts && selected.spareParts.length ? `<div class="row"><strong>Spare parts:</strong><ul>${selected.spareParts.map((s: any)=>`<li>${s.name} — qty: ${s.qty}</li>`).join('')}</ul></div>` : ''}
                      ${selected.timeline && selected.timeline.length ? `<div class="row"><strong>Timeline/Notes:</strong><ul>${selected.timeline.map((t: any)=>`<li>${t.note ? `${t.note} — ${t.by || ''} (${t.at ? fmtDateTime(t.at) : ''})` : (t.statusChange?`Status: ${t.statusChange} — ${t.by || ''} (${t.at?fmtDateTime(t.at):''})`:'')}</li>`).join('')}</ul></div>` : ''}
                      </body></html>`
                    const w = window.open('', '_blank')
                    if (!w) return
                    w.document.write(html)
                    w.document.close()
                    w.print()
                  }}>Export PDF</button>
                </div>
              </div>
            )
          }

          // editable form for assigned/open reports
          return (
            <div className="space-y-3">
              {selected.description && <div className="text-sm"><strong>Description:</strong> <div className="mt-1 text-gray-700">{selected.description}</div></div>}
              <div className="text-sm">Device: <span className="font-semibold">{deviceName || selected.deviceId || '-'}</span></div>
              <div className="text-sm">Priority: <span className="font-semibold">{selected.priority}</span></div>
              <div className="text-sm">Status: <span className="font-semibold">{selected.status}</span></div>

              {selected.spareParts && selected.spareParts.length > 0 && (
                <div>
                  <label className="label"><span className="label-text">Spare parts (selected by admin)</span></label>
                  <ul className="list-disc pl-5 mt-1 text-sm">
                    {selected.spareParts.map((s: any) => (
                      <li key={s.id}>{s.name} — qty: {s.qty}</li>
                    ))}
                  </ul>
                </div>
              )}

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
              </div>
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}
