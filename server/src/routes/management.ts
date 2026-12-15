import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { PrismaClient, Role } from '@prisma/client'
import { authenticate, authorize } from '../middleware/auth'
import {
  ensureDemoUsers,
  readDemoCategories,
  readDemoComplaints,
  readDemoDepartments,
  writeDemoCategories,
  writeDemoDepartments,
  writeDemoUsers,
} from '../services/demoStore'

const r = Router()
const prisma = new PrismaClient()
r.use(['/users', '/departments', '/categories'], authenticate, authorize('ADMIN'))

r.get('/users', async (_req, res) => {
  try {
    return res.json(await prisma.user.findMany({ include: { department: true }, orderBy: { name: 'asc' } }))
  } catch {
    const [users, departments] = await Promise.all([ensureDemoUsers(), readDemoDepartments()])
    const deptById = new Map(departments.map((d) => [d.id, d]))
    return res.json(
      users
        .map(({ passwordHash: _pw, ...u }) => ({
          ...u,
          department: u.departmentId ? deptById.get(u.departmentId) || null : null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
  }
})

r.post('/users', async (req, res) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phone = req.body.phone ? String(req.body.phone).trim() : null
  const role = (req.body.role || 'OFFICER') as Role
  const departmentId = req.body.departmentId ? Number(req.body.departmentId) : null
  const password = String(req.body.password || 'Password@123')

  if (!name || !email) return res.status(400).json({ message: 'Name and email are required' })

  try {
    const u = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: await bcrypt.hash(password, 10),
        role,
        departmentId,
      },
      include: { department: true },
    })
    return res.status(201).json(u)
  } catch {
    const users = await ensureDemoUsers()
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return res.status(409).json({ message: 'Email already registered' })
    }
    const nextId = users.reduce((max, u) => Math.max(max, u.id), 0) + 1
    const created = {
      id: nextId,
      name,
      email,
      phone: phone || '',
      passwordHash: await bcrypt.hash(password, 10),
      role,
      departmentId,
      isActive: true,
    }
    users.push(created)
    writeDemoUsers(users)
    const dept = departmentId ? readDemoDepartments().find((d) => d.id === departmentId) || null : null
    const { passwordHash: _pw, ...safeUser } = created
    return res.status(201).json({ ...safeUser, department: dept })
  }
})

r.put('/users/:id', async (req, res) => {
  const id = Number(req.params.id)
  const name = String(req.body.name || '').trim()
  const phone = req.body.phone ? String(req.body.phone).trim() : null
  const role = (req.body.role || 'OFFICER') as Role
  const departmentId = req.body.departmentId ? Number(req.body.departmentId) : null
  const isActive = req.body.isActive !== false

  try {
    const data: Record<string, unknown> = { name, phone, role, departmentId, isActive }
    if (req.body.password) data.passwordHash = await bcrypt.hash(String(req.body.password), 10)
    return res.json(await prisma.user.update({ where: { id }, data, include: { department: true } }))
  } catch {
    const users = await ensureDemoUsers()
    const idx = users.findIndex((u) => u.id === id)
    if (idx === -1) return res.status(404).json({ message: 'User not found' })
    users[idx] = {
      ...users[idx],
      name: name || users[idx].name,
      phone: phone ?? users[idx].phone,
      role,
      departmentId,
      isActive,
      ...(req.body.password ? { passwordHash: await bcrypt.hash(String(req.body.password), 10) } : {}),
    }
    writeDemoUsers(users)
    const dept = departmentId ? readDemoDepartments().find((d) => d.id === departmentId) || null : null
    const { passwordHash: _pw, ...safeUser } = users[idx]
    return res.json({ ...safeUser, department: dept })
  }
})

r.route('/departments')
  .get(async (_req, res) => {
    try {
      return res.json(
        await prisma.department.findMany({
          include: { users: true, _count: { select: { complaints: true } } },
        }),
      )
    } catch {
      const departments = readDemoDepartments()
      const users = await ensureDemoUsers()
      const complaints = readDemoComplaints()
      return res.json(
        departments.map((d) => ({
          ...d,
          users: users
            .filter((u) => u.departmentId === d.id)
            .map(({ passwordHash: _pw, ...u }) => u),
          _count: {
            complaints: complaints.filter((c) => c.department?.name === d.name).length,
          },
        })),
      )
    }
  })
  .post(async (req, res) => {
    const name = String(req.body.name || '').trim()
    if (!name) return res.status(400).json({ message: 'Department name is required' })
    try {
      return res.status(201).json(await prisma.department.create({ data: { name } }))
    } catch {
      const departments = readDemoDepartments()
      if (departments.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
        return res.status(409).json({ message: 'Department already exists' })
      }
      const created = {
        id: departments.reduce((max, d) => Math.max(max, d.id), 0) + 1,
        name,
        headOfficerId: null,
      }
      departments.push(created)
      writeDemoDepartments(departments)
      return res.status(201).json({ ...created, users: [], _count: { complaints: 0 } })
    }
  })

