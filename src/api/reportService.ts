import { db } from './firebase'
import { collection, addDoc, getDocs, getDoc, doc, updateDoc, deleteDoc, query, where, orderBy, Timestamp, onSnapshot } from 'firebase/firestore'

export interface ReportInput {
  deviceId: string
  departmentId: string
  raisedBy: string
  priority: 'low' | 'medium' | 'high'
  subject: string
  description?: string
}

const col = collection(db, 'reports')

export async function listReports(departmentId?: string) {
  try {
    const q = departmentId
      ? query(col, where('departmentId', '==', departmentId), orderBy('createdAt', 'desc'))
      : query(col, orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
  } catch (err) {
    console.error('Failed to fetch reports from Firestore. Check Firebase config and network.', err)
    return []
  }
}

export async function getReport(id: string) {
  const snap = await getDoc(doc(col, id))
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as any) }
}

export async function createReport(input: ReportInput) {
  const now = Timestamp.now().toDate()
  const refDoc = await addDoc(col, {
    ...input,
    status: 'open',
    timeline: [{ by: input.raisedBy, at: now, note: 'Report created', statusChange: 'open' }],
    createdAt: now,
    updatedAt: now,
  })
  return refDoc.id
}

export async function updateReport(id: string, patch: any) {
  await updateDoc(doc(col, id), { ...patch, updatedAt: Timestamp.now().toDate() })
}

export async function removeReport(id: string) {
  await deleteDoc(doc(col, id))
}

export function watchReports(departmentId: string | undefined, cb: (rows: any[]) => void) {
  try {
    const q = departmentId
      ? query(col, where('departmentId', '==', departmentId), orderBy('createdAt', 'desc'))
      : query(col, orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))), (err) => {
      console.error('Realtime reports subscription failed. Check Firebase config and network.', err)
      try {
        const m = String(err?.message || err)
        const urlMatch = m.match(/https?:\/\/[^\s)]+/)
        if (urlMatch) {
          console.error('Firestore index required. Create it here:', urlMatch[0])
        } else if (m.toLowerCase().includes('index')) {
          console.error('Firestore composite index required for this query. Visit the Firebase console to create the index.')
        }
      } catch (e) {
        // ignore
      }
      cb([])
    })
    return unsub
  } catch (err) {
    console.error('Failed to start realtime reports listener', err)
    return () => {}
  }
}
