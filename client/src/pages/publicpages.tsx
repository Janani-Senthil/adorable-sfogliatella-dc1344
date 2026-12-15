import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { api, getApiError } from '../lib/api'
import { STAFF_ROLES, type TrackResult, type User } from '../lib/types'
import { useAuth } from '../context/auth-store'
import {
  Accordion,
  BrandLogo,
  GlassCard,
  PrimaryButton,
  SecondaryButton,
  StatusChip,
  Timeline,
} from '../components/ui'

export function PublicLanding() {
  const { t } = useTranslation()
  const nav = useNavigate()

  const sampleTimeline = [
    {
      type: 'REGISTERED',
      message: 'Water supply interruption reported near Hostel Block B.',
      createdAt: '2026-12-08T09:00:00Z',
    },
    {
      type: 'ASSIGNED',
      message: 'Routed automatically to Water Board officer.',
      createdAt: '2026-12-08T09:15:00Z',
    },
    {
      type: 'IN_PROGRESS',
      message: 'Field inspection underway with repair crew.',
      createdAt: '2026-12-08T13:30:00Z',
    },
  ]

  const faqItems = [
    { id: 'f1', question: t('faq1Q'), answer: t('faq1A') },
    { id: 'f2', question: t('faq2Q'), answer: t('faq2A') },
    { id: 'f3', question: t('faq3Q'), answer: t('faq3A') },
  ]

  return (
    <div className="px-4 pb-20 md:px-8">
      {/* Centered Berry hero */}
      <section className="mx-auto flex min-h-[calc(100vh-110px)] max-w-4xl flex-col items-center justify-center py-12 text-center">
        <span className="berry-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
          {t('frontLabel')}
        </span>

        <h1 className="mt-7 font-serif text-[42px] font-normal leading-[1.06] text-[var(--text-primary)] sm:text-6xl md:text-[72px]">
          {t('heroHeadlineBefore')}{' '}
          <em className="italic font-normal text-[var(--accent-text)]">{t('heroHeadlineItalic')}</em>{' '}
          {t('heroHeadlineAfter')}
        </h1>

        <p className="mt-6 max-w-xl text-base font-normal leading-7 text-[var(--text-secondary)] sm:text-lg">
          {t('frontDescription')}
        </p>

        <div className="mt-9 flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <PrimaryButton onClick={() => nav('/complaints/new')} className="flex-1">
            <span>{t('reportProblemCta')}</span>
            <ArrowRight size={17} />
          </PrimaryButton>
          <SecondaryButton onClick={() => nav('/track')} className="flex-1">
            <Search size={17} />
            <span>{t('track')}</span>
          </SecondaryButton>
        </div>

        <p className="mt-8 font-serif text-sm italic text-[var(--text-secondary)]">“{t('frontQuote')}”</p>
      </section>

      {/* How it works (3 steps) */}
      <section className="mx-auto max-w-5xl py-14">
        <div className="text-center">
          <h2 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
            {t('howItWorksTitle')}
          </h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            [t('howStep1Title'), t('howStep1Desc')],
            [t('howStep2Title'), t('howStep2Desc')],
            [t('howStep3Title'), t('howStep3Desc')],
          ].map(([title, desc]) => (
            <GlassCard key={title} className="p-6">
              <h3 className="font-serif text-xl font-medium text-[var(--text-primary)]">{title}</h3>
              <p className="mt-2.5 text-sm leading-6 text-[var(--text-secondary)]">{desc}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Key features */}
      <section className="mx-auto max-w-5xl py-12">
        <h2 className="text-center font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
          {t('featuresSectionTitle')}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            [Sparkles, t('featAiTitle'), t('featAiDesc')],
            [MapPin, t('featHotspotTitle'), t('featHotspotDesc')],
            [Clock, t('featSlaTitle'), t('featSlaDesc')],
            [UserCheck, t('featAnonTitle'), t('featAnonDesc')],
          ].map(([Icon, title, desc]) => {
            const FeatureIcon = Icon as typeof Sparkles
            return (
              <GlassCard key={String(title)} className="flex items-start gap-4 p-6">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--accent-text)]">
                  <FeatureIcon size={20} />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-medium text-[var(--text-primary)]">{String(title)}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">{String(desc)}</p>
                </div>
              </GlassCard>
            )
          })}
        </div>
      </section>

      {/* Sample live-status card */}
      <section className="mx-auto max-w-3xl py-12">
        <h2 className="mb-6 text-center font-serif text-3xl font-normal text-[var(--text-primary)]">
          {t('sampleLiveTitle')}
        </h2>
        <GlassCard strong className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider-subtle)] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                RIT-2026-000101
              </p>
              <p className="mt-1 font-serif text-xl text-[var(--text-primary)]">{t('categoryWater')}</p>
            </div>
            <StatusChip status="IN_PROGRESS" />
          </div>
          <div className="mt-6">
            <Timeline entries={sampleTimeline} />
          </div>
        </GlassCard>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-3xl py-12">
        <h2 className="mb-6 text-center font-serif text-3xl font-normal text-[var(--text-primary)]">
          {t('faqTitle')}
        </h2>
        <Accordion items={faqItems} />
      </section>

      {/* Calm footer */}
      <footer className="mx-auto mt-10 flex max-w-5xl flex-col items-center justify-between gap-4 border-t border-[var(--divider-subtle)] pt-8 text-sm text-[var(--text-secondary)] sm:flex-row">
        <BrandLogo />
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/track" className="font-medium hover:text-[var(--text-primary)]">
            {t('track')}
          </Link>
          <Link to="/citizen/login" className="font-medium hover:text-[var(--text-primary)]">
            {t('citizenLogin')}
          </Link>
          <Link to="/admin/login" className="font-medium hover:text-[var(--text-primary)]">
            {t('adminLogin')}
          </Link>
        </div>
      </footer>
    </div>
  )
}

