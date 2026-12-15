import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/auth-store'
import { CitizenVerificationPopup } from './CitizenVerificationPopup'
import {
  BerryToaster,
  BottomTabBar,
  CalmBackground,
  MobileTopBar,
  PillNavbar,
  Sidebar,
} from './ui'

const PUBLIC_PATHS = ['/', '/landing', '/login', '/citizen/login', '/admin/login', '/register']

export function OfflineBanner() {
  const { t } = useTranslation()
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (!offline) return null
  return (
    <div
      role="alert"
      className="berry-glass-strong fixed bottom-24 left-4 right-4 z-[2000] mx-auto flex max-w-md items-center justify-center gap-2 rounded-full px-4 py-2.5 text-center text-xs font-semibold text-[#8E352B] dark:text-[#F2C3BC] md:bottom-6"
    >
      <WifiOff size={15} />
      <span>{t('offlineNotice')}</span>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { user, unreadCount, logout } = useAuth()

  const isPublicShell =
    PUBLIC_PATHS.includes(pathname) ||
    pathname === '/track' ||
    pathname.startsWith('/track/')

  if (isPublicShell) {
    return (
      <div className="relative min-h-screen">
        <CalmBackground intensity="strong" />
        <PillNavbar user={user} />
        <main className="page-enter">{children}</main>
        <BerryToaster />
        <OfflineBanner />
      </div>
    )
  }

  return (
    <div className="relative min-h-screen">
      <CalmBackground intensity="subtle" />
      <Sidebar user={user} onLogout={logout} unreadCount={unreadCount} />
      <MobileTopBar unreadCount={unreadCount} />
      <main className="safe-bottom page-enter mx-auto max-w-6xl px-4 pt-5 md:ml-72 md:px-8 md:pb-12 md:pt-8">
        {children}
      </main>
      <BottomTabBar user={user} />
      <CitizenVerificationPopup />
      <BerryToaster />
      <OfflineBanner />
    </div>
  )
}
