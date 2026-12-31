import './category-tabs.css'
import type { ReactNode } from 'react'

type CategoryTab<T extends string> = { id: T; label: ReactNode; tabIcon?: ReactNode }
type Props<T extends string> = { label: string; items: readonly CategoryTab<T>[]; value: T; onChange: (value: T) => void; className?: string; orientation?: 'horizontal' | 'vertical'; variant?: 'navigation' | 'filter' }

export function CategoryTabs<T extends string>({ label, items, value, onChange, className = '', orientation, variant = 'navigation' }: Props<T>) {
  return <div className={`theme-category-tabs theme-category-tabs--${variant} ${className}`.trim()} role="tablist" aria-label={label} aria-orientation={orientation}
    onKeyDown={orientation === 'vertical' ? event => {
      const index = items.findIndex(item => item.id === value)
      const next = { ArrowDown: (index + 1) % items.length, ArrowUp: (index + items.length - 1) % items.length, Home: 0, End: items.length - 1 }[event.key]
      if (next === undefined) return
      event.preventDefault()
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
      onChange(items[next].id)
    } : undefined}
  >
    {items.map((item) => <button type="button" role="tab" key={item.id} tabIndex={orientation === 'vertical' && value !== item.id ? -1 : undefined} aria-selected={value === item.id} className={`theme-category-tabs__tab${value === item.id ? ' is-active' : ''}`} onClick={() => onChange(item.id)}>{item.tabIcon}{item.label}</button>)}
  </div>
}
