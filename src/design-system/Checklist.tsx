type ChecklistItem = {
  id: string
  label: string
  checked: boolean
}

type Props = {
  items: ChecklistItem[]
  onChange: (id: string, checked: boolean) => void
  className?: string
}

export function Checklist({ items, onChange, className }: Props) {
  return (
    <div className={className ?? 'grid gap-2 sm:grid-cols-2'}>
      {items.map((item) => (
        <label
          key={item.id}
          className="flex items-center gap-2 text-sm text-text-body"
        >
          <input
            type="checkbox"
            className="size-4 accent-[var(--brand)]"
            checked={item.checked}
            onChange={(e) => onChange(item.id, e.target.checked)}
          />
          {item.label}
        </label>
      ))}
    </div>
  )
}
