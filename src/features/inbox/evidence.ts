import { getApiBaseUrl } from '@/shared/api/httpClient'
import type { AdminDisputeMessage } from '@/shared/types/disputes'

export const EVIDENCE_GROUP_ORDER = [
  'BUYER',
  'SELLER',
  'ADMIN',
  'SYSTEM',
] as const

export type EvidenceMessage = AdminDisputeMessage & { imageUrl: string }

export function isEvidenceWithImage(
  row: AdminDisputeMessage,
): row is EvidenceMessage {
  return (
    row.actionType === 'EVIDENCE' &&
    typeof row.imageUrl === 'string' &&
    row.imageUrl.length > 0
  )
}

export function evidenceMessages(items: AdminDisputeMessage[]): EvidenceMessage[] {
  return items.filter(isEvidenceWithImage)
}

export function evidenceGroupLabel(role: string): string {
  switch (role) {
    case 'BUYER':
      return '구매자 제출'
    case 'SELLER':
      return '판매자 제출'
    case 'ADMIN':
      return '상담원 첨부'
    default:
      return '기타'
  }
}

export function evidenceSrc(imageUrl: string): string {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl
  }
  const base = getApiBaseUrl().replace(/\/$/, '').replace(/\/v1$/, '')
  return `${base}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`
}

const EVIDENCE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_EVIDENCE_FILES = 8

export function pickEvidenceFiles(
  files: FileList | File[] | null | undefined,
): File[] {
  if (!files) return []
  return [...files]
    .filter((file) => EVIDENCE_MIME_TYPES.has(file.type))
    .slice(0, MAX_EVIDENCE_FILES)
}

export function pickEvidenceFilesFromClipboard(
  clipboardData: DataTransfer | null,
): File[] {
  if (!clipboardData) return []
  const fromFiles = pickEvidenceFiles(clipboardData.files)
  if (fromFiles.length > 0) return fromFiles

  const fromItems: File[] = []
  for (const item of clipboardData.items) {
    if (item.kind !== 'file') continue
    const file = item.getAsFile()
    if (file && EVIDENCE_MIME_TYPES.has(file.type)) fromItems.push(file)
  }
  return fromItems.slice(0, MAX_EVIDENCE_FILES)
}

export function isFileDrag(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false
  return Array.from(dataTransfer.types).includes('Files')
}
