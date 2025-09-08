import { useState } from 'react'
import { useEffect, useState } from 'react'
import { createReport } from '../../api/reportService'
import { findDeviceByCode } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'

export default function ReportForm({ departmentId, deviceId, raisedBy, onSubmitted }: { departmentId: string; deviceId?: string; raisedBy: string; onSubmitted: () => void }) {
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [saving, setSaving] = useState(false)

  const [deptCode, setDeptCode] = useState('')
  const [rawCode, setRawCode] = useState('')
  const [displayCode, setDisplayCode] = useState('')
  const [matchedDevice, setMatchedDevice] = useState<{ id: string; name?: string } | null>(null)

  useEffect(() => {
    listDepartments().then((ds) => {
      const d = ds.find((x) => x.id === departmentId)
      setDeptCode(d?.code?.trim() || '')
    })
  }, [departmentId])

  useEffect(() => {
    const composed = deptCode ? (rawCode ? `${deptCode}-${rawCode}` : '') : rawCode
    setDisplayCode(composed)
    // lookup device by composed code
    let canceled = false
    if (composed) {
      findDeviceByCode(composed, departmentId).then((dev) => {
        if (canceled) return
        if (dev) setMatchedDevice({ id: dev.id, name: dev.name })
        else setMatchedDevice(null)
      }).catch(() => { if (!canceled) setMatchedDevice(null) })
    } else {
      setMatchedDevice(null)
    }
    return () => { canceled = true }
  }, [rawCode, deptCode, departmentId])

  function onCodeInput(v: string) {
    // if user types including prefix, strip it
    const up = v.toUpperCase()
    if (deptCode && up.startsWith(`${deptCode.toUpperCase()}-`)) {
      setRawCode(v.substring(deptCode.length + 1))
    } else {
      setRawCode(v)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const deviceIdentifier = matchedDevice ? matchedDevice.id : (displayCode || 'unknown')
      await createReport({ departmentId, deviceId: deviceIdentifier, raisedBy, subject, description, priority })
      onSubmitted()
      setSubject(''); setDescription(''); setPriority('medium'); setRawCode(''); setDisplayCode(''); setMatchedDevice(null)
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="form-control">
        <span className="label-text">Device Code</span>
        <input className="input input-bordered" value={displayCode} onChange={(e) => onCodeInput(e.target.value)} placeholder={deptCode ? `${deptCode}-001` : 'Device code'} />
        {matchedDevice ? (<div className="text-sm mt-1">Found: <strong>{matchedDevice.name}</strong></div>) : displayCode ? (<div className="text-sm mt-1 text-warning">No device found with this code</div>) : null}
      </label>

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
      <button className="btn btn-primary" disabled={saving} type="submit">{saving ? 'Submitting...' : 'Submit report'}</button>
    </form>
  )
}
