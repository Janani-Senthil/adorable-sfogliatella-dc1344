import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { authenticate, AuthRequest } from '../middleware/auth'
import { ensureDemoUsers, writeDemoUsers, type DemoUser } from '../services/demoStore'

const r = Router()
const prisma = new PrismaClient()

const token = (u: { id: number; role: string; departmentId: number | null }) =>
  jwt.sign(u, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' })

r.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body
  if (!name?.trim() || !email?.trim() || !password || password.length < 8)
    return res.status(400).json({ message: 'Valid name, email and 8+ character password required' })

  const normalized = String(email).trim().toLowerCase()
  try {
    const existing = await prisma.user.findUnique({ where: { email: normalized } })
    if (existing) return res.status(409).json({ message: 'Email already registered' })

    const u = await prisma.user.create({
      data: { name: name.trim(), email: normalized, phone: phone || null, passwordHash: await bcrypt.hash(password, 10) }
    })
    return res.status(201).json({
      token: token({ id: u.id, role: u.role, departmentId: u.departmentId }),
      user: { id: u.id, name: u.name, email: u.email, role: u.role }
    })
  } catch {
    const users = await ensureDemoUsers()
    if (users.some(u => u.email === normalized))
      return res.status(409).json({ message: 'Email already registered' })

    const u: DemoUser = {
      id: users.reduce((m, v) => Math.max(m, v.id), 0) + 1,
      name: name.trim(), email: normalized, phone: phone || '',
      passwordHash: await bcrypt.hash(password, 10), role: 'COMPLAINANT', departmentId: null, isActive: true
    }
    users.push(u)
    writeDemoUsers(users)
    return res.status(201).json({
      token: token({ id: u.id, role: u.role, departmentId: null }),
      user: { id: u.id, name: u.name, email: u.email, role: u.role }
    })
  }
})

r.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' })
  const normalized = String(email).trim().toLowerCase()

  try {
    const u = await prisma.user.findUnique({ where: { email: normalized } })
    if (!u || !u.isActive || !await bcrypt.compare(password, u.passwordHash))
      return res.status(401).json({ message: 'Invalid credentials' })
    return res.json({
      token: token({ id: u.id, role: u.role, departmentId: u.departmentId }),
      user: { id: u.id, name: u.name, email: u.email, role: u.role, departmentId: u.departmentId }
    })
  } catch {
    const localUsers = await ensureDemoUsers()
    const localUser = localUsers.find(v => v.email === normalized && v.isActive)
    if (!localUser || !await bcrypt.compare(password, localUser.passwordHash))
      return res.status(401).json({ message: 'Invalid credentials' })
    return res.json({
      token: token({ id: localUser.id, role: localUser.role, departmentId: localUser.departmentId }),
      user: { id: localUser.id, name: localUser.name, email: localUser.email, role: localUser.role, departmentId: localUser.departmentId }
    })
  }
})

r.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const u = await prisma.user.findUnique({ where: { id: req.user!.id }, include: { department: true } })
    if (u) return res.json({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, department: u.department, isActive: u.isActive })
  } catch {}

  const u = (await ensureDemoUsers()).find(v => v.id === req.user!.id)
  return res.json(u && { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, department: null, isActive: u.isActive })
})

export default r
