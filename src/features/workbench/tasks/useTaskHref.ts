import { useLocation } from 'react-router-dom'

/** 워크벤치로 돌아올 수 있게 현재 위치를 `return`으로 붙인다. */
export function useTaskHref(to: string): string {
  const location = useLocation()
  const ret = encodeURIComponent(`${location.pathname}${location.search}`)
  return `${to}${to.includes('?') ? '&' : '?'}return=${ret}`
}
