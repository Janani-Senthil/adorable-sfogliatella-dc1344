import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import { PrismaClient, Priority, Status } from '@prisma/client'
import { authenticate, authorize, AuthRequest } from '../middleware/auth'
import { checkDuplicates } from '../services/duplicateService'
import { notify } from '../services/notificationService'
import {
  addDemoNotification,
  findDemoComplaintByCode,
  nextDemoComplaintIdentity,
  readDemoCategories,
  readDemoComplaints,
  readDemoDepartments,
  readDemoUsersSync,
  writeDemoComplaints,
  type DemoComplaint,
} from '../services/demoStore'

const r = Router()
const prisma = new PrismaClient()

const upload = multer({
  dest: path.join(process.cwd(), 'uploads'),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter(_req, file, cb) {
    cb(null, /^image\/(jpeg|png|webp)$|application\/pdf/.test(file.mimetype))
  },
})

const clean = (v: unknown) => String(v ?? '').replace(/[<>]/g, '').slice(0, 5000)

const categoryNames = ['', 'Water', 'Electricity', 'Roads', 'Hostel', 'Academic', 'Sanitation', 'Others']

const validTransition = (role: string, oldStatus: string, newStatus: string) => {
  if (role === 'ADMIN' || role === 'HIGHER_AUTHORITY') return true
  if (role === 'COMPLAINANT') return ['REOPENED', 'CLOSED'].includes(newStatus) && oldStatus === 'RESOLVED'
  if (role === 'OFFICER') {
    return (
      (oldStatus === 'ASSIGNED' && newStatus === 'IN_PROGRESS') ||
      (oldStatus === 'IN_PROGRESS' && newStatus === 'RESOLVED') ||
      (oldStatus === 'ESCALATED' && newStatus === 'RESOLVED') ||
      (oldStatus === 'REOPENED' && (newStatus === 'IN_PROGRESS' || newStatus === 'RESOLVED'))
    )
  }
  return false
}

r.get('/', authenticate, async (req: AuthRequest, res) => {
  const u = req.user!
  const { status, categoryId, departmentId, priority, page = '1', limit = '20' } = req.query
  const where: Record<string, unknown> = {}
  if (u.role === 'COMPLAINANT') where.userId = u.id
  if (u.role === 'OFFICER') where.assignedOfficerId = u.id
  if (status) where.status = String(status).toUpperCase()
  if (categoryId) where.categoryId = Number(categoryId)
  if (departmentId) where.assignedDepartmentId = Number(departmentId)
  if (priority) where.priority = String(priority).toUpperCase()
  const take = Number(limit)
  const skip = (Number(page) - 1) * take
  try {
    const [items, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        include: { category: true, department: true, feedback: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.complaint.count({ where }),
    ])
    return res.json({ items, total, page: Number(page), pages: Math.ceil(total / take) })
  } catch {
    let items = readDemoComplaints()
    if (u.role === 'COMPLAINANT') {
      items = items.filter((c) => c.userId === u.id)
    }
    if (u.role === 'OFFICER') {
      items = items.filter(
        (c) =>
          c.assignedOfficerId === u.id ||
          (u.departmentId != null && c.assignedDepartmentId === u.departmentId),
      )
    }
    if (status) items = items.filter((c) => c.status === String(status).toUpperCase())
    if (priority) items = items.filter((c) => c.priority === String(priority).toUpperCase())
    if (categoryId) {
      const catIdNum = Number(categoryId)
      const targetName =
        readDemoCategories().find((c) => c.id === catIdNum)?.name || categoryNames[catIdNum]
      if (targetName) items = items.filter((c) => c.category?.name === targetName)
    }
    if (departmentId) {
      items = items.filter((c) => c.assignedDepartmentId === Number(departmentId))
    }
    const total = items.length
    const paged = items.slice(skip, skip + take)
    return res.json({ items: paged, total, page: Number(page), pages: Math.max(1, Math.ceil(total / take)) })
  }
})

