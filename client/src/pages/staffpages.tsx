import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { CircleMarker, MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  Crosshair,
  Download,
  FileSpreadsheet,
  Flame,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { api, getApiError, getTranslatedCategory } from '../lib/api'
import {
  ADMIN_ROLES,
  type Category,
  type Complaint,
  type DashboardCharts,
  type DashboardStats,
  type Department,
  type MapPoint,
  type User,
} from '../lib/types'
import { useAuth } from '../context/auth-store'
import { useTheme } from '../context/theme-store'
import {
  BottomSheet,
  ChartCard,
  ComplaintCard,
  ConfirmDialog,
  DataTable,
  EmptyState,
  GlassCard,
  Modal,
  PrimaryButton,
  PriorityBadge,
  SecondaryButton,
  SkeletonLoader,
  StatCard,
  StatusChip,
  type Column,
} from '../components/ui'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)

function priorityPinColor(priority: string) {
  switch (priority.toUpperCase()) {
    case 'URGENT':
      return '#A84237'
    case 'HIGH':
      return '#B56535'
    case 'MEDIUM':
      return '#A6812C'
    default:
      return '#5E7A68'
  }
}

function makePriorityIcon(priority: string) {
  const bg = priorityPinColor(priority)
  return L.divIcon({
    className: 'berry-hotspot-pin',
    html: `<div style="width:24px;height:24px;border-radius:999px;background:${bg};border:3px solid #F5F6F3;box-shadow:0 4px 12px rgba(0,0,0,0.35);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
}

export function DashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { resolved } = useTheme()
  const nav = useNavigate()
  const admin = ADMIN_ROLES.includes(user?.role || '')
  const isAuthority = user?.role === 'HIGHER_AUTHORITY'

  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    overdue: 0,
  })
  const [charts, setCharts] = useState<DashboardCharts | null>(null)
  const [items, setItems] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([
      api.get<DashboardStats>('/dashboard/stats'),
      api.get<DashboardCharts>('/dashboard/charts'),
      api.get<{ items: Complaint[] }>('/complaints', { params: { limit: 10 } }),
    ])
      .then(([sRes, cRes, lRes]) => {
        if (sRes.status === 'fulfilled' && typeof sRes.value.data?.total === 'number') {
          setStats(sRes.value.data)
        }
        if (cRes.status === 'fulfilled' && cRes.value.data?.category) {
          setCharts(cRes.value.data)
        }
        if (lRes.status === 'fulfilled' && Array.isArray(lRes.value.data?.items)) {
          setItems(lRes.value.data.items)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const textColor = resolved === 'dark' ? '#EEF1EC' : '#2B2F2C'
  const gridColor = resolved === 'dark' ? 'rgba(228,231,225,0.12)' : 'rgba(43,47,44,0.1)'

  const columns: Column<Complaint>[] = [
    {
      key: 'code',
      header: 'ID',
      render: (row) => <span className="font-mono text-xs font-semibold">{row.complaintCode}</span>,
    },
    {
      key: 'title',
      header: t('complaints'),
      render: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{row.title || row.description}</p>
          <p className="text-xs text-[var(--text-secondary)]">
            {getTranslatedCategory(row.category?.name, t)}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: t('priority'),
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'status',
      header: t('trackStatus'),
      render: (row) => <StatusChip status={row.status} />,
    },
  ]

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
          {isAuthority ? t('authorityWorkspace') : admin ? t('administration') : t('officerWorkspace')}
        </p>
        <h1 className="mt-1 font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
          {admin ? t('serviceOverview') : t('assignedComplaints')}
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label={t('total')} value={stats.total} tone="dark" />
        <StatCard label={t('pending')} value={stats.pending} tone="neutral" />
        <StatCard label={t('inProgress')} value={stats.inProgress} tone="amber" />
        <StatCard label={t('resolved')} value={stats.resolved} tone="sage" />
        <StatCard label={t('overdue')} value={stats.overdue} tone="terracotta" />
      </div>

      {charts && (charts.category.length > 0 || charts.status.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title={t('chartsCategoryTitle')}>
            <div className="h-64">
              <Bar
                data={{
                  labels: charts.category.map((x) => getTranslatedCategory(x.name, t)),
                  datasets: [
                    {
                      label: t('complaints'),
                      data: charts.category.map((x) => x.count),
                      backgroundColor: resolved === 'dark' ? '#7FA38B' : '#5E7A68',
                      borderRadius: 10,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { ticks: { color: textColor }, grid: { display: false } },
                    y: { ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } },
                  },
                }}
              />
            </div>
          </ChartCard>

          <ChartCard title={t('chartsStatusTitle')}>
            <div className="mx-auto h-64 max-w-xs">
              <Doughnut
                data={{
                  labels: charts.status.map((x) => x.name.replace(/_/g, ' ')),
                  datasets: [
                    {
                      data: charts.status.map((x) => x.count),
                      backgroundColor: [
                        '#5E7A68',
                        '#456B8A',
                        '#C99E48',
                        '#3E6A4E',
                        '#6E7067',
                        '#A84237',
                        '#7F689E',
                      ],
                      borderWidth: 0,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: textColor, boxWidth: 12, padding: 12 },
                    },
                  },
                }}
              />
            </div>
          </ChartCard>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">{t('recent')}</h2>
          <Link to="/complaints" className="text-sm font-semibold text-[var(--accent-text)] hover:underline">
            {t('viewAll')}
          </Link>
        </div>

        {loading ? (
          <SkeletonLoader rows={3} />
        ) : items.length === 0 ? (
          <EmptyState title={t('noComplaintsFound')} />
        ) : (
          <DataTable
            caption={t('recent')}
            rows={items}
            columns={columns}
            rowKey={(r) => r.id}
            onRowClick={(r) => nav(`/complaints/${r.id}`)}
            renderMobileCard={(r) => <ComplaintCard item={r} />}
          />
        )}
      </section>
    </div>
  )
}

export function EscalationsPage() {
  const { t } = useTranslation()
  const [items, setItems] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<{ items: Complaint[] }>('/complaints', { params: { status: 'ESCALATED', limit: 50 } })
      .then((r) => setItems(r.data.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-5">
      <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
        {t('escalations')}
      </h1>
      {loading ? (
        <SkeletonLoader rows={3} />
      ) : items.length === 0 ? (
        <EmptyState title={t('noComplaintsFound')} message={t('tryAnotherFilter')} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((c) => (
            <ComplaintCard key={c.id} item={c} />
          ))}
        </div>
      )}
    </div>
  )
}

function MapBoundsController({
  points,
  selected,
  recenterTick,
}: {
  points: MapPoint[]
  selected: MapPoint | null
  recenterTick: number
}) {
  const map = useMap()

  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 100)
    return () => clearTimeout(id)
  }, [map])

  useEffect(() => {
    const valid = points.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    if (valid.length === 0) return
    if (valid.length === 1) {
      map.setView([valid[0].lat, valid[0].lng], 15, { animate: true })
      return
    }
    const bounds = L.latLngBounds(valid.map((p) => [p.lat, p.lng] as [number, number]))
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true })
  }, [map, points, recenterTick])

  useEffect(() => {
    if (selected && Number.isFinite(selected.lat) && Number.isFinite(selected.lng)) {
      map.setView([selected.lat, selected.lng], Math.max(map.getZoom(), 15), { animate: true })
    }
  }, [map, selected])

  return null
}

export function HotspotMapPage() {
  const { t } = useTranslation()
  const { resolved } = useTheme()
  const nav = useNavigate()
  const [points, setPoints] = useState<MapPoint[]>([])
  const [selected, setSelected] = useState<MapPoint | null>(null)
  const [showHeat, setShowHeat] = useState(true)
  const [recenterTick, setRecenterTick] = useState(0)

  useEffect(() => {
    api
      .get<MapPoint[]>('/map/complaints')
      .then((r) => setPoints(Array.isArray(r.data) ? r.data : []))
      .catch(() => setPoints([]))
  }, [])

  const tileStyle = resolved === 'dark' ? 'dark_all' : 'light_all'

  // Group any complaints within ~30m of the selected pin so overlapping markers are all accessible
  const nearbyAtSelected = selected
    ? points.filter(
        (p) =>
          Math.abs(p.lat - selected.lat) < 0.0003 &&
          Math.abs(p.lng - selected.lng) < 0.0003,
      )
    : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
            {t('hotspotMap')}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {points.length} {t('complaints').toLowerCase()}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {points.length > 0 && (
            <button
              type="button"
              onClick={() => setRecenterTick((v) => v + 1)}
              className="berry-glass-strong inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
            >
              <Crosshair size={16} />
              <span>Fit pins</span>
            </button>
          )}
          <button
            type="button"
            aria-pressed={showHeat}
            onClick={() => setShowHeat(!showHeat)}
            className="berry-glass-strong inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
          >
            <Flame size={16} className={showHeat ? 'text-[#B56535]' : ''} />
            <span>{t('heatmapToggle')}</span>
          </button>
        </div>
      </div>

      {points.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {points.map((p) => (
            <button
              key={`pill-${p.id}`}
              type="button"
              onClick={() => setSelected(p)}
              className="berry-glass inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-full px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: priorityPinColor(p.priority) }}
              />
              <span className="font-mono">{p.code}</span>
              <span className="max-w-[140px] truncate text-[var(--text-secondary)]">{p.title}</span>
            </button>
          ))}
        </div>
      )}

      <div className="relative h-[calc(100vh-240px)] min-h-[420px] overflow-hidden rounded-3xl border border-[var(--surface-border)] shadow-sm">
        <MapContainer center={[12.8709, 80.2199]} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url={`https://{s}.basemaps.cartocdn.com/${tileStyle}/{z}/{x}/{y}{r}.png`}
          />
          <MapBoundsController points={points} selected={selected} recenterTick={recenterTick} />
          {showHeat &&
            points.map((p) => (
              <CircleMarker
                key={`heat-${p.id}`}
                center={[p.lat, p.lng]}
                radius={p.priority === 'URGENT' ? 28 : p.priority === 'HIGH' ? 22 : 16}
                pathOptions={{
                  color: 'transparent',
                  fillColor: priorityPinColor(p.priority),
                  fillOpacity: 0.28,
                }}
              />
            ))}
          {points.map((p) => (
            <Marker
              key={p.id}
              position={[p.lat, p.lng]}
              icon={makePriorityIcon(p.priority)}
              eventHandlers={{ click: () => setSelected(p) }}
            />
          ))}
        </MapContainer>

        <BottomSheet
          open={Boolean(selected)}
          title={selected?.title || t('complaintLocation')}
          onClose={() => setSelected(null)}
        >
          {selected && (
            <div className="space-y-3">
              {nearbyAtSelected.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {nearbyAtSelected.map((np) => (
                    <button
                      key={np.id}
                      type="button"
                      onClick={() => setSelected(np)}
                      className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                        np.id === selected.id
                          ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                          : 'border border-[var(--surface-border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {np.code}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold text-[var(--text-secondary)]">
                  {selected.code}
                </p>
                {selected.clusterId && (
                  <span className="rounded-full bg-[#EFE3CA] px-2.5 py-0.5 text-xs font-semibold text-[#5C4415] dark:bg-[#433519] dark:text-[#F0D9A8]">
                    {t('recurringHotspot')}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <StatusChip status={selected.status} />
                <PriorityBadge priority={selected.priority} />
              </div>
              <p className="text-sm text-[var(--text-secondary)]">
                {getTranslatedCategory(selected.category, t)} · {selected.lat.toFixed(5)},{' '}
                {selected.lng.toFixed(5)}
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <SecondaryButton onClick={() => setSelected(null)}>{t('close')}</SecondaryButton>
                <PrimaryButton onClick={() => nav(`/complaints/${selected.id}`)}>
                  {t('openComplaint')}
                </PrimaryButton>
              </div>
            </div>
          )}
        </BottomSheet>
      </div>
    </div>
  )
}

export function ReportsPage() {
  const { t } = useTranslation()
  const [downloading, setDownloading] = useState<'pdf' | 'xlsx' | null>(null)

  const downloadReport = async (format: 'pdf' | 'xlsx') => {
    setDownloading(format)
    try {
      const response = await api.get<Blob>(`/reports/export?format=${format}`, {
        responseType: 'blob',
      })
      const url = URL.createObjectURL(response.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `resolveit-report.${format}`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Downloaded ${format.toUpperCase()}`)
    } catch (err: unknown) {
      toast.error(getApiError(err, 'Export failed'))
    } finally {
      setDownloading(null)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
        {t('reports')}
      </h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassCard strong className="flex flex-col justify-between gap-4 p-6">
          <div>
            <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">
              {t('exportPdf')}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Summary of total complaints, SLA breaches, and overdue queues.
            </p>
          </div>
          <PrimaryButton disabled={downloading !== null} onClick={() => downloadReport('pdf')}>
            <Download size={18} />
            <span>{t('exportPdf')}</span>
          </PrimaryButton>
        </GlassCard>

        <GlassCard strong className="flex flex-col justify-between gap-4 p-6">
          <div>
            <h2 className="font-serif text-2xl font-normal text-[var(--text-primary)]">
              {t('exportExcel')}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Spreadsheet export with complaint codes, resolution days, and ratings.
            </p>
          </div>
          <SecondaryButton disabled={downloading !== null} onClick={() => downloadReport('xlsx')}>
            <FileSpreadsheet size={18} />
            <span>{t('exportExcel')}</span>
          </SecondaryButton>
        </GlassCard>
      </div>
    </div>
  )
}

export function AdminUsersPage() {
  const { t } = useTranslation()
  const [users, setUsers] = useState<User[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'OFFICER',
    departmentId: '',
    password: '',
    isActive: true,
  })

  const nameId = useId()
  const emailId = useId()
  const roleId = useId()
  const deptId = useId()
  const passId = useId()

  const load = () => {
    setLoading(true)
    Promise.all([api.get<User[]>('/users'), api.get<Department[]>('/departments')])
      .then(([u, d]) => {
        setUsers(Array.isArray(u.data) ? u.data : [])
        setDepartments(Array.isArray(d.data) ? d.data : [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([api.get<User[]>('/users'), api.get<Department[]>('/departments')])
      .then(([u, d]) => {
        if (!cancelled) {
          setUsers(Array.isArray(u.data) ? u.data : [])
          setDepartments(Array.isArray(d.data) ? d.data : [])
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const openNew = () => {
    setEditing(null)
    setForm({
      name: '',
      email: '',
      phone: '',
      role: 'OFFICER',
      departmentId: '',
      password: '',
      isActive: true,
    })
    setModalOpen(true)
  }

  const openEdit = (u: User) => {
    setEditing(u)
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: String(u.role),
      departmentId: u.departmentId ? String(u.departmentId) : '',
      password: '',
      isActive: u.isActive ?? true,
    })
    setModalOpen(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/users/${editing.id}`, {
          name: form.name,
          phone: form.phone || null,
          role: form.role,
          departmentId: form.departmentId ? Number(form.departmentId) : null,
          isActive: form.isActive,
          ...(form.password ? { password: form.password } : {}),
        })
      } else {
        await api.post('/users', {
          ...form,
          departmentId: form.departmentId ? Number(form.departmentId) : null,
        })
      }
      setModalOpen(false)
      toast.success(t('saveChanges'))
      load()
    } catch (err: unknown) {
      toast.error(getApiError(err))
    }
  }

  const columns: Column<User>[] = [
    { key: 'name', header: t('fullName'), render: (u) => <b>{u.name}</b> },
    { key: 'email', header: t('email'), render: (u) => u.email },
    { key: 'role', header: t('role'), render: (u) => u.role.replace(/_/g, ' ') },
    {
      key: 'dept',
      header: t('department'),
      render: (u) => u.department?.name || '—',
    },
    {
      key: 'actions',
      header: '',
      render: (u) => (
        <button
          type="button"
          onClick={() => openEdit(u)}
          aria-label={`${t('edit')} ${u.name}`}
          className="grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--surface-hover)]"
        >
          <Pencil size={15} />
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
          {t('manageUsers')}
        </h1>
        <PrimaryButton className="w-auto" onClick={openNew}>
          <Plus size={17} />
          <span>{t('addNew')}</span>
        </PrimaryButton>
      </div>

      {loading ? (
        <SkeletonLoader rows={3} />
      ) : (
        <DataTable
          caption={t('manageUsers')}
          rows={users}
          columns={columns}
          rowKey={(u) => u.id}
          renderMobileCard={(u) => (
            <GlassCard className="flex items-center justify-between p-4">
              <div>
                <b className="text-[var(--text-primary)]">{u.name}</b>
                <p className="text-xs text-[var(--text-secondary)]">{u.email}</p>
                <p className="mt-1 text-xs font-semibold text-[var(--accent-text)]">
                  {u.role.replace(/_/g, ' ')}
                </p>
              </div>
              <SecondaryButton className="w-auto" onClick={() => openEdit(u)}>
                {t('edit')}
              </SecondaryButton>
            </GlassCard>
          )}
        />
      )}

      <Modal
        open={modalOpen}
        title={editing ? t('edit') : t('addNew')}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={save} className="space-y-4">
          <div>
            <label htmlFor={nameId} className="block text-sm font-semibold">
              {t('fullName')}
            </label>
            <input
              id={nameId}
              required
              className="berry-input mt-1"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          {!editing && (
            <div>
              <label htmlFor={emailId} className="block text-sm font-semibold">
                {t('email')}
              </label>
              <input
                id={emailId}
                required
                type="email"
                className="berry-input mt-1"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          )}
          <div>
            <label htmlFor={roleId} className="block text-sm font-semibold">
              {t('role')}
            </label>
            <select
              id={roleId}
              className="berry-input mt-1"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="COMPLAINANT">COMPLAINANT</option>
              <option value="OFFICER">OFFICER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="HIGHER_AUTHORITY">HIGHER_AUTHORITY</option>
            </select>
          </div>
          <div>
            <label htmlFor={deptId} className="block text-sm font-semibold">
              {t('department')}
            </label>
            <select
              id={deptId}
              className="berry-input mt-1"
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            >
              <option value="">—</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={passId} className="block text-sm font-semibold">
              {t('password')} {editing ? `(${t('optional')})` : ''}
            </label>
            <input
              id={passId}
              type="password"
              required={!editing}
              className="berry-input mt-1"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>{t('cancel')}</SecondaryButton>
            <PrimaryButton type="submit">{t('save')}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export function AdminDepartmentsPage() {
  const { t } = useTranslation()
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null)
  const inputId = useId()

  const load = () => {
    setLoading(true)
    api
      .get<Department[]>('/departments')
      .then((r) => setDepartments(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let cancelled = false
    api
      .get<Department[]>('/departments')
      .then((r) => {
        if (!cancelled) setDepartments(Array.isArray(r.data) ? r.data : [])
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const addDepartment = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    try {
      await api.post('/departments', { name: name.trim() })
      setName('')
      toast.success(t('saveChanges'))
      load()
    } catch (err: unknown) {
      toast.error(getApiError(err))
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    try {
      await api.delete(`/departments/${deleteTarget.id}`)
      setDeleteTarget(null)
      toast.success(t('delete'))
      load()
    } catch (err: unknown) {
      toast.error(getApiError(err))
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
        {t('manageDepartments')}
      </h1>

      <GlassCard strong className="p-4">
        <form onSubmit={addDepartment} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor={inputId} className="sr-only">
            {t('department')}
          </label>
          <input
            id={inputId}
            className="berry-input flex-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('department')}
          />
          <PrimaryButton type="submit" className="sm:w-auto">
            <Plus size={17} />
            <span>{t('addNew')}</span>
          </PrimaryButton>
        </form>
      </GlassCard>

      {loading ? (
        <SkeletonLoader rows={3} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {departments.map((d) => (
            <GlassCard key={d.id} className="flex items-center justify-between p-5">
              <div>
                <b className="font-serif text-lg font-medium text-[var(--text-primary)]">{d.name}</b>
                <p className="text-xs text-[var(--text-secondary)]">
                  {d._count?.complaints ?? 0} {t('complaints')}
                </p>
              </div>
              <button
                type="button"
                aria-label={`${t('delete')} ${d.name}`}
                onClick={() => setDeleteTarget(d)}
                className="grid h-10 w-10 place-items-center rounded-full text-[#8E352B] hover:bg-[var(--surface-hover)] dark:text-[#EB877B]"
              >
                <Trash2 size={17} />
              </button>
            </GlassCard>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('delete')}
        message={deleteTarget?.name || ''}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export function AdminCategoriesPage() {
  const { t } = useTranslation()
  const [categories, setCategories] = useState<Category[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', departmentId: '', slaDays: '3' })
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const load = () => {
    setLoading(true)
    Promise.all([api.get<Category[]>('/categories'), api.get<Department[]>('/departments')])
      .then(([c, d]) => {
        setCategories(Array.isArray(c.data) ? c.data : [])
        setDepartments(Array.isArray(d.data) ? d.data : [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([api.get<Category[]>('/categories'), api.get<Department[]>('/departments')])
      .then(([c, d]) => {
        if (!cancelled) {
          setCategories(Array.isArray(c.data) ? c.data : [])
          setDepartments(Array.isArray(d.data) ? d.data : [])
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.departmentId) return
    try {
      await api.post('/categories', {
        name: form.name.trim(),
        departmentId: Number(form.departmentId),
        slaDays: Number(form.slaDays || 3),
      })
      setForm({ name: '', departmentId: '', slaDays: '3' })
      toast.success(t('saveChanges'))
      load()
    } catch (err: unknown) {
      toast.error(getApiError(err))
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    try {
      await api.delete(`/categories/${deleteTarget.id}`)
      setDeleteTarget(null)
      toast.success(t('delete'))
      load()
    } catch (err: unknown) {
      toast.error(getApiError(err))
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
        {t('manageCategories')}
      </h1>

      <GlassCard strong className="p-4">
        <form onSubmit={addCategory} className="grid gap-3 sm:grid-cols-4">
          <input
            required
            className="berry-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder={t('category')}
          />
          <select
            required
            className="berry-input"
            value={form.departmentId}
            onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
          >
            <option value="">{t('selectDepartment')}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={60}
            className="berry-input"
            value={form.slaDays}
            onChange={(e) => setForm({ ...form, slaDays: e.target.value })}
            placeholder={t('slaDays')}
          />
          <PrimaryButton type="submit">
            <Plus size={17} />
            <span>{t('addNew')}</span>
          </PrimaryButton>
        </form>
      </GlassCard>

      {loading ? (
        <SkeletonLoader rows={3} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((cat) => (
            <GlassCard key={cat.id} className="flex items-center justify-between p-5">
              <div>
                <b className="font-serif text-lg font-medium text-[var(--text-primary)]">
                  {getTranslatedCategory(cat.name, t)}
                </b>
                <p className="text-xs text-[var(--text-secondary)]">
                  {cat.department?.name || '—'} · {cat.slaDays} {t('slaDays')}
                </p>
              </div>
              <button
                type="button"
                aria-label={`${t('delete')} ${cat.name}`}
                onClick={() => setDeleteTarget(cat)}
                className="grid h-10 w-10 place-items-center rounded-full text-[#8E352B] hover:bg-[var(--surface-hover)] dark:text-[#EB877B]"
              >
                <Trash2 size={17} />
              </button>
            </GlassCard>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('delete')}
        message={deleteTarget?.name || ''}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
