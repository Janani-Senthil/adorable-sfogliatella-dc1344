import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertOctagon,
  BarChart3,
  Bell,
  Building2,
  CircleUserRound,
  ClipboardCheck,
  FileSpreadsheet,
  FolderTree,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Plus,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { isRouteActive } from '../../lib/api'
import type { User } from '../../lib/types'
import { cx } from '../cx'
import { BrandLogo, LanguageSwitcher, NotificationBell, ThemeToggle } from './primitives'

export function MobileMenuOverlay({
  open,
  onClose,
  user,
}: {
  open: boolean
  onClose: () => void
  user: User | null
}) {
  const { t } = useTranslation()
  const nav = useNavigate()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const go = (to: string) => {
    onClose()
    nav(to)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-[1700] flex flex-col justify-between bg-[var(--bg-base)]/95 p-6 backdrop-blur-2xl"
    >
      <div className="flex items-center justify-between">
        <Link to="/" onClick={onClose}>
          <BrandLogo />
        </Link>
        <button
          type="button"
          aria-label={t('close')}
          onClick={onClose}
          className="berry-glass-strong grid h-12 w-12 place-items-center rounded-full text-[var(--text-primary)]"
        >
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Mobile menu" className="my-auto flex flex-col items-center gap-4 text-center">
        <button
          type="button"
          onClick={() => go('/')}
          className="min-h-[48px] font-serif text-3xl font-normal text-[var(--text-primary)]"
        >
          {t('home')}
        </button>
        <button
          type="button"
          onClick={() => go('/track')}
          className="min-h-[48px] font-serif text-3xl font-normal text-[var(--text-primary)]"
        >
          {t('track')}
        </button>
        <button
          type="button"
          onClick={() => go(user ? (user.role === 'COMPLAINANT' ? '/home' : '/dashboard') : '/citizen/login')}
          className="min-h-[48px] font-serif text-3xl font-normal text-[var(--text-primary)]"
        >
          {user ? t('dashboard') : t('login')}
        </button>
        {!user && (
          <button
            type="button"
            onClick={() => go('/admin/login')}
            className="min-h-[48px] text-base font-semibold text-[var(--text-secondary)]"
          >
            {t('switchToAdmin')}
          </button>
        )}
        <div className="flex items-center gap-2 pt-2">
          <ThemeToggle />
          <LanguageSwitcher compact />
        </div>
      </nav>

      <div className="pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={() => go('/complaints/new')}
          className="min-h-[56px] w-full rounded-full bg-[var(--btn-primary)] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[var(--btn-primary-text)] shadow-lg"
        >
          {t('reportProblemCta')}
        </button>
      </div>
    </div>
  )
}

export function PillNavbar({ user }: { user: User | null }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const loginTarget = user
    ? user.role === 'COMPLAINANT'
      ? '/home'
      : '/dashboard'
    : '/citizen/login'

  return (
    <>
      <header className="sticky top-0 z-[1100] px-4 pt-4 md:px-8 md:pt-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Link to="/" aria-label={t('brand')} className="rounded-full px-1 py-1">
            <BrandLogo />
          </Link>

          {/* Desktop floating pill navbar */}
          <nav
            aria-label="Primary"
            className="berry-glass-strong hidden items-center gap-1 rounded-full p-1.5 md:flex"
          >
            <Link
              to="/"
              className="rounded-full px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
            >
              {t('home')}
            </Link>
            <Link
              to="/track"
              className="rounded-full px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
            >
              {t('track')}
            </Link>
            <LanguageSwitcher compact className="mx-1" />
            <ThemeToggle className="mx-0.5 h-10 w-10" />
            <Link
              to={loginTarget}
              className="rounded-full px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
            >
              {user ? t('dashboard') : t('login')}
            </Link>
            <button
              type="button"
              onClick={() => nav('/complaints/new')}
              className="ml-1 rounded-full bg-[var(--btn-primary)] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.11em] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.98]"
            >
              {t('reportProblemCta')}
            </button>
          </nav>

          {/* Mobile collapsed pill menu trigger */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <LanguageSwitcher compact />
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              className="berry-glass-strong inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
            >
              <Menu size={18} />
              <span>{t('menu')}</span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} user={user} />
    </>
  )
}

export function MobileTopBar({ unreadCount = 0 }: { unreadCount?: number }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-[1100] px-4 pt-3 md:hidden">
      <div className="berry-glass-strong flex h-14 items-center justify-between rounded-full px-4">
        <Link to="/" aria-label={`${t('brand')} ${t('home')}`}>
          <BrandLogo compact />
        </Link>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <LanguageSwitcher compact />
          <NotificationBell unreadCount={unreadCount} onClick={() => nav('/notifications')} />
        </div>
      </div>
    </header>
  )
}

function TabLink({
  to,
  label,
  icon: Icon,
  pathname,
}: {
  to: string
  label: string
  icon: typeof Home
  pathname: string
}) {
  const active = isRouteActive(pathname, to)
  return (
    <Link
      to={to}
      className={cx(
        'flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] font-semibold',
        active
          ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] shadow-xs'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
      )}
    >
      <Icon size={19} />
      <span className="max-w-[68px] truncate">{label}</span>
    </Link>
  )
}

