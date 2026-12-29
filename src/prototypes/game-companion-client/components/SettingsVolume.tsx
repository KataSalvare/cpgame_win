import { useState, type CSSProperties } from 'react'

type Props = {
  value: number
  onChange: (value: number) => void
  onAdjust?: (value: number) => void
  disabled?: boolean
  id?: string
  label?: string
}

export function SettingsVolume({ value, onChange, onAdjust, disabled, id, label }: Props) {
  const [dragValue, setDragValue] = useState<number | null>(null)
  const current = dragValue ?? value

  return <>
    <input className="settings-volume" style={{ '--volume': current + '%' } as CSSProperties}
      id={id} aria-label={label} type="range" min="0" max="100" value={current} disabled={disabled}
      onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragValue(value)
      }}
      onChange={event => {
        const next = Number(event.currentTarget.value)
        onAdjust?.(next)
        if (dragValue === null) onChange(next)
        else setDragValue(next)
      }}
      onLostPointerCapture={event => {
        setDragValue(null)
        onChange(Number(event.currentTarget.value))
      }}
    />
    <output htmlFor={id}>{current}%</output>
  </>
}
