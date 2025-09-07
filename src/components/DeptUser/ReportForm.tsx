import { useState } from 'react'
import { createReport } from '../../api/reportService'

export default function ReportForm({ departmentId, deviceId, raisedBy, onSubmitted }: { departmentId: string; deviceId?: string; raisedBy: string; onSubmitted: () => void }) {
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await createReport({ departmentId, deviceId: deviceId || 'unknown', raisedBy, subject, description, priority })
      onSubmitted()
      setSubject(''); setDescription(''); setPriority('medium')
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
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
