import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

type DatePickerProps = {
  value: string
  onChange: (value: string) => void
  className?: string
  label: string
}

const pad = (value: number) => String(value).padStart(2, '0')
const toDateValue = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const fromDateValue = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}

export function DatePicker({ value, onChange, className, label }: DatePickerProps) {
  const selectedDate = fromDateValue(value)
  const [open, setOpen] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = selectedDate ?? new Date()
    return new Date(date.getFullYear(), date.getMonth(), 1)
  })
  const rootRef = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLInputElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const [popoverPosition, setPopoverPosition] = useState({ left: 0, top: 0 })
  const [portalAppearance, setPortalAppearance] = useState<{ palette?: string; dark: boolean }>({ dark: false })
  const monthLabel = `${visibleMonth.getFullYear()}年${pad(visibleMonth.getMonth() + 1)}月`
  const days = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1)
    const start = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1 - firstDay.getDay())
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  }, [visibleMonth])

  useEffect(() => {
    if (!open) return
    const trigger = rootRef.current
    const paletteRoot = trigger?.closest('[data-prototype-palette]')
    const clientRoot = trigger?.closest('.game-companion-client, .gc-login-page')
    const syncAppearance = () => {
      const palette = paletteRoot?.getAttribute('data-prototype-palette') ?? undefined
      const dark = clientRoot?.classList.contains('client-appearance--dark') ?? false
      setPortalAppearance({ palette, dark })
    }
    const appearanceObserver = new MutationObserver(syncAppearance)
    if (paletteRoot) appearanceObserver.observe(paletteRoot, { attributeFilter: ['data-prototype-palette'] })
    if (clientRoot) appearanceObserver.observe(clientRoot, { attributeFilter: ['class'] })
    syncAppearance()

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const width = 280
      const height = popoverRef.current?.offsetHeight ?? 330
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
      const top = rect.bottom + height + 8 <= window.innerHeight ? rect.bottom + 6 : Math.max(12, rect.top - height - 6)
      setPopoverPosition({ left, top })
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    updatePosition()
    return () => {
      appearanceObserver.disconnect()
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open])

  const chooseDate = (date: Date) => {
    onChange(toDateValue(date))
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    setOpen(false)
  }

  const openCalendar = () => {
    if (selectedDate) setVisibleMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1))
    setOpen((current) => !current)
  }

  return (
    <span className={`client-date-picker ${className ?? ''}`} ref={rootRef}>
      <input
        ref={triggerRef}
        type="text"
        readOnly
        value={selectedDate ? `${selectedDate.getFullYear()}/${pad(selectedDate.getMonth() + 1)}/${pad(selectedDate.getDate())}` : ''}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openCalendar}
      />
      <button type="button" aria-label={`选择${label}`} title={`选择${label}`} aria-haspopup="dialog" aria-expanded={open} onClick={openCalendar}>
        <CalendarDays size={15} />
      </button>
      {open && createPortal(<div ref={popoverRef} className={`client-date-picker__popover${portalAppearance.dark ? ' client-appearance--dark' : ''}`} data-prototype-palette={portalAppearance.palette} role="dialog" aria-label={`${label}日期选择器`} style={{ left: popoverPosition.left, top: popoverPosition.top }}>
        <div className="client-date-picker__header">
          <strong>{monthLabel}</strong>
          <div>
            <button type="button" aria-label="上个月" onClick={() => setVisibleMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="下个月" onClick={() => setVisibleMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="client-date-picker__week" aria-hidden="true">{'日一二三四五六'.split('').map((day) => <span key={day}>{day}</span>)}</div>
        <div className="client-date-picker__days" role="grid" aria-label={monthLabel}>
          {days.map((day) => {
            const dateValue = toDateValue(day)
            const isSelected = dateValue === value
            const isToday = dateValue === toDateValue(new Date())
            const isCurrentMonth = day.getMonth() === visibleMonth.getMonth()
            return <button
              key={dateValue}
              type="button"
              role="gridcell"
              aria-label={`${day.getFullYear()}年${day.getMonth() + 1}月${day.getDate()}日`}
              aria-selected={isSelected}
              className={`${isCurrentMonth ? '' : 'is-outside-month'}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
              onClick={() => chooseDate(day)}
            >{day.getDate()}</button>
          })}
        </div>
        <div className="client-date-picker__footer">
          <button type="button" onClick={() => { onChange(''); setOpen(false) }}>清除</button>
          <button type="button" onClick={() => chooseDate(new Date())}>今天</button>
        </div>
      </div>, document.body)}
    </span>
  )
}
