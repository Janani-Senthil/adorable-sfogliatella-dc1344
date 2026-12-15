import type { ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cx } from '../cx'
import { GlassCard } from './primitives'

export function StatCard({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string
  value: string | number
  hint?: string
  tone?: 'neutral' | 'sage' | 'amber' | 'terracotta' | 'dark'
}) {
  const toneClasses: Record<string, string> = {
    neutral: 'berry-glass text-[var(--text-primary)]',
    sage: 'border border-[#5E7A68]/30 bg-[#DCE5DD]/80 text-[#234731] dark:border-[#7FA38B]/35 dark:bg-[#1E3627]/85 dark:text-[#C5E5CF]',
    amber: 'border border-[#C9B382]/40 bg-[#EFE5CF]/80 text-[#5C4415] dark:border-[#C9B382]/35 dark:bg-[#3B3019]/85 dark:text-[#F0D9A8]',
    terracotta: 'border border-[#C99B93]/45 bg-[#EEDAD6]/80 text-[#6B2D24] dark:border-[#C99B93]/35 dark:bg-[#42221E]/85 dark:text-[#F2C3BC]',
    dark: 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-[var(--shadow-pill-active)]',
  }
  const subColor = tone === 'dark' ? 'opacity-80' : 'text-[var(--text-secondary)]'

  return (
    <div className={cx('rounded-3xl p-4 sm:p-5', toneClasses[tone])}>
      <p className={cx('text-xs font-semibold uppercase tracking-wider', subColor)}>{label}</p>
      <p className="mt-2 font-serif text-3xl font-medium sm:text-4xl">{value}</p>
      {hint && <p className={cx('mt-1 text-xs', subColor)}>{hint}</p>}
    </div>
  )
}

export function ChartCard({
  title,
  subtitle,
  children,
  className = '',
}: {
  title: string
  subtitle?: string
  children: ReactNode
  className?: string
}) {
  return (
    <GlassCard className={cx('p-5 sm:p-6', className)}>
      <div className="mb-4">
        <h3 className="font-serif text-xl font-medium text-[var(--text-primary)]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
      </div>
      <div className="relative">{children}</div>
    </GlassCard>
  )
}

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  className?: string
}

export function DataTable<T>({
  caption,
  rows,
  columns,
  rowKey,
  renderMobileCard,
  onRowClick,
}: {
  caption: string
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  renderMobileCard: (row: T) => ReactNode
  onRowClick?: (row: T) => void
}) {
  return (
    <>
      {/* Mobile card list */}
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <div key={rowKey(row)}>{renderMobileCard(row)}</div>
        ))}
      </div>

      {/* Desktop semantic glass table */}
      <GlassCard className="hidden overflow-hidden md:block">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 z-10 bg-[var(--surface-glass-strong)] backdrop-blur-md">
              <tr className="border-b border-[var(--divider-subtle)]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cx(
                      'px-5 py-4 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]',
                      col.className,
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--divider-subtle)]">
              {rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cx(
                    'transition-colors hover:bg-[var(--surface-hover)]',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cx('px-5 py-4 text-[var(--text-primary)]', col.className)}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </>
  )
}

export function FilterBar({
  chips,
  activeChip,
  onChipChange,
  onOpenFilters,
  activeFilterCount = 0,
  rightSlot,
}: {
  chips?: { key: string; label: string }[]
  activeChip?: string
  onChipChange?: (key: string) => void
  onOpenFilters?: () => void
  activeFilterCount?: number
  rightSlot?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {chips && onChipChange && (
        <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
          {chips.map((chip) => {
            const active = activeChip === chip.key
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onChipChange(chip.key)}
                className={cx(
                  'min-h-[42px] shrink-0 rounded-full px-4 text-sm font-semibold',
                  active
                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-xs'
                    : 'border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]',
                )}
              >
                {chip.label}
              </button>
            )
          })}
        </div>
      )}
      <div className="flex items-center gap-2">
        {onOpenFilters && (
          <button
            type="button"
            onClick={onOpenFilters}
            className="berry-glass-strong inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
          >
            <SlidersHorizontal size={15} />
            <span>{t('filters')}</span>
            {activeFilterCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--btn-primary)] px-1.5 text-[11px] text-[var(--btn-primary-text)]">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
        {rightSlot}
      </div>
    </div>
  )
}