r.get('/track/:code', async (req, res) => {
  try {
    const c = await prisma.complaint.findUnique({
      where: { complaintCode: req.params.code },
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
    const d = findDemoComplaintByCode(req.params.code)
    if (!d) return res.status(404).json({ message: 'Complaint not found' })
    return res.json({
      complaintCode: d.complaintCode,
      category: d.category.name,
      status: d.status,
      timeline: d.updates.filter((u) => !u.isInternal),
    })
  }
})

r.get('/:id', authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  try {
    const c = await prisma.complaint.findUnique({
      where: { id },
      include: {
        category: true,
        department: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
        attachments: true,
        updates: { include: { user: { select: { id: true, name: true, role: true } } }, orderBy: { createdAt: 'asc' } },
        feedback: true,
      },
    })
    if (!c) return res.status(404).json({ message: 'Not found' })
    if (req.user!.role === 'COMPLAINANT' && c.userId !== req.user!.id) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    if (c.isAnonymous && req.user!.role !== 'ADMIN') {
      c.user = { id: c.user.id, name: 'Anonymous', email: '', phone: '' }
    }
    return res.json(c)
  } catch {
    const d = readDemoComplaints().find((item) => item.id === id)
    if (!d) return res.status(404).json({ message: 'Not found' })
    if (req.user!.role === 'COMPLAINANT' && d.userId !== req.user!.id) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    const owner = d.userId ? readDemoUsersSync().find((u) => u.id === d.userId) : undefined
    const safeUser =
      d.isAnonymous && req.user!.role !== 'ADMIN'
        ? { id: d.userId || 0, name: 'Anonymous', email: '', phone: '' }
        : owner
          ? { id: owner.id, name: owner.name, email: owner.email, phone: owner.phone || '' }
          : undefined
    return res.json({ ...d, user: safeUser })
  }
})

r.put('/:id/status', authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  const next = String(req.body.status || '').toUpperCase()
  try {
    const c = await prisma.complaint.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ message: 'Not found' })
    if (req.user!.role === 'OFFICER' && c.assignedOfficerId !== req.user!.id) {
      return res.status(403).json({ message: 'Not assigned to this officer' })
    }
    if (!validTransition(req.user!.role, c.status, next)) {
      return res.status(400).json({ message: 'Invalid status transition' })
    }
    const data: Record<string, unknown> = { status: next, updatedAt: new Date() }
    if (next === 'RESOLVED') data.resolvedAt = new Date()
    if (next === 'CLOSED') data.closedAt = new Date()
    const u = await prisma.complaint.update({ where: { id: c.id }, data })
    await prisma.complaintUpdate.create({
      data: {
        complaintId: c.id,
        userId: req.user!.id,
        type: 'STATUS_CHANGE',
        oldStatus: c.status,
        newStatus: next as Status,
        message: clean(req.body.message || `Status changed to ${next}`),
      },
    })
    await notify(c.userId, c.id, `Complaint ${c.complaintCode} status changed to ${next}.`)
    return res.json(u)
  } catch {
    const items = readDemoComplaints()
    const d = items.find((item) => item.id === id)
    if (!d) return res.status(404).json({ message: 'Not found' })
    if (req.user!.role === 'OFFICER' && d.assignedOfficerId != null && d.assignedOfficerId !== req.user!.id) {
      return res.status(403).json({ message: 'Not assigned to this officer' })
    }
    if (!validTransition(req.user!.role, d.status, next)) {
      return res.status(400).json({ message: 'Invalid status transition' })
    }
    const oldStatus = d.status
    const now = new Date().toISOString()
    const statusMessage = clean(req.body.message || `Status changed to ${next}`)
    d.status = next
    d.updatedAt = now
    if (next === 'RESOLVED') d.resolvedAt = now
    if (next === 'CLOSED') d.closedAt = now
    if (next === 'ASSIGNED' || next === 'IN_PROGRESS') {
      d.pendingVerification = {
        stage: 'ASSIGNMENT_CHECK',
        message: statusMessage,
        updatedAt: now,
        updatedByRole: req.user!.role,
      }
      d.verificationStatus = null
    } else if (next === 'RESOLVED') {
      d.pendingVerification = {
        stage: 'RESOLUTION_CHECK',
        message: statusMessage,
        updatedAt: now,
        updatedByRole: req.user!.role,
      }
      d.verificationStatus = null
    } else if (next === 'CLOSED') {
      d.pendingVerification = null
    }
    d.updates.push({
      id: Date.now(),
      type: 'STATUS_CHANGE',
      oldStatus,
      newStatus: next,
      message: statusMessage,
      isInternal: false,
      createdAt: now,
      user: { id: req.user!.id, name: req.user!.role, role: req.user!.role },
    })
    writeDemoComplaints(items)
    addDemoNotification(
      d.userId,
      d.id,
      next === 'RESOLVED'
        ? `Complaint ${d.complaintCode} was marked fixed. Please confirm if the problem is solved.`
        : `Complaint ${d.complaintCode} updated to ${next.replace(/_/g, ' ')}. Please confirm if the team arrived.`,
    )
    return res.json(d)
  }
})

