import { INSPECTOR_XL_MIN_WIDTH_PX } from '@/features/inbox/inspectorView'
import { useEffect, useState } from 'react'

const XL_QUERY = `(min-width: ${INSPECTOR_XL_MIN_WIDTH_PX}px)`

export function useXlBreakpoint(): boolean {
  const [isXl, setIsXl] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia(XL_QUERY).matches,
  )

  useEffect(() => {
    const media = window.matchMedia(XL_QUERY)
    const onChange = () => setIsXl(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isXl
}
