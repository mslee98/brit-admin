import { ApiError } from '@/shared/api/types'
import type { PageResult } from '@/shared/api/types'
import { mockBankNames } from '@/mocks/data'
import type {
  Bank,
  BankSearchParams,
  CreateBankBody,
  UpdateBankBody,
} from '@/shared/types/bank'

const now = () => new Date().toISOString()

function iconUrl(svgFilename: string | null): string | null {
  return svgFilename ? `https://cdn.example/assets/banks/${svgFilename}` : null
}

function seedBanks(): Bank[] {
  return Object.entries(mockBankNames).map(([code, name], index) => {
    const key = name.replace(/은행|뱅크/g, '').toLowerCase() || `bank${code}`
    const svg = `${key}.svg`
    return {
      id: index + 1,
      code,
      name,
      iconKey: key,
      svgFilename: svg,
      iconUrl: iconUrl(svg),
      dailyMaintenanceStart: code === '088' ? '23:50:00' : null,
      dailyMaintenanceEnd: code === '088' ? '00:10:00' : null,
      regularMaintenanceRule:
        code === '088' ? '매월 셋째 주 일요일' : null,
      regularMaintenanceStart: null,
      regularMaintenanceEnd: null,
      maintenanceNote: null,
      sortOrder: (index + 1) * 10,
      isActive: index < 5,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-08-01T00:00:00.000Z',
    }
  })
}

let banks = seedBanks()
let nextId = banks.length + 1

function delay<T>(value: T, ms = 120): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function pageResult<T>(items: T[], page: number, size: number): PageResult<T> {
  const start = (page - 1) * size
  const slice = items.slice(start, start + size)
  return {
    items: slice,
    pagination: {
      page,
      size,
      totalItems: items.length,
      totalPages: Math.max(1, Math.ceil(items.length / size)),
    },
  }
}

function findBank(bankId: number): Bank | undefined {
  return banks.find((b) => b.id === bankId)
}

function assertMaintenancePair(
  start: string | null | undefined,
  end: string | null | undefined,
) {
  const hasStart = start != null && start !== ''
  const hasEnd = end != null && end !== ''
  if (hasStart !== hasEnd) {
    throw new ApiError({
      statusCode: 400,
      code: 'INVALID_MAINTENANCE_TIME',
      message: '점검 시작·종료 시각은 둘 다 입력하거나 둘 다 비워야 해요.',
    })
  }
}

export const banksMockApi = {
  async search(params: BankSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    let rows = [...banks]
    const keyword = params.keyword?.trim().toLowerCase()
    if (keyword) {
      rows = rows.filter(
        (b) =>
          b.code.toLowerCase().includes(keyword) ||
          b.name.toLowerCase().includes(keyword),
      )
    }
    if (params.isActive !== undefined && params.isActive !== 'ALL') {
      rows = rows.filter((b) => b.isActive === params.isActive)
    }
    rows.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    return delay(pageResult(rows, page, size))
  },

  async getDetail(bankId: number) {
    const bank = findBank(bankId)
    if (!bank) {
      throw new ApiError({
        statusCode: 404,
        code: 'BANK_NOT_FOUND',
        message: '은행을 찾을 수 없어요.',
      })
    }
    return delay({ ...bank })
  },

  async create(body: CreateBankBody) {
    assertMaintenancePair(body.dailyMaintenanceStart, body.dailyMaintenanceEnd)
    if (banks.some((b) => b.code === body.code)) {
      throw new ApiError({
        statusCode: 409,
        code: 'DUPLICATE_BANK_CODE',
        message: '이미 등록된 은행 코드예요.',
      })
    }
    const created: Bank = {
      id: nextId++,
      code: body.code,
      name: body.name,
      iconKey: body.iconKey ?? null,
      svgFilename: body.svgFilename ?? null,
      iconUrl: iconUrl(body.svgFilename ?? null),
      dailyMaintenanceStart: body.dailyMaintenanceStart ?? null,
      dailyMaintenanceEnd: body.dailyMaintenanceEnd ?? null,
      regularMaintenanceRule: body.regularMaintenanceRule ?? null,
      regularMaintenanceStart: null,
      regularMaintenanceEnd: null,
      maintenanceNote: body.maintenanceNote ?? null,
      sortOrder: body.sortOrder ?? 0,
      isActive: false,
      createdAt: now(),
      updatedAt: now(),
    }
    banks = [...banks, created]
    return delay(created)
  },

  async update(bankId: number, body: UpdateBankBody) {
    const bank = findBank(bankId)
    if (!bank) {
      throw new ApiError({
        statusCode: 404,
        code: 'BANK_NOT_FOUND',
        message: '은행을 찾을 수 없어요.',
      })
    }
    const nextStart =
      body.dailyMaintenanceStart !== undefined
        ? body.dailyMaintenanceStart
        : bank.dailyMaintenanceStart
    const nextEnd =
      body.dailyMaintenanceEnd !== undefined
        ? body.dailyMaintenanceEnd
        : bank.dailyMaintenanceEnd
    assertMaintenancePair(nextStart, nextEnd)

    const updated: Bank = {
      ...bank,
      name: body.name ?? bank.name,
      iconKey: body.iconKey !== undefined ? body.iconKey : bank.iconKey,
      svgFilename:
        body.svgFilename !== undefined ? body.svgFilename : bank.svgFilename,
      iconUrl: iconUrl(
        body.svgFilename !== undefined ? body.svgFilename : bank.svgFilename,
      ),
      dailyMaintenanceStart: nextStart ?? null,
      dailyMaintenanceEnd: nextEnd ?? null,
      regularMaintenanceRule:
        body.regularMaintenanceRule !== undefined
          ? body.regularMaintenanceRule
          : bank.regularMaintenanceRule,
      maintenanceNote:
        body.maintenanceNote !== undefined
          ? body.maintenanceNote
          : bank.maintenanceNote,
      sortOrder: body.sortOrder ?? bank.sortOrder,
      updatedAt: now(),
    }
    banks = banks.map((b) => (b.id === bankId ? updated : b))
    return delay(updated)
  },

  async activate(bankId: number, _reason: string) {
    const bank = findBank(bankId)
    if (!bank) {
      throw new ApiError({
        statusCode: 404,
        code: 'BANK_NOT_FOUND',
        message: '은행을 찾을 수 없어요.',
      })
    }
    if (bank.isActive) {
      throw new ApiError({
        statusCode: 409,
        code: 'BANK_ALREADY_ACTIVE',
        message: '이미 활성 상태인 은행이에요.',
      })
    }
    if (!bank.iconKey || !bank.svgFilename) {
      throw new ApiError({
        statusCode: 400,
        code: 'BANK_ICON_REQUIRED',
        message: '은행을 활성화하려면 아이콘 정보가 필요해요.',
      })
    }
    banks = banks.map((b) =>
      b.id === bankId ? { ...b, isActive: true, updatedAt: now() } : b,
    )
    return delay(undefined)
  },

  async deactivate(bankId: number, _reason: string) {
    const bank = findBank(bankId)
    if (!bank) {
      throw new ApiError({
        statusCode: 404,
        code: 'BANK_NOT_FOUND',
        message: '은행을 찾을 수 없어요.',
      })
    }
    if (!bank.isActive) {
      throw new ApiError({
        statusCode: 409,
        code: 'BANK_ALREADY_INACTIVE',
        message: '이미 비활성 상태인 은행이에요.',
      })
    }
    banks = banks.map((b) =>
      b.id === bankId ? { ...b, isActive: false, updatedAt: now() } : b,
    )
    return delay(undefined)
  },
}
