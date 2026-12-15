import fs from 'fs'
import path from 'path'
import bcrypt from 'bcryptjs'

export type DemoUpdate = {
  id: number
  type: string
  oldStatus?: string | null
  newStatus?: string | null
  message: string
  isInternal: boolean
  createdAt: string
  user?: { id: number; name: string; role: string }
}

export type PendingVerification = {
  stage: 'ASSIGNMENT_CHECK' | 'RESOLUTION_CHECK'
  message: string
  updatedAt: string
  updatedByRole?: string
}

export type DemoComplaint = {
  id: number
  complaintCode: string
  userId?: number
  isAnonymous?: boolean
  title: string
  description: string
  status: string
  priority: string
  aiAssigned?: boolean
  sentiment?: string | null
  categoryId?: number
  category: { id?: number; name: string; slaDays?: number }
  assignedDepartmentId?: number | null
  assignedOfficerId?: number | null
  department: null | { id?: number; name: string }
  feedback: null | { id?: number; complaintId?: number; rating: number; comment: string; createdAt?: string }[]
  attachments?: { id: number; complaintId: number; filePath: string; fileType: string; uploadedBy: number }[]
  latitude: number
  longitude: number
  address: string
  slaDeadline?: string
  resolvedAt?: string | null
  closedAt?: string | null
  reopenCount?: number
  pendingVerification?: PendingVerification | null
  verificationStatus?: 'VERIFIED' | 'REVERIFY_REQUIRED' | null
  updates: DemoUpdate[]
  createdAt: string
  updatedAt: string
}

export type DemoUser = {
  id: number
  name: string
  email: string
  phone?: string | null
  passwordHash: string
  role: 'COMPLAINANT' | 'OFFICER' | 'ADMIN' | 'HIGHER_AUTHORITY'
  departmentId: number | null
  isActive: boolean
}

export type DemoDepartment = {
  id: number
  name: string
  headOfficerId?: number | null
}

export type DemoCategory = {
  id: number
  name: string
  departmentId: number
  slaDays: number
}

export type DemoNotification = {
  id: number
  userId: number
  complaintId?: number | null
  message: string
  isRead: boolean
  createdAt: string
}

const complaintsPath = path.join(process.cwd(), '.resolveit-complaints.json')
const usersPath = path.join(process.cwd(), '.resolveit-users.json')
const departmentsPath = path.join(process.cwd(), '.resolveit-departments.json')
const categoriesPath = path.join(process.cwd(), '.resolveit-categories.json')
const notificationsPath = path.join(process.cwd(), '.resolveit-notifications.json')

const defaultDemoDepartments: DemoDepartment[] = [
  { id: 1, name: 'Water Board', headOfficerId: 3 },
  { id: 2, name: 'Electrical Department', headOfficerId: null },
  { id: 3, name: 'Roads Department', headOfficerId: null },
  { id: 4, name: 'Hostel Administration', headOfficerId: null },
  { id: 5, name: 'Academic Department', headOfficerId: null },
  { id: 6, name: 'Sanitation Department', headOfficerId: null },
  { id: 7, name: 'General Administration', headOfficerId: null },
]

const defaultDemoCategories: DemoCategory[] = [
  { id: 1, name: 'Water', departmentId: 1, slaDays: 3 },
  { id: 2, name: 'Electricity', departmentId: 2, slaDays: 3 },
  { id: 3, name: 'Roads', departmentId: 3, slaDays: 5 },
  { id: 4, name: 'Hostel', departmentId: 4, slaDays: 4 },
  { id: 5, name: 'Academic', departmentId: 5, slaDays: 5 },
  { id: 6, name: 'Sanitation', departmentId: 6, slaDays: 2 },
  { id: 7, name: 'Others', departmentId: 7, slaDays: 7 },
]

