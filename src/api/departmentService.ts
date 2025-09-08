import { db } from './firebase'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, onSnapshot } from 'firebase/firestore'
import type { Department } from '../Types'

const col = collection(db, 'departments')

export async function listDepartments(): Promise<Department[]> {
  try {
    const snap = await getDocs(query(col, orderBy('name')))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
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
  const q = query(col, orderBy('name'))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Department))))
}
