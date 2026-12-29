import type { ReactNode } from 'react'
import { SettingsModule } from './SettingsModule'

type Props<T extends string> = {
  title: string
  description: string
  children?: ReactNode
  value: T
  options: readonly { value: T; label: string; description: string }[]
  onChange: (value: T) => void
}

export function SettingChoices<T extends string>({ title, description, value, options, onChange, children }: Props<T>) {
  return <SettingsModule title={title} description={description}>
    <div role="radiogroup" aria-label={title} className="setting-choices__options">
      {options.map(option => <label key={option.value} className="setting-choice">
        <input type="radio" name={title} value={option.value} checked={value === option.value}
          aria-label={option.label} aria-describedby={'choice-' + option.value} onChange={() => onChange(option.value)} />
        <span>
          <strong>{option.label}</strong>
          <span id={'choice-' + option.value}>{option.description}</span>
        </span>
      </label>)}
    </div>
    {children}
  </SettingsModule>
}