r.put('/:id/assign', authenticate, authorize('ADMIN', 'HIGHER_AUTHORITY'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  try {
    const c = await prisma.complaint.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ message: 'Not found' })
    const data: Record<string, unknown> = {}
    if (req.body.departmentId) data.assignedDepartmentId = Number(req.body.departmentId)
    if (req.body.officerId) data.assignedOfficerId = Number(req.body.officerId)
    if (req.body.status) data.status = String(req.body.status).toUpperCase()
    const u = await prisma.complaint.update({ where: { id: c.id }, data })
    await prisma.complaintUpdate.create({
      data: {
        complaintId: c.id,
        userId: req.user!.id,
        type: 'REASSIGNMENT',
        oldStatus: c.status,
        newStatus: u.status,
        message: 'Complaint reassigned',
      },
    })
    if (u.assignedOfficerId) {
      await notify(u.assignedOfficerId, c.id, `Complaint ${c.complaintCode} reassigned to you.`)
    }
    return res.json(u)
  } catch {
    const items = readDemoComplaints()
    const d = items.find((item) => item.id === id)
    if (!d) return res.status(404).json({ message: 'Not found' })
    const oldStatus = d.status
    let deptName = d.department?.name || ''
    if (req.body.departmentId) {
      const deptId = Number(req.body.departmentId)
      const dept = readDemoDepartments().find((x) => x.id === deptId)
      d.assignedDepartmentId = deptId
      d.department = dept ? { id: dept.id, name: dept.name } : d.department
      deptName = dept?.name || deptName
    }
    let officerName = ''
    if (req.body.officerId) {
      d.assignedOfficerId = Number(req.body.officerId)
      officerName = readDemoUsersSync().find((u) => u.id === d.assignedOfficerId)?.name || ''
    }
    if (req.body.status) {
      d.status = String(req.body.status).toUpperCase()
    } else if (d.status === 'REGISTERED' || d.status === 'REOPENED') {
      d.status = 'ASSIGNED'
    }
    const now = new Date().toISOString()
    const assignMessage = `Work assigned${deptName ? ` to ${deptName}` : ''}${officerName ? ` (${officerName})` : ''}`
    d.updatedAt = now
    d.pendingVerification = {
      stage: 'ASSIGNMENT_CHECK',
      message: assignMessage,
      updatedAt: now,
      updatedByRole: req.user!.role,
    }
    d.verificationStatus = null
    d.updates.push({
      id: Date.now(),
      type: 'REASSIGNMENT',
      oldStatus,
      newStatus: d.status,
      message: assignMessage,
      isInternal: false,
      createdAt: now,
      user: { id: req.user!.id, name: req.user!.role, role: req.user!.role },
    })
    writeDemoComplaints(items)
    if (d.assignedOfficerId) {
      addDemoNotification(d.assignedOfficerId, d.id, `Complaint ${d.complaintCode} reassigned to you.`)
    }
    addDemoNotification(
      d.userId,
      d.id,
      `Complaint ${d.complaintCode}: ${assignMessage}. Please confirm whether the team arrived.`,
    )
    return res.json(d)
  }
})

