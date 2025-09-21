import { useEffect, useState } from 'react'
import { createDevice, updateDevice } from '../../api/deviceService'
import { listDepartments } from '../../api/departmentService'
import type { Device, Department } from '../../Types'

export default function DeviceForm({
  initial,
  onSaved,
}: {
  initial?: Partial<Device>
  onSaved: () => void
}) {
  const [form, setForm] = useState<Partial<Device>>({ status: 'active' })
  const [depts, setDepts] = useState<Department[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [rawCode, setRawCode] = useState('')

  useEffect(() => {
    setForm((prev) => ({ ...prev, ...initial }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id])

  useEffect(() => {
    listDepartments().then((ds) => {
      setDepts(ds)
      // if initial has deviceCode, derive rawCode relative to loaded depts
      if (initial?.deviceCode) {
        const stripped = stripDeptPrefix(initial.deviceCode, ds)
        setRawCode(stripped)
      }
    })
  }, [])

  // Guard to detect Firestore Timestamp-like objects
  function isFirestoreTimestamp(v: unknown): v is { toDate: () => Date } {
    return typeof v === 'object' && v !== null && typeof (v as any).toDate === 'function'
  }

  // Helper to safely format various date inputs for <input type="date">
  function formatForDateInput(value: any) {
    if (!value) return ''
    let d: Date | null = null
    if (value instanceof Date) d = value
    else if (isFirestoreTimestamp(value)) d = value.toDate()
    else d = new Date(value)
    if (!d || Number.isNaN(d.getTime())) return ''
    return d.toISOString().substring(0, 10)
  }

  // Strip any existing department code prefix (e.g. HDU-) from a deviceCode
  function stripDeptPrefix(code?: string, departments?: Department[]) {
    if (!code) return ''
    const c = code
    const list = departments || depts
    for (const d of list) {
      if (d.code && c.toUpperCase().startsWith(`${d.code.toUpperCase()}-`)) {
        return c.substring(d.code.length + 1)
      }
    }
    return c
  }

  function composeWithDept(deptId: string | undefined, raw: string) {
    const dept = depts.find((d) => d.id === deptId)
    const deptCode = dept?.code?.trim() || ''
    return raw ? (deptCode ? `${deptCode}-${raw}` : raw) : ''
  }

  function onDepartmentChange(deptId: string) {
    const raw = rawCode || stripDeptPrefix(form.deviceCode)
    const newDeviceCode = composeWithDept(deptId, raw)
    setForm({ ...form, departmentId: deptId, deviceCode: newDeviceCode })
  }

  function onDeviceCodeInput(value: string) {
    // When user types, keep rawCode (without dept prefix) and show composed value
    const currentDept = form.departmentId
    const dept = depts.find((d) => d.id === currentDept)
    const deptCode = dept?.code?.trim() || ''
    // If user types including the dept prefix, strip it
    const raw = deptCode && value.toUpperCase().startsWith(`${deptCode.toUpperCase()}-`) ? value.substring(deptCode.length + 1) : value
    setRawCode(raw)
    const displayed = deptCode ? (raw ? `${deptCode}-${raw}` : '') : raw
    setForm({ ...form, deviceCode: displayed })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      // Ensure deviceCode saved as DEPTCODE-RAW
      const dept = depts.find((d) => d.id === form.departmentId)
      const deptCode = dept?.code?.trim() || ''
      const finalDeviceCode = rawCode ? (deptCode ? `${deptCode}-${rawCode}` : rawCode) : ''

      // Ensure ppm/nextPpm are either Date or undefined
      const ppmVal = form.ppm ? (form.ppm instanceof Date ? form.ppm : (isFirestoreTimestamp(form.ppm) ? (form.ppm as any).toDate() : new Date(form.ppm))) : undefined
      const nextPpmVal = form.nextPpm ? (form.nextPpm instanceof Date ? form.nextPpm : (isFirestoreTimestamp(form.nextPpm) ? (form.nextPpm as any).toDate() : new Date(form.nextPpm))) : undefined

      const payload: any = { ...(form as Device), deviceCode: finalDeviceCode, ppm: ppmVal, nextPpm: nextPpmVal }
      if (initial?.id) {
        await updateDevice(initial.id, payload)
      } else {
        await createDevice(payload)
      }
      setSaved(true)
      onSaved()
      // keep saved indicator briefly
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      throw err
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <label className="form-control">
          <span className="label-text">DEVICE CODE</span>
          <input className="input input-bordered" value={form.deviceCode || ''} onChange={(e) => onDeviceCodeInput(e.target.value)} required />
        </label>
        <label className="form-control">
          <span className="label-text">DEVICE NAME</span>
          <input className="input input-bordered" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </label>
        <label className="form-control">
          <span className="label-text">MANUFACTURE</span>
          <input className="input input-bordered" value={form.vendor || ''} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
        </label>
        <label className="form-control">
          <span className="label-text">MODEL</span>
          <input className="input input-bordered" value={form.model || ''} onChange={(e) => setForm({ ...form, model: e.target.value })} />
        </label>
        <label className="form-control">
          <span className="label-text">SERIAL NUMBER</span>
          <input className="input input-bordered" value={form.serialNumber || ''} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} />
        </label>
        <label className="form-control">
          <span className="label-text">DEPARTMENT</span>
          <select className="select select-bordered" value={form.departmentId || ''} onChange={(e) => onDepartmentChange(e.target.value)} required>
            <option value="" disabled>Select department</option>
            {depts.filter((d) => d.hidden !== true).map((d, i) => (
              <option key={`${d.id ?? 'dept'}-${i}`} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="form-control">
          <span className="label-text">PPM</span>
          <input type="date" className="input input-bordered" value={formatForDateInput(form.ppm)} onChange={(e) => setForm({ ...form, ppm: e.target.value ? new Date(e.target.value) : undefined })} />
        </label>
        <label className="form-control">
          <span className="label-text">NEXTPPM</span>
          <input type="date" className="input input-bordered" value={formatForDateInput(form.nextPpm)} onChange={(e) => setForm({ ...form, nextPpm: e.target.value ? new Date(e.target.value) : undefined })} />
        </label>
      </div>
      <button className="btn btn-primary" disabled={saving || saved} type="submit">
        {saving ? (
          <>
            <span className="loading loading-spinner" /> Saving...
          </>
        ) : saved ? (
          <>
            ✓ Saved
          </>
        ) : (
          'Save'
        )}
      </button>
    </form>
  )
}
