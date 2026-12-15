import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Building2,
  Check,
  ChevronRight,
  CircleUserRound,
  ClipboardCheck,
  Droplets,
  GraduationCap,
  LogOut,
  MapPin,
  Megaphone,
  Mic,
  MoreHorizontal,
  RefreshCw,
  Route as RoadIcon,
  Search,
  Send,
  Wrench,
  Zap,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import {
  CATEGORY_PRESETS,
  api,
  getApiError,
  getTranslatedCategory,
  inferCategoryLocally,
  inferPriorityLocally,
} from '../lib/api'
import {
  ADMIN_ROLES,
  STAFF_ROLES,
  type AIClassification,
  type Category,
  type Complaint,
  type ComplaintUpdate,
  type Department,
  type DuplicateMatch,
  type GeocodeResult,
  type NotificationRecord,
  type User,
} from '../lib/types'
import { useAuth } from '../context/auth-store'
import { cx } from '../components/cx'
import {
  AIBadge,
  BottomSheet,
  ComplaintCard,
  ComplaintLocationPreview,
  EmptyState,
  GlassCard,
  MapPinPicker,
  Modal,
  PhotoUploader,
  PrimaryButton,
  PriorityBadge,
  SecondaryButton,
  SkeletonLoader,
  StarRating,
  StatCard,
  StatusChip,
  StepWizard,
  Timeline,
  type UploadedPhoto,
} from '../components/ui'

const categoryVisuals: Record<string, { icon: typeof Droplets; badge: string }> = {
  Water: {
    icon: Droplets,
    badge: 'bg-[#DCE6EE] text-[#264156] dark:bg-[#223544] dark:text-[#BDD6EA]',
  },
  Electricity: {
    icon: Zap,
    badge: 'bg-[#EFE3CA] text-[#5C4415] dark:bg-[#433519] dark:text-[#F0D9A8]',
  },
  Roads: {
    icon: RoadIcon,
    badge: 'bg-[#EEDAD6] text-[#6B2D24] dark:bg-[#46231F] dark:text-[#F2C3BC]',
  },
  Hostel: {
    icon: Building2,
    badge: 'bg-[#E5DFEC] text-[#49375F] dark:bg-[#342945] dark:text-[#D9CCEC]',
  },
  Academic: {
    icon: GraduationCap,
    badge: 'bg-[#DCE1E4] text-[#364046] dark:bg-[#2A3136] dark:text-[#CBD3D9]',
  },
  Sanitation: {
    icon: Wrench,
    badge: 'bg-[#D7E5DB] text-[#234731] dark:bg-[#1E3B29] dark:text-[#B9DEC5]',
  },
  Others: {
    icon: MoreHorizontal,
    badge: 'bg-[#E6E6E0] text-[#3B3C36] dark:bg-[#2E322D] dark:text-[#D5D8D2]',
  },
}

