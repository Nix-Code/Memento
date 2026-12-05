import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function formatErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const msg = (error as { message?: unknown }).message
    if (typeof msg === 'string' && msg.trim()) return msg
  }
  return fallback
}

const TAG_PALETTES = [
  'bg-[#E7F0FA] text-[#28537E]',
  'bg-[#F9EEDB] text-[#7D5518]',
  'bg-[#ECE8FA] text-[#533D8B]',
  'bg-[#E5F2E6] text-[#245937]',
  'bg-[#FAE6EC] text-[#7E2F4C]',
  'bg-[#E6F4F1] text-[#1D5C53]',
]

export function getTagColorClass(tag: string): string {
  let hash = 0
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash * 31 + tag.charCodeAt(i)) >>> 0
  }
  return TAG_PALETTES[hash % TAG_PALETTES.length]
}

export function daysUntilNextOccurrence(isoDate: string, recurring = true): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [yearStr, monthStr, dayStr] = isoDate.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr) - 1
  const day = Number(dayStr)

  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return 9999
  }

  let target = new Date(recurring ? today.getFullYear() : year, month, day)
  target.setHours(0, 0, 0, 0)

  if (recurring && target < today) {
    target = new Date(today.getFullYear() + 1, month, day)
    target.setHours(0, 0, 0, 0)
  }

  const diffMs = target.getTime() - today.getTime()
  return Math.round(diffMs / (1000 * 60 * 60 * 24))
}

export function nextOccurrenceDate(isoDate: string, recurring = true): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [yearStr, monthStr, dayStr] = isoDate.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr) - 1
  const day = Number(dayStr)

  let target = new Date(recurring ? today.getFullYear() : year, month, day)
  target.setHours(0, 0, 0, 0)
  if (recurring && target < today) {
    target = new Date(today.getFullYear() + 1, month, day)
    target.setHours(0, 0, 0, 0)
  }
  return target
}
