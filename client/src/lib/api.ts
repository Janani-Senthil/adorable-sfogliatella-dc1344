import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('resolveit_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getApiError(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(error)) {
    const msg = (error.response?.data as { message?: string } | undefined)?.message
    if (msg) return msg
    if (!error.response || error.response.status >= 500) {
      return 'Backend server is not reachable on port 4000. Start the server (cd server && npm run dev) and try again.'
    }
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export async function compressImageFile(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith('image/') || file.size <= 350 * 1024) {
    return file
  }
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(file)
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file)
            return
          }
          const ext = outType === 'image/webp' ? '.webp' : '.jpg'
          const name = file.name.replace(/\.[^.]+$/, '') + ext
          resolve(new File([blob], name, { type: outType, lastModified: Date.now() }))
        },
        outType,
        quality,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(file)
    }
    img.src = url
  })
}

export const CATEGORY_PRESETS = [
  { id: 1, name: 'Water', i18nKey: 'categoryWater', slaDays: 3 },
  { id: 2, name: 'Electricity', i18nKey: 'categoryElectricity', slaDays: 3 },
  { id: 3, name: 'Roads', i18nKey: 'categoryRoads', slaDays: 5 },
  { id: 4, name: 'Hostel', i18nKey: 'categoryHostel', slaDays: 4 },
  { id: 5, name: 'Academic', i18nKey: 'categoryAcademic', slaDays: 5 },
  { id: 6, name: 'Sanitation', i18nKey: 'categorySanitation', slaDays: 2 },
  { id: 7, name: 'Others', i18nKey: 'categoryOthers', slaDays: 7 },
] as const

export function inferCategoryLocally(text: string): string {
  if (/water|leak|pipe|drinking|thanni|pani|jal|தண்ணீர்|पानी/i.test(text)) return 'Water'
  if (/electric|wire|light|power|current|bijli|minnal|மின்சாரம்|बिजली/i.test(text)) return 'Electricity'
  if (/road|pothole|street|சாலை|सड़क/i.test(text)) return 'Roads'
  if (/hostel|room|mess|விடுதி|छात्रावास/i.test(text)) return 'Hostel'
  if (/exam|academic|college|fee|mark|பாடம்|கல்வி|शैक्षणिक/i.test(text)) return 'Academic'
  if (/garbage|waste|sewage|clean|sanitation|சுகாதாரம்|स्वच्छता/i.test(text)) return 'Sanitation'
  return 'Others'
}

export function inferPriorityLocally(text: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' {
  if (/live wire|fire|danger|accident|urgent|emergency|அவசரம்|आपात/i.test(text)) return 'URGENT'
  if (/3 days|three days|no water|severe|immediately|broken|தண்ணீர் இல்லை/i.test(text)) return 'HIGH'
  if (/minor|small|later/i.test(text)) return 'LOW'
  return 'MEDIUM'
}

export function formatRelativeTime(value: string) {
  const diffMs = Math.max(0, Date.now() - new Date(value).getTime())
  const mins = Math.round(diffMs / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return `${days}d ago`
}

export function formatSlaCountdown(deadline?: string) {
  if (!deadline) return { label: '—', overdue: false }
  const diff = new Date(deadline).getTime() - Date.now()
  const overdue = diff < 0
  const absHours = Math.max(1, Math.round(Math.abs(diff) / 3600000))
  if (absHours < 24) {
    return { label: `${absHours}h`, overdue }
  }
  const days = Math.round(absHours / 24)
  return { label: `${days}d`, overdue }
}

export function getTranslatedCategory(name: string | undefined, t: (k: string) => string) {
  const preset = CATEGORY_PRESETS.find((c) => c.name === name)
  return preset ? t(preset.i18nKey) : name || t('categoryOthers')
}

export function isRouteActive(currentPath: string, targetPath: string) {
  if (currentPath === targetPath) return true
  if (targetPath === '/' || targetPath === '/complaints/new') return false
  if (targetPath === '/complaints') return /^\/complaints\/\d+/.test(currentPath)
  return currentPath.startsWith(`${targetPath}/`)
}
