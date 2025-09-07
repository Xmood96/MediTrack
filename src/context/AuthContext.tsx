import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User as FBUser } from 'firebase/auth'
import { auth, db } from '../api/firebase'
import { doc, getDoc } from 'firebase/firestore'
import type { Role } from '../Types'

export interface AuthState {
  user: FBUser | null
  role: Role | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOutApp: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FBUser | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        try {
          const snap = await getDoc(doc(db, 'users', u.uid))
          const r = (snap.exists() ? (snap.data() as any).role : null) as Role | null
          setRole(r ?? 'deptUser')
        } catch {
          setRole('deptUser')
        }
      } else {
        setRole(null)
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const value = useMemo<AuthState>(() => ({
    user,
    role,
    loading,
    async signIn(email: string, password: string) {
      await signInWithEmailAndPassword(auth, email, password)
    },
    async signOutApp() {
      await signOut(auth)
    },
  }), [user, role, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider')
  return ctx
}
