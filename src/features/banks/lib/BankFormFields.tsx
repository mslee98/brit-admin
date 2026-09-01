import { FormField, FormStack, Input, Textarea } from '@/design-system'

export type BankFormValues = {
  code: string
  name: string
  iconKey: string
  svgFilename: string
  sortOrder: string
  dailyMaintenanceStart: string
  dailyMaintenanceEnd: string
  regularMaintenanceRule: string
  maintenanceNote: string
}

export const EMPTY_BANK_FORM: BankFormValues = {
  code: '',
  name: '',
  iconKey: '',
  svgFilename: '',
  sortOrder: '0',
  dailyMaintenanceStart: '',
  dailyMaintenanceEnd: '',
  regularMaintenanceRule: '',
  maintenanceNote: '',
}

export function validateBankForm(
  values: BankFormValues,
  opts: { requireCode: boolean },
): string | null {
  if (opts.requireCode && !values.code.trim()) {
    return '은행 코드를 입력해 주세요.'
  }
  if (!values.name.trim()) return '은행 이름을 입력해 주세요.'
  const sort = Number(values.sortOrder)
  if (!Number.isInteger(sort) || sort < 0) {
    return '노출 순서는 0 이상 정수여야 해요.'
  }
  const start = values.dailyMaintenanceStart.trim()
  const end = values.dailyMaintenanceEnd.trim()
  if (Boolean(start) !== Boolean(end)) {
    return '점검 시작·종료 시각은 둘 다 입력하거나 둘 다 비워 주세요.'
  }
  const timeRe = /^\d{2}:\d{2}(:\d{2})?$/
  if (start && !timeRe.test(start)) return '점검 시작 시각 형식이 올바르지 않아요.'
  if (end && !timeRe.test(end)) return '점검 종료 시각 형식이 올바르지 않아요.'
  const svg = values.svgFilename.trim()
  if (svg && !/^[a-z0-9_-]+\.svg$/i.test(svg)) {
    return 'SVG 파일명은 영문·숫자·_- 와 .svg만 쓸 수 있어요.'
  }
  return null
}

export function emptyToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

export function BankFormFields({
  values,
  onChange,
  showCode,
  codeReadOnly,
}: {
  values: BankFormValues
  onChange: (next: BankFormValues) => void
  showCode: boolean
  codeReadOnly?: boolean
}) {
  function patch(partial: Partial<BankFormValues>) {
    onChange({ ...values, ...partial })
  }

  return (
    <FormStack gap="4">
      {showCode ? (
        <FormField
          label="은행 코드"
          hint={codeReadOnly ? '생성 후 변경할 수 없어요.' : '예: 088'}
        >
          <Input
            value={values.code}
            disabled={codeReadOnly}
            onChange={(e) => patch({ code: e.target.value })}
            placeholder="088"
          />
        </FormField>
      ) : null}
      <FormField label="은행 이름">
        <Input
          value={values.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder="신한은행"
        />
      </FormField>
      <FormField label="아이콘 키" hint="프론트 아이콘 식별자">
        <Input
          value={values.iconKey}
          onChange={(e) => patch({ iconKey: e.target.value })}
          placeholder="shinhan"
        />
      </FormField>
      <FormField label="SVG 파일명" hint="예: shinhan.svg">
        <Input
          value={values.svgFilename}
          onChange={(e) => patch({ svgFilename: e.target.value })}
          placeholder="shinhan.svg"
        />
      </FormField>
      <FormField label="노출 순서">
        <Input
          type="number"
          min={0}
          value={values.sortOrder}
          onChange={(e) => patch({ sortOrder: e.target.value })}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="일일 점검 시작" hint="HH:mm">
          <Input
            value={values.dailyMaintenanceStart}
            onChange={(e) => patch({ dailyMaintenanceStart: e.target.value })}
            placeholder="23:50"
          />
        </FormField>
        <FormField label="일일 점검 종료" hint="HH:mm">
          <Input
            value={values.dailyMaintenanceEnd}
            onChange={(e) => patch({ dailyMaintenanceEnd: e.target.value })}
            placeholder="00:10"
          />
        </FormField>
      </div>
      <FormField label="정기 점검 규칙">
        <Input
          value={values.regularMaintenanceRule}
          onChange={(e) => patch({ regularMaintenanceRule: e.target.value })}
          placeholder="매월 셋째 주 일요일"
        />
      </FormField>
      <FormField label="사용자 안내문">
        <Textarea
          value={values.maintenanceNote}
          onChange={(e) => patch({ maintenanceNote: e.target.value })}
          rows={3}
          placeholder="점검 중에는 계좌 관련 업무가 제한될 수 있습니다."
        />
      </FormField>
    </FormStack>
  )
}
