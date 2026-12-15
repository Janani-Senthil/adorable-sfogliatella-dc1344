export type Role = 'COMPLAINANT' | 'OFFICER' | 'ADMIN' | 'HIGHER_AUTHORITY'
export const STAFF_ROLES: readonly string[] = ['ADMIN', 'OFFICER', 'HIGHER_AUTHORITY']
export const ADMIN_ROLES: readonly string[] = ['ADMIN', 'HIGHER_AUTHORITY']
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
export type ComplaintStatus =
  | 'REGISTERED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED'
  | 'ESCALATED'

export interface Department {
  id: number
  name: string
  headOfficerId?: number | null
  users?: User[]
  _count?: { complaints: number }
}

export interface Category {
  id: number
  name: string
  departmentId: number
  department?: Department
  slaDays: number
}

export interface User {
  id: number
  name: string
  email: string
  phone?: string | null
  role: Role | string
  departmentId?: number | null
  department?: Department | null
  isActive?: boolean
}

export interface Attachment {
  id: number
  complaintId: number
  filePath: string
  fileType: string
  uploadedBy: number
}

export interface ComplaintUpdate {
  id: number
  complaintId?: number
  userId?: number
  type: 'STATUS_CHANGE' | 'REMARK' | 'INTERNAL_NOTE' | 'ESCALATION' | 'REASSIGNMENT' | string
  oldStatus?: ComplaintStatus | string | null
  newStatus?: ComplaintStatus | string | null
  message: string
  isInternal: boolean
  createdAt: string
  user?: { id: number; name: string; role: string }
}

export interface FeedbackItem {
  id: number
  complaintId: number
  rating: number
  comment?: string | null
  createdAt: string
}

export interface PendingVerification {
  stage: 'ASSIGNMENT_CHECK' | 'RESOLUTION_CHECK'
  message: string
  updatedAt: string
  updatedByRole?: string
}

export interface Complaint {
  id: number
  complaintCode: string
  userId?: number
  user?: { id: number; name: string; email?: string; phone?: string | null }
  isAnonymous?: boolean
  title: string
  description: string
  categoryId?: number
  category?: { id?: number; name: string; slaDays?: number }
  priority: Priority | string
  status: ComplaintStatus | string
  aiAssigned?: boolean
  sentiment?: string | null
  latitude: number
  longitude: number
  address: string
  clusterId?: number | null
  assignedOfficerId?: number | null
  assignedDepartmentId?: number | null
  department?: Department | null
  slaDeadline?: string
  escalatedAt?: string | null
  resolvedAt?: string | null
  closedAt?: string | null
  reopenCount?: number
  pendingVerification?: PendingVerification | null
  verificationStatus?: 'VERIFIED' | 'REVERIFY_REQUIRED' | null
  createdAt: string
  updatedAt: string
  attachments?: Attachment[]
  updates?: ComplaintUpdate[]
  feedback?: FeedbackItem[]
}

export interface NotificationRecord {
  id: number
  userId: number
  complaintId?: number | null
  message: string
  isRead: boolean
  createdAt: string
}

export interface DashboardStats {
  total: number
  pending: number
  inProgress: number
  resolved: number
  overdue: number
}

export interface DashboardCharts {
  category: { name: string; count: number }[]
  status: { name: string; count: number }[]
  department: { name: string; count: number }[]
}

export interface MapPoint {
  id: number
  code: string
  title: string
  lat: number
  lng: number
  priority: Priority | string
  status: ComplaintStatus | string
  category: string
  clusterId?: number | null
}

export interface GeocodeResult {
  displayName: string
  lat: number
  lng: number
}

export interface AIClassification {
  category: string
  priority: Priority
  department: string
  sentiment: string
  reason: string
}

export interface DuplicateMatch {
  id: number
  complaintCode: string
  distance: number
  similarity: number
  clusterId?: number | null
}

export interface TrackResult {
  complaintCode: string
  category: string
  status: string
  timeline: {
    type: string
    oldStatus?: string | null
    newStatus?: string | null
    message: string
    createdAt: string
  }[]
}
