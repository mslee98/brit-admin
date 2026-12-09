import { keepPreviousData } from '@tanstack/react-query'

/** 모든 대시보드 쿼리 키의 첫 칸 — 머리줄 '집계 시각'이 이 키들을 본다 */
export const DASHBOARD_QUERY_ROOT = 'dashboard'

const REFRESH_MS = 60_000

/**
 * 대시보드 영역 공통 — 1분마다 다시 받고, 기간을 바꾸는 동안은 이전 값을 흐리게 둔다.
 * 영역마다 `useQuery`를 따로 써서 한 API 실패가 화면 전체를 가리지 않게 한다.
 */
export const dashboardQueryOptions = {
  staleTime: REFRESH_MS,
  refetchInterval: REFRESH_MS,
  placeholderData: keepPreviousData,
} as const
