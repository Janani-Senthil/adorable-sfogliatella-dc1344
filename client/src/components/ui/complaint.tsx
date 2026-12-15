import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Camera, Check, Clock, ImagePlus, MapPin, Star, X } from 'lucide-react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { useTranslation } from 'react-i18next'
import { compressImageFile, formatRelativeTime, formatSlaCountdown, getTranslatedCategory } from '../../lib/api'
import type { Complaint } from '../../lib/types'
import { useTheme } from '../../context/theme-store'
import { cx } from '../cx'
import { AIBadge, GlassCard, PriorityBadge, StatusChip } from './primitives'

export function ComplaintCard({
  item,
  compact = false,
}: {
  item: Complaint
  compact?: boolean
}) {
  const { t } = useTranslation()
  const sla = formatSlaCountdown(item.slaDeadline)
  const isClosedOrResolved = ['RESOLVED', 'CLOSED'].includes(item.status)
  const firstImage = item.attachments?.find((a) => a.fileType?.startsWith('image/'))

  return (
    <Link
      to={`/complaints/${item.id}`}
      className={cx(
        'berry-glass group block shrink-0 rounded-3xl p-5 hover:bg-[var(--surface-hover)] active:scale-[0.99]',
        compact ? 'w-[285px] snap-start' : 'w-full',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
              {item.complaintCode || `RIT-${item.id}`}
            </span>
            {item.aiAssigned && <AIBadge />}
          </div>
          <h3 className="mt-1.5 truncate font-serif text-lg font-medium text-[var(--text-primary)] group-hover:underline">
            {item.title || item.description}
          </h3>
        </div>
        {firstImage ? (
          <img
            src={firstImage.filePath}
            alt=""
            loading="lazy"
            className="h-14 w-14 shrink-0 rounded-2xl border border-[var(--surface-border)] object-cover"
          />
        ) : (
          <StatusChip status={item.status || 'REGISTERED'} />
        )}
      </div>

      {firstImage && (
        <div className="mt-3">
          <StatusChip status={item.status || 'REGISTERED'} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-[var(--text-secondary)]">
          {getTranslatedCategory(item.category?.name, t)}
        </span>
        <PriorityBadge priority={item.priority || 'MEDIUM'} />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--divider-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
        <span>
          {t('updatedPrefix')} {item.updatedAt ? formatRelativeTime(item.updatedAt) : '2h ago'}
        </span>
        {item.slaDeadline && !isClosedOrResolved && (
          <span
            className={cx(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
              sla.overdue
                ? 'bg-[#EEDAD6] text-[#6D2E25] dark:bg-[#46231F] dark:text-[#F2C3BC]'
                : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]',
            )}
          >
            <Clock size={11} aria-hidden="true" />
            {sla.overdue ? `${t('overdue')} (${sla.label})` : `${t('slaIn')} ${sla.label}`}
          </span>
        )}
      </div>
    </Link>
  )
}

export interface TimelineEntry {
  id?: number | string
  type: string
  message: string
  createdAt: string
  actor?: string
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (!entries.length) return null
  return (
    <ol className="relative space-y-5 border-l border-[var(--divider-subtle)] pl-6">
      {entries.map((u, i) => (
        <li key={u.id ?? i} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[31px] top-0.5 grid h-6 w-6 place-items-center rounded-full border border-[var(--surface-border-strong)] bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-xs"
          >
            <Check size={12} />
          </span>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <b className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              {u.type.replace(/_/g, ' ')}
            </b>
            <time className="text-xs text-[var(--text-secondary)]">
              {new Date(u.createdAt).toLocaleString()}
            </time>
          </div>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">{u.message}</p>
          {u.actor && <p className="mt-0.5 text-xs text-[var(--text-muted)]">{u.actor}</p>}
        </li>
      ))}
    </ol>
  )
}

export function ProgressBar({ step, total }: { step: number; total: number }) {
  const { t } = useTranslation()
  const pct = Math.round((step / total) * 100)
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs font-semibold text-[var(--text-secondary)]">
        <span>
          {t('stepLabel')} {step} {t('ofLabel')} {total}
        </span>
        <span>{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={total}
        className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]"
      >
        <div
          className="h-full rounded-full bg-[var(--btn-primary)] transition-all duration-300"
          style={{ width: `${(step / total) * 100}%` }}
        />
      </div>
    </div>
  )
}

export function StepWizard({
  step,
  total,
  onBack,
  children,
}: {
  step: number
  total: number
  onBack: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="berry-glass-strong inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
        >
          <span>←</span>
          <span>{t('back')}</span>
        </button>
        <div className="flex-1">
          <ProgressBar step={step} total={total} />
        </div>
      </div>
      {children}
    </div>
  )
}

export interface UploadedPhoto {
  name: string
  url: string
  file: File
}

export function PhotoUploader({
  files,
  onChange,
  max = 5,
}: {
  files: UploadedPhoto[]
  onChange: (next: UploadedPhoto[]) => void
  max?: number
}) {
  const { t } = useTranslation()

  const handleFiles = async (list: FileList | null) => {
    if (!list) return
    const incoming = Array.from(list).slice(0, Math.max(0, max - files.length))
    const processed = await Promise.all(
      incoming.map(async (f) => {
        const compressed = await compressImageFile(f)
        return {
          name: compressed.name,
          url: URL.createObjectURL(compressed),
          file: compressed,
        }
      }),
    )
    onChange([...files, ...processed].slice(0, max))
  }

  return (
    <div>
      <GlassCard className="border-2 border-dashed border-[var(--accent)]/45 p-6 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)]">
          <Camera size={26} />
        </div>
        <p className="mt-3 font-serif text-lg font-medium text-[var(--text-primary)]">{t('addUpToImages')}</p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('addPhotosHint')}</p>
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--btn-primary)] px-5 text-sm font-semibold text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)]">
            <Camera size={17} />
            <input
              className="sr-only"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <span>{t('takePhoto')}</span>
          </label>
          <label className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface-subtle)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)]">
            <ImagePlus size={17} />
            <input
              className="sr-only"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFiles(e.target.files)}
            />
            <span>{t('chooseGallery')}</span>
          </label>
        </div>
      </GlassCard>

      {files.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {files.map((f, i) => (
            <div key={f.url} className="relative overflow-hidden rounded-2xl border border-[var(--surface-border)]">
              <img src={f.url} alt={f.name} className="h-24 w-full object-cover" />
              <button
                type="button"
                aria-label={`${t('removePhoto')}: ${f.name}`}
                onClick={() => onChange(files.filter((_, idx) => idx !== i))}
                className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-full bg-[#2B2F2C]/80 text-white"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const sagePinIcon = L.divIcon({
  className: 'berry-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:999px;background:#2F3331;border:3px solid #F5F6F3;box-shadow:0 4px 12px rgba(43,47,44,0.35);display:grid;place-items:center;"><div style="width:8px;height:8px;border-radius:999px;background:#C9CEC7;"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

function PinClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

function MapViewSync({ latitude, longitude }: { latitude: number; longitude: number }) {
  const map = useMap()
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 100)
    return () => clearTimeout(id)
  }, [map])
  useEffect(() => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return
    map.setView([latitude, longitude], map.getZoom(), { animate: true })
  }, [map, latitude, longitude])
  return null
}

export function ComplaintLocationPreview({
  latitude,
  longitude,
  height = 200,
}: {
  latitude: number
  longitude: number
  height?: number
}) {
  const { resolved } = useTheme()
  const tileStyle = resolved === 'dark' ? 'dark_all' : 'light_all'
  const position = useMemo<[number, number]>(() => [latitude, longitude], [latitude, longitude])
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--surface-border)] shadow-sm">
      <MapContainer
        center={position}
        zoom={15}
        scrollWheelZoom={false}
        style={{ height, width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={`https://{s}.basemaps.cartocdn.com/${tileStyle}/{z}/{x}/{y}{r}.png`}
        />
        <Marker position={position} icon={sagePinIcon} />
        <MapViewSync latitude={latitude} longitude={longitude} />
      </MapContainer>
    </div>
  )
}

