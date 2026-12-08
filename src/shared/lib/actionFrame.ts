import type { ButtonSize } from '@/design-system'
import type { ReactNode } from 'react'
import { useState } from 'react'

/**
 * 작업 폼을 Drawer·사이드 패널 어느 쪽에 넣어도 같은 내용이 되도록 넘기는 조각.
 * 폼 상태·멱등 키·확인 창은 폼 컴포넌트 한 곳에만 있다.
 */
export type ActionFrame = {
  body: ReactNode
  /** 확정으로 가는 버튼 (취소·뒤로는 감싸는 쪽이 붙인다) */
  footer: ReactNode
  footerHint?: ReactNode
  /** 확인 창 — 프레임 바깥에 렌더한다 */
  dialogs: ReactNode
  /** 취소·뒤로·Esc — 결과를 모르는 실패가 있으면 다시 불러온 뒤 닫는다 */
  requestClose: () => void
}

export type ActionFormProps = {
  /** 버튼 크기 — Drawer는 sm, 사이드 패널은 lg */
  buttonSize?: ButtonSize
  /** 성공·취소 모두 — 폼을 닫는다 */
  onClose: () => void
  children: (frame: ActionFrame) => ReactNode
}

/**
 * Drawer가 열릴 때마다 폼을 새로 시작하기 위한 key.
 * 닫힐 때는 key를 유지해 Drawer 닫힘 애니메이션이 끊기지 않는다.
 */
export function useOpenInstance(open: boolean): number {
  const [state, setState] = useState({ open, n: 0 })
  if (state.open !== open) {
    setState({ open, n: open ? state.n + 1 : state.n })
  }
  return open && state.open !== open ? state.n + 1 : state.n
}
