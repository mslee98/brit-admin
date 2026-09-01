type ImpactItem = {
  label: string
  value: string | number
}

export function ImpactSummary({
  title = '영향 범위',
  items,
}: {
  title?: string
  items: ImpactItem[]
}) {
  return (
    <section className="rounded-ds-sm border border-border bg-bg p-3">
      <h3 className="text-sm font-medium text-text-secondary">{title}</h3>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-ds-sm bg-surface px-3 py-2">
            <p className="text-sm text-text-tertiary">{item.label}</p>
            <p className="mt-1 text-sm font-semibold text-text">{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