export function MapPinPicker({
  latitude,
  longitude,
  onChange,
  height = 280,
}: {
  latitude: number
  longitude: number
  onChange: (lat: number, lng: number) => void
  height?: number
}) {
  const { resolved } = useTheme()
  const tileStyle = resolved === 'dark' ? 'dark_all' : 'light_all'
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])
  const position = useMemo<[number, number]>(() => [latitude, longitude], [latitude, longitude])

  const eventHandlers = useMemo(
    () => ({
      dragend(e: L.DragEndEvent) {
        const marker = e.target as L.Marker
        const pos = marker.getLatLng()
        onChangeRef.current(pos.lat, pos.lng)
      },
    }),
    [],
  )

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--surface-border)] shadow-sm">
      <MapContainer center={position} zoom={13} style={{ height, width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={`https://{s}.basemaps.cartocdn.com/${tileStyle}/{z}/{x}/{y}{r}.png`}
        />
        <Marker
          position={position}
          draggable
          icon={sagePinIcon}
          eventHandlers={eventHandlers}
        />
        <MapViewSync latitude={latitude} longitude={longitude} />
        <PinClickHandler onPick={(lat, lng) => onChangeRef.current(lat, lng)} />
      </MapContainer>
      <div className="flex items-center justify-between bg-[var(--surface-subtle)] px-4 py-2 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1">
          <MapPin size={13} />
          {Number.isFinite(latitude) ? latitude.toFixed(5) : '—'},{' '}
          {Number.isFinite(longitude) ? longitude.toFixed(5) : '—'}
        </span>
      </div>
    </div>
  )
}

export function StarRating({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (v: number) => void
  label: string
}) {
  const labels = ['1 / 5', '2 / 5', '3 / 5', '4 / 5', '5 / 5']
  return (
    <div role="radiogroup" aria-label={label} className="flex justify-between gap-2">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = value >= star
        const selected = value === star
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={labels[star - 1]}
            onClick={() => onChange(star)}
            className={cx(
              'berry-glass grid h-14 flex-1 place-items-center rounded-2xl transition-transform active:scale-95',
              selected && 'ring-2 ring-[var(--accent)] bg-[var(--surface-hover)]',
            )}
          >
            <Star
              size={26}
              className={
                active
                  ? 'fill-[var(--accent)] text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)]/55'
              }
            />
          </button>
        )
      })}
    </div>
  )
}
