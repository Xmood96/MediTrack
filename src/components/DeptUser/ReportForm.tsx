import { useEffect, useState, useMemo } from 'react'
import { createReport } from '../../api/reportService'
import { findDeviceByCode, listDevices } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'
import { listUsers } from '../../api/userService'
import { listSpareParts } from '../../api/sparePartService'
import { useAuthContext } from '../../context/AuthContext'
import ErrorBanner from '../common/ErrorBanner'

export default function ReportForm({ departmentId, deviceId: _deviceId, raisedBy, onSubmitted }: { departmentId: string; deviceId?: string; raisedBy: string; onSubmitted: () => void }) {
  const { profile } = useAuthContext()
  const isAdmin = profile.role === 'admin'
  const isPrivileged = profile.role === 'admin' || profile.role === 'tech'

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
    if (!isPrivileged) return
    let mounted = true
    ;(async () => {
      try {
        const us = await listUsers()
        if (!mounted) return
        setTechUsers(us.filter((u: any) => u.role === 'tech' && u.active !== false))
        const s = await listSpareParts()
        if (!mounted) return
        setSpareParts(s)
        const ds = await listDevices()
        if (!mounted) return
        setDevicesList(ds)
      } catch (err: any) {
        console.error('Failed to load admin data for report form', err)
        setError('Network error: Failed to reach Firestore. Check your network or Firebase configuration.')
      }
    })()
    return () => { mounted = false }
  }, [isPrivileged, departmentId])

  useEffect(() => {
    const composed = isPrivileged ? rawCode : (deptCode ? (rawCode ? `${deptCode}-${rawCode}` : '') : rawCode)
    setDisplayCode(composed)
    // lookup device by composed code
    let canceled = false
    if (composed) {
      (isPrivileged ? findDeviceByCode(composed) : findDeviceByCode(composed, departmentId)).then((dev) => {
        if (canceled) return
        if (dev) setMatchedDevice(dev)
        else setMatchedDevice(null)
      }).catch((err) => { if (!canceled) { console.error('Device lookup failed', err); setMatchedDevice(null); setError('Network error: Failed to reach Firestore. Check your network or Firebase configuration.') } })
    } else {
      setMatchedDevice(null)
    }
    return () => { canceled = true }
  }, [rawCode, deptCode, departmentId, isPrivileged])

  const deviceMatches = useMemo(() => {
    const q = displayCode.trim().toLowerCase()
    if (!q || !devicesList.length || !isPrivileged) return []
    return devicesList.filter((d) => ((d.deviceCode || '').toLowerCase().includes(q) || (d.name || '').toLowerCase().includes(q))).slice(0, 10)
  }, [displayCode, devicesList, isPrivileged])

  function onCodeInput(v: string) {
    // if user types including prefix, strip it
    const up = v.toUpperCase()
    if (!isPrivileged && deptCode && up.startsWith(`${deptCode.toUpperCase()}-`)) {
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
      const payload: any = { departmentId: (matchedDevice && matchedDevice.departmentId) ? matchedDevice.departmentId : departmentId, deviceId: deviceIdentifier, raisedBy, subject, description, priority }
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
    <form onSubmit={submit} className=" shadow rounded p-4">
  <div className="space-y-4">
    {error && <div className="p-2 bg-red-100 text-red-700 rounded">{error}</div>}

    <div className="grid grid-cols-1 md:grid-cols-2  gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Device Code</label>
        <input
          className="w-full border border-primary/30 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300"
          value={displayCode}
          onChange={(e) => onCodeInput(e.target.value)}
          placeholder={isAdmin ? 'Device code (any department)' : (deptCode ? `${deptCode}-001` : 'Device code')}
        />
        {matchedDevice ? (
          <div className="text-sm mt-1">Found: <strong>{matchedDevice.name}</strong></div>
        ) : displayCode ? (
          <div className="text-sm mt-1 text-yellow-600">No device found with this code</div>
        ) : null}

        {deviceMatches.length > 0 && (
          <div className="max-h-40 overflow-y-auto border rounded p-2 mt-2">
            {deviceMatches.map((d) => (
              <div
                key={d.id}
                className="py-1 cursor-pointer hover:bg-gray-100"
                onClick={() => {
                  setMatchedDevice(d);
                  setDisplayCode(d.deviceCode || `${d.name}`);
                  setRawCode(
                    isAdmin ? (d.deviceCode || '') :
                    (d.deviceCode || '').replace(`${deptCode}-`, '')
                  );
                }}
              >
                <div className="font-medium">{d.deviceCode || d.name}</div>
                <div className="text-xs text-gray-500">{d.name}</div>
              </div>
            ))}
          </div>
        )}

        <label className="block text-sm font-medium mt-3 mb-1">Subject</label>
        <input
          className="w-full border border-primary/30 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Priority</label>
        <select
          className="w-full border border-primary/30 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300"
          value={priority}
          onChange={(e) => setPriority(e.target.value as any)}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>

        <label className="block text-sm font-medium mt-3 mb-1">Description</label>
        <textarea
          className="w-full border border-primary/30 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300"
          rows={6}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
    </div>

    {isAdmin && (
      <div className="border rounded border-primary p-3 ">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Assign to (tech)</label>
            <select
              className="w-full border border-primary/30 rounded px-3 py-2 focus:outline-none focus:ring focus:ring-blue-300"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              <option value="">Manager handle</option>
              {techUsers.map((t) => (
                <option key={t.id} value={t.id}>{t.name || t.email}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Add spare parts</label>
            <input
              placeholder="Search spare parts by name"
              className="w-full border border-primary/30 rounded px-3 py-2 mb-2 focus:outline-none focus:ring focus:ring-blue-300"
              value={spareQuery}
              onChange={(e) => setSpareQuery(e.target.value)}
            />
            <div className="max-h-40 overflow-y-auto border border-primary/30 rounded p-2 divide-y divide-gray-200">
              {spareQuery.trim().length === 0 ? (
                <div className="text-sm text-gray-500 p-2">Type to search spare parts</div>
              ) : (
                spareParts
                  .filter((p) =>
                    p.name.toLowerCase().includes(spareQuery.trim().toLowerCase())
                  )
                  .map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-2">
                      <div className="text-sm">
                        {p.name} <span className="text-xs text-gray-500">({p.quantity})</span>
                      </div>
                      <button
                        type="button"
                        className="px-2 py-1 text-xs border border-primary/30 rounded hover:bg-gray-100"
                        onClick={() => addSpare(p)}
                      >
                        Add
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {spareSelection.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <div className="flex-1">{s.name}</div>
              <input
                type="number"
                min={0}
                className="w-20 border rounded px-2 py-1 text-sm focus:outline-none focus:ring focus:ring-blue-300"
                value={String(s.qty)}
                onChange={(e) => updateSpareQty(s.id, Number(e.target.value))}
              />
              <button
                type="button"
                className="px-2 py-1 text-xs text-white bg-red-600 rounded hover:bg-red-700"
                onClick={() => removeSpare(s.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    )}

    <div className="flex justify-end gap-2">
      <button
        type="button"
        className="px-4 py-2 rounded border text-gray-700 hover:bg-gray-100"
        onClick={() => {
          setRawCode('');
          setDisplayCode('');
          setMatchedDevice(null);
          setAssignedTo('');
          setSpareSelection([]);
        }}
      >
        Reset
      </button>
      <button
        className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
        disabled={saving}
        type="submit"
      >
        {saving ? 'Submitting...' : 'Submit report'}
      </button>
    </div>
  </div>
</form>

  )
}
