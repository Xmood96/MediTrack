import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User as FBUser } from 'firebase/auth'
import { auth, db } from '../api/firebase'
import { doc, getDoc, setDoc, collection, getDocs, query, where, limit } from 'firebase/firestore'
import { withRetry } from '../api/retry'
import type { Role } from '../Types'

export interface UserProfile {
  role: Role | null
  departmentId: string | null
  active: boolean
}

export interface AuthState {
  user: FBUser | null
  profile: UserProfile
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOutApp: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FBUser | null>(null)
  const [profile, setProfile] = useState<UserProfile>({ role: null, departmentId: null, active: true })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        try {
          const ref = doc(db, 'users', u.uid)
          const snap = await withRetry(() => getDoc(ref))
          if (!snap.exists()) {
            await withRetry(() => setDoc(ref, { email: u.email, role: 'deptUser', departmentId: null, active: true }))
          }
          const admins = await withRetry(() => getDocs(query(collection(db, 'users'), where('role', '==', 'admin'), limit(1))))
          if (admins.empty) {
            await withRetry(() => setDoc(ref, { role: 'admin' }, { merge: true }))
          }
          const latest = await withRetry(() => getDoc(ref))
          const data = latest.exists() ? (latest.data() as any) : { email: u.email, role: 'deptUser', departmentId: null, active: true }
          const role: Role | null = data.role ?? 'deptUser'
          const departmentId: string | null = data.departmentId ?? null
          const active: boolean = data.active !== false
          setProfile({ role, departmentId, active })
        } catch (e) {
          console.error('Auth profile load failed, falling back to minimal profile', e)
          setProfile({ role: 'deptUser', departmentId: null, active: true })
        }
      } else {
        setProfile({ role: null, departmentId: null, active: true })
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const value = useMemo<AuthState>(() => ({
    user,
    profile,
    loading,
    async signIn(email: string, password: string) {
      await signInWithEmailAndPassword(auth, email, password)
    },
    async signOutApp() {
      await signOut(auth)
    },
  }), [user, profile, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider')
  return ctx
}
