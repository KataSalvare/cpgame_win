import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { MenuIcon } from './MenuIcon'

type Props = {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  variant?: 'region'
  disabled?: boolean
  scrollContainer?: string
}

export function DirectorySelect({ label, value, options, onChange, variant, disabled, scrollContainer }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const selected = options.find(option => option.value === value)?.label ?? value

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  useLayoutEffect(() => {
    const menu = menuRef.current
    const trigger = buttonRef.current
    if (!menu || !trigger || !scrollContainer) return
    const container = trigger.closest(scrollContainer)
    if (!container) return
    // Measure in the same coordinate space as the scaled preview.
    const bounds = container.getBoundingClientRect()
    const anchor = trigger.getBoundingClientRect()
    const below = bounds.bottom - anchor.bottom
    const above = anchor.top - bounds.top
    const gap = 6 * anchor.height / trigger.offsetHeight
    menu.classList.toggle('opens-up', below < menu.getBoundingClientRect().height + gap && above > below)
    menu.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
  }, [open, scrollContainer])

  function close() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      close()
      return
    }
    if (!scrollContainer || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    if (!open) {
      setOpen(true)
      return
    }
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : event.key === 'ArrowDown' ? (index + 1) % items.length : index <= 0 ? items.length - 1 : index - 1
    items[next]?.focus()
  }

  return <div className={`directory-select${variant ? ` directory-select--${variant}` : ''}`} ref={rootRef}
    onKeyDown={navigate} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
    <button ref={buttonRef} type="button" className="directory-select__trigger" aria-label={label + '：' + selected}
      aria-expanded={open} aria-haspopup="listbox" disabled={disabled} onClick={() => setOpen(!open)}>
      <span>{selected}</span><MenuIcon name="chevron-down" size={16} />
    </button>
    {open && <div ref={menuRef} className={`directory-select__menu${variant ? ` directory-select__menu--${variant}` : ''}`}
      role="listbox" aria-label={label}>
      {options.map(option => <button type="button" role="option" aria-selected={option.value === value}
        className={`directory-select__option${option.value === value ? ' is-selected' : ''}${option.value === '全部地区' ? ' directory-select__option--all' : ''}`}
        key={option.value} tabIndex={scrollContainer ? -1 : 0} onClick={() => {
          onChange(option.value)
          close()
        }}>{option.label}</button>)}
    </div>}
  </div>
}
