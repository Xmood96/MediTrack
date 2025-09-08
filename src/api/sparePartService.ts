import { db } from './firebase'
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from 'firebase/firestore'
import { onSnapshot } from 'firebase/firestore'

const col = collection(db, 'spare_parts')

export interface SparePartInput { name: string; quantity: number }

import { withRetry } from './retry'

export async function listSpareParts() {
  try {
    const snap = await withRetry(() => getDocs(query(col, orderBy('name'))))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
  } catch (err) {
    console.error('Failed to fetch spare parts', err)
    return []
  }
}

export function watchSpareParts(cb: (rows: any[]) => void) {
  try {
    const unsub = onSnapshot(query(col, orderBy('name')), (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))), (err) => {
      console.error('Realtime spare parts subscription failed. Check Firebase config and network.', err)
      cb([])
    })
    return unsub
  } catch (err) {
    console.error('Failed to start realtime spare parts listener', err)
    return () => {}
  }
}

export async function createSparePart(input: SparePartInput) {
  const now = Timestamp.now().toDate()
  const ref = await addDoc(col, { name: input.name, quantity: Number(input.quantity) || 0, createdAt: now, updatedAt: now })
  return ref.id
}

export async function updateSparePart(id: string, patch: Partial<SparePartInput>) {
  await updateDoc(doc(col, id), { ...patch, ...(patch.quantity !== undefined ? { quantity: Number(patch.quantity) || 0 } : {}), updatedAt: Timestamp.now().toDate() })
}

export async function removeSparePart(id: string) {
  await deleteDoc(doc(col, id))
}
