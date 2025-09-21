import { db } from './firebase'
import { collection, addDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, query, where, orderBy, Timestamp, onSnapshot } from 'firebase/firestore'
import { withRetry } from './retry'

export interface ReportInput {
  deviceId: string
  departmentId: string
  raisedBy: string
  priority: 'low' | 'medium' | 'high'
  subject: string
  description?: string
  assignedTo?: string
  spareParts?: { id: string; name: string; qty: number }[]
}

const col = collection(db, 'reports')

function normalizeReportData(data: any) {
  const out = { ...(data || {}) }
  const fixDate = (v: any) => {
    if (v instanceof Date) return v
    if (v && typeof v.toDate === 'function') {
      try { return v.toDate() } catch { return undefined }
    }
    if (typeof v === 'number') {
      const d = new Date(v)
      return Number.isNaN(d.getTime()) ? undefined : d
    }
    if (typeof v === 'string') {
      const d = new Date(v)
      return Number.isNaN(d.getTime()) ? undefined : d
    }
    return undefined
  }
  out.createdAt = fixDate(out.createdAt)
  out.updatedAt = fixDate(out.updatedAt)
  if (Array.isArray(out.timeline)) {
    out.timeline = out.timeline.map((t: any) => ({ ...t, at: fixDate(t?.at) }))
  }
  return out
}

export async function listReports(departmentId?: string) {
  try {
    const q = departmentId
      ? query(col, where('departmentId', '==', departmentId), orderBy('createdAt', 'desc'))
      : query(col, orderBy('createdAt', 'desc'))
    const snap = await withRetry(() => getDocs(q))
    return snap.docs.map((d) => ({ id: d.id, ...(normalizeReportData(d.data() as any)) }))
  } catch (err) {
    console.error('Failed to fetch reports from Firestore. Check Firebase config and network.', err)
    return []
  }
}

export async function getReport(id: string) {
  try {
    const snap = await withRetry(() => getDoc(doc(col, id)))
    if (!snap.exists()) return null
    return { id: snap.id, ...(normalizeReportData(snap.data() as any)) }
  } catch (err) {
    console.error('Failed to get report', err)
    return null
  }
}

export async function createReport(input: ReportInput) {
  const now = Timestamp.now().toDate()
  const docData: any = {
    deviceId: input.deviceId,
    departmentId: input.departmentId,
    raisedBy: input.raisedBy,
    priority: input.priority,
    subject: input.subject,
    description: input.description || '',
    status: 'open',
    timeline: [{ by: input.raisedBy, at: now, note: 'Report created', statusChange: 'open' }],
    createdAt: now,
    updatedAt: now,
  }
  if (input.assignedTo) docData.assignedTo = input.assignedTo
  if (input.spareParts) docData.spareParts = input.spareParts
  const refDoc = await withRetry(() => addDoc(col, docData))

  // If deviceId provided and looks like an existing device id, mark device out_of_service
  try {
    if (input.deviceId && typeof input.deviceId === 'string' && input.deviceId !== 'unknown') {
      await withRetry(() => updateDoc(doc(db, 'devices', input.deviceId), { status: 'out_of_service', updatedAt: Timestamp.now().toDate() }))
    }
  } catch (err) {
    // non-fatal: device may not exist or update failed
    console.warn('Failed to mark device out_of_service for report creation', err)
  }

  return refDoc.id
}

export async function updateReport(id: string, patch: any) {
  await withRetry(() => updateDoc(doc(col, id), { ...patch, updatedAt: Timestamp.now().toDate() }))

  // If the report status is changed to resolved or closed, set the related device back to active
  try {
    const newStatus = patch.status
    if (newStatus === 'resolved' || newStatus === 'closed') {
      const snap = await withRetry(() => getDoc(doc(col, id)))
      if (snap.exists()) {
        const data = snap.data() as any
        const deviceId = data.deviceId
        if (deviceId && typeof deviceId === 'string' && deviceId !== 'unknown') {
          await withRetry(() => updateDoc(doc(db, 'devices', deviceId), { status: 'active', updatedAt: Timestamp.now().toDate() }))
        }
      }
    }
  } catch (err) {
    console.warn('Failed to set device active after report update', err)
  }
}

export async function removeReport(id: string) {
  await withRetry(() => deleteDoc(doc(col, id)))
}

export function watchReports(departmentId: string | undefined, cb: (rows: any[]) => void) {
  try {
    const q = departmentId
      ? query(col, where('departmentId', '==', departmentId), orderBy('createdAt', 'desc'))
      : query(col, orderBy('createdAt', 'desc'))
    let cleanup = () => {}
    const unsub = onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(normalizeReportData(d.data() as any)) }))), (err) => {
      console.error('Realtime reports subscription failed. Falling back to polling. Check Firebase config and network.', err)
      try {
        const m = String(err?.message || err)
        const urlMatch = m.match(/https?:\/\/[^\s)]+/)
        if (urlMatch) {
          console.error('Firestore index required. Create it here:', urlMatch[0])
        }
      } catch (e) { /* ignore */ }
      // start polling fallback
      let mounted = true
      const poll = async () => {
        try {
          const rows = await listReports(departmentId)
          if (mounted) cb(rows)
        } catch (e) {
          // ignore
        }
      }
      poll()
      const id = window.setInterval(poll, 5000)
      cleanup = () => { try { unsub() } catch {} ; mounted = false; clearInterval(id) }
    })
    cleanup = () => { try { unsub() } catch {} }
    return () => cleanup()
  } catch (err) {
    console.error('Failed to start realtime reports listener', err)
    // fallback to polling only
    let mounted = true
    const poll = async () => {
      try {
        const rows = await listReports(departmentId)
        if (mounted) cb(rows)
      } catch (e) {}
    }
    poll()
    const id = window.setInterval(poll, 5000)
    return () => { mounted = false; clearInterval(id) }
  }
}