export function TrackPage() {
  const { t } = useTranslation()
  const { code } = useParams()
  const [value, setValue] = useState(code || '')
  const [data, setData] = useState<TrackResult | null>(null)
  const [loading, setLoading] = useState(Boolean(code))
  const [searched, setSearched] = useState(false)
  const inputId = useId()

  const fetchTrack = async (target: string) => {
    const trimmed = target.trim()
    if (!trimmed) return
    setLoading(true)
    setSearched(true)
    try {
      const r = await api.get<TrackResult>(`/track/${encodeURIComponent(trimmed)}`)
      setData(r.data)
    } catch {
      setData(null)
      toast.error(t('complaintNotFound'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!code) return
    let cancelled = false
    api
      .get<TrackResult>(`/track/${encodeURIComponent(code.trim())}`)
      .then((r) => {
        if (!cancelled) {
          setData(r.data)
          setSearched(true)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(null)
          setSearched(true)
          toast.error(t('complaintNotFound'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [code, t])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    fetchTrack(value)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:py-16">
      <div className="text-center">
        <h1 className="font-serif text-4xl font-normal text-[var(--text-primary)] sm:text-5xl">
          {t('publicTrackingTitle')}
        </h1>
        <p className="mt-3 text-base text-[var(--text-secondary)]">{t('publicTrackingSubtitle')}</p>
      </div>

      <GlassCard strong className="mt-8 p-4 sm:p-5">
        <search>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor={inputId} className="sr-only">
              {t('track')}
            </label>
            <input
              id={inputId}
              className="berry-input flex-1"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="RIT-2026-000101"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <PrimaryButton type="submit" disabled={loading || !value.trim()} className="sm:w-auto sm:px-7">
              <Search size={17} />
              <span>{t('track')}</span>
            </PrimaryButton>
          </form>
        </search>
      </GlassCard>

      {data && (
        <GlassCard strong className="mt-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--divider-subtle)] pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {data.complaintCode}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[var(--text-primary)]">
                {data.category}
              </h2>
            </div>
            <StatusChip status={data.status} />
          </div>
          <div className="mt-6">
            <Timeline entries={data.timeline || []} />
          </div>
        </GlassCard>
      )}

      {searched && !loading && !data && (
        <GlassCard className="mt-6 p-6 text-center text-sm text-[var(--text-secondary)]">
          {t('complaintNotFound')}
        </GlassCard>
      )}
    </div>
  )
}

export function RoleLoginPage({ mode }: { mode: 'citizen' | 'admin' }) {
  const { t } = useTranslation()
  const isCitizen = mode === 'citizen'
  const nav = useNavigate()
  const { setUser, refreshUnread } = useAuth()

  const [register, setRegister] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nameId = useId()
  const emailId = useId()
  const phoneId = useId()
  const passwordId = useId()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (register && isCitizen && (!form.name.trim() || form.password.length < 8)) {
      setError(
        !form.name.trim()
          ? 'Please enter your full name.'
          : 'Password must contain at least 8 characters.',
      )
      return
    }
    setSubmitting(true)
    try {
      const path = register && isCitizen ? '/auth/register' : '/auth/login'
      const { data } = await api.post<{ token: string; user: User }>(path, form)
      const staff = STAFF_ROLES.includes(data.user.role)
      if (isCitizen && staff) {
        setError('This account belongs to staff. Please use Admin Login.')
        return
      }
      if (!isCitizen && !staff) {
        setError('Citizen accounts cannot access the administration portal.')
        return
      }
      localStorage.setItem('resolveit_token', data.token)
      setUser(data.user)
      refreshUnread()
      toast.success(isCitizen ? 'Welcome to ResolveIT' : `Welcome, ${data.user.name}`)
      nav(isCitizen ? '/home' : '/dashboard')
    } catch (err: unknown) {
      setError(getApiError(err, 'Login could not be completed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-110px)] max-w-md flex-col justify-center px-4 py-10">
      <Link
        to="/"
        className="mb-4 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full px-3 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={16} />
        <span>{t('back')}</span>
      </Link>

      <GlassCard strong className="p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--btn-primary)] text-[var(--btn-primary-text)]">
            {isCitizen ? <UserCheck size={22} /> : <ShieldCheck size={22} />}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {isCitizen ? t('citizenLabel') : t('adminLabel')}
            </p>
            <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)]">
              {register && isCitizen
                ? t('createAccount')
                : isCitizen
                  ? t('citizenLogin')
                  : t('adminLogin')}
            </h1>
          </div>
        </div>

        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          {isCitizen ? t('citizenDescription') : t('adminDescription')}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {register && isCitizen && (
            <div>
              <label htmlFor={nameId} className="block text-sm font-semibold text-[var(--text-primary)]">
                {t('fullName')}
              </label>
              <input
                id={nameId}
                required
                autoComplete="name"
                className="berry-input mt-1.5"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          )}

          <div>
            <label htmlFor={emailId} className="block text-sm font-semibold text-[var(--text-primary)]">
              {t('email')}
            </label>
            <input
              id={emailId}
              required
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="berry-input mt-1.5"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.com"
            />
          </div>

          {register && isCitizen && (
            <div>
              <label htmlFor={phoneId} className="block text-sm font-semibold text-[var(--text-primary)]">
                {t('phone')}
              </label>
              <input
                id={phoneId}
                type="tel"
                autoComplete="tel"
                className="berry-input mt-1.5"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
              />
            </div>
          )}

          <div>
            <label htmlFor={passwordId} className="block text-sm font-semibold text-[var(--text-primary)]">
              {t('password')}
            </label>
            <div className="relative mt-1.5">
              <input
                id={passwordId}
                required
                type={showPassword ? 'text' : 'password'}
                minLength={8}
                autoComplete={register ? 'new-password' : 'current-password'}
                className="berry-input pr-14"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-[#D7B2AB] bg-[#EEDAD6]/90 px-4 py-3 text-sm font-medium text-[#6B2D24] dark:border-[#703C35] dark:bg-[#46231F]/90 dark:text-[#F2C3BC]"
            >
              {error}
            </p>
          )}

          <PrimaryButton type="submit" disabled={submitting} className="mt-2">
            {register && isCitizen
              ? t('createAccount')
              : isCitizen
                ? t('loginCitizen')
                : t('loginAdmin')}
          </PrimaryButton>
        </form>

        {isCitizen && (
          <button
            type="button"
            onClick={() => {
              setRegister(!register)
              setError('')
            }}
            className="mt-5 min-h-[44px] w-full text-center text-sm font-semibold text-[var(--accent-text)] hover:underline"
          >
            {register ? t('existingCitizen') : t('newCitizen')}
          </button>
        )}

        <div className="mt-2 text-center">
          <Link
            to={isCitizen ? '/admin/login' : '/citizen/login'}
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {isCitizen ? t('switchToAdmin') : t('switchToCitizen')}
          </Link>
        </div>
      </GlassCard>
    </div>
  )
}

export function NotFoundPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <GlassCard strong className="w-full p-8 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-secondary)]">404</p>
        <h1 className="mt-3 font-serif text-4xl font-normal text-[var(--text-primary)]">
          {t('notFoundTitle')}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{t('notFoundDesc')}</p>
        <div className="mx-auto mt-7 max-w-xs">
          <PrimaryButton onClick={() => nav('/')}>{t('goHome')}</PrimaryButton>
        </div>
      </GlassCard>
    </div>
  )
}
