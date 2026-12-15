import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  Globe,
  Moon,
  Plus,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Toaster } from 'react-hot-toast'
import { useTheme } from '../../context/theme-store'
import { cx } from '../cx'

export function BrandLogo({ showWordmark = true, compact = false }: { showWordmark?: boolean; compact?: boolean }) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* Minimal pixel-inspired 3x3 mosaic mark */}
      <span
        aria-hidden="true"
        className={cx(
          'grid grid-cols-3 gap-[2px] rounded-xl bg-[var(--btn-primary)] p-1.5 shadow-sm',
          compact ? 'h-8 w-8' : 'h-9 w-9',
        )}
      >
        <span className="rounded-[2px] bg-[var(--bg-mist)]" />
        <span className="rounded-[2px] bg-[var(--bg-deep)]" />
        <span className="rounded-[2px] bg-[var(--bg-mist)]" />
        <span className="rounded-[2px] bg-[var(--bg-deep)]" />
        <span className="rounded-[2px] bg-[var(--accent)]" />
        <span className="rounded-[2px] bg-[var(--bg-deep)]" />
        <span className="rounded-[2px] bg-[var(--bg-mist)]" />
        <span className="rounded-[2px] bg-[var(--bg-deep)]" />
        <span className="rounded-[2px] bg-transparent" />
      </span>
      {showWordmark && (
        <span className="font-serif text-xl font-medium tracking-tight text-[var(--text-primary)]">
          {t('brand')}
        </span>
      )}
    </span>
  )
}

