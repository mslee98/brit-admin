import {
  Button,
  ConfirmDialog,
  DataNotice,
  EmptyState,
  FormField,
  FormStack,
  Input,
  PageHeader,
  SampleBadge,
  Surface,
  Textarea,
} from '@/design-system'
import { opsApi } from '@/shared/api/mock'
import { formatDateTime } from '@/shared/lib/utils'
import type { Macro } from '@/shared/types/ops'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

export function MacrosPage() {
  const queryClient = useQueryClient()
  const { data: macros = [], isLoading } = useQuery({
    queryKey: ['macros'],
    queryFn: () => opsApi.listMacros(),
  })

  const [editing, setEditing] = useState<Macro | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  function startCreate() {
    setEditing({
      id: `macro-${Date.now()}`,
      title: '',
      body: '',
      updatedAt: new Date().toISOString(),
    })
    setTitle('')
    setBody('')
  }

  function startEdit(m: Macro) {
    setEditing(m)
    setTitle(m.title)
    setBody(m.body)
  }

  const save = useMutation({
    mutationFn: () =>
      opsApi.saveMacro({
        id: editing!.id,
        title: title.trim(),
        body: body.trim(),
      }),
    onSuccess: async () => {
      setEditing(null)
      await queryClient.invalidateQueries({ queryKey: ['macros'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => opsApi.deleteMacro(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['macros'] })
    },
  })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="매크로"
        description="상담 답변에 삽입할 퀵 답변을 관리해요."
        actions={
          <Button size="sm" onClick={startCreate}>
            새 매크로
          </Button>
        }
      />
      <DataNotice className="mb-4">
        이 화면은 <SampleBadge className="align-middle">샘플</SampleBadge>{' '}
        데이터예요. 저장해도 실서버·상담 Inbox에는 반영되지 않아요.
      </DataNotice>

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : macros.length === 0 && !editing ? (
        <Surface>
          <EmptyState
            title="매크로가 없습니다"
            actionLabel="만들기"
            onAction={startCreate}
          />
        </Surface>
      ) : (
        <Surface padding={false}>
          <ul className="divide-y divide-border">
            {macros.map((m) => (
              <li key={m.id} className="px-[var(--space-card)] py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-text">{m.title}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-text-body">
                      {m.body}
                    </p>
                    <p className="mt-2 text-sm text-text-tertiary">
                      수정 {formatDateTime(m.updatedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => startEdit(m)}
                    >
                      수정
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteId(m.id)}
                    >
                      삭제
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Surface>
      )}

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-text/40"
            aria-label="닫기"
            onClick={() => setEditing(null)}
          />
          <Surface className="relative z-10 w-full max-w-md">
            <FormStack gap="4">
              <h2 className="text-base font-semibold text-text">매크로 편집</h2>
              <FormField label="제목">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </FormField>
              <FormField label="내용">
                <Textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </FormField>
              <div className="flex justify-end gap-[var(--space-2)]">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditing(null)}
                >
                  취소
                </Button>
                <Button
                  size="sm"
                  disabled={!title.trim() || !body.trim() || save.isPending}
                  onClick={() => save.mutate()}
                >
                  저장
                </Button>
              </div>
            </FormStack>
          </Surface>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="매크로를 삭제할까요?"
        description="삭제 후 복구할 수 없습니다."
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
