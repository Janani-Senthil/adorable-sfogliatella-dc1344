import { useEffect, useId, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PrimaryButton, SecondaryButton } from './primitives'

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <>
      <button
        type="button"
        aria-label="Close overlay"
        className="fixed inset-0 z-[1500] bg-black/30 backdrop-blur-xs"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="berry-glass-strong fixed bottom-0 left-0 right-0 z-[1600] max-h-[85vh] overflow-y-auto rounded-t-[28px] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:bottom-auto md:left-auto md:right-6 md:top-24 md:w-[420px] md:rounded-3xl"
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[var(--divider-subtle)] md:hidden" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 id={titleId} className="font-serif text-xl font-medium text-[var(--text-primary)]">
            {title}
          </h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid h-11 w-11 place-items-center rounded-full text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </>
  )
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  maxWidth?: string
}) {
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[1600] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close modal"
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`berry-glass-strong relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-[28px] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-3xl ${maxWidth}`}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-serif text-2xl font-medium text-[var(--text-primary)]">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid h-11 w-11 place-items-center rounded-full text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  busy = false,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
  busy?: boolean
}) {
  const { t } = useTranslation()
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="text-sm leading-6 text-[var(--text-secondary)]">{message}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <SecondaryButton onClick={onCancel} disabled={busy}>
          {t('cancel')}
        </SecondaryButton>
        <PrimaryButton onClick={onConfirm} disabled={busy}>
          {confirmLabel || t('confirm')}
        </PrimaryButton>
      </div>
    </Modal>
  )
}
