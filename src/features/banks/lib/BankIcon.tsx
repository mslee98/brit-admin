import type { Bank } from '@/shared/types/bank'

function resolveBankIconSrc(iconUrl: string): string {
  if (/^https?:\/\//i.test(iconUrl)) return iconUrl
  const apiBase =
    import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:3000/v1'
  const origin = apiBase.replace(/\/v1$/i, '')
  return `${origin}${iconUrl.startsWith('/') ? iconUrl : `/${iconUrl}`}`
}

export function BankIcon({
  bank,
  size = 20,
}: {
  bank: Pick<Bank, 'name' | 'iconUrl' | 'iconKey'>
  size?: number
}) {
  if (bank.iconUrl) {
    return (
      <img
        src={resolveBankIconSrc(bank.iconUrl)}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-sm object-contain"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
    )
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-xs font-medium text-text-tertiary"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {(bank.iconKey ?? bank.name).slice(0, 1)}
    </span>
  )
}
