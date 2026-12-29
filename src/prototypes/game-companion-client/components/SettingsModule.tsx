import type { ReactNode } from 'react'

type Props = {
  title: string
  description: string
  children: ReactNode
}

export function SettingsModule({ title, description, children }: Props) {
  return <section className="settings-module">
    <header>
      <h3>{title}</h3>
      <p>{description}</p>
    </header>
    {children}
  </section>
}
