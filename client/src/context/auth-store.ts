import { createContext, useContext } from 'react'
import type { User } from '../lib/types'

export interface AuthContextValue {
  user: User | null
  setUser: (u: User | null) => void
  ready: boolean
  unreadCount: number
  refreshUnread: () => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  setUser() {},
  ready: true,
  unreadCount: 0,
  refreshUnread() {},
  logout() {},
})

export function useAuth() {
  return useContext(AuthContext)
}
