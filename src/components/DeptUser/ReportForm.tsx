import { useEffect, useState, useMemo } from 'react'
import { createReport } from '../../api/reportService'
import { findDeviceByCode, listDevices } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'
import { listUsers } from '../../api/userService'
import { listSpareParts } from '../../api/sparePartService'
import { useAuthContext } from '../../context/AuthContext'
import ErrorBanner from '../common/ErrorBanner'

export default function ReportForm({ departmentId, deviceId, raisedBy, onSubmitted }: { departmentId: string; deviceId?: string; raisedBy: string; onSubmitted: () => void }) {
  const { profile, user } = useAuthContext()
  const isAdmin = profile.role === 'admin'

  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [deptCode, setDeptCode] = useState('')
  const [rawCode, setRawCode] = useState('')
  const [displayCode, setDisplayCode] = useState('')
  const [matchedDevice, setMatchedDevice] = useState<any | null>(null)

  // admin-only
  const [techUsers, setTechUsers] = useState<any[]>([])
  const [assignedTo, setAssignedTo] = useState<string>('')
  const [spareParts, setSpareParts] = useState<any[]>([])
  const [spareQuery, setSpareQuery] = useState('')
  const [spareSelection, setSpareSelection] = useState<{ id: string; name: string; qty: number }[]>([])

  const [devicesList, setDevicesList] = useState<any[]>([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const ds = await listDepartments()
        if (!mounted) return
        const d = ds.find((x) => x.id === departmentId)
        setDeptCode(d?.code?.trim() || '')
      } catch (err: any) {
        console.error('Failed to load departments', err)
        setError('Network error: Failed to reach Firestore. Check your network or Firebase configuration.')
      }
    })()
    return () => { mounted = false }
  }, [departmentId])

  useEffect(() => {
    if (!isAdmin) return
    let mounted = true
    ;(async () => {
      try {
        const us = await listUsers()
        if (!mounted) return
        setTechUsers(us.filter((u: any) => u.role === 'tech' && u.active !== false))
        const s = await listSpareParts()
        if (!mounted) return
        setSpareParts(s)
        const ds = await listDevices({ departmentId })
        if (!mounted) return
        setDevicesList(ds)
      } catch (err: any) {
        console.error('Failed to load admin data for report form', err)
        setError('Network error: Failed to reach Firestore. Check your network or Firebase configuration.')
      }
    })()
    return () => { mounted = false }
  }, [isAdmin, departmentId])

  useEffect(() => {
    const composed = deptCode ? (rawCode ? `${deptCode}-${rawCode}` : '') : rawCode
    setDisplayCode(composed)
    // lookup device by composed code
    let canceled = false
    if (composed) {
      findDeviceByCode(composed, departmentId).then((dev) => {
        if (canceled) return
        if (dev) setMatchedDevice(dev)
        else setMatchedDevice(null)
      }).catch((err) => { if (!canceled) { console.error('Device lookup failed', err); setMatchedDevice(null); setError('Network error: Failed to reach Firestore. Check your network or Firebase configuration.') } })
    } else {
      setMatchedDevice(null)
    }
    return () => { canceled = true }
  }, [rawCode, deptCode, departmentId])

  const deviceMatches = useMemo(() => {
    const q = displayCode.trim().toLowerCase()
    if (!q || !devicesList.length) return []
    return devicesList.filter((d) => ((d.deviceCode || '').toLowerCase().includes(q) || (d.name || '').toLowerCase().includes(q))).slice(0, 10)
  }, [displayCode, devicesList])

  function onCodeInput(v: string) {
    // if user types including prefix, strip it
    const up = v.toUpperCase()
    if (deptCode && up.startsWith(`${deptCode.toUpperCase()}-`)) {
      setRawCode(v.substring(deptCode.length + 1))
    } else {
      setRawCode(v)
    }
  }

  const addSpare = (p: any) => {
    if (!p) return
    const exists = spareSelection.find((s) => s.id === p.id)
    if (exists) return
    setSpareSelection((s) => [...s, { id: p.id, name: p.name, qty: 1 }])
  }
  const updateSpareQty = (id: string, qty: number) => setSpareSelection((s) => s.map((x) => x.id === id ? { ...x, qty: Math.max(0, qty) } : x))
  const removeSpare = (id: string) => setSpareSelection((s) => s.filter((x) => x.id !== id))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const deviceIdentifier = matchedDevice ? matchedDevice.id : (displayCode || 'unknown')
      const payload: any = { departmentId, deviceId: deviceIdentifier, raisedBy, subject, description, priority }
      if (isAdmin && assignedTo) payload.assignedTo = assignedTo
      if (isAdmin && spareSelection.length) payload.spareParts = spareSelection.map((s) => ({ id: s.id, name: s.name, qty: Number(s.qty) || 0 }))
      await createReport(payload)
      onSubmitted()
      setSubject(''); setDescription(''); setPriority('medium'); setRawCode(''); setDisplayCode(''); setMatchedDevice(null)
      setAssignedTo(''); setSpareSelection([])
      setError('')
    } catch (err: any) {
      console.error('Failed to submit report', err)
      setError('Failed to submit report. Check network or try again.')
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <label className="form-control">
        <span className="label-text">Device Code</span>
        <input className="input input-bordered" value={displayCode} onChange={(e) => onCodeInput(e.target.value)} placeholder={deptCode ? `${deptCode}-001` : 'Device code'} />
        {matchedDevice ? (<div className="text-sm mt-1">Found: <strong>{matchedDevice.name}</strong></div>) : displayCode ? (<div className="text-sm mt-1 text-warning">No device found with this code</div>) : null}
      </label>

      {/* suggestions when typing */}
      {deviceMatches.length > 0 && (
        <div className="max-h-40 overflow-y-auto border rounded p-2">
          {deviceMatches.map((d) => (
            <div key={d.id} className="py-1 cursor-pointer hover:bg-base-200" onClick={() => { setMatchedDevice(d); setDisplayCode(d.deviceCode || `${d.name}`); setRawCode((d.deviceCode || '').replace(`${deptCode}-`, '')) }}>
              <div className="font-medium">{d.deviceCode || d.name}</div>
              <div className="text-xs opacity-70">{d.name}</div>
            </div>
          ))}
        </div>
      )}

      <label className="form-control">
        <span className="label-text">Subject</span>
        <input className="input input-bordered" value={subject} onChange={(e) => setSubject(e.target.value)} required />
      </label>

      <label className="form-control">
        <span className="label-text">Priority</span>
        <select className="select select-bordered" value={priority} onChange={(e) => setPriority(e.target.value as any)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>

      <label className="form-control">
        <span className="label-text">Description</span>
        <textarea className="textarea textarea-bordered" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>

      {isAdmin && (
        <>
          <div>
            <label className="label"><span className="label-text">Assign to (tech)</span></label>
            <select className="select select-bordered w-full" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              <option value="">Manager handle</option>
              {techUsers.map((t) => <option key={t.id} value={t.id}>{t.name || t.email}</option>)}
            </select>
          </div>

          <div>
            <label className="label"><span className="label-text">Add spare parts</span></label>
            <input placeholder="Search spare parts by name" className="input input-bordered w-full mb-2" value={spareQuery} onChange={(e) => setSpareQuery(e.target.value)} />
            <div className="max-h-40 overflow-y-auto border rounded p-2 divide-y divide-base-200">
              {spareQuery.trim().length === 0 ? (
                <div className="text-sm opacity-60 p-2">Type to search spare parts</div>
              ) : (
                spareParts.filter((p) => p.name.toLowerCase().includes(spareQuery.trim().toLowerCase())).map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2">
                    <div className="text-sm">{p.name} <span className="opacity-60 text-xs">({p.quantity})</span></div>
                    <button type="button" className="btn btn-xs btn-outline" onClick={() => addSpare(p)}>Add</button>
                  </div>
                ))
              )}
            </div>
            <div className="mt-2 space-y-2">
              {spareSelection.map((s) => (
                <div key={s.id} className="flex items-center gap-2">
                  <div className="grow">{s.name}</div>
                  <input type="number" min={0} className="input input-sm w-20" value={String(s.qty)} onChange={(e) => updateSpareQty(s.id, Number(e.target.value))} />
                  <button type="button" className="btn btn-xs btn-error" onClick={() => removeSpare(s.id)}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <button className="btn btn-primary" disabled={saving} type="submit">{saving ? 'Submitting...' : 'Submit report'}</button>
    </form>
  )
}