export function GlassCard({
  children,
  className = '',
  strong = false,
}: {
  children: ReactNode
  className?: string
  strong?: boolean
}) {
  return (
    <div
      className={cx(
        'rounded-3xl transition-shadow duration-200',
        strong ? 'berry-glass-strong' : 'berry-glass',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function PrimaryButton({
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      type={type}
      {...props}
      className={cx(
        'inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--btn-primary)] px-6 py-3 text-base font-semibold text-[var(--btn-primary-text)] shadow-[var(--shadow-pill-active)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[54px]',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      type={type}
      {...props}
      className={cx(
        'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] px-5 py-2.5 text-base font-semibold text-[var(--text-primary)] backdrop-blur-md hover:bg-[var(--surface-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[52px]',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function FloatingActionButton({
  label,
  onClick,
  icon,
  className = '',
}: {
  label: string
  onClick: () => void
  icon?: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cx(
        'fixed bottom-24 right-5 z-[1150] inline-flex min-h-[56px] min-w-[56px] items-center justify-center gap-2 rounded-full bg-[var(--btn-primary)] px-5 font-semibold text-[var(--btn-primary-text)] shadow-[var(--shadow-pill-active)] hover:bg-[var(--btn-primary-hover)] active:scale-95 md:bottom-8 md:right-8',
        className,
      )}
    >
      {icon || <Plus size={22} />}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

export function ThemeToggle({
  showLabel = false,
  className = '',
}: {
  showLabel?: boolean
  className?: string
}) {
  const { resolved, toggle } = useTheme()
  const { t } = useTranslation()
  const isDark = resolved === 'dark'
  const label = isDark ? t('lightMode') : t('darkMode')

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex items-center justify-center gap-2.5 rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)] backdrop-blur-md hover:bg-[var(--surface-hover)] active:scale-[0.97]',
        showLabel ? 'min-h-[44px] w-full justify-start px-3.5 text-sm font-semibold' : 'h-11 w-11',
        className,
      )}
    >
      {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      {showLabel ? <span>{label}</span> : <span className="sr-only">{label}</span>}
    </button>
  )
}

export function StatusChip({ status }: { status: string }) {
  const { t } = useTranslation()
  const key = status.toUpperCase().replace(/ /g, '_')
  const styles: Record<string, string> = {
    REGISTERED:
      'bg-[#E6E6E0]/90 text-[#3B3C36] border-[#C6C6BE] dark:bg-[#2E322D]/90 dark:text-[#D5D8D2] dark:border-[#4A5048]',
    ASSIGNED:
      'bg-[#DCE6EE]/90 text-[#264156] border-[#B4C8D8] dark:bg-[#223544]/90 dark:text-[#BDD6EA] dark:border-[#39556C]',
    IN_PROGRESS:
      'bg-[#EFE3CA]/90 text-[#5C4415] border-[#D8C39A] dark:bg-[#433519]/90 dark:text-[#F0D9A8] dark:border-[#6A5428]',
    RESOLVED:
      'bg-[#D7E5DB]/90 text-[#234731] border-[#B0CAB7] dark:bg-[#1E3B29]/90 dark:text-[#B9DEC5] dark:border-[#376347]',
    CLOSED:
      'bg-[#DCE1E4]/90 text-[#364046] border-[#BAC4CA] dark:bg-[#2A3136]/90 dark:text-[#CBD3D9] dark:border-[#465159]',
    ESCALATED:
      'bg-[#EEDAD6]/90 text-[#6B2D24] border-[#D7B2AB] dark:bg-[#46231F]/90 dark:text-[#F2C3BC] dark:border-[#703C35]',
    REOPENED:
      'bg-[#E5DFEC]/90 text-[#49375F] border-[#C8BCD7] dark:bg-[#342945]/90 dark:text-[#D9CCEC] dark:border-[#55446F]',
  }
  const dots: Record<string, string> = {
    REGISTERED: 'bg-[#6E7067] dark:bg-[#A6ABA2]',
    ASSIGNED: 'bg-[#456B8A] dark:bg-[#7BAAD0]',
    IN_PROGRESS: 'bg-[#9A7120] dark:bg-[#DDA948]',
    RESOLVED: 'bg-[#3E6A4E] dark:bg-[#6FB588]',
    CLOSED: 'bg-[#56636B] dark:bg-[#95A4AE]',
    ESCALATED: 'bg-[#9B4539] dark:bg-[#E07668]',
    REOPENED: 'bg-[#6F588D] dark:bg-[#AB92CC]',
  }
  const labelMap: Record<string, string> = {
    REGISTERED: t('statusRegistered'),
    ASSIGNED: t('statusAssigned'),
    IN_PROGRESS: t('statusInProgress'),
    RESOLVED: t('statusResolved'),
    CLOSED: t('statusClosed'),
    ESCALATED: t('statusEscalated'),
    REOPENED: t('statusReopened'),
  }
  return (
    <span
      className={cx(
        'inline-flex min-h-7 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight',
        styles[key] || styles.REGISTERED,
      )}
    >
      <span aria-hidden="true" className={cx('h-2 w-2 rounded-full', dots[key] || dots.REGISTERED)} />
      <span>{labelMap[key] || status.replace(/_/g, ' ')}</span>
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: string }) {
  const { t } = useTranslation()
  const p = priority.toUpperCase()
  const styles: Record<string, string> = {
    LOW: 'text-[#3B5F48] dark:text-[#86B898]',
    MEDIUM: 'text-[#73581C] dark:text-[#DFB968]',
    HIGH: 'text-[#8C4B24] dark:text-[#E79A6B]',
    URGENT: 'text-[#8E352B] dark:text-[#EB877B]',
  }
  const dots: Record<string, string> = {
    LOW: 'bg-[#5E7A68] dark:bg-[#86B898]',
    MEDIUM: 'bg-[#A6812C] dark:bg-[#DFB968]',
    HIGH: 'bg-[#B56535] dark:bg-[#E79A6B]',
    URGENT: 'bg-[#A84237] dark:bg-[#EB877B] animate-pulse',
  }
  const labelMap: Record<string, string> = {
    LOW: t('priorityLow'),
    MEDIUM: t('priorityMedium'),
    HIGH: t('priorityHigh'),
    URGENT: t('priorityUrgent'),
  }
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-xs font-semibold', styles[p] || styles.MEDIUM)}>
      <span aria-hidden="true" className={cx('h-2.5 w-2.5 rounded-full', dots[p] || dots.MEDIUM)} />
      <span>{labelMap[p] || p}</span>
    </span>
  )
}

export function AIBadge() {
  const { t } = useTranslation()
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#5E7A68]/35 bg-[#E4ECE6]/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#2E4838] dark:border-[#7FA38B]/40 dark:bg-[#1F3527]/85 dark:text-[#AED2BA]">
      <Sparkles size={11} aria-hidden="true" />
      {t('aiAssignedLabel')}
    </span>
  )
}

export function SkeletonLoader({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="berry-glass h-28 animate-pulse rounded-3xl"
        />
      ))}
    </div>
  )
}

export function EmptyState({
  title,
  message,
  icon,
  action,
}: {
  title?: string
  message?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <GlassCard className="px-6 py-12 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
        {icon || <AlertTriangle size={24} />}
      </div>
      <h3 className="mt-4 font-serif text-xl font-medium text-[var(--text-primary)]">
        {title || t('nothingHereYet')}
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--text-secondary)]">
        {message || t('tryAnotherFilter')}
      </p>
      {action && <div className="mx-auto mt-6 max-w-xs">{action}</div>}
    </GlassCard>
  )
}

