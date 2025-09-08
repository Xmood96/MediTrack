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
  const [files, setFiles] = useState<File[]>([])
  const [depts, setDepts] = useState<Department[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({ ...form, ...initial })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id])

  useEffect(() => {
    listDepartments().then(setDepts)
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      if (initial?.id) {
        await updateDevice(initial.id, { ...(form as Device), newFiles: files })
      } else {
        await createDevice({ ...(form as Device), files } as any)
      }
      onSaved()
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <label className="form-control">
          <span className="label-text">DEVICE CODE</span>
          <input className="input input-bordered" value={form.deviceCode || ''} onChange={(e) => setForm({ ...form, deviceCode: e.target.value })} required />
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
          <select className="select select-bordered" value={form.departmentId || ''} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} required>
            <option value="" disabled>Select department</option>
            {depts.filter((d) => d.hidden !== true).map((d, i) => (
              <option key={`${d.id ?? 'dept'}-${i}`} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="form-control">
          <span className="label-text">PPM</span>
          <input type="number" min={0} className="input input-bordered" value={form.ppm ?? ''} onChange={(e) => setForm({ ...form, ppm: e.target.value === '' ? undefined : Number(e.target.value) })} />
        </label>
        <label className="form-control">
          <span className="label-text">NEXTPPM</span>
          <input type="date" className="input input-bordered" value={form.nextPpm ? new Date(form.nextPpm).toISOString().substring(0,10) : ''} onChange={(e) => setForm({ ...form, nextPpm: new Date(e.target.value) })} />
        </label>
      </div>
      <label className="form-control">
        <span className="label-text">Attachments</span>
        <input type="file" multiple className="file-input file-input-bordered" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
      </label>
      <button className="btn btn-primary" disabled={saving} type="submit">{saving ? 'Saving...' : 'Save'}</button>
    </form>
  )
}
