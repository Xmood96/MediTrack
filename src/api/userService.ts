import { db } from './firebase'
import { collection, getDocs, query, orderBy, doc, updateDoc, setDoc } from 'firebase/firestore'
import type { Role } from '../Types'

const col = collection(db, 'users')

export async function listUsers() {
  const snap = await getDocs(query(col, orderBy('email')))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
}

export async function setUserRole(id: string, role: Role) {
  await updateDoc(doc(col, id), { role })
}

export async function createUserRecord(id: string, email: string, role: Role, departmentId?: string) {
  await setDoc(doc(col, id), { email, role, departmentId: departmentId || null })
}