export function Toast({
  title,
  message,
  onClose,
}: {
  title: string
  message: string
  onClose: () => void
}) {
  return (
    <div
      role="status"
      className="berry-glass-strong fixed left-4 right-4 top-20 z-[2000] mx-auto flex max-w-md items-start gap-3 rounded-2xl p-4 text-[var(--text-primary)]"
    >
      <CheckCircle2 className="mt-0.5 shrink-0 text-[var(--accent-text)]" size={20} />
      <div className="flex-1 text-sm">
        <b className="font-semibold">{title}</b>
        <p className="mt-0.5 text-[var(--text-secondary)]">{message}</p>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
      >
        <X size={16} />
      </button>
    </div>
  )
}

export function BerryToaster() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style: {
          background: 'var(--surface-glass-strong)',
          backdropFilter: 'blur(16px)',
          color: 'var(--text-primary)',
          border: '1px solid var(--surface-border-strong)',
          borderRadius: '999px',
          padding: '10px 18px',
          boxShadow: 'var(--shadow-pill-active)',
          fontSize: '14px',
          fontWeight: 500,
        },
      }}
    />
  )
}

export function LanguageSwitcher({
  compact = false,
  className = '',
}: {
  compact?: boolean
  className?: string
}) {
  const { t, i18n } = useTranslation()
  return (
    <label className={cx('relative inline-flex items-center', className)}>
      <span className="sr-only">{t('language')}</span>
      <Globe
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute left-3 text-[var(--text-secondary)]"
      />
      <select
        aria-label={t('language')}
        value={i18n.language}
        onChange={(e) => {
          i18n.changeLanguage(e.target.value)
          localStorage.setItem('resolveit_lang', e.target.value)
        }}
        className={cx(
          'berry-select min-h-[42px] cursor-pointer rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] pl-8 pr-8 text-sm font-semibold text-[var(--text-primary)] backdrop-blur-md hover:bg-[var(--surface-hover)]',
          compact ? 'w-auto' : 'w-full',
        )}
      >
        <option value="en">EN</option>
        <option value="ta">தமிழ் (TA)</option>
        <option value="hi">हिन्दी (HI)</option>
      </select>
      <ChevronDown
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 text-[var(--text-secondary)]"
      />
    </label>
  )
}

export function NotificationBell({
  unreadCount = 0,
  onClick,
}: {
  unreadCount?: number
  onClick: () => void
}) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      aria-label={t('notifications')}
      onClick={onClick}
      className="relative grid h-11 w-11 place-items-center rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)] backdrop-blur-md hover:bg-[var(--surface-hover)]"
    >
      <Bell size={19} />
      {unreadCount > 0 && (
        <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8E352B] px-1 text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  )
}

export function Accordion({
  items,
}: {
  items: { id: string; question: string; answer: string }[]
}) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id || null)
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id
        return (
          <GlassCard key={item.id} className="overflow-hidden">
            <h3 className="m-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`acc-panel-${item.id}`}
                id={`acc-btn-${item.id}`}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-sans text-base font-semibold text-[var(--text-primary)]"
              >
                <span>{item.question}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className={cx(
                    'shrink-0 text-[var(--text-secondary)] transition-transform duration-200',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>
            </h3>
            {isOpen && (
              <div
                id={`acc-panel-${item.id}`}
                role="region"
                aria-labelledby={`acc-btn-${item.id}`}
                className="border-t border-[var(--divider-subtle)] px-5 pb-5 pt-3 text-sm leading-6 text-[var(--text-secondary)]"
              >
                {item.answer}
              </div>
            )}
          </GlassCard>
        )
      })}
    </div>
  )
}
