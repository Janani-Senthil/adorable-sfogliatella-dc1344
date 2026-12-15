import { Router } from 'express'
import { PrismaClient, Priority } from '@prisma/client'
import { authenticate, authorize, AuthRequest } from '../middleware/auth'
import { classify } from '../services/aiService'
import {
  findDemoComplaintByCode,
  markDemoNotificationRead,
  readDemoCategories,
  readDemoComplaints,
  readDemoDepartments,
  readDemoNotifications,
} from '../services/demoStore'

const r = Router()
const prisma = new PrismaClient()

r.get('/categories', async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { department: true },
      orderBy: { name: 'asc' },
    })
    if (categories.length > 0) return res.json(categories)
  } catch {
    // Fallback when DB is not connected
  }
  const deptById = new Map(readDemoDepartments().map((d) => [d.id, d]))
  return res.json(
    readDemoCategories()
      .map((c) => ({ ...c, department: deptById.get(c.departmentId) || null }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  )
})

r.post('/ai/classify', authenticate, async (req, res) => {
  try {
    const c = await prisma.category.findMany()
    return res.json(await classify(String(req.body.text || ''), c.map((v) => v.name)))
  } catch {
    return res.json(await classify(String(req.body.text || '')))
  }
})

r.get('/notifications', authenticate, async (req: AuthRequest, res) => {
  try {
    return res.json(
      await prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    )
  } catch {
    return res.json(readDemoNotifications(req.user!.id).slice(0, 50))
  }
})

r.put('/notifications/:id/read', authenticate, async (req: AuthRequest, res) => {
  try {
    await prisma.notification.updateMany({
      where: { id: Number(req.params.id), userId: req.user!.id },
      data: { isRead: true },
    })
  } catch {
    markDemoNotificationRead(Number(req.params.id), req.user!.id)
  }
  return res.json({ ok: true })
})

r.get('/map/complaints', authenticate, async (req, res) => {
  const where: Record<string, unknown> = {}
  if (req.query.category) where.categoryId = Number(req.query.category)
  if (req.query.status) where.status = String(req.query.status).toUpperCase()
  try {
    const x = await prisma.complaint.findMany({
      where,
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    })
    return res.json(
      x.map((c) => ({
        id: c.id,
        code: c.complaintCode,
        title: c.title,
        lat: c.latitude,
        lng: c.longitude,
        priority: c.priority,
        status: c.status,
        category: c.category.name,
        clusterId: c.clusterId,
      })),
    )
  } catch {
    let items = readDemoComplaints()
    if (req.query.category) {
      const catId = Number(req.query.category)
      items = items.filter((c) => c.categoryId === catId || c.category?.id === catId)
    }
    if (req.query.status) {
      const st = String(req.query.status).toUpperCase()
      items = items.filter((c) => c.status === st)
    }
    return res.json(
      items.map((c) => ({
        id: c.id,
        code: c.complaintCode,
        title: c.title,
        lat: c.latitude,
        lng: c.longitude,
        priority: c.priority,
        status: c.status,
        category: c.category.name,
        clusterId: null,
      })),
    )
  }
})

r.get(
  '/dashboard/stats',
  authenticate,
  authorize('ADMIN', 'OFFICER', 'HIGHER_AUTHORITY'),
  async (req: AuthRequest, res) => {
    try {
      const base: Record<string, unknown> =
        req.user!.role === 'OFFICER' ? { assignedOfficerId: req.user!.id } : {}
      const [total, pending, progress, resolved, overdue] = await Promise.all([
        prisma.complaint.count({ where: base }),
        prisma.complaint.count({ where: { ...base, status: 'REGISTERED' } }),
        prisma.complaint.count({ where: { ...base, status: 'IN_PROGRESS' } }),
        prisma.complaint.count({ where: { ...base, status: 'RESOLVED' } }),
        prisma.complaint.count({
          where: { ...base, status: { notIn: ['CLOSED', 'RESOLVED'] }, slaDeadline: { lt: new Date() } },
        }),
      ])
      return res.json({ total, pending, inProgress: progress, resolved, overdue })
    } catch {
      const items = readDemoComplaints().filter((c) =>
        req.user!.role === 'OFFICER'
          ? c.assignedOfficerId === req.user!.id ||
            (req.user!.departmentId != null && c.assignedDepartmentId === req.user!.departmentId)
          : true,
      )
      const now = Date.now()
      return res.json({
        total: items.length,
        pending: items.filter((c) => ['REGISTERED', 'ASSIGNED'].includes(c.status)).length,
        inProgress: items.filter((c) => ['IN_PROGRESS', 'REOPENED', 'ESCALATED'].includes(c.status)).length,
        resolved: items.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status)).length,
        overdue: items.filter(
          (c) =>
            c.slaDeadline &&
            new Date(c.slaDeadline).getTime() < now &&
            !['CLOSED', 'RESOLVED'].includes(c.status),
        ).length,
      })
    }
  },
)

