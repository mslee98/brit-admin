export type Bank = {
  id: number
  code: string
  name: string
  iconKey: string | null
  svgFilename: string | null
  iconUrl: string | null
  dailyMaintenanceStart: string | null
  dailyMaintenanceEnd: string | null
  regularMaintenanceRule: string | null
  regularMaintenanceStart: string | null
  regularMaintenanceEnd: string | null
  maintenanceNote: string | null
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type BankSearchParams = {
  keyword?: string
  isActive?: boolean | 'ALL'
  page?: number
  size?: number
}

export type CreateBankBody = {
  code: string
  name: string
  iconKey?: string | null
  svgFilename?: string | null
  dailyMaintenanceStart?: string | null
  dailyMaintenanceEnd?: string | null
  regularMaintenanceRule?: string | null
  maintenanceNote?: string | null
  sortOrder?: number
  reason: string
}

export type UpdateBankBody = {
  name?: string
  iconKey?: string | null
  svgFilename?: string | null
  dailyMaintenanceStart?: string | null
  dailyMaintenanceEnd?: string | null
  regularMaintenanceRule?: string | null
  maintenanceNote?: string | null
  sortOrder?: number
  reason: string
}
