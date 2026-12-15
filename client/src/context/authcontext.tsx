import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../lib/api'
import { STAFF_ROLES, type NotificationRecord, type User } from '../lib/types'
import { SkeletonLoader } from '../components/ui'
import { AuthContext, useAuth } from './auth-store'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(() => !localStorage.getItem('resolveit_token'))
  const [unreadCount, setUnreadCount] = useState(0)

  const refreshUnread = () => {
    if (!localStorage.getItem('resolveit_token')) {
      setUnreadCount(0)
      return
    }
    api
      .get<NotificationRecord[]>('/notifications')
      .then((r) => {
        if (Array.isArray(r.data)) {
          setUnreadCount(r.data.filter((n) => !n.isRead).length)
        }
      })
      .catch(() => {})
  }

  useEffect(() => {
    const token = localStorage.getItem('resolveit_token')
    if (!token) return
    api
      .get<User>('/auth/me')
      .then((r) => {
        setUser(r.data)
        if (localStorage.getItem('resolveit_token')) {
          api
            .get<NotificationRecord[]>('/notifications')
            .then((nr) => {
              if (Array.isArray(nr.data)) {
                setUnreadCount(nr.data.filter((n) => !n.isRead).length)
              }
            })
            .catch(() => {})
        }
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  }, [])

  const logout = () => {
    localStorage.removeItem('resolveit_token')
    localStorage.removeItem('resolveit_draft')
    setUser(null)
    setUnreadCount(0)
  }

  return (
    <AuthContext.Provider value={{ user, setUser, ready, unreadCount, refreshUnread, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function ProtectedRoute({
  children,
  roles,
  admin = false,
  allowStaff = false,
}: {
  children: ReactNode
  roles?: string[]
  admin?: boolean
  allowStaff?: boolean
}) {
  const { user, ready } = useAuth()
  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <SkeletonLoader rows={3} />
      </div>
    )
  }
  const staff = STAFF_ROLES.includes(user?.role || '')
  if (!user) return <Navigate to={admin || roles ? '/admin/login' : '/citizen/login'} replace />
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={staff ? '/dashboard' : '/home'} replace />
  }
  if (admin && !staff) return <Navigate to="/home" replace />
  if (!admin && !allowStaff && !roles && staff) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}