r.get(
  '/dashboard/charts',
  authenticate,
  authorize('ADMIN', 'OFFICER', 'HIGHER_AUTHORITY'),
  async (_req, res) => {
    try {
      const [category, status, department] = await Promise.all([
        prisma.category.findMany({ include: { _count: { select: { complaints: true } } } }),
        prisma.complaint.groupBy({ by: ['status'], _count: { _all: true } }),
        prisma.department.findMany({ include: { _count: { select: { complaints: true } } } }),
      ])
      return res.json({
        category: category.map((x) => ({ name: x.name, count: x._count.complaints })),
        status: status.map((x) => ({ name: x.status, count: x._count._all })),
        department: department.map((x) => ({ name: x.name, count: x._count.complaints })),
      })
    } catch {
      const items = readDemoComplaints()
      const catCounts = new Map<string, number>()
      const statusCounts = new Map<string, number>()
      for (const item of items) {
        const cat = item.category?.name || 'Others'
        catCounts.set(cat, (catCounts.get(cat) || 0) + 1)
        statusCounts.set(item.status, (statusCounts.get(item.status) || 0) + 1)
      }
      return res.json({
        category: Array.from(catCounts.entries()).map(([name, count]) => ({ name, count })),
        status: Array.from(statusCounts.entries()).map(([name, count]) => ({ name, count })),
        department: [],
      })
    }
  },
)

r.post('/clusters/:id/support', authenticate, async (req: AuthRequest, res) => {
  try {
    const cluster = await prisma.complaintCluster.findUnique({ where: { id: Number(req.params.id) } })
    if (!cluster) return res.status(404).json({ message: 'Cluster not found' })
    if (req.body.complaintId) {
      await prisma.clusterSupporter.create({
        data: { clusterId: cluster.id, userId: req.user!.id, complaintId: Number(req.body.complaintId) },
      })
    }
    const reportCount = cluster.reportCount + 1
    const priority: Priority = reportCount >= 10 ? 'URGENT' : reportCount >= 5 ? 'HIGH' : cluster.priority
    const updated = await prisma.complaintCluster.update({
      where: { id: cluster.id },
      data: { reportCount, priority },
    })
    await prisma.complaint.updateMany({ where: { clusterId: cluster.id }, data: { priority } })
    return res.json(updated)
  } catch {
    return res.json({ id: Number(req.params.id), supported: true })
  }
})