r.put('/departments/:id', async (req, res) => {
  const id = Number(req.params.id)
  const name = String(req.body.name || '').trim()
  const headOfficerId = req.body.headOfficerId ? Number(req.body.headOfficerId) : null
  try {
    return res.json(await prisma.department.update({ where: { id }, data: { name, headOfficerId } }))
  } catch {
    const departments = readDemoDepartments()
    const idx = departments.findIndex((d) => d.id === id)
    if (idx === -1) return res.status(404).json({ message: 'Department not found' })
    departments[idx] = { ...departments[idx], name: name || departments[idx].name, headOfficerId }
    writeDemoDepartments(departments)
    return res.json(departments[idx])
  }
})

r.delete('/departments/:id', async (req, res) => {
  const id = Number(req.params.id)
  try {
    await prisma.department.delete({ where: { id } })
    return res.status(204).end()
  } catch {
    const departments = readDemoDepartments()
    const next = departments.filter((d) => d.id !== id)
    if (next.length === departments.length) return res.status(404).json({ message: 'Department not found' })
    writeDemoDepartments(next)
    return res.status(204).end()
  }
})

r.route('/categories')
  .get(async (_req, res) => {
    try {
      return res.json(
        await prisma.category.findMany({ include: { department: true }, orderBy: { name: 'asc' } }),
      )
    } catch {
      const departments = readDemoDepartments()
      const deptById = new Map(departments.map((d) => [d.id, d]))
      return res.json(
        readDemoCategories()
          .map((c) => ({ ...c, department: deptById.get(c.departmentId) || null }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      )
    }
  })
  .post(async (req, res) => {
    const name = String(req.body.name || '').trim()
    const departmentId = Number(req.body.departmentId)
    const slaDays = Number(req.body.slaDays || 3)
    if (!name || !departmentId) return res.status(400).json({ message: 'Name and department are required' })
    try {
      return res
        .status(201)
        .json(await prisma.category.create({ data: { name, departmentId, slaDays }, include: { department: true } }))
    } catch {
      const categories = readDemoCategories()
      if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        return res.status(409).json({ message: 'Category already exists' })
      }
      const created = {
        id: categories.reduce((max, c) => Math.max(max, c.id), 0) + 1,
        name,
        departmentId,
        slaDays,
      }
      categories.push(created)
      writeDemoCategories(categories)
      const dept = readDemoDepartments().find((d) => d.id === departmentId) || null
      return res.status(201).json({ ...created, department: dept })
    }
  })

r.put('/categories/:id', async (req, res) => {
  const id = Number(req.params.id)
  const name = String(req.body.name || '').trim()
  const departmentId = Number(req.body.departmentId)
  const slaDays = Number(req.body.slaDays || 3)
  try {
    return res.json(
      await prisma.category.update({ where: { id }, data: { name, departmentId, slaDays }, include: { department: true } }),
    )
  } catch {
    const categories = readDemoCategories()
    const idx = categories.findIndex((c) => c.id === id)
    if (idx === -1) return res.status(404).json({ message: 'Category not found' })
    categories[idx] = {
      ...categories[idx],
      name: name || categories[idx].name,
      departmentId: departmentId || categories[idx].departmentId,
      slaDays,
    }
    writeDemoCategories(categories)
    const dept = readDemoDepartments().find((d) => d.id === categories[idx].departmentId) || null
    return res.json({ ...categories[idx], department: dept })
  }
})

r.delete('/categories/:id', async (req, res) => {
  const id = Number(req.params.id)
  try {
    await prisma.category.delete({ where: { id } })
    return res.status(204).end()
  } catch {
    const categories = readDemoCategories()
    const next = categories.filter((c) => c.id !== id)
    if (next.length === categories.length) return res.status(404).json({ message: 'Category not found' })
    writeDemoCategories(next)
    return res.status(204).end()
  }
})

export default r