export function BottomTabBar({ user }: { user: User | null }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const role = user?.role || 'COMPLAINANT'

  if (role === 'OFFICER') {
    return (
      <nav
        aria-label="Primary"
        className="berry-glass-strong fixed bottom-3 left-3 right-3 z-[1200] flex items-center gap-1 rounded-full p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
      >
        <TabLink to="/dashboard" label={t('assigned')} icon={ClipboardCheck} pathname={pathname} />
        <TabLink to="/complaints" label={t('updates')} icon={Megaphone} pathname={pathname} />
        <TabLink to="/profile" label={t('profile')} icon={CircleUserRound} pathname={pathname} />
      </nav>
    )
  }

  if (role === 'HIGHER_AUTHORITY') {
    return (
      <nav
        aria-label="Primary"
        className="berry-glass-strong fixed bottom-3 left-3 right-3 z-[1200] flex items-center gap-1 rounded-full p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
      >
        <TabLink to="/dashboard" label={t('dashboard')} icon={LayoutDashboard} pathname={pathname} />
        <TabLink to="/escalations" label={t('escalations')} icon={AlertOctagon} pathname={pathname} />
        <TabLink to="/complaints" label={t('complaintList')} icon={ClipboardCheck} pathname={pathname} />
        <TabLink to="/profile" label={t('profile')} icon={CircleUserRound} pathname={pathname} />
      </nav>
    )
  }

  if (role === 'ADMIN') {
    return (
      <nav
        aria-label="Primary"
        className="berry-glass-strong fixed bottom-3 left-3 right-3 z-[1200] flex items-center gap-1 rounded-full p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
      >
        <TabLink to="/dashboard" label={t('dashboard')} icon={LayoutDashboard} pathname={pathname} />
        <TabLink to="/complaints" label={t('complaintList')} icon={ClipboardCheck} pathname={pathname} />
        <TabLink to="/map" label={t('hotspotMap')} icon={MapPin} pathname={pathname} />
        <TabLink to="/profile" label={t('profile')} icon={CircleUserRound} pathname={pathname} />
      </nav>
    )
  }

  return (
    <nav
      aria-label="Primary"
      className="berry-glass-strong fixed bottom-3 left-3 right-3 z-[1200] flex items-center gap-1 rounded-full p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <TabLink to="/home" label={t('home')} icon={Home} pathname={pathname} />
      <TabLink to="/complaints" label={t('complaints')} icon={ClipboardCheck} pathname={pathname} />
      <Link
        aria-label={t('newComplaint')}
        to="/complaints/new"
        className="-my-2 mx-0.5 grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-[var(--shadow-pill-active)] active:scale-95"
      >
        <Plus size={24} />
      </Link>
      <TabLink to="/notifications" label={t('notifications')} icon={Bell} pathname={pathname} />
      <TabLink to="/profile" label={t('profile')} icon={CircleUserRound} pathname={pathname} />
    </nav>
  )
}

export function Sidebar({
  user,
  onLogout,
  unreadCount = 0,
}: {
  user: User | null
  onLogout: () => void
  unreadCount?: number
}) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const role = user?.role || 'COMPLAINANT'

  const primaryItems: [string, string, typeof Home][] =
    role === 'OFFICER'
      ? [
          ['/dashboard', t('assigned'), ClipboardCheck],
          ['/complaints', t('updates'), Megaphone],
          ['/notifications', t('notifications'), Bell],
          ['/profile', t('profile'), CircleUserRound],
        ]
      : role === 'HIGHER_AUTHORITY'
        ? [
            ['/dashboard', t('dashboard'), LayoutDashboard],
            ['/escalations', t('escalations'), ShieldAlert],
            ['/complaints', t('complaintList'), ClipboardCheck],
            ['/map', t('hotspotMap'), MapPin],
            ['/reports', t('reports'), FileSpreadsheet],
            ['/profile', t('profile'), CircleUserRound],
          ]
        : role === 'ADMIN'
          ? [
              ['/dashboard', t('dashboard'), LayoutDashboard],
              ['/complaints', t('complaintList'), ClipboardCheck],
              ['/escalations', t('escalations'), ShieldAlert],
              ['/map', t('hotspotMap'), MapPin],
              ['/admin/users', t('manageUsers'), Users],
              ['/admin/departments', t('manageDepartments'), Building2],
              ['/admin/categories', t('manageCategories'), FolderTree],
              ['/reports', t('reports'), BarChart3],
              ['/profile', t('profile'), CircleUserRound],
            ]
          : [
              ['/home', t('home'), Home],
              ['/complaints', t('complaints'), ClipboardCheck],
              ['/complaints/new', t('newComplaint'), Plus],
              ['/track', t('track'), Search],
              ['/notifications', t('notifications'), Bell],
              ['/profile', t('profile'), CircleUserRound],
            ]

  const handleLogout = () => {
    onLogout()
    toast.success(t('loggedOut'))
    nav('/')
  }

  return (
    <aside className="berry-glass-strong fixed bottom-4 left-4 top-4 z-[1200] hidden w-64 flex-col rounded-3xl p-5 md:flex">
      <div className="flex items-center justify-between gap-2">
        <Link to="/">
          <BrandLogo />
        </Link>
        {unreadCount > 0 && (
          <Link
            to="/notifications"
            aria-label={t('notifications')}
            className="flex h-7 min-w-7 items-center justify-center rounded-full bg-[#8E352B] px-2 text-xs font-bold text-white"
          >
            {unreadCount}
          </Link>
        )}
      </div>

      <nav aria-label="Sidebar" className="mt-7 flex-1 space-y-1 overflow-y-auto pr-1">
        {primaryItems.map(([to, label, Icon]) => {
          const active = isRouteActive(pathname, to)
          return (
            <Link
              key={to}
              to={to}
              className={cx(
                'flex min-h-[46px] items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold',
                active
                  ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]',
              )}
            >
              <Icon size={18} />
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="mt-4 space-y-2.5 border-t border-[var(--divider-subtle)] pt-4">
        <LanguageSwitcher />
        <ThemeToggle showLabel />
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold text-[#8E352B] hover:bg-[var(--surface-hover)] dark:text-[#EB877B]"
          >
            <LogOut size={18} />
            <span>{t('logout')}</span>
          </button>
        )}
      </div>
    </aside>
  )
}