r.post('/:id/comments', authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  const message = clean(req.body.message || '')
  if (!message) return res.status(400).json({ message: 'Please enter a comment' })
  try {
    const c = await prisma.complaint.findUnique({ where: { id } })
    if (!c) return res.status(404).json({ message: 'Not found' })
    if (req.user!.role === 'COMPLAINANT' && c.userId !== req.user!.id) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    const internal =
      req.body.isInternal === true &&
      ['OFFICER', 'ADMIN', 'HIGHER_AUTHORITY'].includes(req.user!.role)
    const u = await prisma.complaintUpdate.create({
      data: {
        complaintId: c.id,
        userId: req.user!.id,
        type: internal ? 'INTERNAL_NOTE' : 'REMARK',
        message,
        isInternal: internal,
      },
    })
    return res.status(201).json(u)
  } catch {
    const items = readDemoComplaints()
    const d = items.find((item) => item.id === id)
    if (!d) return res.status(404).json({ message: 'Not found' })
    if (req.user!.role === 'COMPLAINANT' && d.userId !== req.user!.id) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    const internal =
      req.body.isInternal === true &&
      ['OFFICER', 'ADMIN', 'HIGHER_AUTHORITY'].includes(req.user!.role)
    const actor = readDemoUsersSync().find((u) => u.id === req.user!.id)
    const update = {
      id: Date.now(),
      type: internal ? 'INTERNAL_NOTE' : 'REMARK',
      message,
      isInternal: internal,
      createdAt: new Date().toISOString(),
      user: { id: req.user!.id, name: actor?.name || req.user!.role, role: req.user!.role },
    }
    d.updates.push(update)
    writeDemoComplaints(items)
    return res.status(201).json(update)
  }
})

r.post('/:id/feedback', authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  const rating = Number(req.body.rating)
  if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be from 1 to 5' })
  try {
    const c = await prisma.complaint.findUnique({ where: { id } })
    if (!c || c.userId !== req.user!.id) return res.status(404).json({ message: 'Complaint not found' })
    if (!['RESOLVED', 'CLOSED'].includes(c.status)) return res.status(400).json({ message: 'Feedback allowed after resolution only' })
    const f = await prisma.feedback.create({
      data: { complaintId: c.id, userId: c.userId, rating, comment: clean(req.body.comment || '') },
    })
    return res.status(201).json(f)
  } catch {
    const items = readDemoComplaints()
    const d = items.find((item) => item.id === id)
    if (!d || d.userId !== req.user!.id) return res.status(404).json({ message: 'Complaint not found' })
    if (!['RESOLVED', 'CLOSED'].includes(d.status)) return res.status(400).json({ message: 'Feedback allowed after resolution only' })
    const fb = {
      id: Date.now(),
      complaintId: id,
      rating,
      comment: clean(req.body.comment || ''),
      createdAt: new Date().toISOString(),
    }
    d.feedback = [fb]
    writeDemoComplaints(items)
    return res.status(201).json(fb)
  }
})

r.post('/:id/verify', authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  const approved = Boolean(req.body.approved)
  const note = clean(req.body.note || '').trim()

  try {
    const c = await prisma.complaint.findUnique({ where: { id } })
    if (!c || c.userId !== req.user!.id) return res.status(404).json({ message: 'Complaint not found' })
    const nextStatus: Status = approved
      ? c.status === 'RESOLVED'
        ? 'CLOSED'
        : c.status === 'ASSIGNED' || c.status === 'REGISTERED'
          ? 'IN_PROGRESS'
          : c.status
      : 'REOPENED'
    const message = approved
      ? c.status === 'RESOLVED'
        ? `Citizen confirmed the entire problem is solved.${note ? ` Note: ${note}` : ''}`
        : `Citizen confirmed the team has arrived to solve the issue.${note ? ` Note: ${note}` : ''}`
      : `Citizen requested re-verification.${note ? ` Reason: ${note}` : ''}`
    const u = await prisma.complaint.update({
      where: { id: c.id },
      data: {
        status: nextStatus,
        ...(nextStatus === 'CLOSED' ? { closedAt: new Date() } : {}),
      },
    })
    await prisma.complaintUpdate.create({
      data: {
        complaintId: c.id,
        userId: req.user!.id,
        type: 'STATUS_CHANGE',
        oldStatus: c.status,
        newStatus: nextStatus,
        message,
      },
    })
    if (c.assignedOfficerId) {
      await notify(c.assignedOfficerId, c.id, `${c.complaintCode}: ${message}`)
    }
    return res.json(u)
  } catch {
    const items = readDemoComplaints()
    const d = items.find((item) => item.id === id)
    if (!d || d.userId !== req.user!.id) return res.status(404).json({ message: 'Complaint not found' })
    const oldStatus = d.status
    const stage =
      d.pendingVerification?.stage ||
      (d.status === 'RESOLVED' ? 'RESOLUTION_CHECK' : 'ASSIGNMENT_CHECK')
    const now = new Date().toISOString()

    let nextStatus = d.status
    let message = ''
    if (approved) {
      if (stage === 'RESOLUTION_CHECK' || d.status === 'RESOLVED') {
        nextStatus = 'CLOSED'
        d.closedAt = now
        message = `Citizen confirmed: entire problem is solved.${note ? ` (${note})` : ''}`
      } else {
        nextStatus = d.status === 'ASSIGNED' || d.status === 'REGISTERED' ? 'IN_PROGRESS' : d.status
        message = `Citizen confirmed: team came to solve the issue.${note ? ` (${note})` : ''}`
      }
      d.verificationStatus = 'VERIFIED'
    } else {
      nextStatus = 'REOPENED'
      d.verificationStatus = 'REVERIFY_REQUIRED'
      const defaultReason =
        stage === 'RESOLUTION_CHECK'
          ? 'Entire problem is not solved yet'
          : 'Team has not arrived yet'
      message = `Needs re-verification: ${note || defaultReason}`
    }

    d.status = nextStatus
    d.pendingVerification = null
    d.updatedAt = now
    d.updates.push({
      id: Date.now(),
      type: 'STATUS_CHANGE',
      oldStatus,
      newStatus: nextStatus,
      message,
      isInternal: false,
      createdAt: now,
      user: { id: req.user!.id, name: 'Citizen', role: req.user!.role },
    })
    writeDemoComplaints(items)

    const staffTargets = readDemoUsersSync().filter(
      (u) =>
        u.role === 'ADMIN' ||
        u.role === 'HIGHER_AUTHORITY' ||
        (d.assignedOfficerId != null && u.id === d.assignedOfficerId),
    )
    for (const staffUser of staffTargets) {
      addDemoNotification(staffUser.id, d.id, `${d.complaintCode}: ${message}`)
    }
    return res.json(d)
  }
})