export function HomePage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const nav = useNavigate()
  const [items, setItems] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = () => {
      api
        .get<{ items: Complaint[] }>('/complaints', { params: { limit: 20 } })
        .then((r) => {
          setItems(Array.isArray(r.data.items) ? r.data.items : [])
        })
        .catch(() => setItems([]))
        .finally(() => setLoading(false))
    }
    load()
    window.addEventListener('resolveit:complaint-updated', load)
    return () => window.removeEventListener('resolveit:complaint-updated', load)
  }, [user?.id])

  const pendingCount = items.filter((c) => ['REGISTERED', 'ASSIGNED'].includes(c.status)).length
  const progressCount = items.filter((c) => ['IN_PROGRESS', 'REOPENED', 'ESCALATED'].includes(c.status)).length
  const resolvedCount = items.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status)).length

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold text-[var(--text-secondary)]">{t('hi')},</p>
        <h1 className="mt-1 font-serif text-4xl font-normal text-[var(--text-primary)]">
          {user?.name?.split(' ')[0] || t('citizenDefault')}
        </h1>
      </div>

      <button
        type="button"
        onClick={() => nav('/complaints/new')}
        className="flex min-h-[96px] w-full items-center gap-4 rounded-3xl bg-[var(--btn-primary)] p-5 text-left text-[var(--btn-primary-text)] shadow-[var(--shadow-pill-active)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99]"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15">
          <Megaphone size={22} />
        </span>
        <span className="flex-1">
          <b className="block font-serif text-xl font-medium">{t('reportNew')}</b>
          <span className="mt-1 block text-sm opacity-80">{t('reportNewHint')}</span>
        </span>
        <ChevronRight />
      </button>

      <section>
        <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">{t('whatIssue')}</h2>
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORY_PRESETS.map((cat) => {
            const visual = categoryVisuals[cat.name] || categoryVisuals.Others
            const Icon = visual.icon
            return (
              <button
                type="button"
                key={cat.name}
                onClick={() => nav(`/complaints/new?category=${cat.name}`)}
                className="berry-glass flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-3xl p-3 text-center text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] active:scale-95"
              >
                <span className={cx('grid h-10 w-10 place-items-center rounded-2xl', visual.badge)}>
                  <Icon size={20} />
                </span>
                <span className="leading-4">{t(cat.i18nKey)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <StatCard label={t('pending')} value={pendingCount} tone="dark" />
        <StatCard label={t('inProgress')} value={progressCount} tone="amber" />
        <StatCard label={t('resolved')} value={resolvedCount} tone="sage" />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">{t('recent')}</h2>
          <Link to="/complaints" className="text-sm font-semibold text-[var(--accent-text)] hover:underline">
            {t('viewAll')}
          </Link>
        </div>
        {loading ? (
          <SkeletonLoader rows={2} />
        ) : items.length === 0 ? (
          <EmptyState title={t('noComplaintsFound')} message={t('tryAnotherFilter')} />
        ) : (
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">
            {items.slice(0, 5).map((c) => (
              <ComplaintCard key={c.id} item={c} compact />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

const DEFAULT_LATITUDE = 13.0827
const DEFAULT_LONGITUDE = 80.2707

function parseCoordinatePair(raw: string): { lat: number; lng: number } | null {
  const match = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null
  }
  return { lat, lng }
}

function readDraft(): {
  text?: string
  category?: string
  priority?: string
  address?: string
  latitude?: number
  longitude?: number
  step?: number
} {
  try {
    const raw = localStorage.getItem('resolveit_draft')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function NewComplaintPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { search, key: locationKey } = useLocation()
  const initialCategory = new URLSearchParams(search).get('category') || ''

  const [categories, setCategories] = useState<{ id: number; name: string }[]>(
    CATEGORY_PRESETS.map((c) => ({ id: c.id, name: c.name })),
  )
  const [step, setStep] = useState(() => {
    const d = readDraft()
    return d.step && d.step >= 1 && d.step <= 4 ? d.step : 1
  })
  const [text, setText] = useState(() => readDraft().text || '')
  const [category, setCategory] = useState(() => initialCategory || readDraft().category || '')
  const [priority, setPriority] = useState(() => readDraft().priority || 'MEDIUM')
  const [address, setAddress] = useState(() => readDraft().address || '')
  const [files, setFiles] = useState<UploadedPhoto[]>([])
  const [latitude, setLatitude] = useState(() => {
    const lat = readDraft().latitude
    return typeof lat === 'number' && Number.isFinite(lat) ? lat : DEFAULT_LATITUDE
  })
  const [longitude, setLongitude] = useState(() => {
    const lng = readDraft().longitude
    return typeof lng === 'number' && Number.isFinite(lng) ? lng : DEFAULT_LONGITUDE
  })
  const [anonymous, setAnonymous] = useState(false)
  const [aiUsed, setAiUsed] = useState(false)
  const [sentiment, setSentiment] = useState('')
  const [editSuggestion, setEditSuggestion] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState<{ key: string; code: string } | null>(null)
  const successCode = submitted?.key === locationKey ? submitted.code : ''
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([])
  const [dupSheet, setDupSheet] = useState(false)
  const [locationSuggestions, setLocationSuggestions] = useState<GeocodeResult[]>([])
  const [searchingLocation, setSearchingLocation] = useState(false)
  const [locationHint, setLocationHint] = useState('')
  const [resolvingLocation, setResolvingLocation] = useState(false)

  const initialDraft = readDraft()
  const hasSavedCoords =
    typeof initialDraft.latitude === 'number' &&
    Number.isFinite(initialDraft.latitude) &&
    typeof initialDraft.longitude === 'number' &&
    Number.isFinite(initialDraft.longitude) &&
    (initialDraft.latitude !== DEFAULT_LATITUDE || initialDraft.longitude !== DEFAULT_LONGITUDE)
  const locationSourceRef = useRef<'default' | 'geolocation' | 'manual_pin' | 'geocoded'>(
    hasSavedCoords ? 'geocoded' : 'default',
  )
  const syncedAddressRef = useRef<string>(hasSavedCoords ? (initialDraft.address || '').trim() : '')
  const warnedUnresolvedRef = useRef<string>('')
  const latestAddressRef = useRef<string>(address)
  const searchSeqRef = useRef(0)
  const reverseSeqRef = useRef(0)

  const descId = useId()
  const catSelectId = useId()
  const priSelectId = useId()
  const addressId = useId()
  const addressHintId = useId()

  useEffect(() => {
    latestAddressRef.current = address
  }, [address])

  useEffect(() => {
    api
      .get<Category[]>('/categories')
      .then((r) => {
        if (Array.isArray(r.data) && r.data.length) setCategories(r.data)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (successCode) return
    try {
      if (!text && step === 1) {
        localStorage.removeItem('resolveit_draft')
        return
      }
      localStorage.setItem(
        'resolveit_draft',
        JSON.stringify({ text, category, priority, address, latitude, longitude, step }),
      )
    } catch {
      // Ignore storage failures
    }
  }, [text, category, priority, address, latitude, longitude, step, successCode])

  useEffect(() => {
    if (successCode || step !== 3) return
    const trimmed = address.trim()
    if (
      trimmed.length < 3 ||
      trimmed === syncedAddressRef.current ||
      trimmed === t('currentLocationSelected') ||
      parseCoordinatePair(trimmed)
    ) {
      setLocationSuggestions([])
      return
    }
    const controller = new AbortController()
    const seq = ++searchSeqRef.current
    const timer = setTimeout(() => {
      setSearchingLocation(true)
      api
        .get<GeocodeResult[]>('/geocode/search', {
          params: { q: trimmed },
          signal: controller.signal,
        })
        .then((r) => {
          if (seq !== searchSeqRef.current) return
          setLocationSuggestions(Array.isArray(r.data) ? r.data : [])
        })
        .catch(() => {
          if (seq === searchSeqRef.current && !controller.signal.aborted) {
            setLocationSuggestions([])
          }
        })
        .finally(() => {
          if (seq === searchSeqRef.current) setSearchingLocation(false)
        })
    }, 450)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [address, step, successCode, t])

  const effectiveCategory = category || inferCategoryLocally(text)
  const aiVisible = text.trim().length > 8

  const handleStep1Continue = () => {
    if (!category) setCategory(inferCategoryLocally(text))
    if (text.trim().length > 8) {
      api
        .post<AIClassification>('/ai/classify', { text })
        .then((r) => {
          if (!category && r.data?.category) setCategory(r.data.category)
          if (r.data?.priority) setPriority(r.data.priority)
          if (r.data?.sentiment) setSentiment(r.data.sentiment)
          setAiUsed(true)
        })
        .catch(() => {
          if (!category) setCategory(inferCategoryLocally(text))
          setPriority(inferPriorityLocally(text))
        })
    }
    setStep(2)
  }

  const checkNearbyDuplicates = (lat = latitude, lng = longitude) => {
    const matchedCat = categories.find((c) => c.name === effectiveCategory)
    if (!text.trim()) return
    api
      .post<{ matches: DuplicateMatch[] }>('/complaints/check-duplicates', {
        categoryId: matchedCat?.id || 7,
        text,
        latitude: lat,
        longitude: lng,
      })
      .then((r) => {
        const matches = r.data?.matches || []
        if (matches.length > 0) {
          setDuplicates(matches)
          setDupSheet(true)
        }
      })
      .catch(() => {})
  }

  const supportCluster = async () => {
    const first = duplicates[0]
    if (first?.clusterId) {
      try {
        await api.post(`/clusters/${first.clusterId}/support`, { complaintId: first.id })
      } catch {
        // Ignore fallback error
      }
    }
    toast.success(t('addedSupport'))
    setDupSheet(false)
  }

  const submit = async () => {
    if (submitting) return
    setSubmitting(true)
    try {
      const fd = new FormData()
      const matchedCat = categories.find((c) => c.name === effectiveCategory)
      fd.append('title', text.slice(0, 120) || 'Citizen complaint')
      fd.append('description', text)
      fd.append('categoryId', String(matchedCat?.id || 7))
      fd.append('priority', priority)
      fd.append('latitude', String(latitude))
      fd.append('longitude', String(longitude))
      fd.append('address', address.trim())
      fd.append('isAnonymous', String(anonymous))
      fd.append('aiAssigned', String(aiUsed))
      if (sentiment) fd.append('sentiment', sentiment)
      for (const f of files) {
        fd.append('attachments', f.file, f.name)
      }
      const { data } = await api.post<Complaint>('/complaints', fd)
      localStorage.removeItem('resolveit_draft')
      setText('')
      setCategory(initialCategory)
      setPriority('MEDIUM')
      setAddress('')
      setLatitude(DEFAULT_LATITUDE)
      setLongitude(DEFAULT_LONGITUDE)
      locationSourceRef.current = 'default'
      syncedAddressRef.current = ''
      warnedUnresolvedRef.current = ''
      setLocationSuggestions([])
      setLocationHint('')
      setFiles([])
      setAnonymous(false)
      setAiUsed(false)
      setSentiment('')
      setStep(1)
      setSubmitted({ key: locationKey, code: data.complaintCode })
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Complaint could not be submitted. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (successCode) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center text-center">
        <GlassCard strong className="w-full p-8">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#D7E5DB] text-[#234731] dark:bg-[#1E3B29] dark:text-[#B9DEC5]">
            <Check size={40} />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
            {t('complaintSubmitted')}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[var(--text-primary)]">
            {t('weHaveReceivedIt')}
          </h1>
          <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-4">
            <b className="font-mono text-base text-[var(--text-primary)]">{successCode}</b>
            <button
              type="button"
              aria-label="Copy complaint ID"
              onClick={() => {
                navigator.clipboard.writeText(successCode)
                toast.success('Copied')
              }}
              className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            >
              <ClipboardCheck size={18} />
            </button>
          </div>
          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            {t('expectedResolution')}{' '}
            <b className="text-[var(--text-primary)]">{t('withinThreeDays')}</b>
          </p>
          <div className="mt-6 space-y-3">
            <PrimaryButton onClick={() => nav(`/track/${encodeURIComponent(successCode)}`)}>
              {t('trackStatus')}
            </PrimaryButton>
            <SecondaryButton onClick={() => nav('/home')}>{t('backToHome')}</SecondaryButton>
          </div>
        </GlassCard>
      </div>
    )
  }

  const applyCoordinates = (
    lat: number,
    lng: number,
    source: 'geolocation' | 'manual_pin' | 'geocoded',
    nextAddress?: string,
  ) => {
    setLatitude(lat)
    setLongitude(lng)
    locationSourceRef.current = source
    if (nextAddress !== undefined) {
      setAddress(nextAddress)
      syncedAddressRef.current = nextAddress.trim()
    }
    warnedUnresolvedRef.current = ''
    setLocationHint('')
    checkNearbyDuplicates(lat, lng)
  }

  const reverseFillAddress = (lat: number, lng: number, expectedTrimmed: string) => {
    const seq = ++reverseSeqRef.current
    api
      .get<{ displayName?: string }>('/geocode/reverse', { params: { lat, lng } })
      .then((r) => {
        if (seq !== reverseSeqRef.current) return
        const displayName = (r.data?.displayName || '').trim()
        if (!displayName) return
        if (latestAddressRef.current.trim() !== expectedTrimmed) return
        setAddress(displayName)
        syncedAddressRef.current = displayName
      })
      .catch(() => {})
  }

  const locateTypedAddress = async (explicit = true): Promise<boolean> => {
    const trimmed = address.trim()
    if (!trimmed) return false
    const parsed = parseCoordinatePair(trimmed)
    if (parsed) {
      applyCoordinates(parsed.lat, parsed.lng, 'geocoded', trimmed)
      setLocationSuggestions([])
      return true
    }
    setSearchingLocation(true)
    const seq = ++searchSeqRef.current
    try {
      const { data } = await api.get<GeocodeResult[]>('/geocode/search', {
        params: { q: trimmed },
      })
      if (seq !== searchSeqRef.current) return false
      const matches = Array.isArray(data) ? data : []
      if (matches.length > 0) {
        const best = matches[0]
        applyCoordinates(best.lat, best.lng, 'geocoded')
        syncedAddressRef.current = trimmed
        setLocationSuggestions([])
        return true
      }
      setLocationHint(t('locationNotFound'))
      if (explicit) toast.error(t('locationNotFound'))
      return false
    } catch {
      setLocationHint(t('locationNotFound'))
      if (explicit) toast.error(t('locationNotFound'))
      return false
    } finally {
      if (seq === searchSeqRef.current) setSearchingLocation(false)
    }
  }

  const handleMapPinChange = (lat: number, lng: number) => {
    const prevTrimmed = address.trim()
    const currentLocLabel = t('currentLocationSelected')
    const wasAutoAddress =
      !prevTrimmed || prevTrimmed === currentLocLabel || prevTrimmed === syncedAddressRef.current
    applyCoordinates(lat, lng, 'manual_pin')
    setLocationSuggestions([])
    if (prevTrimmed === currentLocLabel) {
      setAddress('')
      syncedAddressRef.current = ''
      reverseFillAddress(lat, lng, '')
    } else if (wasAutoAddress) {
      reverseFillAddress(lat, lng, prevTrimmed)
    }
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location permission unavailable')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const label = t('currentLocationSelected')
        applyCoordinates(p.coords.latitude, p.coords.longitude, 'geolocation', label)
        setLocationSuggestions([])
        reverseFillAddress(p.coords.latitude, p.coords.longitude, label)
      },
      () => toast.error('Location permission unavailable'),
    )
  }

  const handleStep3Continue = async () => {
    if (resolvingLocation) return
    const trimmed = address.trim()
    const needsGeocode =
      trimmed.length >= 2 &&
      trimmed !== t('currentLocationSelected') &&
      trimmed !== syncedAddressRef.current &&
      locationSourceRef.current !== 'manual_pin'

    if (needsGeocode && warnedUnresolvedRef.current !== trimmed) {
      setResolvingLocation(true)
      const ok = await locateTypedAddress(false)
      setResolvingLocation(false)
      if (!ok) {
        warnedUnresolvedRef.current = trimmed
        toast(t('locationNotFound'))
        return
      }
    }
    setStep(4)
  }

  return (
    <div>
      <StepWizard
        step={step}
        total={4}
        onBack={() => (step === 1 ? nav(-1) : setStep(step - 1))}
      >
        {step === 1 && (
          <GlassCard strong className="p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {t('stepLabel')} 1
            </p>
            <h1 className="mt-1 font-serif text-3xl font-normal text-[var(--text-primary)]">
              {t('whatsTheProblem')}
            </h1>
            <label htmlFor={descId} className="mt-5 block text-sm font-semibold text-[var(--text-primary)]">
              {t('describeInOwnWords')}
            </label>
            <div className="mt-2 flex items-end gap-2 rounded-2xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 focus-within:border-[var(--accent)]">
              <textarea
                id={descId}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-36 flex-1 resize-y border-0 bg-transparent p-1 text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                placeholder={t('describePlaceholder')}
              />
              <button
                type="button"
                aria-label="Voice input"
                onClick={() => toast('Voice input ready')}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--surface-subtle)] text-[var(--accent-text)] hover:bg-[var(--surface-hover)]"
              >
                <Mic size={19} />
              </button>
            </div>

            {aiVisible && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] px-4 py-3">
                <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                  <AIBadge />
                  <span>
                    <b>{getTranslatedCategory(effectiveCategory, t)}</b> · {priority} {t('prioritySuffix')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditSuggestion(!editSuggestion)}
                  className="text-sm font-semibold text-[var(--accent-text)] hover:underline"
                >
                  {t('edit')}
                </button>
              </div>
            )}

            {editSuggestion && (
              <div className="mt-3 space-y-3 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-4">
                <div>
                  <label htmlFor={catSelectId} className="block text-sm font-semibold text-[var(--text-primary)]">
                    {t('category')}
                  </label>
                  <select
                    id={catSelectId}
                    className="berry-input mt-1.5"
                    value={effectiveCategory}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {getTranslatedCategory(c.name, t)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={priSelectId} className="block text-sm font-semibold text-[var(--text-primary)]">
                    {t('priority')}
                  </label>
                  <select
                    id={priSelectId}
                    className="berry-input mt-1.5"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="LOW">{t('priorityLow')}</option>
                    <option value="MEDIUM">{t('priorityMedium')}</option>
                    <option value="HIGH">{t('priorityHigh')}</option>
                    <option value="URGENT">{t('priorityUrgent')}</option>
                  </select>
                </div>
                <SecondaryButton onClick={() => setEditSuggestion(false)}>
                  {t('saveChanges')}
                </SecondaryButton>
              </div>
            )}

            <div className="mt-6">
              <PrimaryButton disabled={!text.trim()} onClick={handleStep1Continue}>
                {t('continue')}
              </PrimaryButton>
            </div>
          </GlassCard>
        )}

        {step === 2 && (
          <GlassCard strong className="p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {t('stepLabel')} 2
            </p>
            <h1 className="mt-1 font-serif text-3xl font-normal text-[var(--text-primary)]">
              {t('addPhotos')}
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{t('addPhotosHint')}</p>
            <div className="mt-5">
              <PhotoUploader files={files} onChange={setFiles} />
            </div>
            <div className="mt-6">
              <PrimaryButton
                onClick={() => {
                  setStep(3)
                  checkNearbyDuplicates()
                }}
              >
                {t('continue')}
              </PrimaryButton>
            </div>
          </GlassCard>
        )}

        {step === 3 && (
          <GlassCard strong className="p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {t('stepLabel')} 3
            </p>
            <h1 className="mt-1 font-serif text-3xl font-normal text-[var(--text-primary)]">
              {t('whereIsIt')}
            </h1>
            <div className="mt-5">
              <MapPinPicker
                latitude={latitude}
                longitude={longitude}
                onChange={handleMapPinChange}
              />
            </div>
            <SecondaryButton className="mt-3" onClick={handleUseCurrentLocation}>
              <MapPin size={17} />
              <span>{t('useCurrentLocation')}</span>
            </SecondaryButton>
            <label htmlFor={addressId} className="mt-4 block text-sm font-semibold text-[var(--text-primary)]">
              {t('addressLabel')}
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id={addressId}
                className="berry-input flex-1"
                autoComplete="street-address"
                aria-describedby={addressHintId}
                enterKeyHint="search"
                placeholder={t('addressLabel')}
                value={address}
                onChange={(e) => {
                  const val = e.target.value
                  setAddress(val)
                  setLocationHint('')
                  warnedUnresolvedRef.current = ''
                  const parsed = parseCoordinatePair(val)
                  if (parsed) {
                    applyCoordinates(parsed.lat, parsed.lng, 'geocoded', val)
                    setLocationSuggestions([])
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    void locateTypedAddress(true)
                  }
                }}
              />
              <button
                type="button"
                disabled={searchingLocation || address.trim().length < 2}
                onClick={() => void locateTypedAddress(true)}
                className="berry-glass-strong inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
              >
                <Search size={16} />
                <span>{searchingLocation ? t('searchingLocation') : t('findOnMap')}</span>
              </button>
            </div>
            <p
              id={addressHintId}
              aria-live="polite"
              className={cx(
                'mt-1.5 text-xs',
                locationHint ? 'font-medium text-[#B56535] dark:text-[#F0C4A8]' : 'text-[var(--text-secondary)]',
              )}
            >
              {locationHint || t('locationSearchHint')}
            </p>
            {locationSuggestions.length > 0 && (
              <div
                role="listbox"
                aria-label={t('addressLabel')}
                className="mt-2 divide-y divide-[var(--divider-subtle)] overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)]"
              >
                {locationSuggestions.map((item) => (
                  <button
                    key={`${item.lat}-${item.lng}-${item.displayName}`}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      applyCoordinates(item.lat, item.lng, 'geocoded', item.displayName)
                      setLocationSuggestions([])
                    }}
                    className="flex min-h-[46px] w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--accent-text)]" />
                    <span className="leading-5">{item.displayName}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-6">
              <PrimaryButton disabled={resolvingLocation} onClick={() => void handleStep3Continue()}>
                {resolvingLocation ? t('searchingLocation') : t('continue')}
              </PrimaryButton>
            </div>
          </GlassCard>
        )}

        {step === 4 && (
          <GlassCard strong className="p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {t('stepLabel')} 4
            </p>
            <h1 className="mt-1 font-serif text-3xl font-normal text-[var(--text-primary)]">
              {t('reviewAndSubmit')}
            </h1>
            <div className="mt-5 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusChip status="REGISTERED" />
                <PriorityBadge priority={priority} />
              </div>
              <h2 className="mt-3 font-serif text-xl font-medium text-[var(--text-primary)]">
                {text || 'Citizen complaint'}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {getTranslatedCategory(effectiveCategory, t)}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
                <MapPin size={15} />
                <span>{address || t('nearCurrentLocation')}</span>
              </p>
              <div className="mt-3">
                <ComplaintLocationPreview latitude={latitude} longitude={longitude} height={150} />
              </div>
            </div>

            <div className="mt-4 flex min-h-[72px] items-center justify-between gap-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-4">
              <div>
                <b className="text-sm text-[var(--text-primary)]">{t('submitAnonymously')}</b>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('anonymousHint')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={anonymous}
                aria-label={t('submitAnonymously')}
                onClick={() => setAnonymous(!anonymous)}
                className={cx(
                  'relative h-8 w-14 shrink-0 rounded-full transition-colors',
                  anonymous ? 'bg-[var(--accent)]' : 'bg-[var(--divider-subtle)]',
                )}
              >
                <span
                  className={cx(
                    'absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all',
                    anonymous ? 'left-7' : 'left-1',
                  )}
                />
              </button>
            </div>

            <div className="mt-6">
              <PrimaryButton disabled={submitting} onClick={submit}>
                {t('submit')}
              </PrimaryButton>
            </div>
          </GlassCard>
        )}

        <p className="mt-4 text-center text-xs text-[var(--text-muted)]">{t('draftSaved')}</p>
      </StepWizard>

      <BottomSheet
        open={dupSheet}
        title={t('similarComplaintTitle')}
        onClose={() => setDupSheet(false)}
      >
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          {duplicates.length > 0 ? `${duplicates.length} — ` : ''}
          {t('similarComplaintBody')}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <SecondaryButton onClick={() => setDupSheet(false)}>{t('submitNew')}</SecondaryButton>
          <PrimaryButton onClick={supportCluster}>{t('supportThis')}</PrimaryButton>
        </div>
      </BottomSheet>
    </div>
  )
}

export function ComplaintsListPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isStaff = STAFF_ROLES.includes(user?.role || '')
  const [filter, setFilter] = useState<'all' | 'pending' | 'inProgress' | 'resolved'>('all')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)

  const loadComplaints = () => {
    setLoading(true)
    api
      .get<{ items: Complaint[] }>('/complaints', { params: { limit: 50 } })
      .then((r) => {
        setItems(Array.isArray(r.data.items) ? r.data.items : [])
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    const load = () => {
      api
        .get<{ items: Complaint[] }>('/complaints', { params: { limit: 50 } })
        .then((r) => {
          setItems(Array.isArray(r.data.items) ? r.data.items : [])
        })
        .catch(() => setItems([]))
        .finally(() => setLoading(false))
    }
    load()
    window.addEventListener('resolveit:complaint-updated', load)
    return () => window.removeEventListener('resolveit:complaint-updated', load)
  }, [user?.id])

  const filtered = items.filter(
    (c) =>
      (filter === 'all' ||
        (filter === 'pending' && ['REGISTERED', 'ASSIGNED'].includes(c.status)) ||
        (filter === 'inProgress' && ['IN_PROGRESS', 'REOPENED', 'ESCALATED'].includes(c.status)) ||
        (filter === 'resolved' && ['RESOLVED', 'CLOSED'].includes(c.status))) &&
      `${c.title || ''} ${c.description || ''} ${c.complaintCode || ''}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  )

  const chips = [
    { key: 'all', label: t('all') },
    { key: 'pending', label: t('pending') },
    { key: 'inProgress', label: t('inProgress') },
    { key: 'resolved', label: t('resolved') },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
          {isStaff ? t('allComplaints') : t('myComplaints')}
        </h1>
        <button
          type="button"
          onClick={loadComplaints}
          className="berry-glass-strong inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
        >
          <RefreshCw size={15} />
          <span>{t('pullToRefresh')}</span>
        </button>
      </div>

      <search>
        <form onSubmit={(e) => e.preventDefault()} className="flex gap-2">
          <input
            aria-label={t('search')}
            className="berry-input flex-1"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder')}
          />
          <button
            type="submit"
            aria-label={t('search')}
            className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl bg-[var(--btn-primary)] text-[var(--btn-primary-text)]"
          >
            <Search size={20} />
          </button>
        </form>
      </search>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {chips.map((chip) => {
          const active = filter === chip.key
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key as typeof filter)}
              className={cx(
                'min-h-[42px] shrink-0 rounded-full px-4 text-sm font-semibold',
                active
                  ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                  : 'border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]',
              )}
            >
              {chip.label}
            </button>
          )
        })}
      </div>

      {loading ? (
        <SkeletonLoader rows={3} />
      ) : filtered.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((c) => (
            <ComplaintCard key={c.id} item={c} />
          ))}
        </div>
      ) : (
        <EmptyState title={t('noComplaintsFound')} message={t('tryAnotherFilter')} />
      )}
    </div>
  )
}

export function ComplaintDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const isStaff = STAFF_ROLES.includes(user?.role || '')
  const isAdminOrAuthority = ADMIN_ROLES.includes(user?.role || '')

  const [c, setC] = useState<Complaint | null>(null)
  const [loading, setLoading] = useState(true)
  const [comments, setComments] = useState<ComplaintUpdate[]>([])
  const [commentText, setCommentText] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const [assignOpen, setAssignOpen] = useState(false)
  const [departments, setDepartments] = useState<Department[]>([])
  const [officers, setOfficers] = useState<User[]>([])
  const [assignDeptId, setAssignDeptId] = useState('')
  const [assignOfficerId, setAssignOfficerId] = useState('')

  const commentId = useId()
  const reopenId = useId()
  const deptSelectId = useId()
  const officerSelectId = useId()

  useEffect(() => {
    let cancelled = false
    const load = () => {
      api
        .get<Complaint>(`/complaints/${id}`)
        .then((r) => {
          if (cancelled) return
          setC(r.data)
          setComments(Array.isArray(r.data.updates) ? r.data.updates : [])
          if (r.data.assignedDepartmentId) setAssignDeptId(String(r.data.assignedDepartmentId))
          if (r.data.assignedOfficerId) setAssignOfficerId(String(r.data.assignedOfficerId))
        })
        .catch(() => {
          if (!cancelled) setC(null)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }
    load()
    window.addEventListener('resolveit:complaint-updated', load)
    return () => {
      cancelled = true
      window.removeEventListener('resolveit:complaint-updated', load)
    }
  }, [id])

  useEffect(() => {
    if (!isAdminOrAuthority) return
    Promise.all([api.get<Department[]>('/departments'), api.get<User[]>('/users')])
      .then(([d, u]) => {
        setDepartments(Array.isArray(d.data) ? d.data : [])
        setOfficers(Array.isArray(u.data) ? u.data.filter((x) => x.role === 'OFFICER') : [])
      })
      .catch(() => {})
  }, [isAdminOrAuthority])

  const addComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return
    try {
      const { data } = await api.post<ComplaintUpdate>(`/complaints/${id}/comments`, {
        message: commentText.trim(),
        isInternal: isStaff && isInternalNote,
      })
      setComments((v) => [
        ...v,
        {
          id: data?.id || Date.now(),
          type: isStaff && isInternalNote ? 'INTERNAL_NOTE' : 'REMARK',
          message: commentText.trim(),
          isInternal: isStaff && isInternalNote,
          createdAt: data?.createdAt || new Date().toISOString(),
          user: user ? { id: user.id, name: user.name, role: user.role } : undefined,
        },
      ])
      setCommentText('')
      setIsInternalNote(false)
      toast.success(t('addComment'))
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Comment could not be added'))
    }
  }

  const updateStatus = async (status: string) => {
    try {
      const { data } = await api.put<Complaint>(`/complaints/${id}/status`, {
        status,
        message: `Status changed to ${status}`,
      })
      setC((prev) => (prev ? { ...prev, status: data.status || status } : prev))
      setComments((v) => [
        ...v,
        {
          id: Date.now(),
          type: 'STATUS_CHANGE',
          message: `Status changed to ${status.replace(/_/g, ' ')}`,
          isInternal: false,
          createdAt: new Date().toISOString(),
          user: user ? { id: user.id, name: user.name, role: user.role } : undefined,
        },
      ])
      toast.success(t('statusUpdated'))
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Status update failed'))
    }
  }

  const reassign = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const { data } = await api.put<Complaint>(`/complaints/${id}/assign`, {
        departmentId: assignDeptId ? Number(assignDeptId) : undefined,
        officerId: assignOfficerId ? Number(assignOfficerId) : undefined,
        status: 'ASSIGNED',
      })
      setC((prev) =>
        prev
          ? {
              ...prev,
              status: data.status || 'ASSIGNED',
              assignedDepartmentId: data.assignedDepartmentId,
              assignedOfficerId: data.assignedOfficerId,
            }
          : prev,
      )
      setAssignOpen(false)
      toast.success(t('reassignSuccess'))
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Unable to update assignment'))
    }
  }

  const verifyUpdate = async (approved: boolean) => {
    if (!c) return
    try {
      const { data } = await api.post<Complaint>(`/complaints/${c.id}/verify`, { approved })
      setC(data)
      if (Array.isArray(data.updates)) setComments(data.updates)
      toast.success(approved ? t('verifyThanks') : t('verifyReopenedNotice'))
      window.dispatchEvent(new CustomEvent('resolveit:complaint-updated', { detail: { id: c.id } }))
    } catch (err: unknown) {
      toast.error(getApiError(err))
    }
  }

  const reopenComplaint = async () => {
    if (!reopenReason.trim()) {
      toast.error(t('reopenReasonRequired'))
      return
    }
    try {
      const { data } = await api.post<Complaint>(`/complaints/${id}/reopen`, {
        reason: reopenReason.trim(),
      })
      setC((prev) =>
        prev
          ? {
              ...prev,
              status: data.status || 'REOPENED',
              reopenCount: (prev.reopenCount || 0) + 1,
            }
          : prev,
      )
      setReopenOpen(false)
      setReopenReason('')
      toast.success(t('complaintReopened'))
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Unable to reopen complaint'))
    }
  }

  const timelineEntries = comments
    .filter((u) => isStaff || !u.isInternal)
    .filter((u) => u.type === 'STATUS_CHANGE' || u.type === 'ESCALATION' || u.type === 'REASSIGNMENT')
    .map((u) => ({
      id: u.id,
      type: u.type,
      message: u.message,
      createdAt: u.createdAt,
      actor: u.user?.name,
    }))

  const visibleMessages = comments.filter((u) => isStaff || !u.isInternal)

  if (loading) {
    return <SkeletonLoader rows={3} />
  }

  if (!c) {
    return (
      <EmptyState
        title={t('complaintNotFound')}
        message={t('tryAnotherFilter')}
        action={<SecondaryButton onClick={() => nav(-1)}>{t('back')}</SecondaryButton>}
      />
    )
  }

  return (
    <div className="space-y-5 pb-24 md:pb-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={t('back')}
          onClick={() => nav(-1)}
          className="berry-glass-strong grid h-11 w-11 place-items-center rounded-full text-[var(--text-primary)]"
        >
          <ArrowLeft size={19} />
        </button>
        <span className="font-mono text-sm font-semibold text-[var(--text-secondary)]">
          {c.complaintCode}
        </span>
        {c.aiAssigned && <AIBadge />}
      </div>

      <GlassCard strong className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl font-normal text-[var(--text-primary)] sm:text-3xl">
              {c.title || c.description}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <PriorityBadge priority={c.priority || 'MEDIUM'} />
              <span className="text-xs text-[var(--text-secondary)]">
                {getTranslatedCategory(c.category?.name, t)}
              </span>
            </div>
          </div>
          <StatusChip status={c.status} />
        </div>

        {c.description && c.title && c.description !== c.title && (
          <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">{c.description}</p>
        )}

        {c.attachments && c.attachments.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {c.attachments.map((att) => (
              <a
                key={att.id}
                href={att.filePath}
                target="_blank"
                rel="noopener noreferrer"
                className="overflow-hidden rounded-2xl border border-[var(--surface-border)]"
              >
                <img src={att.filePath} alt="" className="h-24 w-full object-cover" />
              </a>
            ))}
          </div>
        )}

        {c.latitude != null && c.longitude != null && (
          <div className="mt-5 space-y-3">
            {c.address && (
              <p className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
                <MapPin size={15} className="shrink-0" />
                <span>{c.address}</span>
              </p>
            )}
            <ComplaintLocationPreview latitude={Number(c.latitude)} longitude={Number(c.longitude)} />
            <SecondaryButton
              onClick={() =>
                window.open(
                  `https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}&zoom=18`,
                  '_blank',
                  'noopener,noreferrer',
                )
              }
            >
              <MapPin size={17} />
              <span>{t('viewLocation')}</span>
            </SecondaryButton>
          </div>
        )}

        {isStaff && c.verificationStatus === 'REVERIFY_REQUIRED' && (
          <div className="mt-5 rounded-2xl border border-[#D7B2AB] bg-[#EEDAD6]/80 p-3.5 text-sm font-medium text-[#6B2D24] dark:border-[#703C35] dark:bg-[#46231F]/80 dark:text-[#F2C3BC]">
            {t('reverifyRequiredNotice')}
          </div>
        )}

        {!isStaff && c.pendingVerification && (
          <div className="mt-5 space-y-3 rounded-2xl border border-[var(--accent)]/45 bg-[var(--surface-subtle)] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {t('verifyUpdateTitle')}
            </p>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {c.pendingVerification.stage === 'RESOLUTION_CHECK'
                ? t('verifySolvedQuestion')
                : t('verifyArrivalQuestion')}
            </p>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton className="w-auto" onClick={() => verifyUpdate(true)}>
                {c.pendingVerification.stage === 'RESOLUTION_CHECK'
                  ? t('verifyYesSolved')
                  : t('verifyYesArrival')}
              </PrimaryButton>
              <SecondaryButton className="w-auto" onClick={() => verifyUpdate(false)}>
                {t('verifyNoReverify')}
              </SecondaryButton>
            </div>
          </div>
        )}

        {isStaff && !['RESOLVED', 'CLOSED'].includes(c.status) && (
          <div className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-4">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">{t('updateStatus')}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.status !== 'IN_PROGRESS' && (
                <SecondaryButton className="w-auto" onClick={() => updateStatus('IN_PROGRESS')}>
                  {t('startWork')}
                </SecondaryButton>
              )}
              <PrimaryButton className="w-auto" onClick={() => updateStatus('RESOLVED')}>
                {t('markResolved')}
              </PrimaryButton>
              {isAdminOrAuthority && (
                <SecondaryButton className="w-auto" onClick={() => setAssignOpen(true)}>
                  {t('assignComplaint')}
                </SecondaryButton>
              )}
            </div>
          </div>
        )}

        {timelineEntries.length > 0 && (
          <div className="mt-6 border-t border-[var(--divider-subtle)] pt-6">
            <h2 className="mb-4 font-serif text-xl font-medium text-[var(--text-primary)]">
              {t('statusTimeline')}
            </h2>
            <Timeline entries={timelineEntries} />
          </div>
        )}
      </GlassCard>

      <GlassCard strong className="p-6 sm:p-8">
        <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">
          {t('conversation')}
        </h2>
        <div className="mt-4 space-y-3">
          {visibleMessages.map((x, i) => {
            const role = x.user?.role || 'COMPLAINANT'
            const isFromCitizen = role === 'COMPLAINANT'
            return (
              <div
                key={x.id || i}
                className={cx(
                  'rounded-2xl p-3.5 text-sm',
                  x.isInternal
                    ? 'border border-[#C9B382]/50 bg-[#EFE5CF]/60 text-[#5C4415] dark:bg-[#3B3019]/75 dark:text-[#F0D9A8]'
                    : isFromCitizen
                      ? 'mr-8 bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                      : 'ml-8 border border-[var(--surface-border)] bg-[var(--surface-glass)] text-[var(--text-primary)]',
                )}
              >
                <p>{x.message}</p>
                {x.user?.name && (
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {x.user.name} · {new Date(x.createdAt).toLocaleString()}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        <form onSubmit={addComment} className="mt-5">
          <label htmlFor={commentId} className="block text-sm font-semibold text-[var(--text-primary)]">
            {t('addComment')}
          </label>
          <textarea
            id={commentId}
            className="berry-input mt-2 min-h-24 resize-y"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={t('writeCommentPlaceholder')}
          />
          {isStaff && (
            <label className="mt-2.5 flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={isInternalNote}
                onChange={(e) => setIsInternalNote(e.target.checked)}
              />
              <span>{t('internalNoteLabel')}</span>
            </label>
          )}
          <PrimaryButton type="submit" className="mt-3" disabled={!commentText.trim()}>
            <Send size={17} />
            <span>{t('addComment')}</span>
          </PrimaryButton>
        </form>
      </GlassCard>

      {(c.status === 'RESOLVED' || (c.status === 'CLOSED' && !c.feedback?.length)) && !isStaff && (
        <div className="berry-glass-strong fixed bottom-20 left-3 right-3 z-[1100] flex gap-2 rounded-full p-2 md:bottom-6 md:left-72 md:right-8">
          <PrimaryButton className="flex-1" onClick={() => nav(`/feedback?complaintId=${c.id}`)}>
            {t('confirmAndRate')}
          </PrimaryButton>
          {c.status === 'RESOLVED' && (
            <SecondaryButton className="flex-1" onClick={() => setReopenOpen(true)}>
              {t('reopen')}
            </SecondaryButton>
          )}
        </div>
      )}

      <BottomSheet open={reopenOpen} title={t('reopen')} onClose={() => setReopenOpen(false)}>
        <p className="mb-3 rounded-2xl border border-[#D7B2AB] bg-[#EEDAD6]/80 p-3 text-xs text-[#6B2D24] dark:border-[#703C35] dark:bg-[#46231F]/80 dark:text-[#F2C3BC]">
          {t('reopenWarning')}
        </p>
        <label htmlFor={reopenId} className="block text-sm font-semibold text-[var(--text-primary)]">
          {t('reopenReasonPlaceholder')}
        </label>
        <textarea
          id={reopenId}
          className="berry-input mt-2 min-h-24 resize-y"
          value={reopenReason}
          onChange={(e) => setReopenReason(e.target.value)}
          placeholder={t('reopenReasonPlaceholder')}
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <SecondaryButton onClick={() => setReopenOpen(false)}>{t('close')}</SecondaryButton>
          <PrimaryButton onClick={reopenComplaint}>{t('reopen')}</PrimaryButton>
        </div>
      </BottomSheet>

      <Modal open={assignOpen} title={t('assignComplaint')} onClose={() => setAssignOpen(false)}>
        <form onSubmit={reassign} className="space-y-4">
          <div>
            <label htmlFor={deptSelectId} className="block text-sm font-semibold text-[var(--text-primary)]">
              {t('department')}
            </label>
            <select
              id={deptSelectId}
              className="berry-input mt-1.5"
              value={assignDeptId}
              onChange={(e) => setAssignDeptId(e.target.value)}
            >
              <option value="">{t('selectDepartment')}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={officerSelectId} className="block text-sm font-semibold text-[var(--text-primary)]">
              {t('officer')}
            </label>
            <select
              id={officerSelectId}
              className="berry-input mt-1.5"
              value={assignOfficerId}
              onChange={(e) => setAssignOfficerId(e.target.value)}
            >
              <option value="">{t('selectOfficer')}</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <SecondaryButton onClick={() => setAssignOpen(false)}>{t('cancel')}</SecondaryButton>
            <PrimaryButton type="submit">{t('save')}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export function FeedbackPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { search } = useLocation()
  const complaintId = new URLSearchParams(search).get('complaintId')
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const commentId = useId()

  const submit = async () => {
    if (!rating || submitting) return
    setSubmitting(true)
    try {
      if (complaintId) {
        await api.post(`/complaints/${complaintId}/feedback`, {
          rating,
          comment: comment.trim(),
        })
      }
      toast.success(t('feedbackSubmitted'))
      nav(complaintId ? `/complaints/${complaintId}` : '/home')
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Could not submit feedback'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <GlassCard strong className="p-6 sm:p-8">
        <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)]">
          {t('howWasService')}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{t('feedbackSubtitle')}</p>
        <div className="mt-6">
          <StarRating value={rating} onChange={setRating} label={t('howWasService')} />
        </div>
        <label htmlFor={commentId} className="mt-6 block text-sm font-semibold text-[var(--text-primary)]">
          {t('additionalComment')}{' '}
          <span className="font-normal text-[var(--text-muted)]">{t('optional')}</span>
        </label>
        <textarea
          id={commentId}
          className="berry-input mt-2 min-h-28 resize-y"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t('feedbackPlaceholder')}
        />
        <div className="mt-6">
          <PrimaryButton disabled={!rating || submitting} onClick={submit}>
            {t('submitFeedback')}
          </PrimaryButton>
        </div>
      </GlassCard>
    </div>
  )
}

interface NotificationView {
  id: number
  title: string
  text: string
  time: string
  read: boolean
  isEarlier?: boolean
}

export function NotificationsPage() {
  const { t } = useTranslation()
  const { refreshUnread } = useAuth()
  const [items, setItems] = useState<NotificationView[]>([])

  useEffect(() => {
    api
      .get<NotificationRecord[]>('/notifications')
      .then((r) => {
        if (Array.isArray(r.data)) {
          setItems(
            r.data.map((n) => {
              const ageHours = (Date.now() - new Date(n.createdAt).getTime()) / 3600000
              return {
                id: n.id,
                title: n.complaintId ? `#${n.complaintId}` : t('notifications'),
                text: n.message,
                time: new Date(n.createdAt).toLocaleString(),
                read: n.isRead,
                isEarlier: ageHours >= 24,
              }
            }),
          )
        }
      })
      .catch(() => setItems([]))
  }, [t])

  const markRead = (id: number) => {
    setItems((v) => v.map((n) => (n.id === id ? { ...n, read: true } : n)))
    api
      .put(`/notifications/${id}/read`)
      .then(() => refreshUnread())
      .catch(() => {})
  }

  const markAllRead = () => {
    items.filter((x) => !x.read).forEach((x) => api.put(`/notifications/${x.id}/read`).catch(() => {}))
    setItems((v) => v.map((x) => ({ ...x, read: true })))
    refreshUnread()
  }

  const todayItems = items.filter((x) => !x.isEarlier)
  const earlierItems = items.filter((x) => x.isEarlier)

  const renderGroup = (label: string, group: NotificationView[]) => {
    if (!group.length) return null
    return (
      <section>
        <h2 className="mt-6 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </h2>
        <div className="mt-2 space-y-2.5">
          {group.map((x) => (
            <button
              type="button"
              key={x.id}
              onClick={() => markRead(x.id)}
              className={cx(
                'berry-glass flex w-full gap-3 rounded-3xl p-4 text-left hover:bg-[var(--surface-hover)]',
                !x.read && 'ring-1 ring-[var(--accent)]/45',
              )}
            >
              <span
                className={cx(
                  'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full',
                  x.read ? 'bg-[var(--text-muted)]/40' : 'bg-[var(--accent)]',
                )}
              />
              <div>
                <b className="text-sm text-[var(--text-primary)]">{x.title}</b>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">{x.text}</p>
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">{x.time}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
          {t('notifications')}
        </h1>
        <button
          type="button"
          onClick={markAllRead}
          className="text-sm font-semibold text-[var(--accent-text)] hover:underline"
        >
          {t('markAllRead')}
        </button>
      </div>

      <SecondaryButton
        onClick={() => {
          if (typeof Notification !== 'undefined') Notification.requestPermission()
        }}
      >
        <Bell size={18} />
        <span>{t('enableBrowserNotifications')}</span>
      </SecondaryButton>

      {items.length === 0 ? (
        <EmptyState title={t('noNotifications')} />
      ) : (
        <>
          {renderGroup(t('today'), todayItems)}
          {renderGroup(t('earlier'), earlierItems)}
        </>
      )}
    </div>
  )
}

export function ProfilePage() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const nav = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success(t('loggedOut'))
    nav('/')
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <GlassCard strong className="p-6 sm:p-8">
        <div className="text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[var(--surface-subtle)] text-[var(--accent-text)]">
            <CircleUserRound size={42} />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-normal text-[var(--text-primary)]">
            {user?.name || t('demoCitizen')}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {user?.role?.replace(/_/g, ' ') || t('complainant')}
          </p>
          {user?.email && <p className="mt-1 text-xs text-[var(--text-muted)]">{user.email}</p>}
        </div>

        <div className="mt-6">
          <PrimaryButton
            type="button"
            onClick={handleLogout}
            className="bg-[#8E352B] text-white hover:bg-[#7A2C23] dark:bg-[#B84A3E] dark:text-white dark:hover:bg-[#A33E33]"
          >
            <LogOut size={18} />
            <span>{t('logout')}</span>
          </PrimaryButton>
        </div>
      </GlassCard>
    </div>
  )
}