export function readDemoComplaints(): DemoComplaint[] {
  try {
    const raw = fs.readFileSync(complaintsPath, 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Initialize empty complaints store on first read
  }
  writeDemoComplaints([])
  return []
}

export function writeDemoComplaints(items: DemoComplaint[]) {
  fs.writeFileSync(complaintsPath, JSON.stringify(items, null, 2), 'utf8')
}

export function nextDemoComplaintIdentity(items: DemoComplaint[]): { id: number; complaintCode: string } {
  const year = new Date().getFullYear()
  const maxId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0)
  let maxSeq = maxId
  for (const item of items) {
    const match = /(\d+)$/.exec(item.complaintCode || '')
    if (match) {
      const seq = Number(match[1])
      if (Number.isFinite(seq) && seq < 900000) {
        maxSeq = Math.max(maxSeq, seq)
      }
    }
  }
  const nextSeq = maxSeq + 1
  return {
    id: maxId + 1,
    complaintCode: `RIT-${year}-${String(nextSeq).padStart(6, '0')}`,
  }
}

export function findDemoComplaintByCode(code: string): DemoComplaint | undefined {
  const normalized = code.trim().toLowerCase()
  return readDemoComplaints().find((item) => item.complaintCode.toLowerCase() === normalized)
}

export function readDemoUsersSync(): DemoUser[] {
  try {
    const raw = fs.readFileSync(usersPath, 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Ignore missing file
  }
  return []
}

export function writeDemoUsers(users: DemoUser[]) {
  fs.writeFileSync(usersPath, JSON.stringify(users, null, 2), 'utf8')
}

export async function ensureDemoUsers(): Promise<DemoUser[]> {
  const users = readDemoUsersSync()
  if (users.length > 0) return users
  const passwordHash = await bcrypt.hash('Password@123', 10)
  const demo: DemoUser[] = [
    { id: 1, name: 'Demo Citizen', email: 'user@resolveit.local', phone: '9876543210', passwordHash, role: 'COMPLAINANT', departmentId: null, isActive: true },
    { id: 2, name: 'Admin User', email: 'admin@resolveit.local', phone: '', passwordHash, role: 'ADMIN', departmentId: null, isActive: true },
    { id: 3, name: 'Water Officer', email: 'water.officer@resolveit.local', phone: '', passwordHash, role: 'OFFICER', departmentId: 1, isActive: true },
    { id: 4, name: 'Higher Authority', email: 'authority@resolveit.local', phone: '', passwordHash, role: 'HIGHER_AUTHORITY', departmentId: null, isActive: true },
  ]
  writeDemoUsers(demo)
  return demo
}

export function readDemoDepartments(): DemoDepartment[] {
  try {
    const raw = fs.readFileSync(departmentsPath, 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Initialize store on first read
  }
  writeDemoDepartments(defaultDemoDepartments)
  return defaultDemoDepartments.map((d) => ({ ...d }))
}

export function writeDemoDepartments(departments: DemoDepartment[]) {
  fs.writeFileSync(departmentsPath, JSON.stringify(departments, null, 2), 'utf8')
}

export function readDemoCategories(): DemoCategory[] {
  try {
    const raw = fs.readFileSync(categoriesPath, 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Initialize store on first read
  }
  writeDemoCategories(defaultDemoCategories)
  return defaultDemoCategories.map((c) => ({ ...c }))
}

export function writeDemoCategories(categories: DemoCategory[]) {
  fs.writeFileSync(categoriesPath, JSON.stringify(categories, null, 2), 'utf8')
}

export function readDemoNotifications(userId?: number): DemoNotification[] {
  try {
    const raw = fs.readFileSync(notificationsPath, 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return userId ? parsed.filter((n: DemoNotification) => n.userId === userId) : parsed
    }
  } catch {
    // Ignore missing file
  }
  return []
}

export function writeDemoNotifications(items: DemoNotification[]) {
  fs.writeFileSync(notificationsPath, JSON.stringify(items, null, 2), 'utf8')
}

export function addDemoNotification(userId: number | undefined, complaintId: number | null, message: string) {
  if (!userId) return
  const all = readDemoNotifications()
  const nextId = all.reduce((max, n) => Math.max(max, Number(n.id) || 0), 0) + 1
  all.unshift({
    id: nextId,
    userId,
    complaintId,
    message,
    isRead: false,
    createdAt: new Date().toISOString(),
  })
  writeDemoNotifications(all.slice(0, 200))
}

export function markDemoNotificationRead(id: number, userId: number) {
  const all = readDemoNotifications()
  const next = all.map((n) => (n.id === id && n.userId === userId ? { ...n, isRead: true } : n))
  writeDemoNotifications(next)
}