r.post('/:id/reopen', authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id)
  const reason = clean(req.body.reason || 'Unsatisfied with resolution')
  try {
    const c = await prisma.complaint.findUnique({ where: { id } })
    if (!c || c.userId !== req.user!.id) return res.status(404).json({ message: 'Complaint not found' })
    if (c.status !== 'RESOLVED' || c.reopenCount >= 2) {
      return res.status(400).json({ message: 'Complaint cannot be reopened' })
    }
    const cat = await prisma.category.findUnique({ where: { id: c.categoryId } })
    const days = (cat?.slaDays || 3) * (c.priority === 'URGENT' ? 0.5 : c.priority === 'HIGH' ? 0.75 : 1)
    await prisma.reopenRequest.create({ data: { complaintId: c.id, reason } })
    const u = await prisma.complaint.update({
      where: { id: c.id },
      data: {
        status: 'REOPENED',
        reopenCount: c.reopenCount + 1,
        slaDeadline: new Date(Date.now() + days * 86400000),
      },
    })
    await prisma.complaintUpdate.create({
      data: {
        complaintId: c.id,
        userId: req.user!.id,
        type: 'STATUS_CHANGE',
        oldStatus: 'RESOLVED',
        newStatus: 'REOPENED',
        message: reason,
      },
    })
    return res.json(u)
  } catch {
    const items = readDemoComplaints()
    const d = items.find((item) => item.id === id)
    if (!d || d.userId !== req.user!.id) return res.status(404).json({ message: 'Complaint not found' })
    if (d.status !== 'RESOLVED' || (d.reopenCount || 0) >= 2) {
      return res.status(400).json({ message: 'Complaint cannot be reopened' })
    }
    const now = new Date().toISOString()
    d.status = 'REOPENED'
    d.reopenCount = (d.reopenCount || 0) + 1
    d.updatedAt = now
    d.updates.push({
      id: Date.now(),
      type: 'STATUS_CHANGE',
      oldStatus: 'RESOLVED',
      newStatus: 'REOPENED',
      message: reason,
      isInternal: false,
      createdAt: now,
    })
    writeDemoComplaints(items)
    return res.json(d)
  }
})

r.post('/check-duplicates', authenticate, async (req, res) => {
  try {
    const d = await checkDuplicates(
      Number(req.body.categoryId),
      clean(req.body.text || ''),
      Number(req.body.latitude),
      Number(req.body.longitude),
    )
    return res.json(d)
  } catch {
    return res.json({ matches: [], match: null, radius: 200, threshold: 0.6 })
  }
})

