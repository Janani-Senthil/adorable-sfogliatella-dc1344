import { useCallback, useEffect, useId, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CheckCircle2, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { api, getApiError } from '../lib/api'
import type { Complaint } from '../lib/types'
import { useAuth } from '../context/auth-store'
import { Modal, PrimaryButton, SecondaryButton, StatusChip } from './ui'

export function CitizenVerificationPopup() {
  const { t } = useTranslation()
  const { user, refreshUnread } = useAuth()
  const { pathname } = useLocation()
  const [pending, setPending] = useState<Complaint | null>(null)
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const noteId = useId()

  const isCitizen = user?.role === 'COMPLAINANT'

  const checkPending = useCallback(() => {
    if (!isCitizen) {
      setPending(null)
      return
    }
    api
      .get<{ items: Complaint[] }>('/complaints', { params: { limit: 20 } })
      .then((r) => {
        const list = Array.isArray(r.data?.items) ? r.data.items : []
        const found = list.find((c) => {
          if (!c.pendingVerification) return false
          const key = `${c.id}:${c.pendingVerification.updatedAt}`
          return key !== dismissedKey
        })
        setPending(found || null)
      })
      .catch(() => {})
  }, [isCitizen, dismissedKey])

  useEffect(() => {
    if (!isCitizen) return
    const initial = setTimeout(checkPending, 150)
    const timer = setInterval(checkPending, 8000)
    const onUpdated = () => checkPending()
    window.addEventListener('resolveit:complaint-updated', onUpdated)
    return () => {
      clearTimeout(initial)
      clearInterval(timer)
      window.removeEventListener('resolveit:complaint-updated', onUpdated)
    }
  }, [isCitizen, pathname, checkPending])

  if (!isCitizen || !pending?.pendingVerification) return null

  const { stage, message, updatedAt } = pending.pendingVerification
  const isResolution = stage === 'RESOLUTION_CHECK'
  const currentKey = `${pending.id}:${updatedAt}`

  const submitVerification = async (approved: boolean) => {
    if (submitting) return
    setSubmitting(true)
    try {
      await api.post(`/complaints/${pending.id}/verify`, {
        approved,
        note: note.trim() || undefined,
      })
      toast.success(approved ? t('verifyThanks') : t('verifyReopenedNotice'))
      setNote('')
      setPending(null)
      refreshUnread()
      window.dispatchEvent(new CustomEvent('resolveit:complaint-updated', { detail: { id: pending.id } }))
    } catch (err: unknown) {
      toast.error(getApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={Boolean(pending)}
      title={t('verifyUpdateTitle')}
      onClose={() => setDismissedKey(currentKey)}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">
            {pending.complaintCode}
          </span>
          <StatusChip status={pending.status} />
        </div>

        <div>
          <p className="font-serif text-lg font-medium text-[var(--text-primary)]">
            {pending.title || pending.description}
          </p>
          <p className="mt-2 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-3 text-sm text-[var(--text-secondary)]">
            {message}
          </p>
        </div>

        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {isResolution ? t('verifySolvedQuestion') : t('verifyArrivalQuestion')}
        </p>

        <div>
          <label htmlFor={noteId} className="sr-only">
            {t('verifyNotePlaceholder')}
          </label>
          <textarea
            id={noteId}
            className="berry-input min-h-20 resize-y text-sm"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('verifyNotePlaceholder')}
          />
        </div>

        <div className="space-y-2.5 pt-1">
          <PrimaryButton disabled={submitting} onClick={() => submitVerification(true)}>
            <CheckCircle2 size={18} />
            <span>{isResolution ? t('verifyYesSolved') : t('verifyYesArrival')}</span>
          </PrimaryButton>
          <SecondaryButton disabled={submitting} onClick={() => submitVerification(false)}>
            <RotateCcw size={17} />
            <span>{t('verifyNoReverify')}</span>
          </SecondaryButton>
          <button
            type="button"
            disabled={submitting}
            onClick={() => setDismissedKey(currentKey)}
            className="min-h-[40px] w-full text-center text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {t('remindLater')}
          </button>
        </div>
      </div>
    </Modal>
  )
}
