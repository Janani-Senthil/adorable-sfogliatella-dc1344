import cron from 'node-cron'
import { PrismaClient, Status } from '@prisma/client'
import { notify } from './notificationService'
import { addDemoNotification, readDemoComplaints, writeDemoComplaints } from './demoStore'

const prisma = new PrismaClient()

export function startJobs() {
  cron.schedule('*/30 * * * *', async () => {
    try {
      const overdue = await prisma.complaint.findMany({
        where: { status: { notIn: ['CLOSED', 'RESOLVED', 'ESCALATED'] }, slaDeadline: { lt: new Date() } },
      })
      for (const c of overdue) {
        await prisma.complaint.update({
          where: { id: c.id },
          data: { status: Status.ESCALATED, escalatedAt: new Date() },
        })
        await prisma.complaintUpdate.create({
          data: {
            complaintId: c.id,
            userId: c.userId,
            type: 'ESCALATION',
            oldStatus: c.status,
            newStatus: Status.ESCALATED,
            message: 'SLA deadline missed; complaint auto-escalated',
            isInternal: false,
          },
        })
        await notify(c.userId, c.id, 'Your complaint has been escalated due to SLA breach.')
      }
    } catch {
      const items = readDemoComplaints()
      let changed = false
      const now = Date.now()
      for (const c of items) {
        if (
          c.slaDeadline &&
          new Date(c.slaDeadline).getTime() < now &&
          !['CLOSED', 'RESOLVED', 'ESCALATED'].includes(c.status)
        ) {
          const oldStatus = c.status
          c.status = 'ESCALATED'
          c.updatedAt = new Date(now).toISOString()
          c.updates.push({
            id: now,
            type: 'ESCALATION',
            oldStatus,
            newStatus: 'ESCALATED',
            message: 'SLA deadline missed; complaint auto-escalated',
            isInternal: false,
            createdAt: c.updatedAt,
          })
          addDemoNotification(c.userId, c.id, 'Your complaint has been escalated due to SLA breach.')
          changed = true
        }
      }
      if (changed) writeDemoComplaints(items)
    }
  })

  cron.schedule('0 0 * * *', async () => {
    try {
      const resolved = await prisma.complaint.findMany({
        where: { status: 'RESOLVED', resolvedAt: { lt: new Date(Date.now() - 7 * 86400000) } },
      })
      for (const c of resolved) {
        await prisma.complaint.update({
          where: { id: c.id },
          data: { status: Status.CLOSED, closedAt: new Date() },
        })
        await prisma.complaintUpdate.create({
          data: {
            complaintId: c.id,
            userId: c.userId,
            type: 'STATUS_CHANGE',
            oldStatus: 'RESOLVED',
            newStatus: 'CLOSED',
            message: 'Automatically closed after 7 days without response',
          },
        })
      }
    } catch {
      // Ignore in fallback mode
    }
  })
}
