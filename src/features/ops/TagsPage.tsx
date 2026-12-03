import {
  Badge,
  Button,
  ConfirmDialog,
  DataNotice,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  SampleBadge,
  Select,
  Surface,
} from '@/design-system'
import { opsApi } from '@/shared/api/mock'
import type { Tag } from '@/shared/types/ops'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

const COLORS: Tag['color'][] = [
  'brand',
  'success',
  'warning',
  'danger',
  'secondary',
]

export function TagsPage() {
  const queryClient = useQueryClient()
  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['tags'],
    queryFn: () => opsApi.listTags(),
  })

  const [name, setName] = useState('')
  const [color, setColor] = useState<Tag['color']>('brand')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () =>
      opsApi.saveTag({
        id: `tag-${Date.now()}`,
        name: name.trim(),
        color,
      }),
    onSuccess: async () => {
      setName('')
      await queryClient.invalidateQueries({ queryKey: ['tags'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => opsApi.deleteTag(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tags'] })
    },
  })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="태그"
        description="고객·상담에 붙일 태그를 관리해요."
      />
      <DataNotice className="mb-4">
        이 화면은 <SampleBadge className="align-middle">샘플</SampleBadge>{' '}
        데이터예요. 저장해도 실제 운영 태그에는 반영되지 않아요.
      </DataNotice>

      <Surface className="mb-5">
        <div className="flex flex-wrap items-end gap-[var(--space-3)]">
          <FormField label="태그 이름" className="min-w-[200px] flex-1">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 환불요청"
            />
          </FormField>
          <FormField label="색상" fullWidth={false}>
            <Select
              value={color}
              onChange={(e) => setColor(e.target.value as Tag['color'])}
            >
              {COLORS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </FormField>
          <Button
            size="sm"
            disabled={!name.trim() || save.isPending}
            onClick={() => save.mutate()}
          >
            추가
          </Button>
        </div>
      </Surface>

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : tags.length === 0 ? (
        <Surface>
          <EmptyState title="태그가 없습니다" />
        </Surface>
      ) : (
        <Surface padding={false}>
          <ul className="divide-y divide-border">
            {tags.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 px-[var(--space-card)] py-3.5"
              >
                <Badge tone={t.color === 'secondary' ? 'neutral' : t.color}>
                  {t.name}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteId(t.id)}
                >
                  삭제
                </Button>
              </li>
            ))}
          </ul>
        </Surface>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="태그를 삭제할까요?"
        description="연결된 고객·상담 표시에서 제거됩니다."
        confirmLabel="삭제"
        danger
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) remove.mutate(deleteId)
        }}
      />
    </div>
  )
}
