import type { AdminUserPartnerLink } from '@/shared/types/user'
import type { Partner } from '@/shared/types/partner'

/** mock 시드 — user-1 ↔ 에이샵 ACTIVE 1건 (양측 API 동일 linkId) */
export const SEED_LINKED_PARTNER_ID = 'partner-seed-1'
export const SEED_LINK_ID = 'upl-seed-1'

export const seedLinkedPartner: Partner = {
  id: SEED_LINKED_PARTNER_ID,
  code: 'SHOP_A',
  name: '에이샵',
  status: 'ACTIVE',
  contactName: '김담당',
  contactPhone: '+821011112222',
  contactEmail: 'ops@ashop.test',
  contactTelegram: null,
  memo: 'AD-4 mock 시드',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

export let mockUserPartnerLinks: AdminUserPartnerLink[] = [
  {
    linkId: SEED_LINK_ID,
    userId: 'user-1',
    userLoginId: 'minsu_park',
    userName: '박민수',
    partnerId: SEED_LINKED_PARTNER_ID,
    partnerCode: 'SHOP_A',
    partnerName: '에이샵',
    partnerUserKeyMasked: 'A-**3',
    status: 'ACTIVE',
    linkedAt: '2026-03-01T00:00:00.000Z',
    unlinkedAt: null,
  },
]
