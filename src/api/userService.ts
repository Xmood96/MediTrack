import { collection, getDocs, query, orderBy, doc, updateDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore'
import type { Role } from '../Types'
import { auth, db } from './firebase'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { getOrCreateAdministrationDepartmentId } from './departmentService'

const col = collection(db, 'users')

import { withRetry } from './retry'

export async function listUsers() {
  try {
    const snap = await withRetry(() => getDocs(query(col, orderBy('email'))))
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

export async function setUserActive(id: string, active: boolean) {
  await updateDoc(doc(col, id), { active })
}

export async function updateUser(id: string, patch: Partial<{ email: string; role: Role; departmentId: string; active: boolean }>) {
  await updateDoc(doc(col, id), patch as any)
}

export async function removeUser(id: string) {
  // Soft delete by deactivating the user
  await updateDoc(doc(col, id), { active: false, deleted: true })
}

export async function createUserRecord(id: string, email: string, role: Role, departmentId?: string, password?: string) {
  let deptId: string | null = departmentId || null
  if (role === 'mgmt' || role === 'tech') {
    deptId = await getOrCreateAdministrationDepartmentId()
  }

  // If a password is provided, create a Firebase Auth user. Note: createUserWithEmailAndPassword
  // will sign in as the newly created user in the client SDK. This matches the current behavior
  // where automatic sign-in is acceptable.
  if (password) {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    const uid = cred.user.uid
    await setDoc(doc(col, uid), { email, role, departmentId: deptId, active: true, createdAt: serverTimestamp() })
    return uid
  }

  // Fallback: create the Firestore record with provided id (could be email or admin-chosen id)
  await setDoc(doc(col, id), { email, role, departmentId: deptId, active: true, createdAt: serverTimestamp() })
  return id
}

export function watchUsers(cb: (rows: any[]) => void) {
  try {
    const q = query(col, orderBy('email'))
    const unsub = onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))), (err) => {
      console.error('Realtime users subscription failed. Check Firebase config and network.', err)
      cb([])
    })
    return unsub
  } catch (err) {
    console.error('Failed to start realtime users listener', err)
    return () => {}
  }
}
