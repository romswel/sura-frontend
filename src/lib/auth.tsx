import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { get, post, setSignedOutHandler } from './api'
import type { Role, User } from './types'
import { clearAllDrafts } from './hooks'

interface AuthState {
  user: User | null
  ready: boolean
  refresh: () => Promise<void>
  setUser: (u: User | null) => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await get<{ user: User | null }>('/auth/me')
      setUser(res.user)
    } catch {
      setUser(null)
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void refresh()
    setSignedOutHandler(() => setUser(null))
  }, [refresh])

  const signOut = useCallback(async () => {
    try {
      await post('/auth/logout')
    } finally {
      clearAllDrafts()
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, ready, refresh, setUser, signOut }),
    [user, ready, refresh, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth needs AuthProvider')
  return ctx
}

const RANK: Record<Role, number> = { client: 0, employee: 1, admin: 2, superadmin: 3 }
export const atLeast = (user: { role: Role } | null | undefined, role: Role) =>
  Boolean(user && RANK[user.role] >= RANK[role])
export const isStaff = (user: { role: Role } | null | undefined) => atLeast(user, 'employee')
