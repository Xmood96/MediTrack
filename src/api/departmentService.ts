import { db } from './firebase'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, onSnapshot, where, limit } from 'firebase/firestore'
import type { Department } from '../Types'

const col = collection(db, 'departments')

import { withRetry } from './retry'

export async function listDepartments(): Promise<Department[]> {
  try {
    const snap = await withRetry(() => getDocs(query(col, orderBy('name'))))
    return snap.docs.map((d) => ({ ...(d.data() as any), id: d.id }))
  } catch (err) {
    console.error('Failed to fetch departments from Firestore. Check Firebase config and network.', err)
    return []
  }
}

export async function createDepartment(input: Omit<Department, 'id'>) {
  const refDoc = await addDoc(col, input)
  return refDoc.id
}

export async function updateDepartment(id: string, patch: Partial<Department>) {
  await updateDoc(doc(col, id), patch)
}

export async function removeDepartment(id: string) {
  await deleteDoc(doc(col, id))
}

export function watchDepartments(cb: (rows: Department[]) => void) {
  try {
    const q = query(col, orderBy('name'))
    const unsub = onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as any), id: d.id } as Department))), (err) => {
      console.error('Realtime departments subscription failed. Check Firebase config and network.', err)
      cb([])
    })
    return unsub
  } catch (err) {
    console.error('Failed to start realtime departments listener', err)
    return () => {}
  }
}

export async function getOrCreateAdministrationDepartmentId(): Promise<string> {
  try {
    const existing = await getDocs(query(col, where('name', '==', 'Administration'), limit(1)))
    if (!existing.empty) {
      const d = existing.docs[0]
      // Ensure it's marked hidden and active
      await updateDoc(doc(col, d.id), { hidden: true, active: true })
      return d.id
    }
    const ref = await addDoc(col, { name: 'Administration', code: 'ADMIN', active: true, hidden: true } as Omit<Department, 'id'>)
    return ref.id
  } catch (err) {
    console.error('Failed to get or create Administration department', err)
    throw err
  }
}