r.get('/reports/export', authenticate, authorize('ADMIN', 'HIGHER_AUTHORITY'), async (req, res) => {
  type ExportRow = {
    complaintCode: string
    category: { name: string }
    department?: { name: string } | null
    priority: string
    status: string
    createdAt: Date
    resolvedAt?: Date | null
    slaDeadline: Date
    feedback: { rating: number }[]
  }
  let complaints: ExportRow[] = []
  try {
    complaints = await prisma.complaint.findMany({
      include: { category: true, department: true, feedback: true },
    })
  } catch {
    complaints = readDemoComplaints().map((c) => ({
      complaintCode: c.complaintCode,
      category: c.category || { name: 'Others' },
      department: c.department || null,
      priority: c.priority,
      status: c.status,
      createdAt: new Date(c.createdAt),
      resolvedAt: c.resolvedAt ? new Date(c.resolvedAt) : null,
      slaDeadline: c.slaDeadline ? new Date(c.slaDeadline) : new Date(Date.now() + 3 * 86400000),
      feedback: c.feedback || [],
    }))
  }
  if (req.query.format === 'xlsx') {
    const ExcelJS = (await import('exceljs')).default
    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Complaints')
    ws.columns = [
      { header: 'Code', key: 'code' },
      { header: 'Category', key: 'category' },
      { header: 'Department', key: 'department' },
      { header: 'Priority', key: 'priority' },
      { header: 'Status', key: 'status' },
      { header: 'Created Date', key: 'created' },
      { header: 'Resolved Date', key: 'resolved' },
      { header: 'Resolution Days', key: 'days' },
      { header: 'Rating', key: 'rating' },
    ]
    for (const c of complaints) {
      const resolved = c.resolvedAt ? new Date(c.resolvedAt) : null
      ws.addRow({
        code: c.complaintCode,
        category: c.category.name,
        department: c.department?.name || '',
        priority: c.priority,
        status: c.status,
        created: c.createdAt,
        resolved,
        resolutionDays: resolved ? Math.ceil((resolved.getTime() - c.createdAt.getTime()) / 86400000) : '',
        rating: c.feedback[0]?.rating || '',
      })
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename="resolveit-report.xlsx"')
    await wb.xlsx.write(res)
    return res.end()
  }
  if (req.query.format === 'pdf') {
    const PDFDocument = (await import('pdfkit')).default
    const doc = new PDFDocument({ margin: 40 })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', 'attachment; filename="resolveit-report.pdf"')
    doc.pipe(res)
    doc.fontSize(20).text('ResolveIT Summary Report')
    const overdueList = complaints.filter(
      (c) => c.slaDeadline < new Date() && !['CLOSED', 'RESOLVED'].includes(c.status),
    )
    doc
      .moveDown(0.5)
      .fontSize(12)
      .text(`Total complaints: ${complaints.length}`)
      .text(`Overdue: ${overdueList.length}`)
    doc.moveDown().fontSize(14).text('Complaints Overview')
    doc.fontSize(11)
    for (const c of complaints) {
      doc.text(`${c.complaintCode} | ${c.category.name} | ${c.priority} | ${c.status}`)
    }
    if (overdueList.length > 0) {
      doc.moveDown().fontSize(14).text('Overdue complaints')
      doc.fontSize(11)
      for (const c of overdueList) {
        doc.text(`${c.complaintCode} - ${c.category.name} - ${c.status}`)
      }
    }
    doc.end()
    return
  }
  return res.status(400).json({ message: 'format must be pdf or xlsx' })
})

r.get('/track/:complaintCode', async (req, res) => {
  try {
    const c = await prisma.complaint.findUnique({
      where: { complaintCode: req.params.complaintCode },
      include: {
        category: true,
        updates: {
          where: { isInternal: false },
          orderBy: { createdAt: 'asc' },
          select: { type: true, oldStatus: true, newStatus: true, message: true, createdAt: true },
        },
      },
    })
    if (!c) return res.status(404).json({ message: 'Complaint not found' })
    return res.json({
      complaintCode: c.complaintCode,
      category: c.category.name,
      status: c.status,
      timeline: c.updates,
    })
  } catch {
    const found = findDemoComplaintByCode(req.params.complaintCode)
    if (!found) return res.status(404).json({ message: 'Complaint not found' })
    return res.json({
      complaintCode: found.complaintCode,
      category: found.category.name,
      status: found.status,
      timeline: found.updates.filter((u) => !u.isInternal),
    })
  }
})

const NOMINATIM_HEADERS = {
  'User-Agent': 'ResolveIt/1.0 (civic-complaint-portal)',
  Accept: 'application/json',
}

r.get('/geocode/search', authenticate, async (req, res) => {
  const q = String(req.query.q || '').trim()
  if (q.length < 2) return res.json([])
  try {
    const url = new URL('https://nominatim.openstreetmap.org/search')
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('limit', '5')
    url.searchParams.set('addressdetails', '1')
    url.searchParams.set('q', q)
    const response = await fetch(url.toString(), {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) {
      return res.status(502).json({ message: 'Location lookup service unavailable' })
    }
    const raw = (await response.json()) as Array<{
      display_name?: string
      lat?: string
      lon?: string
    }>
    const results = raw
      .map((item) => ({
        displayName: String(item.display_name || ''),
        lat: Number(item.lat),
        lng: Number(item.lon),
      }))
      .filter((item) => item.displayName && Number.isFinite(item.lat) && Number.isFinite(item.lng))
    return res.json(results)
  } catch {
    return res.status(502).json({ message: 'Location lookup failed' })
  }
})

r.get('/geocode/reverse', authenticate, async (req, res) => {
  const lat = Number(req.query.lat)
  const lng = Number(req.query.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ message: 'Valid lat and lng are required' })
  }
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse')
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('lat', String(lat))
    url.searchParams.set('lon', String(lng))
    const response = await fetch(url.toString(), {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) {
      return res.status(502).json({ message: 'Reverse geocode unavailable' })
    }
    const raw = (await response.json()) as { display_name?: string }
    return res.json({ displayName: String(raw.display_name || '') })
  } catch {
    return res.status(502).json({ message: 'Reverse geocode failed' })
  }
})

export default r