r.post('/', authenticate, upload.array('attachments', 5), async (req: AuthRequest, res) => {
  try {
    const b = req.body
    const categoryId = Number(b.categoryId || 7)
    const title = clean(b.title || b.description || 'Citizen complaint').slice(0, 120)
    const description = clean(b.description || b.title || 'Citizen complaint')
    const lat = Number(b.latitude)
    const lng = Number(b.longitude)
    if (!description) return res.status(400).json({ message: 'Please describe the problem' })
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ message: 'Valid location coordinates are required' })
    }
    const name = categoryNames[categoryId] || 'Others'
    try {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) return res.status(400).json({ message: 'Please select a valid category' })
      const count = await prisma.complaint.count()
      const code = `RIT-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`
      const priority = String(b.priority || 'MEDIUM').toUpperCase() as Priority
      const c = await prisma.complaint.create({
        data: {
          complaintCode: code,
          userId: req.user!.id,
          isAnonymous: b.isAnonymous === 'true',
          title,
          description,
          categoryId: category.id,
          priority,
          latitude: lat,
          longitude: lng,
          address: clean(b.address || ''),
          assignedDepartmentId: category.departmentId,
          slaDeadline: new Date(Date.now() + category.slaDays * 86400000),
        },
      })
      await prisma.complaintUpdate.create({
        data: {
          complaintId: c.id,
          userId: req.user!.id,
          type: 'STATUS_CHANGE',
          newStatus: c.status,
          message: 'Complaint registered successfully',
        },
      })
      for (const f of (req.files as Express.Multer.File[]) || []) {
        await prisma.attachment.create({
          data: {
            complaintId: c.id,
            filePath: `/uploads/${f.filename}`,
            fileType: f.mimetype,
            uploadedBy: req.user!.id,
          },
        })
      }
      return res.status(201).json(c)
    } catch {
      const items = readDemoComplaints()
      const { id, complaintCode } = nextDemoComplaintIdentity(items)
      const now = new Date().toISOString()
      const matchedCat = readDemoCategories().find((c) => c.id === categoryId)
      const matchedDept = matchedCat
        ? readDemoDepartments().find((d) => d.id === matchedCat.departmentId) || null
        : null
      const slaDays = matchedCat?.slaDays || 3
      const uploadedAttachments = ((req.files as Express.Multer.File[]) || []).map((f, idx) => ({
        id: Date.now() + idx,
        complaintId: id,
        filePath: `/uploads/${f.filename}`,
        fileType: f.mimetype,
        uploadedBy: req.user!.id,
      }))
      const actor = readDemoUsersSync().find((u) => u.id === req.user!.id)
      const item: DemoComplaint = {
        id,
        complaintCode,
        userId: req.user!.id,
        isAnonymous: b.isAnonymous === 'true',
        title,
        description,
        categoryId: matchedCat?.id || categoryId,
        category: { id: matchedCat?.id || categoryId, name: matchedCat?.name || name, slaDays },
        assignedDepartmentId: matchedDept?.id || null,
        department: matchedDept ? { id: matchedDept.id, name: matchedDept.name } : null,
        feedback: null,
        attachments: uploadedAttachments,
        priority: String(b.priority || 'MEDIUM').toUpperCase(),
        status: 'REGISTERED',
        aiAssigned: b.aiAssigned === 'true',
        sentiment: b.sentiment ? clean(b.sentiment) : null,
        latitude: lat,
        longitude: lng,
        address: clean(b.address || ''),
        slaDeadline: new Date(Date.now() + slaDays * 86400000).toISOString(),
        updates: [
          {
            id: Date.now(),
            type: 'STATUS_CHANGE',
            newStatus: 'REGISTERED',
            message: 'Complaint registered successfully',
            isInternal: false,
            createdAt: now,
            user: {
              id: req.user!.id,
              name: b.isAnonymous === 'true' ? 'Anonymous' : actor?.name || 'Citizen',
              role: req.user!.role,
            },
          },
        ],
        createdAt: now,
        updatedAt: now,
      }
      items.unshift(item)
      writeDemoComplaints(items)
      addDemoNotification(
        req.user!.id,
        item.id,
        `Complaint ${item.complaintCode} registered (${item.category.name}).`,
      )
      return res.status(201).json(item)
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Complaint submission failed'
    return res.status(500).json({ message: msg })
  }
})

export default r
