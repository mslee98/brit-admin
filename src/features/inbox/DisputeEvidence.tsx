import { EmptyState } from '@/design-system'
import {
  EVIDENCE_GROUP_ORDER,
  evidenceGroupLabel,
  evidenceMessages,
  evidenceSrc,
  type EvidenceMessage,
} from '@/features/inbox/evidence'
import { disputesApi } from '@/shared/api/disputes'
import { formatDateTime } from '@/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'

export function EvidencePane({
  disputeId,
  onPreview,
}: {
  disputeId: string
  onPreview: (row: EvidenceMessage) => void
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['dispute-messages', disputeId],
    queryFn: () => disputesApi.listMessages(disputeId, { page: 1, size: 100 }),
  })
  const items = evidenceMessages(data?.items ?? [])
  const groups = useMemo(() => {
    const map = new Map<string, EvidenceMessage[]>()
    for (const row of items) {
      const key = EVIDENCE_GROUP_ORDER.includes(
        row.actorRole as (typeof EVIDENCE_GROUP_ORDER)[number],
      )
        ? row.actorRole
        : 'SYSTEM'
      const list = map.get(key) ?? []
      list.push(row)
      map.set(key, list)
    }
    return EVIDENCE_GROUP_ORDER.filter((role) => map.has(role)).map((role) => ({
      role,
      items: map.get(role) ?? [],
    }))
  }, [items])

  if (isLoading) {
    return <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="아직 증빙이 없어요"
        description="채팅에서 이미지를 첨부하면 여기에 모여요."
      />
    )
  }

  return (
    <div className="space-y-5 p-4">
      {groups.map((group) => (
        <section key={group.role}>
          <h3 className="text-sm font-medium text-text">
            {evidenceGroupLabel(group.role)}
          </h3>
          <ul className="mt-2 space-y-3">
            {group.items.map((row) => {
              const src = evidenceSrc(row.imageUrl)
              return (
                <li
                  key={row.id}
                  className="overflow-hidden rounded-ds-sm border border-border"
                >
                  <button
                    type="button"
                    onClick={() => onPreview(row)}
                    className="block w-full bg-bg"
                  >
                    <img
                      src={src}
                      alt={row.body || '증빙'}
                      className="max-h-56 w-full object-contain"
                    />
                  </button>
                  <p className="px-3 py-2 text-xs text-text-tertiary">
                    {row.body || '이미지'} · {formatDateTime(row.createdAt)}
                  </p>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function EvidenceLightbox({
  src,
  alt,
  onClose,
}: {
  src: string
  alt: string
  onClose: () => void
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onClose])

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-text/70 p-3"
      onClick={onClose}
      role="presentation"
    >
      <img
        src={src}
        alt={alt}
        className="max-h-full max-w-full object-contain"
        onClick={(event) => event.stopPropagation()}
      />
    </div>
  )
}
