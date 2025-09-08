import { db } from './firebase'
import { collection, getDocs, query, orderBy, doc, updateDoc, setDoc, onSnapshot } from 'firebase/firestore'
import type { Role } from '../Types'
import { getOrCreateAdministrationDepartmentId } from './departmentService'

const col = collection(db, 'users')

export async function listUsers() {
  try {
    const snap = await getDocs(query(col, orderBy('email')))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
  } catch (err) {
    console.error('Failed to fetch users from Firestore. Check Firebase config and network.', err)
    return []
  }
}

export async function setUserRole(id: string, role: Role) {
  if (role === 'mgmt' || role === 'tech') {
    const adminDeptId = await getOrCreateAdministrationDepartmentId()
    await updateDoc(doc(col, id), { role, departmentId: adminDeptId })
  } else {
    await updateDoc(doc(col, id), { role })
  }
}

export async function createUserRecord(id: string, email: string, role: Role, departmentId?: string, password?: string) {
  // Note: Password creation in Firebase Auth requires server-side or switching sessions. Here we only store profile data.
  let deptId: string | null = departmentId || null
  if (role === 'mgmt' || role === 'tech') {
    deptId = await getOrCreateAdministrationDepartmentId()
  }
  await setDoc(doc(col, id), { email, role, departmentId: deptId })
}

export function watchUsers(cb: (rows: any[]) => void) {
  const q = query(col, orderBy('email'))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))))
}
