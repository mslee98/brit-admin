import { FormField, FormStack } from './FormField'
import { Input, Select, Textarea } from './Form'

export type ReasonFieldValue = {
  category: string
  detail: string
  userMessage: string
  internalMemo: string
}

export function ReasonField({
  value,
  categories,
  minDetailLength = 5,
  onChange,
}: {
  value: ReasonFieldValue
  categories: Array<{ value: string; label: string }>
  minDetailLength?: number
  onChange: (next: ReasonFieldValue) => void
}) {
  const detailTooShort = value.detail.trim().length < minDetailLength

  return (
    <FormStack gap="3" className="rounded-ds-sm border border-border p-3">
      <p className="text-sm font-medium text-text-secondary">조치 사유</p>
      <FormField label="사유 유형">
        <Select
          value={value.category}
          onChange={(e) => onChange({ ...value, category: e.target.value })}
        >
          {categories.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField
        label="상세 사유"
        error={
          detailTooShort
            ? `상세 사유는 최소 ${minDetailLength}자 이상 입력해 주세요.`
            : undefined
        }
      >
        <Textarea
          rows={3}
          value={value.detail}
          placeholder="상세 사유를 입력하세요."
          onChange={(e) => onChange({ ...value, detail: e.target.value })}
        />
      </FormField>
      <FormField
        label="사용자 안내 문구"
        hint="선택 · 아직 서버에 저장되지 않아요"
      >
        <Input
          value={value.userMessage}
          placeholder="사용자에게 보여줄 안내 (선택)"
          onChange={(e) => onChange({ ...value, userMessage: e.target.value })}
        />
      </FormField>
      <FormField
        label="내부 메모"
        hint="선택 · 아직 서버에 저장되지 않아요. 상세 사유만 저장돼요"
      >
        <Textarea
          rows={2}
          value={value.internalMemo}
          placeholder="내부 메모"
          onChange={(e) => onChange({ ...value, internalMemo: e.target.value })}
        />
      </FormField>
    </FormStack>
  )
}
