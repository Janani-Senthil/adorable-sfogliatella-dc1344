import { PrismaClient } from '@prisma/client'
import { readDemoComplaints } from './demoStore'

const prisma = new PrismaClient()

function tokenize(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((x) => x.length > 2)
}

function cosine(a: string, b: string) {
  const va = new Map<string, number>()
  const vb = new Map<string, number>()
  for (const x of tokenize(a)) va.set(x, (va.get(x) || 0) + 1)
  for (const x of tokenize(b)) vb.set(x, (vb.get(x) || 0) + 1)
  let dot = 0
  let na = 0
  let nb = 0
  for (const [k, v] of va) {
    na += v * v
    if (vb.has(k)) dot += v * (vb.get(k) || 0)
  }
  for (const v of vb.values()) nb += v * v
  return dot / Math.sqrt(na * nb || 1)
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000
  const p = Math.PI / 180
  const dlat = (lat2 - lat1) * p
  const dlng = (lng2 - lng1) * p
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(lat1 * p) * Math.cos(lat2 * p) * Math.sin(dlng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

export async function checkDuplicates(categoryId: number, text: string, lat: number, lng: number) {
  const radius = Number(process.env.DUPLICATE_RADIUS_METERS || 200)
  const threshold = Number(process.env.TEXT_SIMILARITY_THRESHOLD || 0.6)

  try {
    const open = await prisma.complaint.findMany({
      where: { categoryId, status: { notIn: ['CLOSED', 'RESOLVED'] } },
    })
    const matches = open
      .filter(
        (c) =>
          haversine(lat, lng, c.latitude, c.longitude) <= radius &&
          cosine(text, c.description) >= threshold,
      )
      .map((c) => ({
        id: c.id,
        complaintCode: c.complaintCode,
        distance: Math.round(haversine(lat, lng, c.latitude, c.longitude)),
        similarity: cosine(text, c.description),
        clusterId: c.clusterId,
      }))
    return { matches, match: matches[0] || null, radius, threshold }
  } catch {
    const open = readDemoComplaints().filter(
      (c) =>
        (c.categoryId === categoryId || c.category?.id === categoryId) &&
        !['CLOSED', 'RESOLVED'].includes(c.status),
    )
    const matches = open
      .filter(
        (c) =>
          haversine(lat, lng, c.latitude, c.longitude) <= radius &&
          cosine(text, c.description) >= threshold,
      )
      .map((c) => ({
        id: c.id,
        complaintCode: c.complaintCode,
        distance: Math.round(haversine(lat, lng, c.latitude, c.longitude)),
        similarity: cosine(text, c.description),
        clusterId: null,
      }))
    return { matches, match: matches[0] || null, radius, threshold }
  }
}
